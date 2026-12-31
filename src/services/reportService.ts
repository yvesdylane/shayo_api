import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  PlatformReportResponseDto,
  RestaurantPromotionDto,
} from '../dto/platformReportResponseDto';
import { ReportQueryDto } from '../dto/reportQueryDto';
import {
  BranchSalesDto,
  DailySalesDto,
  ItemSalesDto,
  ReportResponseDto,
} from '../dto/reportResponseDto';
import { RestaurantReportResponseDto } from '../dto/restaurantReportResponseDto';
import { ORDER_STAGE_STATUSES } from '../utils/orderStages';
import {
  countDays,
  fillDays,
  MAX_REPORT_DAYS,
  REPORT_TIME_ZONE,
} from '../utils/reportDays';
import { PrismaService } from './prismaService';

const TOP = 10;

/** The part of the platform that a report covers. */
interface ReportScope {
  restaurantId?: number;
  branchId?: number;
}

type ItemRow = Omit<ItemSalesDto, 'type'>;

@Injectable()
export class ReportService {
  constructor(private readonly prisma: PrismaService) {}

  async forPlatform(query: ReportQueryDto): Promise<PlatformReportResponseDto> {
    const report = Object.assign(
      new PlatformReportResponseDto(),
      await this.sales({}, query),
    );
    const period = { gte: query.from, lte: query.to };
    const [newCustomers, topUps, payouts, promotions, grants] =
      await this.prisma.$transaction([
        this.prisma.user.count({ where: { createdAt: period } }),
        this.prisma.transaction.aggregate({
          where: { type: 'top_up', isVerified: true, verifiedAt: period },
          _sum: { amount: true },
        }),
        this.prisma.transaction.aggregate({
          where: { type: 'withdrawer', isVerified: true, verifiedAt: period },
          _sum: { amount: true },
        }),
        this.prisma.payment.aggregate({
          where: { order: this.sold({}, query) },
          _sum: { deduction: true },
        }),
        this.prisma.specialPointGrant.aggregate({
          where: { createdAt: period },
          _sum: { amount: true },
        }),
      ]);
    report.promotionRestaurants = await this.promotionRestaurants(query);
    report.restaurants = this.byRestaurant(report.branches);
    report.branches = report.branches.slice(0, TOP);
    report.newCustomers = newCustomers;
    report.topUps = topUps._sum.amount?.toNumber() ?? 0;
    report.payouts = payouts._sum.amount?.toNumber() ?? 0;
    report.promotionPoints = promotions._sum.deduction ?? 0;
    report.freePoints = grants._sum.amount ?? 0;
    return report;
  }

  async forRestaurant(
    restaurantId: number,
    branchId: number | undefined,
    query: ReportQueryDto,
  ): Promise<RestaurantReportResponseDto> {
    if (branchId !== undefined) {
      const branch = await this.prisma.restaurantBranch.findFirst({
        where: { id: branchId, restaurantId },
      });
      if (!branch) throw new NotFoundException('Branch not found');
    }
    return this.withLeastSold({ restaurantId, branchId }, query);
  }

  async forBranch(
    branchId: number,
    query: ReportQueryDto,
  ): Promise<RestaurantReportResponseDto> {
    const { restaurantId } =
      await this.prisma.restaurantBranch.findUniqueOrThrow({
        where: { id: branchId },
      });
    return this.withLeastSold({ restaurantId, branchId }, query);
  }

  private async withLeastSold(
    scope: ReportScope & { restaurantId: number },
    query: ReportQueryDto,
  ): Promise<RestaurantReportResponseDto> {
    const report = Object.assign(
      new RestaurantReportResponseDto(),
      await this.sales(scope, query),
    );
    const { restaurantId } = scope;
    const [dishes, drinks] = await this.prisma.$transaction([
      this.prisma.restaurantDish.findMany({
        where: { restaurantId },
        include: { dish: true },
      }),
      this.prisma.restaurantDrink.findMany({
        where: { restaurantId },
        include: { drink: true },
      }),
    ]);
    const sold = await this.items(scope, query);
    const quantities = new Map(
      sold.map((item) => [`${item.type}-${item.itemId}`, item]),
    );
    const unsold = { quantity: 0, sales: 0 };
    const menu: ItemSalesDto[] = [
      ...dishes.map(({ dish }) => ({
        type: 'dish' as const,
        itemId: dish.id,
        name: dish.name,
        ...unsold,
      })),
      ...drinks.map(({ drink }) => ({
        type: 'drink' as const,
        itemId: drink.id,
        name: drink.name,
        ...unsold,
      })),
    ];
    report.leastSold = menu
      .map((item) => quantities.get(`${item.type}-${item.itemId}`) ?? item)
      .sort((a, b) => a.quantity - b.quantity || a.name.localeCompare(b.name))
      .slice(0, TOP);
    return report;
  }

  private async sales(
    scope: ReportScope,
    query: ReportQueryDto,
  ): Promise<ReportResponseDto> {
    this.assertPeriod(query);
    const [days, branches, items, cancelledOrders] = await Promise.all([
      this.days(scope, query),
      this.branches(scope, query),
      this.items(scope, query),
      this.prisma.order.count({
        where: { ...this.inScope(scope, query), status: 'cancelled' },
      }),
    ]);

    const report = new ReportResponseDto();
    report.from = query.from;
    report.to = query.to;
    report.sales = days.reduce((sum, day) => sum + day.sales, 0);
    report.orders = days.reduce((sum, day) => sum + day.orders, 0);
    report.averageOrder = report.orders
      ? Math.round(report.sales / report.orders)
      : 0;
    report.cancelledOrders = cancelledOrders;
    report.days = fillDays(query.from, query.to, days);
    report.branches = branches;
    report.bestSellers = items.slice(0, TOP);
    return report;
  }

  private days(scope: ReportScope, query: ReportQueryDto) {
    return this.prisma.$queryRaw<DailySalesDto[]>`
      SELECT to_char(o.created_at AT TIME ZONE ${REPORT_TIME_ZONE}, 'YYYY-MM-DD') AS day,
             COUNT(*)::int AS orders,
             SUM(o.total_price)::float8 AS sales
      FROM orders o
      LEFT JOIN restaurant_branches b ON b.id = o.branch_id
      WHERE ${this.soldSql(scope, query)}
      GROUP BY 1
      ORDER BY 1`;
  }

  private branches(scope: ReportScope, query: ReportQueryDto) {
    return this.prisma.$queryRaw<BranchSalesDto[]>`
      SELECT b.id AS "branchId",
             b.name AS "branchName",
             r.id AS "restaurantId",
             r.name AS "restaurantName",
             COUNT(*)::int AS orders,
             SUM(o.total_price)::float8 AS sales
      FROM orders o
      JOIN restaurant_branches b ON b.id = o.branch_id
      JOIN restaurants r ON r.id = b.restaurant_id
      WHERE ${this.soldSql(scope, query)}
      GROUP BY b.id, r.id
      ORDER BY sales DESC, b.id`;
  }

  /** Who the promotions benefit most, so that abuse stands out. */
  private promotionRestaurants(query: ReportQueryDto) {
    return this.prisma.$queryRaw<RestaurantPromotionDto[]>`
      SELECT r.id AS "restaurantId",
             r.name AS "restaurantName",
             COUNT(*)::int AS orders,
             COUNT(*) FILTER (WHERE p.deduction > 0)::int AS "discountedOrders",
             SUM(COALESCE(p.deduction, 0))::int AS points
      FROM orders o
      JOIN restaurant_branches b ON b.id = o.branch_id
      JOIN restaurants r ON r.id = b.restaurant_id
      LEFT JOIN payment p ON p.order_id = o.id
      WHERE ${this.soldSql({}, query)}
      GROUP BY r.id
      HAVING SUM(p.deduction) > 0
      ORDER BY points DESC, r.id
      LIMIT ${TOP}`;
  }

  /** What was sold, starting with the most popular. */
  private async items(
    scope: ReportScope,
    query: ReportQueryDto,
  ): Promise<ItemSalesDto[]> {
    const [dishes, drinks] = await Promise.all([
      this.prisma.$queryRaw<ItemRow[]>`
        SELECT d.id AS "itemId",
               d.name,
               SUM(l.quantity)::int AS quantity,
               SUM(l.total_price)::float8 AS sales
        FROM order_dish l
        JOIN orders o ON o.id = l.order_id
        LEFT JOIN restaurant_branches b ON b.id = o.branch_id
        JOIN branch_dishes bd ON bd.id = l.dish_id
        JOIN restaurant_dishes rd ON rd.id = bd.restaurant_dish_id
        JOIN dishes d ON d.id = rd.dish_id
        WHERE ${this.soldSql(scope, query)}
        GROUP BY d.id`,
      this.prisma.$queryRaw<ItemRow[]>`
        SELECT d.id AS "itemId",
               d.name,
               SUM(l.quantity)::int AS quantity,
               SUM(l.total_price)::float8 AS sales
        FROM order_drinks l
        JOIN orders o ON o.id = l.order_id
        LEFT JOIN restaurant_branches b ON b.id = o.branch_id
        JOIN branch_drinks bd ON bd.id = l.drink_id
        JOIN restaurant_drinks rd ON rd.id = bd.restaurant_drink_id
        JOIN drinks d ON d.id = rd.drink_id
        WHERE ${this.soldSql(scope, query)}
        GROUP BY d.id`,
    ]);
    return [
      ...dishes.map((row) => ({ type: 'dish' as const, ...row })),
      ...drinks.map((row) => ({ type: 'drink' as const, ...row })),
    ].sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name));
  }

  private byRestaurant(branches: BranchSalesDto[]) {
    const totals = new Map<
      number,
      PlatformReportResponseDto['restaurants'][number]
    >();
    for (const { restaurantId, restaurantName, orders, sales } of branches) {
      const known = totals.get(restaurantId);
      totals.set(restaurantId, {
        restaurantId,
        restaurantName,
        orders: orders + (known?.orders ?? 0),
        sales: sales + (known?.sales ?? 0),
      });
    }
    return [...totals.values()].sort((a, b) => b.sales - a.sales).slice(0, TOP);
  }

  private inScope(
    { restaurantId, branchId }: ReportScope,
    query: ReportQueryDto,
  ): Prisma.OrderWhereInput {
    return {
      createdAt: { gte: query.from, lte: query.to },
      branchId,
      branch: restaurantId === undefined ? undefined : { restaurantId },
    };
  }

  private sold(
    scope: ReportScope,
    query: ReportQueryDto,
  ): Prisma.OrderWhereInput {
    return {
      ...this.inScope(scope, query),
      status: { in: ORDER_STAGE_STATUSES.finished },
    };
  }

  /** The same rules as `sold`, for the queries that group in the database. */
  private soldSql(
    { restaurantId, branchId }: ReportScope,
    query: ReportQueryDto,
  ): Prisma.Sql {
    const rules = [
      Prisma.sql`o.status::text IN (${Prisma.join(ORDER_STAGE_STATUSES.finished)})`,
      Prisma.sql`o.created_at BETWEEN ${query.from} AND ${query.to}`,
    ];
    if (restaurantId !== undefined) {
      rules.push(Prisma.sql`b.restaurant_id = ${restaurantId}`);
    }
    if (branchId !== undefined) {
      rules.push(Prisma.sql`o.branch_id = ${branchId}`);
    }
    return Prisma.join(rules, ' AND ');
  }

  private assertPeriod({ from, to }: ReportQueryDto) {
    if (to < from) throw new BadRequestException('to must be after from');
    if (countDays(from, to) > MAX_REPORT_DAYS) {
      throw new BadRequestException(
        `A report covers at most ${MAX_REPORT_DAYS} days`,
      );
    }
  }
}
