-- Raw ingredients and pantry foods for homemade dishes, made from USDA FoodData Central, SR Legacy (April 2018), which is public domain.
-- Raw meat and seafood are per 100 g without bones or shells. The rest is one serving as USDA weighs it, like 1 tbsp.
-- vitamins: the ones where one serving gives 20% or more of the FDA daily value (21 CFR 101.9).
insert into public.foods (starter, name, type, serving, amount, unit, kcal, protein, carbs, fat, fiber, sugar, sodium, vitamins) values
  (true, 'Beef for stew, raw', 'Meat', '100 g', 100, 'g', 128, 21.8, 0.2, 4.5, 0, 0, 80, '{B3,B6,B12}'), -- 23093: Beef, chuck for stew, separable lean and fat, all grades, raw, 100 g
  (true, 'Bitter gourd (ampalaya), raw', 'Vegetable', '1 cup, pieces', 93, 'g', 16, 0.9, 3.4, 0.2, 2.6, null, 5, '{C}'), -- 11024: Balsam-pear (bitter gourd), pods, raw, 93 g
  (true, 'Bok choy (pechay), raw', 'Vegetable', '1 cup, shredded', 70, 'g', 9, 1.1, 1.5, 0.1, 0.7, 0.8, 46, '{C,K}'), -- 11116: Cabbage, chinese (pak-choi), raw, 70 g
  (true, 'Bottle gourd (upo), raw', 'Vegetable', '½ cup, pieces', 58, 'g', 8, 0.4, 2, 0, 0.3, null, 1, '{}'), -- 11218: Gourd, white-flowered (calabash), raw, 58 g
  (true, 'Brown sugar', 'Other', '1 tsp', 4.6, 'g', 17, 0, 4.5, 0, 0, 4.5, 1, '{}'), -- 19334: Sugars, brown, 4.6 g
  (true, 'Chayote (sayote), raw', 'Vegetable', '1 cup, pieces', 132, 'g', 25, 1.1, 6, 0.2, 2.2, 2.2, 3, '{B9}'), -- 11149: Chayote, fruit, raw, 132 g
  (true, 'Chicken breast, raw, no skin', 'Meat', '100 g', 100, 'g', 120, 22.5, 0, 2.6, 0, 0, 45, '{B3,B5,B6}'), -- 5062: Chicken, broiler or fryers, breast, skinless, boneless, meat only, raw, 100 g
  (true, 'Chicken drumstick, raw, with skin', 'Meat', '100 g', 100, 'g', 161, 18.1, 0.1, 9.2, 0, 0, 106, '{B3,B5,B6,B12}'), -- 5066: Chicken, broilers or fryers, drumstick, meat and skin, raw, 100 g
  (true, 'Chicken liver, raw', 'Meat', '100 g', 100, 'g', 119, 16.9, 0.7, 4.8, 0, 0, 71, '{A,B1,B2,B3,B5,B6,B9,B12}'), -- 5027: Chicken, liver, all classes, raw, 100 g
  (true, 'Chicken thigh, raw, with skin', 'Meat', '100 g', 100, 'g', 221, 16.5, 0.3, 16.6, 0, 0, 81, '{B3,B6,B12}'), -- 5091: Chicken, broilers or fryers, thigh, meat and skin, raw, 100 g
  (true, 'Coconut milk (gata), canned', 'Other', '1 cup', 226, 'g', 445, 4.6, 6.4, 48.1, null, null, 29, '{}'), -- 12118: Nuts, coconut milk, canned (liquid expressed from grated meat and water), 226 g
  (true, 'Cornstarch', 'Other', '1 cup', 128, 'g', 488, 0.3, 116.9, 0.1, 1.2, 0, 12, '{}'), -- 20027: Cornstarch, 128 g
  (true, 'Egg, raw', 'Egg', '1 large', 50, 'g', 72, 6.3, 0.4, 4.8, 0, 0.2, 71, '{}'), -- 1123: Egg, whole, raw, fresh, 50 g
  (true, 'Eggplant (talong), raw', 'Vegetable', '1 cup, cubes', 82, 'g', 21, 0.8, 4.8, 0.1, 2.5, 2.9, 2, '{}'), -- 11209: Eggplant, raw, 82 g
  (true, 'Fish sauce (patis)', 'Sauce', '1 tbsp', 18, 'g', 6, 0.9, 0.7, 0, 0, 0.7, 1413, '{}'), -- 6179: Sauce, fish, ready-to-serve, 18 g
  (true, 'Flour, all-purpose', 'Grain', '1 cup', 125, 'g', 455, 12.9, 95.4, 1.2, 3.4, 0.3, 3, '{B1,B2,B3,B9}'), -- 20081: Wheat flour, white, all-purpose, enriched, bleached, 125 g
  (true, 'Ginger (luya), raw', 'Vegetable', '5 slices', 11, 'g', 9, 0.2, 2, 0.1, 0.2, 0.2, 1, '{}'), -- 11216: Ginger root, raw, 11 g
  (true, 'Ground beef, raw, 80% lean', 'Meat', '100 g', 100, 'g', 254, 17.2, 0, 20, 0, 0, 66, '{B3,B12}'), -- 23572: Beef, ground, 80% lean meat / 20% fat, raw, 100 g
  (true, 'Ground pork, raw', 'Meat', '100 g', 100, 'g', 263, 16.9, 0, 21.2, 0, null, 56, '{B1,B3,B6,B12}'), -- 10219: Pork, fresh, ground, raw, 100 g
  (true, 'Milkfish (bangus), raw', 'Seafood', '100 g', 100, 'g', 148, 20.5, 0, 6.7, 0, null, 72, '{B3,B6,B12}'), -- 15053: Fish, milkfish, raw, 100 g
  (true, 'Moringa leaves (malunggay), raw', 'Vegetable', '1 cup, chopped', 21, 'g', 13, 2, 1.7, 0.3, 0.4, null, 2, '{}'), -- 11222: Drumstick leaves, raw, 21 g
  (true, 'Mung beans (munggo), dry', 'Legumes', '1 cup', 207, 'g', 718, 49.5, 129.6, 2.4, 33.7, 13.7, 31, '{B1,B2,B3,B5,B6,B9}'), -- 16080: Mung beans, mature seeds, raw, 207 g
  (true, 'Okra, raw', 'Vegetable', '8 pods', 95, 'g', 31, 1.8, 7.1, 0.2, 3, 1.4, 7, '{C,K}'), -- 11278: Okra, raw, 95 g
  (true, 'Oyster sauce', 'Sauce', '1 tbsp', 18, 'g', 9, 0.2, 2, 0, 0.1, 0, 491, '{}'), -- 6176: Sauce, oyster, ready-to-serve, 18 g
  (true, 'Pasta, dry', 'Pasta', '1 cup, elbows', 122, 'g', 453, 15.9, 91.1, 1.8, 3.9, 3.3, 7, '{B1,B2,B3,B9}'), -- 20120: Pasta, dry, enriched, 122 g
  (true, 'Pork belly (liempo), raw', 'Meat', '100 g', 100, 'g', 518, 9.3, 0, 53, 0, 0, 32, '{B1,B3,B12}'), -- 10005: Pork, fresh, belly, raw, 100 g
  (true, 'Pork liver, raw', 'Meat', '100 g', 100, 'g', 134, 21.4, 2.5, 3.7, 0, null, 87, '{A,B1,B2,B3,B5,B6,B9,B12,C}'), -- 10110: Pork, fresh, variety meats and by-products, liver, raw, 100 g
  (true, 'Pork shoulder (kasim), raw', 'Meat', '100 g', 100, 'g', 236, 17.2, 0, 18, 0, 0, 65, '{B1,B2,B3,B6,B12}'), -- 10070: Pork, fresh, shoulder, whole, separable lean and fat, raw, 100 g
  (true, 'Pork spareribs, raw, no bones', 'Meat', '100 g', 100, 'g', 277, 15.5, 0, 23.4, 0, 0, 81, '{B1,B3,B6}'), -- 10088: Pork, fresh, spareribs, separable lean and fat, raw, 100 g
  (true, 'Potato, raw, with skin', 'Vegetable', '1 medium', 213, 'g', 164, 4.4, 37.3, 0.2, 4.5, 1.7, 13, '{B6,C}'), -- 11352: Potatoes, flesh and skin, raw, 213 g
  (true, 'Rice noodles, dry', 'Noodles', '2 oz', 57, 'g', 207, 3.4, 45.7, 0.3, 0.9, 0.1, 104, '{}'), -- 20133: Rice noodles, dry, 57 g
  (true, 'Salt', 'Other', '1 tsp', 6, 'g', 0, 0, 0, 0, 0, 0, 2328, '{}'), -- 2047: Salt, table, 6 g
  (true, 'Shrimp, raw', 'Seafood', '100 g', 100, 'g', 85, 20.1, 0, 0.5, null, null, 119, '{}'), -- 15270: Crustaceans, shrimp, raw, 100 g
  (true, 'Skipjack tuna, raw', 'Seafood', '100 g', 100, 'g', 103, 22, 0, 1, 0, null, 37, '{B3,B6,B12}'), -- 15123: Fish, tuna, fresh, skipjack, raw, 100 g
  (true, 'Squash (kalabasa), raw', 'Vegetable', '1 cup, cubes', 116, 'g', 39, 1.1, 10, 0.2, 1.7, 2.6, 5, '{}'), -- 11643: Squash, winter, all varieties, raw, 116 g
  (true, 'Squid, raw', 'Seafood', '100 g', 100, 'g', 92, 15.6, 3.1, 1.4, 0, 0, 44, '{B2,B12}'), -- 15175: Mollusks, squid, mixed species, raw, 100 g
  (true, 'Tamarind (sampalok), raw', 'Fruit', '1 cup, pulp', 120, 'g', 287, 3.4, 75, 0.7, 6.1, 46.6, 34, '{B1}'), -- 9322: Tamarinds, raw, 120 g
  (true, 'Tilapia, raw', 'Seafood', '100 g', 100, 'g', 96, 20.1, 0, 1.7, 0, 0, 52, '{B3,B12}'), -- 15261: Fish, tilapia, raw, 100 g
  (true, 'Tomato sauce, canned', 'Sauce', '1 cup', 245, 'g', 59, 2.9, 13, 0.7, 3.7, 8.7, 1161, '{E}'), -- 11549: Tomato products, canned, sauce, 245 g
  (true, 'Vegetable oil (soybean)', 'Other', '1 tbsp', 13.6, 'g', 120, 0, 0, 13.6, 0, 0, 0, '{K}'), -- 4044: Oil, soybean, salad or cooking, 13.6 g
  (true, 'Water spinach (kangkong), raw', 'Vegetable', '1 cup, chopped', 56, 'g', 11, 1.5, 1.8, 0.1, 1.2, null, 63, '{C}'), -- 11503: Water convolvulus,raw, 56 g
  (true, 'White radish (labanos), raw', 'Vegetable', '1 cup, slices', 116, 'g', 21, 0.7, 4.8, 0.1, 1.9, 2.9, 24, '{C}'), -- 11430: Radishes, oriental, raw, 116 g
  (true, 'White rice, uncooked', 'Rice', '1 cup', 195, 'g', 702, 12.9, 154.6, 1.1, null, null, 2, '{B5}'), -- 20450: Rice, white, medium-grain, raw, unenriched, 195 g
  (true, 'White vinegar', 'Sauce', '1 tbsp', 14.9, 'g', 3, 0, 0, 0, 0, 0, 0, '{}'), -- 2053: Vinegar, distilled, 14.9 g
  (true, 'Yardlong beans (sitaw), raw', 'Vegetable', '1 cup, slices', 91, 'g', 43, 2.5, 7.6, 0.4, null, null, 4, '{}') -- 11199: Yardlong bean, raw, 91 g
on conflict do nothing; -- someone may have added a food with the same name already
