-- Foreign keys that had no index: slow joins and slow cascades
CREATE INDEX "restaurant_users_restaurant_branch_id_idx" ON "restaurant_users"("restaurant_branch_id");
CREATE INDEX "branch_dishes_restaurant_dish_id_idx" ON "branch_dishes"("restaurant_dish_id");
CREATE INDEX "branch_drinks_restaurant_drink_id_idx" ON "branch_drinks"("restaurant_drink_id");
CREATE INDEX "order_dish_dish_id_idx" ON "order_dish"("dish_id");
CREATE INDEX "order_drinks_drink_id_idx" ON "order_drinks"("drink_id");
CREATE INDEX "branch_wallets_restaurant_id_idx" ON "branch_wallets"("restaurant_id");
