-- Starter foods for the Food Bank, made from USDA FoodData Central, SR Legacy (April 2018), which is public domain.
-- Each number is the USDA value per 100 g times the weight of one USDA serving. Drinks show ml.
-- vitamins: the ones where one serving gives 20% or more of the FDA daily value (21 CFR 101.9).
insert into public.foods (starter, name, type, serving, amount, unit, kcal, protein, carbs, fat, fiber, sugar, sodium, vitamins) values
  (true, 'Almond milk, unsweetened', 'Drink', '1 cup', 240, 'ml', 39, 1, 3.4, 2.5, 0.5, 2.1, 189, '{E}'), -- 14091: Beverages, almond milk, unsweetened, shelf stable, 262 g
  (true, 'Almonds', 'Nuts and seeds', '1 oz', 28.35, 'g', 164, 6, 6.1, 14.1, 3.5, 1.2, 0, '{B2,E}'), -- 12061: Nuts, almonds, 28.35 g
  (true, 'Apple, with skin', 'Fruit', '1 medium', 182, 'g', 95, 0.5, 25.1, 0.3, 4.4, 18.9, 2, '{}'), -- 9003: Apples, raw, with skin (Includes foods for USDA's Food Distribution Program), 182 g
  (true, 'Avocado', 'Fruit', '½ fruit', 100.5, 'g', 161, 2, 8.6, 14.8, 6.7, 0.7, 7, '{B5,B9}'), -- 9037: Avocados, raw, all commercial varieties, 100.5 g
  (true, 'Bacon, baked', 'Meat', '2 slices', 16.2, 'g', 89, 5.8, 0.2, 7, 0, 0, 355, '{}'), -- 10860: Pork, cured, bacon, cooked, baked, 16.2 g
  (true, 'Bagel, plain', 'Bread', '1 bagel', 99, 'g', 261, 10.5, 51.9, 1.3, 1.6, 8.3, 418, '{B1,B2,B3,B9,E}'), -- 18001: Bagels, plain, enriched, with calcium propionate (includes onion, poppy, sesame), 99 g
  (true, 'Banana', 'Fruit', '1 medium', 118, 'g', 105, 1.3, 26.9, 0.4, 3.1, 14.4, 1, '{B6}'), -- 9040: Bananas, raw, 118 g
  (true, 'Beef hotdog, no bun', 'Meat', '1 hotdog', 48, 'g', 155, 5.6, 1.3, 14.1, 0, 0.6, 409, '{B12}'), -- 7945: Frankfurter, beef, heated, 48 g
  (true, 'Beef patty, broiled, 80% lean', 'Meat', '3 oz', 85, 'g', 230, 21.9, 0, 15.1, 0, 0, 64, '{B3,B12}'), -- 23573: Beef, ground, 80% lean meat / 20% fat, patty, cooked, broiled, 85 g
  (true, 'Beef stew, canned', 'Meal', '1 cup', 196, 'g', 194, 8.6, 15.4, 10.8, 1.8, 3.4, 760, '{B12}'), -- 22905: Beef stew, canned entree, 196 g
  (true, 'Beer, regular', 'Alcohol', '1 can', 355, 'ml', 153, 1.6, 12.6, 0, 0, 0, 14, '{}'), -- 14003: Alcoholic beverage, beer, regular, all, 356 g
  (true, 'Bitter gourd (ampalaya), boiled', 'Vegetable', '1 cup', 124, 'g', 24, 1, 5.4, 0.2, 2.5, 2.4, 7, '{C}'), -- 11025: Balsam-pear (bitter gourd), pods, cooked, boiled, drained, without salt, 124 g
  (true, 'Blueberries', 'Fruit', '1 cup', 148, 'g', 84, 1.1, 21.5, 0.5, 3.6, 14.7, 1, '{K}'), -- 9050: Blueberries, raw, 148 g
  (true, 'Broccoli, boiled', 'Vegetable', '½ cup, chopped', 78, 'g', 27, 1.9, 5.6, 0.3, 2.6, 1.1, 32, '{B9,C,K}'), -- 11091: Broccoli, cooked, boiled, drained, without salt, 78 g
  (true, 'Brown rice, cooked', 'Rice', '1 cup', 202, 'g', 248, 5.5, 51.7, 2, 3.2, 0.5, 8, '{B1,B3}'), -- 20037: Rice, brown, long-grain, cooked (Includes foods for USDA's Food Distribution Program), 202 g
  (true, 'Butter, salted', 'Dairy', '1 tbsp', 14.2, 'g', 102, 0.1, 0, 11.5, 0, 0, 91, '{}'), -- 1001: Butter, salted, 14.2 g
  (true, 'Cabbage, raw', 'Vegetable', '1 cup, chopped', 89, 'g', 22, 1.1, 5.2, 0.1, 2.2, 2.8, 16, '{C,K}'), -- 11109: Cabbage, raw, 89 g
  (true, 'Carrot, raw', 'Vegetable', '1 medium', 61, 'g', 25, 0.6, 5.8, 0.1, 1.7, 2.9, 42, '{A}'), -- 11124: Carrots, raw, 61 g
  (true, 'Cashews, dry-roasted, salted', 'Nuts and seeds', '1 oz', 28.35, 'g', 163, 4.3, 9.3, 13.2, 0.9, 1.4, 181, '{}'), -- 12585: Nuts, cashew nuts, dry roasted, with salt added, 28.35 g
  (true, 'Cheddar cheese', 'Dairy', '1 slice', 28, 'g', 113, 6.4, 0.9, 9.3, 0, 0.1, 183, '{}'), -- 1009: Cheese, cheddar (Includes foods for USDA's Food Distribution Program), 28 g
  (true, 'Cheese pizza, regular crust', 'Fast food', '1 slice', 107, 'g', 285, 12.2, 35.6, 10.4, 2.5, 3.8, 640, '{B1,B3,B9}'), -- 21299: Fast Food, Pizza Chain, 14" pizza, cheese topping, regular crust, 107 g
  (true, 'Cheeseburger, plain', 'Fast food', '1 burger', 91, 'g', 280, 15, 25.5, 13.4, 1.8, 4.4, 469, '{B1,B2,B3,B9,B12}'), -- 21089: Fast foods, cheeseburger; single, regular patty; plain, 91 g
  (true, 'Chia seeds', 'Nuts and seeds', '1 oz', 28.35, 'g', 138, 4.7, 11.9, 8.7, 9.8, null, 5, '{}'), -- 12006: Seeds, chia seeds, dried, 28.35 g
  (true, 'Chicken breast, roasted, no skin', 'Meat', '3 oz', 85.05, 'g', 140, 26.4, 0, 3, 0, 0, 63, '{B3,B6}'), -- 5064: Chicken, broilers or fryers, breast, meat only, cooked, roasted, 85.05 g
  (true, 'Chicken drumstick, fried, with skin', 'Fried', '1 drumstick', 49, 'g', 120, 13.2, 0.8, 6.7, 0, null, 44, '{}'), -- 5068: Chicken, broilers or fryers, drumstick, meat and skin, cooked, fried, flour, 49 g
  (true, 'Chicken noodle soup, canned', 'Soup', '1 cup', 248, 'g', 60, 2.9, 7.4, 1.9, 1.2, 0, 831, '{}'), -- 6419: Soup, chicken noodle, canned, prepared with equal volume water, 248 g
  (true, 'Chicken tenders', 'Fast food', '3 strips', 90, 'g', 244, 17.3, 15.5, 12.6, 1.1, 0.4, 692, '{B3,B5,B6}'), -- 21401: Fast foods, chicken tenders, 90 g
  (true, 'Chicken thigh, roasted, no skin', 'Meat', '1 thigh', 116, 'g', 208, 28.8, 0, 9.5, 0, 0, 123, '{B3,B5,B6,B12}'), -- 5098: Chicken, broilers or fryers, thigh, meat only, cooked, roasted, 116 g
  (true, 'Chickpeas, boiled', 'Legumes', '1 cup', 164, 'g', 269, 14.5, 44.9, 4.2, 12.5, 7.9, 11, '{B9}'), -- 16057: Chickpeas (garbanzo beans, bengal gram), mature seeds, cooked, boiled, without salt, 164 g
  (true, 'Chocolate cake with frosting', 'Baked', '1 piece', 138, 'g', 537, 4.8, 72.9, 27.6, 3, 55.2, 480, '{E,K}'), -- 18096: Cake, chocolate, commercially prepared with chocolate frosting, in-store bakery, 138 g
  (true, 'Chocolate chip cookie', 'Dessert', '1 big cookie', 40, 'g', 197, 2, 26.2, 9.9, 0.8, 13.2, 124, '{}'), -- 18159: Cookies, chocolate chip, commercially prepared, regular, higher fat, enriched, 40 g
  (true, 'Coconut oil', 'Other', '1 tbsp', 13.6, 'g', 121, 0, 0, 13.5, 0, 0, 0, '{}'), -- 4047: Oil, coconut, 13.6 g
  (true, 'Coconut water, unsweetened', 'Drink', '1 cup', 240, 'ml', 44, 0.5, 10.4, 0, 0, 9.6, 64, '{C}'), -- 14090: Beverages, Coconut water, ready-to-drink, unsweetened, 245 g
  (true, 'Coffee, black', 'Drink', '1 cup', 240, 'ml', 2, 0.3, 0, 0, 0, 0, 5, '{}'), -- 14209: Beverages, coffee, brewed, prepared with tap water, 237 g
  (true, 'Cola', 'Drink', '1 can', 355, 'ml', 155, 0, 38.5, 0.9, 0, 36.8, 11, '{}'), -- 14148: Beverages, carbonated, cola, regular, 370 g
  (true, 'Crab, cooked', 'Seafood', '3 oz', 85, 'g', 71, 15.2, 0, 0.6, 0, 0, 336, '{B12}'), -- 15140: Crustaceans, crab, blue, cooked, moist heat, 85 g
  (true, 'Cream of mushroom soup, canned', 'Soup', '1 cup', 248, 'g', 97, 1.6, 8.3, 6.4, 0.7, 0.5, 843, '{}'), -- 6443: Soup, cream of mushroom, canned, prepared with equal volume water, 248 g
  (true, 'Cucumber, with peel', 'Vegetable', '½ cup, sliced', 52, 'g', 8, 0.3, 1.9, 0.1, 0.3, 0.9, 1, '{}'), -- 11205: Cucumber, with peel, raw, 52 g
  (true, 'Dark chocolate, 70-85%', 'Snack', '1 oz', 28.35, 'g', 170, 2.2, 13, 12.1, 3.1, 6.8, 6, '{}'), -- 19904: Chocolate, dark, 70-85% cacao solids, 28.35 g
  (true, 'Durian', 'Fruit', '1 cup, chopped', 243, 'g', 357, 3.6, 65.9, 13, 9.2, null, 5, '{B1,B2,B6,C}'), -- 9422: Durian, raw or frozen, 243 g
  (true, 'Egg noodles, cooked', 'Noodles', '1 cup', 160, 'g', 221, 7.3, 40.3, 3.3, 1.9, 0.6, 8, '{B1,B3,B9}'), -- 20110: Noodles, egg, enriched, cooked, 160 g
  (true, 'Egg white, raw', 'Egg', '1 large', 33, 'g', 17, 3.6, 0.2, 0.1, 0, 0.2, 55, '{}'), -- 1124: Egg, white, raw, fresh, 33 g
  (true, 'Egg, fried', 'Egg', '1 large', 46, 'g', 90, 6.3, 0.4, 6.8, 0, 0.2, 95, '{}'), -- 1128: Egg, whole, cooked, fried, 46 g
  (true, 'Egg, hard-boiled', 'Egg', '1 large', 50, 'g', 78, 6.3, 0.6, 5.3, 0, 0.6, 62, '{B12}'), -- 1129: Egg, whole, cooked, hard-boiled, 50 g
  (true, 'Egg, scrambled', 'Egg', '1 large', 61, 'g', 91, 6.1, 1, 6.7, 0, 0.8, 88, '{}'), -- 1132: Egg, whole, cooked, scrambled, 61 g
  (true, 'Eggplant (talong), boiled', 'Vegetable', '1 cup', 99, 'g', 35, 0.8, 8.6, 0.2, 2.5, 3.2, 1, '{}'), -- 11210: Eggplant, cooked, boiled, drained, without salt, 99 g
  (true, 'Flaxseed, whole', 'Nuts and seeds', '1 tbsp', 10.3, 'g', 55, 1.9, 3, 4.3, 2.8, 0.2, 3, '{}'), -- 12220: Seeds, flaxseed, 10.3 g
  (true, 'Flour tortilla', 'Bread', '1 tortilla', 49, 'g', 150, 4, 24.2, 3.9, 1.7, 1.8, 361, '{B1}'), -- 18364: Tortillas, ready-to-bake or -fry, flour, refrigerated, 49 g
  (true, 'French fries', 'Fast food', '1 medium', 117, 'g', 365, 4, 48.4, 17.2, 4.4, 0.4, 246, '{B3,B6}'), -- 21138: Fast foods, potato, french fried in vegetable oil, 117 g
  (true, 'Fried rice, no meat', 'Meal', '1 cup', 137, 'g', 238, 5.5, 44.9, 4.1, 1.5, 0.8, 530, '{}'), -- 36602: Restaurant, Chinese, fried rice, without meat, 137 g
  (true, 'Garlic, raw', 'Vegetable', '1 clove', 3, 'g', 4, 0.2, 1, 0, 0.1, 0, 1, '{}'), -- 11215: Garlic, raw, 3 g
  (true, 'Glazed doughnut', 'Dessert', '1 medium', 60, 'g', 253, 3.7, 28.7, 13.6, 1.3, 13.7, 190, '{B9}'), -- 18255: Doughnuts, yeast-leavened, glazed, enriched (includes honey buns), 60 g
  (true, 'Granola, homemade', 'Grain', '1 oz', 28.35, 'g', 139, 3.9, 15.3, 6.9, 2.5, 5.6, 7, '{E}'), -- 8037: Cereals ready-to-eat, granola, homemade, 28.35 g
  (true, 'Grapes', 'Fruit', '1 cup', 151, 'g', 104, 1.1, 27.3, 0.2, 1.4, 23.4, 3, '{}'), -- 9132: Grapes, red or green (European type, such as Thompson seedless), raw, 151 g
  (true, 'Greek yogurt, plain, nonfat', 'Yogurt', '1 container', 170, 'g', 100, 17.3, 6.1, 0.7, 0, 5.5, 61, '{B2,B12}'), -- 1256: Yogurt, Greek, plain, nonfat (Includes foods for USDA's Food Distribution Program), 170 g
  (true, 'Greek yogurt, strawberry, nonfat', 'Yogurt', '1 container', 150, 'g', 123, 12.1, 18.2, 0.2, 0.9, 17, 50, '{B2,B12}'), -- 1285: Yogurt, Greek, strawberry, nonfat, 150 g
  (true, 'Green beans, boiled', 'Vegetable', '1 cup', 125, 'g', 44, 2.4, 9.9, 0.4, 4, 4.5, 1, '{K}'), -- 11053: Beans, snap, green, cooked, boiled, drained, without salt, 125 g
  (true, 'Green soybeans (edamame), boiled', 'Legumes', '1 cup', 180, 'g', 254, 22.3, 19.8, 11.5, 7.6, null, 25, '{B1,B2,B9,C}'), -- 11451: Soybeans, green, cooked, boiled, drained, without salt, 180 g
  (true, 'Guava', 'Fruit', '1 fruit', 55, 'g', 37, 1.4, 7.9, 0.5, 3, 4.9, 1, '{C}'), -- 9139: Guavas, common, raw, 55 g
  (true, 'Ham, sliced', 'Meat', '2 slices', 56, 'g', 92, 9.3, 2, 4.9, 0.7, 0.6, 456, '{B1}'), -- 7029: Ham, sliced, regular (approximately 11% fat), 56 g
  (true, 'Hamburger, plain', 'Fast food', '1 burger', 78, 'g', 232, 12.9, 24.6, 9.4, 1.3, 3.8, 258, '{B1,B2,B3,B12}'), -- 21107: Fast foods, hamburger; single, regular patty; plain, 78 g
  (true, 'Honey', 'Other', '1 tbsp', 21, 'g', 64, 0.1, 17.3, 0, 0, 17.2, 1, '{}'), -- 19296: Honey, 21 g
  (true, 'Jackfruit (langka)', 'Fruit', '1 cup, sliced', 165, 'g', 157, 2.8, 38.3, 1.1, 2.5, 31.5, 3, '{B6,C}'), -- 9144: Jackfruit, raw, 165 g
  (true, 'Ketchup', 'Sauce', '1 tbsp', 17, 'g', 17, 0.2, 4.7, 0, 0.1, 3.6, 154, '{}'), -- 11935: Catsup, 17 g
  (true, 'Kidney beans, boiled', 'Legumes', '1 cup', 177, 'g', 225, 15.3, 40.4, 0.9, 13.1, 0.6, 4, '{B1,B9}'), -- 16033: Beans, kidney, red, mature seeds, cooked, boiled, without salt, 177 g
  (true, 'Kiwi', 'Fruit', '1 fruit', 69, 'g', 42, 0.8, 10.1, 0.4, 2.1, 6.2, 2, '{C,K}'), -- 9148: Kiwifruit, green, raw, 69 g
  (true, 'Lentils, boiled', 'Legumes', '1 cup', 198, 'g', 230, 17.9, 39.8, 0.8, 15.6, 3.6, 4, '{B1,B5,B6,B9}'), -- 16070: Lentils, mature seeds, cooked, boiled, without salt, 198 g
  (true, 'Mango', 'Fruit', '1 cup, pieces', 165, 'g', 99, 1.4, 24.8, 0.6, 2.6, 22.6, 2, '{C}'), -- 9176: Mangos, raw, 165 g
  (true, 'Mayonnaise', 'Sauce', '1 tbsp', 13.8, 'g', 94, 0.1, 0.1, 10.3, 0, 0.1, 88, '{}'), -- 4025: Salad dressing, mayonnaise, regular, 13.8 g
  (true, 'Medjool date', 'Fruit', '1 date', 24, 'g', 66, 0.4, 18, 0, 1.6, 16, 0, '{}'), -- 9421: Dates, medjool, 24 g
  (true, 'Milk chocolate', 'Snack', '1 bar', 44, 'g', 235, 3.4, 26.1, 13.1, 1.5, 22.7, 35, '{}'), -- 19120: Candies, milk chocolate, 44 g
  (true, 'Milk, skim', 'Dairy', '1 cup', 240, 'ml', 83, 8.3, 12.2, 0.2, 0, 12.5, 103, '{B2,B12}'), -- 1085: Milk, nonfat, fluid, with added vitamin A and vitamin D (fat free or skim), 245 g
  (true, 'Milk, whole', 'Dairy', '1 cup', 240, 'ml', 149, 7.7, 11.7, 7.9, 0, 12.3, 105, '{B2,B12}'), -- 1077: Milk, whole, 3.25% milkfat, with added vitamin D, 244 g
  (true, 'Milkfish (bangus), cooked', 'Seafood', '3 oz', 85, 'g', 162, 22.4, 0, 7.3, 0, null, 78, '{B3,B6,B12}'), -- 15202: Fish, milkfish, cooked, dry heat, 85 g
  (true, 'Moringa leaves (malunggay), boiled', 'Vegetable', '1 cup, chopped', 42, 'g', 25, 2.2, 4.7, 0.4, 0.8, 0.4, 4, '{B6,K}'), -- 11223: Drumstick leaves, cooked, boiled, drained, without salt, 42 g
  (true, 'Mozzarella, whole milk', 'Dairy', '1 oz', 28.35, 'g', 85, 6.3, 0.7, 6.3, 0, 0, 138, '{B12}'), -- 1026: Cheese, mozzarella, whole milk, 28.35 g
  (true, 'Mung beans (munggo), boiled', 'Legumes', '1 cup', 202, 'g', 212, 14.2, 38.8, 0.8, 15.4, 4, 4, '{B1,B9}'), -- 16081: Mung beans, mature seeds, cooked, boiled, without salt, 202 g
  (true, 'Oatmeal, cooked with water', 'Grain', '1 cup', 234, 'g', 166, 5.9, 28.1, 3.6, 4, 0.6, 9, '{}'), -- 8121: Cereals, oats, regular and quick, unenriched, cooked with water (includes boiling and microwaving), without salt, 234 g
  (true, 'Okra, boiled', 'Vegetable', '8 pods', 85, 'g', 19, 1.6, 3.8, 0.2, 2.1, 2, 5, '{K}'), -- 11279: Okra, cooked, boiled, drained, without salt, 85 g
  (true, 'Olive oil', 'Other', '1 tbsp', 13.5, 'g', 119, 0, 0, 13.5, 0, 0, 0, '{}'), -- 4053: Oil, olive, salad or cooking, 13.5 g
  (true, 'Onion, raw', 'Vegetable', '1 medium', 110, 'g', 44, 1.2, 10.3, 0.1, 1.9, 4.7, 4, '{}'), -- 11282: Onions, raw, 110 g
  (true, 'Orange', 'Fruit', '1 fruit', 131, 'g', 62, 1.2, 15.5, 0.2, 3.1, 12.2, 0, '{C}'), -- 9200: Oranges, raw, all commercial varieties, 131 g
  (true, 'Orange juice, fresh', 'Drink', '1 cup', 240, 'ml', 112, 1.7, 25.8, 0.5, 0.5, 20.8, 2, '{C}'), -- 9206: Orange juice, raw (Includes foods for USDA's Food Distribution Program), 248 g
  (true, 'Pan dulce', 'Bread', '1 piece', 63, 'g', 231, 5.9, 35.5, 7.3, 1.4, 7.9, 144, '{B9}'), -- 18955: Bread, pan dulce, sweet yeast bread, 63 g
  (true, 'Pancake, plain', 'Baked', '1 pancake', 77, 'g', 175, 4.9, 21.8, 7.5, null, null, 338, '{}'), -- 18293: Pancakes, plain, prepared from recipe, 77 g
  (true, 'Papaya', 'Fruit', '1 cup, pieces', 145, 'g', 62, 0.7, 15.7, 0.4, 2.5, 11.3, 12, '{C}'), -- 9226: Papayas, raw, 145 g
  (true, 'Pasta, cooked', 'Pasta', '1 cup', 124, 'g', 196, 7.2, 38.3, 1.2, 2.2, 0.7, 1, '{B1,B9}'), -- 20121: Pasta, cooked, enriched, without added salt, 124 g
  (true, 'Peanut butter, smooth', 'Nuts and seeds', '2 tbsp', 32, 'g', 188, 7, 7.7, 15.8, 1.8, 2.1, 152, '{B3}'), -- 16167: Peanut Butter, smooth (Includes foods for USDA's Food Distribution Program), 32 g
  (true, 'Peanuts, dry-roasted, salted', 'Nuts and seeds', '1 oz', 28.35, 'g', 166, 6.9, 6, 14.1, 2.4, 1.4, 116, '{B3}'), -- 16090: Peanuts, all types, dry-roasted, with salt, 28.35 g
  (true, 'Pear', 'Fruit', '1 medium', 178, 'g', 101, 0.6, 27.1, 0.2, 5.5, 17.4, 2, '{}'), -- 9252: Pears, raw, 178 g
  (true, 'Pineapple', 'Fruit', '1 cup, chunks', 165, 'g', 83, 0.9, 21.6, 0.2, 2.3, 16.3, 2, '{C}'), -- 9266: Pineapple, raw, all varieties, 165 g
  (true, 'Popcorn, air-popped', 'Snack', '1 cup', 8, 'g', 31, 1, 6.2, 0.4, 1.2, 0.1, 1, '{}'), -- 19034: Snacks, popcorn, air-popped, 8 g
  (true, 'Pork loin, roasted, lean', 'Meat', '3 oz', 85, 'g', 178, 24.3, 0, 8.2, 0, 0, 49, '{B1,B2,B3,B6,B12}'), -- 10027: Pork, fresh, loin, whole, separable lean only, cooked, roasted, 85 g
  (true, 'Potato chips, salted', 'Snack', '1 oz', 28.35, 'g', 151, 1.8, 15.3, 9.6, 0.9, 0.1, 149, '{}'), -- 19411: Snacks, potato chips, plain, salted, 28.35 g
  (true, 'Potato salad', 'Salad', '1 cup', 250, 'g', 358, 6.7, 28, 20.5, 3.3, null, 1323, '{B5,B6,C}'), -- 11414: Potato salad, home-prepared, 250 g
  (true, 'Potato, baked, with skin', 'Vegetable', '1 medium', 173, 'g', 161, 4.3, 36.7, 0.2, 3.8, 2, 17, '{B6}'), -- 11674: Potatoes, baked, flesh and skin, without salt, 173 g
  (true, 'Pumpkin, boiled', 'Vegetable', '1 cup, mashed', 245, 'g', 49, 1.8, 12, 0.2, 2.7, 5.1, 2, '{A}'), -- 11423: Pumpkin, cooked, boiled, drained, without salt, 245 g
  (true, 'Quinoa, cooked', 'Grain', '1 cup', 185, 'g', 222, 8.1, 39.4, 3.6, 5.2, 1.6, 13, '{}'), -- 20137: Quinoa, cooked, 185 g
  (true, 'Raisins', 'Fruit', '1 small box', 43, 'g', 129, 1.4, 34.1, 0.1, 1.9, 28, 11, '{}'), -- 9298: Raisins, dark, seedless (Includes foods for USDA's Food Distribution Program), 43 g
  (true, 'Red bell pepper, raw', 'Vegetable', '1 medium', 119, 'g', 31, 1.2, 7.2, 0.4, 2.5, 5, 5, '{A,B6,C}'), -- 11821: Peppers, sweet, red, raw, 119 g
  (true, 'Red wine', 'Alcohol', '1 glass', 150, 'ml', 125, 0.1, 3.8, 0, 0, 0.9, 6, '{}'), -- 14096: Alcoholic beverage, wine, table, red, 147 g
  (true, 'Rice noodles, cooked', 'Noodles', '1 cup', 176, 'g', 190, 3.2, 42.2, 0.4, 1.8, 0.1, 33, '{}'), -- 20134: Rice noodles, cooked, 176 g
  (true, 'Romaine lettuce', 'Vegetable', '1 cup, shredded', 47, 'g', 8, 0.6, 1.5, 0.1, 1, 0.6, 4, '{A,K}'), -- 11251: Lettuce, cos or romaine, raw, 47 g
  (true, 'Salmon, cooked', 'Seafood', '3 oz', 85, 'g', 175, 18.8, 0, 10.5, 0, 0, 52, '{B1,B3,B5,B6,B12,D}'), -- 15237: Fish, salmon, Atlantic, farmed, cooked, dry heat, 85 g
  (true, 'Saltine crackers', 'Snack', '5 crackers', 15, 'g', 63, 1.4, 11.1, 1.3, 0.4, 0.2, 141, '{}'), -- 18228: Crackers, saltines (includes oyster, soda, soup), 15 g
  (true, 'Sardines, canned in oil, drained', 'Seafood', '1 can', 92, 'g', 191, 22.6, 0, 10.5, 0, 0, 282, '{B3,B12,D}'), -- 15088: Fish, sardine, Atlantic, canned in oil, drained solids with bone, 92 g
  (true, 'Shrimp, cooked', 'Seafood', '3 oz', 85, 'g', 84, 20.4, 0.2, 0.2, null, null, 94, '{}'), -- 15271: Crustaceans, shrimp, cooked, 85 g
  (true, 'Sirloin steak, broiled', 'Grilled', '3 oz', 85, 'g', 159, 25.1, 0, 5.7, 0, 0, 52, '{B3,B6,B12}'), -- 23629: Beef, top sirloin, steak, separable lean only, trimmed to 1/8" fat, choice, cooked, broiled, 85 g
  (true, 'Soy milk, unsweetened', 'Drink', '1 cup', 240, 'ml', 80, 6.9, 4.2, 3.9, 1.2, 1, 90, '{B1,B2,B12}'), -- 16222: Soymilk (all flavors), unsweetened, with added calcium, vitamins A and D, 243 g
  (true, 'Soy sauce', 'Sauce', '1 tbsp', 16, 'g', 8, 1.3, 0.8, 0.1, 0.1, 0.1, 878, '{}'), -- 16123: Soy sauce made from soy and wheat (shoyu), 16 g
  (true, 'Spinach, boiled', 'Vegetable', '1 cup', 180, 'g', 41, 5.3, 6.8, 0.5, 4.3, 0.8, 126, '{A,B2,B6,B9,E,K}'), -- 11458: Spinach, cooked, boiled, drained, without salt, 180 g
  (true, 'Spinach, raw', 'Vegetable', '1 cup', 30, 'g', 7, 0.9, 1.1, 0.1, 0.7, 0.1, 24, '{K}'), -- 11457: Spinach, raw, 30 g
  (true, 'Spirits, 80 proof', 'Alcohol', '1 shot', 45, 'ml', 97, 0, 0, 0, 0, 0, 0, '{}'), -- 14037: Alcoholic beverage, distilled, all (gin, rum, vodka, whiskey) 80 proof, 42 g
  (true, 'Squid, fried', 'Fried', '3 oz', 85, 'g', 149, 15.2, 6.6, 6.4, 0, null, 260, '{B2,B12}'), -- 15176: Mollusks, squid, mixed species, cooked, fried, 85 g
  (true, 'Strawberries', 'Fruit', '1 cup, halves', 152, 'g', 49, 1, 11.7, 0.5, 3, 7.4, 2, '{C}'), -- 9316: Strawberries, raw, 152 g
  (true, 'Sugar, white', 'Other', '1 tsp', 4.2, 'g', 16, 0, 4.2, 0, 0, 4.2, 0, '{}'), -- 19335: Sugars, granulated, 4.2 g
  (true, 'Sweet corn, boiled', 'Vegetable', '1 medium ear', 103, 'g', 99, 3.5, 21.6, 1.5, 2.5, 4.7, 1, '{}'), -- 11168: Corn, sweet, yellow, cooked, boiled, drained, without salt, 103 g
  (true, 'Sweet potato (kamote), baked', 'Vegetable', '1 medium', 114, 'g', 103, 2.3, 23.6, 0.2, 3.8, 7.4, 41, '{A,B5,C}'), -- 11508: Sweet potato, cooked, baked in skin, flesh, without salt, 114 g
  (true, 'Tilapia, cooked', 'Seafood', '1 fillet', 87, 'g', 111, 22.8, 0, 2.3, 0, 0, 49, '{B3,B12}'), -- 15262: Fish, tilapia, cooked, dry heat, 87 g
  (true, 'Tofu, firm', 'Legumes', '½ cup', 126, 'g', 181, 21.8, 3.5, 11, 2.9, null, 18, '{}'), -- 16426: Tofu, raw, firm, prepared with calcium sulfate, 126 g
  (true, 'Tomato soup, canned', 'Soup', '1 cup', 248, 'g', 79, 1.8, 18.5, 0.5, 1.2, 10, 461, '{}'), -- 6559: Soup, tomato, canned, prepared with equal volume water, commercial, 248 g
  (true, 'Tomato, raw', 'Vegetable', '1 medium', 123, 'g', 22, 1.1, 4.8, 0.2, 1.5, 3.2, 6, '{}'), -- 11529: Tomatoes, red, ripe, raw, year round average, 123 g
  (true, 'Tuna, canned in water, drained', 'Seafood', '1 can', 165, 'g', 142, 32, 0, 1.6, 0, 0, 408, '{B3,B6,B12}'), -- 15121: Fish, tuna, light, canned in water, drained solids (Includes foods for USDA's Food Distribution Program), 165 g
  (true, 'Turkey breast, roasted', 'Meat', '3 oz', 85, 'g', 125, 25.6, 0, 1.8, 0, 0, 84, '{B3,B6}'), -- 5220: Turkey, whole, breast, meat only, cooked, roasted, 85 g
  (true, 'Vanilla ice cream', 'Dessert', '½ cup', 66, 'g', 137, 2.3, 15.6, 7.3, 0.5, 14, 53, '{}'), -- 19095: Ice creams, vanilla, 66 g
  (true, 'Walnuts', 'Nuts and seeds', '1 oz', 28.35, 'g', 185, 4.3, 3.9, 18.5, 1.9, 0.7, 1, '{}'), -- 12155: Nuts, walnuts, english, 28.35 g
  (true, 'Water', 'Drink', '1 cup', 240, 'ml', 0, 0, 0, 0, 0, 0, 9, '{}'), -- 14411: Beverages, water, tap, drinking, 237 g
  (true, 'Watermelon', 'Fruit', '1 cup, diced', 152, 'g', 46, 0.9, 11.5, 0.2, 0.6, 9.4, 2, '{}'), -- 9326: Watermelon, raw, 152 g
  (true, 'Whey protein powder', 'Protein', '⅓ cup', 32, 'g', 113, 25, 2, 0.5, 1, 0, 50, '{B2,B5,B12}'), -- 14066: Beverages, Protein powder whey based, 32 g
  (true, 'White bread', 'Bread', '1 slice', 29, 'g', 77, 2.6, 14.3, 1, 0.8, 1.6, 142, '{}'), -- 18069: Bread, white, commercially prepared (includes soft bread crumbs), 29 g
  (true, 'White rice, cooked', 'Rice', '1 cup', 158, 'g', 205, 4.3, 44.6, 0.4, 0.6, 0.1, 2, '{B1,B9}'), -- 20045: Rice, white, long-grain, regular, enriched, cooked, 158 g
  (true, 'White wine', 'Alcohol', '1 glass', 150, 'ml', 121, 0.1, 3.8, 0, 0, 1.4, 7, '{}'), -- 14106: Alcoholic beverage, wine, table, white, 147 g
  (true, 'Whole wheat bread', 'Bread', '1 slice', 32, 'g', 81, 4, 13.7, 1.1, 1.9, 1.4, 146, '{}'), -- 18075: Bread, whole-wheat, commercially prepared, 32 g
  (true, 'Yogurt, plain, whole milk', 'Yogurt', '1 cup', 245, 'g', 149, 8.5, 11.4, 8, 0, 11.4, 113, '{B2,B12}'); -- 1116: Yogurt, plain, whole milk, 245 g
