-- Last line of defence: the database refuses negative balances and invalid ratings
-- even if the application has a bug.
ALTER TABLE "user_wallet" ADD CONSTRAINT "user_wallet_points_check" CHECK (current_point >= 0 AND lifetime_point >= 0);
ALTER TABLE "special_point_grants" ADD CONSTRAINT "special_point_grants_points_check" CHECK (amount > 0 AND remaining >= 0 AND remaining <= amount);
ALTER TABLE "restaurants" ADD CONSTRAINT "restaurants_rating_check" CHECK (rating BETWEEN 0 AND 5);
ALTER TABLE "restaurant_branches" ADD CONSTRAINT "restaurant_branches_rating_check" CHECK (rating BETWEEN 0 AND 5);
ALTER TABLE "restaurant_dishes" ADD CONSTRAINT "restaurant_dishes_price_check" CHECK (price >= 0);
ALTER TABLE "restaurant_dishes" ADD CONSTRAINT "restaurant_dishes_rating_check" CHECK (rating BETWEEN 0 AND 5);
ALTER TABLE "restaurant_drinks" ADD CONSTRAINT "restaurant_drinks_price_check" CHECK (price >= 0);
ALTER TABLE "restaurant_drinks" ADD CONSTRAINT "restaurant_drinks_rating_check" CHECK (rating BETWEEN 0 AND 5);
ALTER TABLE "branch_dishes" ADD CONSTRAINT "branch_dishes_price_check" CHECK (price >= 0);
ALTER TABLE "branch_dishes" ADD CONSTRAINT "branch_dishes_rating_check" CHECK (rating BETWEEN 0 AND 5);
ALTER TABLE "branch_drinks" ADD CONSTRAINT "branch_drinks_price_check" CHECK (price >= 0);
ALTER TABLE "branch_drinks" ADD CONSTRAINT "branch_drinks_rating_check" CHECK (rating BETWEEN 0 AND 5);
ALTER TABLE "dish_review" ADD CONSTRAINT "dish_review_scores_check" CHECK (quality BETWEEN 0 AND 5 AND quantity BETWEEN 0 AND 5 AND presentation BETWEEN 0 AND 5);
ALTER TABLE "drink_review" ADD CONSTRAINT "drink_review_scores_check" CHECK (quality BETWEEN 0 AND 5 AND quantity BETWEEN 0 AND 5 AND presentation BETWEEN 0 AND 5);
ALTER TABLE "branch_review" ADD CONSTRAINT "branch_review_scores_check" CHECK (quality BETWEEN 0 AND 5 AND quantity BETWEEN 0 AND 5 AND presentation BETWEEN 0 AND 5);
ALTER TABLE "orders" ADD CONSTRAINT "orders_total_price_check" CHECK (total_price >= 0);
ALTER TABLE "payment" ADD CONSTRAINT "payment_points_check" CHECK (points >= 0 AND deduction >= 0);
ALTER TABLE "order_dish" ADD CONSTRAINT "order_dish_amounts_check" CHECK (quantity > 0 AND unit_price >= 0 AND total_price >= 0);
ALTER TABLE "order_drinks" ADD CONSTRAINT "order_drinks_amounts_check" CHECK (quantity > 0 AND unit_price >= 0 AND total_price >= 0);
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_amount_check" CHECK (amount > 0);
ALTER TABLE "branch_wallets" ADD CONSTRAINT "branch_wallets_balances_check" CHECK (current_balance >= 0 AND total_earned >= 0 AND total_spent >= 0 AND pending_balance >= 0);
ALTER TABLE "system_settings" ADD CONSTRAINT "system_settings_conversion_rate_check" CHECK (conversion_rate > 0);
