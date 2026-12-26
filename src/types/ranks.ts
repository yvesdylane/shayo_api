/** Values of `admins.rank`. */
export const AdminRank = {
  Super: 'SA',
  Standard: 'AD',
} as const;
export type AdminRank = (typeof AdminRank)[keyof typeof AdminRank];

/** Values of `restaurant_users.rank`. */
export const StaffRank = {
  RestaurantAdmin: 'RA',
  BranchAdmin: 'BA',
  Staff: 'ST',
} as const;
export type StaffRank = (typeof StaffRank)[keyof typeof StaffRank];
