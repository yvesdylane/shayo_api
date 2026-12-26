import type { Prisma } from '@prisma/client';

/** The relations that OrderResponseDto needs. */
export const ORDER_DETAILS = {
  orderDishes: {
    include: {
      dish: { include: { restaurantDish: { include: { dish: true } } } },
    },
  },
  orderDrinks: {
    include: {
      drink: { include: { restaurantDrink: { include: { drink: true } } } },
    },
  },
  payment: true,
} satisfies Prisma.OrderInclude;
