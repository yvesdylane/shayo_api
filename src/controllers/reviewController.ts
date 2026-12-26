import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../decorators/currentUserDecorator';
import { CreateBranchReviewDto } from '../dto/createBranchReviewDto';
import { CreateDishReviewDto } from '../dto/createDishReviewDto';
import { CreateDrinkReviewDto } from '../dto/createDrinkReviewDto';
import { ReviewQueryDto } from '../dto/reviewQueryDto';
import { JwtAuthGuard } from '../guards/jwtAuthGuard';
import { VerifiedUserGuard } from '../guards/verifiedUserGuard';
import { ReviewService } from '../services/reviewService';
import type { AuthUser } from '../types/authUser';

@Controller('reviews')
@UseGuards(JwtAuthGuard)
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  @Post('dish')
  @UseGuards(VerifiedUserGuard)
  reviewDish(@CurrentUser() user: AuthUser, @Body() dto: CreateDishReviewDto) {
    return this.reviewService.reviewDish(user.userId, dto);
  }

  @Post('drink')
  @UseGuards(VerifiedUserGuard)
  reviewDrink(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateDrinkReviewDto,
  ) {
    return this.reviewService.reviewDrink(user.userId, dto);
  }

  @Post('branch')
  @UseGuards(VerifiedUserGuard)
  reviewBranch(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateBranchReviewDto,
  ) {
    return this.reviewService.reviewBranch(user.userId, dto);
  }

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: ReviewQueryDto) {
    return this.reviewService.listForUser(user.userId, query);
  }
}
