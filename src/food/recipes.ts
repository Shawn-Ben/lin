import { knownAs, type BankFood } from '../lib/foodBank.ts'
import { newId } from '../lib/id.ts'
import { show } from '../lib/number.ts'
import type { Dish, Food } from '../lib/store.ts'
import { NOTHING } from '../engine/food.ts'
import { fromBank } from './log.ts'

// `any`: the first one is the usual choice, the others work too. The amount is for the whole recipe, in the unit the Food Bank uses.
export type Need = { any: string[]; amount: number }
export type Recipe = { name: string; serves: number; minutes: number; needs: Need[]; steps: string[]; ai?: boolean }

export const MOST_AT_HOME = 59 // the server takes 60, and salt is added to them
const ALWAYS = 'Salt' // like water and pepper, so it's never missing

// What you can tick quickly. The names are the ones in the Food Bank.
export const KITCHEN: { name: string; foods: string[] }[] = [
  { name: 'Meat', foods: ['Chicken breast, raw, no skin', 'Chicken thigh, raw, with skin', 'Chicken drumstick, raw, with skin', 'Pork belly (liempo), raw', 'Pork shoulder (kasim), raw', 'Pork spareribs, raw, no bones', 'Ground pork, raw', 'Beef for stew, raw', 'Ground beef, raw, 80% lean'] },
  { name: 'Fish, eggs and tofu', foods: ['Egg, raw', 'Milkfish (bangus), raw', 'Tilapia, raw', 'Shrimp, raw', 'Squid, raw', 'Tuna, canned in water, drained', 'Sardines, canned in oil, drained', 'Tofu, firm'] },
  { name: 'Vegetables and fruit', foods: ['Garlic, raw', 'Onion, raw', 'Ginger (luya), raw', 'Tomato, raw', 'Carrot, raw', 'Potato, raw, with skin', 'Cabbage, raw', 'Water spinach (kangkong), raw', 'Bok choy (pechay), raw', 'Eggplant (talong), raw', 'Yardlong beans (sitaw), raw', 'Squash (kalabasa), raw', 'Okra, raw', 'Bitter gourd (ampalaya), raw', 'Chayote (sayote), raw', 'Bottle gourd (upo), raw', 'White radish (labanos), raw', 'Moringa leaves (malunggay), raw', 'Spinach, raw', 'Red bell pepper, raw', 'Romaine lettuce', 'Tamarind (sampalok), raw', 'Banana', 'Mango'] },
  { name: 'Rice, noodles and beans', foods: ['White rice, uncooked', 'White rice, cooked', 'Rice noodles, dry', 'Pasta, dry', 'White bread', 'Flour tortilla', 'Flour, all-purpose', 'Mung beans (munggo), dry', 'Chickpeas, boiled', 'Lentils, boiled'] },
  { name: 'Milk, cheese and nuts', foods: ['Milk, whole', 'Greek yogurt, plain, nonfat', 'Cheddar cheese', 'Butter, salted', 'Almonds'] },
  { name: 'Sauces and basics', foods: ['Vegetable oil (soybean)', 'Olive oil', 'Soy sauce', 'White vinegar', 'Fish sauce (patis)', 'Oyster sauce', 'Tomato sauce, canned', 'Coconut milk (gata), canned', 'Mayonnaise', 'Sugar, white', 'Honey', 'Cornstarch'] },
]
// Without the part that says it's raw, and with the cooked ones told apart
export const shortName = (name: string) => (name === 'White rice, cooked' ? 'Cooked rice' : name.split(',')[0].replace(' (soybean)', ''))

const OIL = ['Vegetable oil (soybean)', 'Olive oil', 'Coconut oil']
const LEAN = ['Chicken breast, raw, no skin', 'Chicken thigh, raw, with skin', 'Chicken drumstick, raw, with skin']
const DARK = ['Chicken thigh, raw, with skin', 'Chicken drumstick, raw, with skin', 'Chicken breast, raw, no skin']
const PORK = ['Pork shoulder (kasim), raw', 'Pork belly (liempo), raw', 'Pork spareribs, raw, no bones']
const n = (any: string | string[], amount: number): Need => ({ any: typeof any === 'string' ? [any] : any, amount })
const garlic = (g: number) => n('Garlic, raw', g)
const onion = (g = 110) => n('Onion, raw', g)
const tomato = (g = 123) => n('Tomato, raw', g)
const oil = (g = 13.6) => n(OIL, g)
const soy = (g: number) => n('Soy sauce', g)
const patis = (g: number) => n('Fish sauce (patis)', g)
const salt = (g: number) => n('Salt', g)

// Written for Lin. All weights are without bones, peel and shells.
export const RECIPES: Recipe[] = [
  { name: 'Chicken adobo', serves: 4, minutes: 50, needs: [n(DARK, 800), soy(80), n('White vinegar', 75), garlic(24), oil()], steps: ['Brown the chicken in the oil on medium heat, about 4 minutes a side.', 'Add the crushed garlic and stir for 1 minute.', 'Add soy sauce, vinegar, 1 cup of water, pepper and a bay leaf if you have one. Don’t stir until it boils.', 'Cover and simmer for 30 minutes, until the juices run clear.', 'Take the lid off and let the sauce get thick.'] },
  { name: 'Pork adobo', serves: 4, minutes: 80, needs: [n(PORK, 700), soy(80), n('White vinegar', 75), garlic(24)], steps: ['Put the pork, soy sauce, garlic, pepper and 2 cups of water in a pot.', 'Bring it to a boil, add the vinegar and let it boil for 5 minutes without stirring.', 'Cover and simmer for about 1 hour, until a fork goes in easily.', 'Take the lid off and cook until the sauce is thick and the pork browns in its own fat.'] },
  { name: 'Pork sinigang', serves: 5, minutes: 80, needs: [n(['Pork spareribs, raw, no bones', 'Pork shoulder (kasim), raw', 'Pork belly (liempo), raw'], 600), n('Tamarind (sampalok), raw', 60), tomato(246), onion(), n('White radish (labanos), raw', 232), n('Yardlong beans (sitaw), raw', 91), n(['Water spinach (kangkong), raw', 'Spinach, raw', 'Bok choy (pechay), raw'], 168), patis(36)], steps: ['Boil the pork with the onion and tomato in 8 cups of water. Skim off the foam.', 'Simmer for about 1 hour, until the pork is soft.', 'Boil the tamarind in a little water, mash it, and strain the sour juice into the pot.', 'Add the radish and cook for 5 minutes, then the beans for 3 minutes.', 'Season with fish sauce, add the leaves and turn off the heat.'] },
  { name: 'Bangus sinigang', serves: 4, minutes: 30, needs: [n(['Milkfish (bangus), raw', 'Tilapia, raw', 'Shrimp, raw'], 600), n('Tamarind (sampalok), raw', 60), tomato(246), onion(), n(['Eggplant (talong), raw', 'Okra, raw', 'White radish (labanos), raw'], 164), n(['Water spinach (kangkong), raw', 'Bok choy (pechay), raw'], 112), patis(36)], steps: ['Boil the onion and tomato in 6 cups of water for 5 minutes.', 'Boil the tamarind in a little water, mash it, and strain the sour juice into the pot.', 'Add the vegetables, except the leaves, and cook for 5 minutes.', 'Add the fish and simmer for 8 to 10 minutes, until it flakes easily.', 'Season with fish sauce, add the leaves and turn off the heat.'] },
  { name: 'Tinolang manok', serves: 4, minutes: 45, needs: [n(DARK, 700), n('Ginger (luya), raw', 33), onion(), garlic(12), n(['Chayote (sayote), raw', 'Bottle gourd (upo), raw'], 264), n(['Moringa leaves (malunggay), raw', 'Spinach, raw', 'Bok choy (pechay), raw'], 42), patis(36), oil()], steps: ['Cook the ginger, onion and garlic in the oil until they smell good.', 'Add the chicken and fish sauce, and stir until the outside is no longer pink.', 'Add 6 cups of water and simmer for 25 minutes, until the juices run clear.', 'Add the sayote and cook for 5 to 7 minutes, until soft.', 'Stir in the leaves and turn off the heat.'] },
  { name: 'Ginisang munggo', serves: 5, minutes: 60, needs: [n('Mung beans (munggo), dry', 207), n(['Ground pork, raw', 'Shrimp, raw', 'Pork belly (liempo), raw', 'Tofu, firm'], 150), tomato(), onion(), garlic(12), n(['Moringa leaves (malunggay), raw', 'Spinach, raw', 'Bitter gourd (ampalaya), raw'], 42), patis(18), oil()], steps: ['Boil the beans in 6 cups of water for about 40 minutes, until they burst.', 'In a pan, cook garlic, onion and tomato in the oil until soft.', 'Add the pork and cook until no pink is left.', 'Stir it into the beans, season with fish sauce and simmer for 5 minutes.', 'Add the leaves and turn off the heat.'] },
  { name: 'Ampalaya with egg', serves: 3, minutes: 20, needs: [n('Bitter gourd (ampalaya), raw', 279), n('Egg, raw', 150), tomato(), onion(55), garlic(9), salt(3), oil()], steps: ['Slice the ampalaya thin. For less bitterness, rub it with a little salt and rinse it.', 'Cook garlic, onion and tomato in the oil until soft.', 'Add the ampalaya and stir for 4 to 5 minutes.', 'Pour in the beaten eggs and stir until they are fully set.'] },
  { name: 'Tortang talong', serves: 2, minutes: 25, needs: [n('Eggplant (talong), raw', 328), n('Egg, raw', 100), salt(2), oil(27)], steps: ['Grill the whole eggplants over a flame, turning them, until the skin is black and the inside is soft.', 'Let them cool, peel them and press them flat with a fork.', 'Dip them in the beaten, salted eggs.', 'Fry in the oil on medium heat, about 3 minutes a side, until the egg is set and golden.'] },
  { name: 'Adobong kangkong', serves: 3, minutes: 12, needs: [n('Water spinach (kangkong), raw', 336), soy(48), n('White vinegar', 30), garlic(15), oil()], steps: ['Fry the garlic in the oil until golden. Keep some for on top.', 'Add the stems and stir for 1 minute.', 'Add soy sauce and vinegar, and let it boil for 1 minute.', 'Add the leaves and stir until they are just soft.'] },
  { name: 'Pinakbet', serves: 4, minutes: 35, needs: [n(['Pork belly (liempo), raw', 'Pork shoulder (kasim), raw', 'Shrimp, raw'], 150), n('Squash (kalabasa), raw', 232), n('Eggplant (talong), raw', 164), n('Yardlong beans (sitaw), raw', 91), n('Okra, raw', 95), n('Bitter gourd (ampalaya), raw', 93), tomato(), onion(55), garlic(9), patis(36)], steps: ['Fry the pork in its own fat until brown and cooked through.', 'Add garlic, onion and tomato, and cook until soft.', 'Add the fish sauce, squash and half a cup of water. Cover for 5 minutes.', 'Add the other vegetables, cover, and cook for about 8 minutes. Shake the pan instead of stirring, so they stay whole.'] },
  { name: 'Squash and sitaw in coconut milk', serves: 4, minutes: 25, needs: [n('Squash (kalabasa), raw', 464), n('Yardlong beans (sitaw), raw', 182), n('Coconut milk (gata), canned', 226), n(['Shrimp, raw', 'Ground pork, raw', 'Tofu, firm'], 200), onion(55), garlic(9), patis(18), oil()], steps: ['Cook garlic and onion in the oil until soft.', 'Add the shrimp or pork and cook until no longer see-through or pink.', 'Add the squash, coconut milk and half a cup of water. Simmer for 8 minutes.', 'Add the beans and fish sauce, and simmer for 5 minutes, until the squash is soft.'] },
  { name: 'Giniling with potatoes', serves: 4, minutes: 35, needs: [n(['Ground pork, raw', 'Ground beef, raw, 80% lean'], 500), n('Potato, raw, with skin', 320), n('Carrot, raw', 122), n('Tomato sauce, canned', 245), onion(), garlic(12), soy(32), oil()], steps: ['Cook garlic and onion in the oil until soft.', 'Add the meat and break it up until no pink is left.', 'Add soy sauce, tomato sauce and half a cup of water.', 'Add the potatoes and carrots in small cubes. Cover and simmer for 15 minutes, until soft.'] },
  { name: 'Garlic rice with egg', serves: 2, minutes: 12, needs: [n('White rice, cooked', 395), garlic(24), n('Egg, raw', 100), oil(27.2), salt(2)], steps: ['Fry the garlic in half of the oil on low heat until golden.', 'Add cold rice and salt. Break up the lumps and stir for 4 minutes on high heat.', 'Fry the eggs in the rest of the oil until the whites are set, and put them on top.'] },
  { name: 'Arroz caldo', serves: 4, minutes: 50, needs: [n('White rice, uncooked', 195), n(DARK, 400), n('Ginger (luya), raw', 33), garlic(15), onion(), patis(36), n('Egg, raw', 200), oil()], steps: ['Boil the eggs for 10 minutes and set them aside.', 'Cook ginger, garlic and onion in the oil until they smell good.', 'Add the chicken and fish sauce, and stir until the outside is no longer pink.', 'Stir in the rice, add 8 cups of water and simmer for 35 minutes. Stir often, so it doesn’t stick.', 'Check that the chicken is cooked through, and serve it with half an egg on top.'] },
  { name: 'Pancit bihon', serves: 5, minutes: 35, needs: [n('Rice noodles, dry', 228), n([...LEAN, ...PORK], 250), n('Cabbage, raw', 178), n('Carrot, raw', 122), n('Yardlong beans (sitaw), raw', 91), soy(64), n('Oyster sauce', 18), onion(55), garlic(12), oil(27.2)], steps: ['Soak the noodles in water for 10 minutes and drain them.', 'Cook garlic and onion in the oil, add thin strips of meat and cook them through.', 'Add carrot and beans for 3 minutes, then the cabbage for 1 minute. Take everything out.', 'Boil 2 cups of water with the soy and oyster sauce in the same pan. Add the noodles and stir until the water is gone.', 'Mix the vegetables and meat back in.'] },
  { name: 'Bistek', serves: 3, minutes: 45, needs: [n('Beef for stew, raw', 500), onion(220), soy(80), n('White vinegar', 30), garlic(9), oil(27.2)], steps: ['Slice the beef very thin and leave it in the soy sauce, vinegar and pepper for 20 minutes. Calamansi or lemon is even better than vinegar.', 'Fry the onion rings in the oil for 2 minutes and take them out.', 'Brown the beef on high heat, in small batches.', 'Add the marinade, garlic and 1 cup of water. Boil it, then simmer until the beef is soft.', 'Put the onions on top.'] },
  { name: 'Nilagang baka', serves: 4, minutes: 110, needs: [n('Beef for stew, raw', 600), n('Potato, raw, with skin', 426), n('Cabbage, raw', 267), n(['Bok choy (pechay), raw', 'Yardlong beans (sitaw), raw'], 140), onion(), patis(18)], steps: ['Boil the beef in 8 cups of water and skim off the foam.', 'Add the onion and peppercorns. Simmer for about 90 minutes, until the beef is soft.', 'Add the potatoes and cook for 12 minutes.', 'Add the cabbage and pechay for 3 minutes, and season with fish sauce.'] },
  { name: 'Beef and tomato stew', serves: 4, minutes: 110, needs: [n('Beef for stew, raw', 600), n('Potato, raw, with skin', 320), n('Carrot, raw', 183), n('Tomato sauce, canned', 245), soy(48), onion(), garlic(12), oil()], steps: ['Brown the beef in the oil on high heat.', 'Add garlic and onion, and cook until soft.', 'Add soy sauce, tomato sauce and 3 cups of water. Cover and simmer for about 80 minutes, until the beef is soft.', 'Add potatoes and carrots, and simmer for 15 minutes.'] },
  { name: 'Paksiw na bangus', serves: 3, minutes: 25, needs: [n(['Milkfish (bangus), raw', 'Tilapia, raw'], 500), n('White vinegar', 119), n('Ginger (luya), raw', 22), garlic(15), n('Eggplant (talong), raw', 164), n('Bitter gourd (ampalaya), raw', 93), patis(18)], steps: ['Put the fish in a pot with vinegar, ginger, garlic, pepper, fish sauce and 1 cup of water.', 'Bring it to a boil without stirring.', 'Lay the vegetables on top, cover, and simmer for 12 to 15 minutes, until the fish flakes easily.'] },
  { name: 'Fried tilapia with tomato salad', serves: 2, minutes: 20, needs: [n(['Tilapia, raw', 'Milkfish (bangus), raw'], 350), tomato(246), onion(55), oil(27.2), salt(3)], steps: ['Dry the fish well and rub it with most of the salt.', 'Fry it in hot oil, about 5 minutes a side, until golden and flaky all the way through.', 'Mix chopped tomato and onion with the rest of the salt, and serve it on the side.'] },
  { name: 'Adobong pusit', serves: 3, minutes: 20, needs: [n('Squid, raw', 500), soy(48), n('White vinegar', 45), garlic(15), onion(), tomato(), oil()], steps: ['Boil the squid with soy sauce and vinegar for 2 to 3 minutes, until it turns white. Take it out and keep the sauce.', 'Cook garlic, onion and tomato in the oil until soft.', 'Add the sauce and let it get thick.', 'Put the squid back for 1 minute. Cooked longer, it gets tough.'] },
  { name: 'Garlic shrimp', serves: 2, minutes: 12, needs: [n('Shrimp, raw', 350), garlic(24), n(['Butter, salted', ...OIL], 28.4), salt(2)], steps: ['Melt the butter on low heat and cook the garlic until it smells good.', 'Turn the heat up, add the shrimp and salt, and cook for 2 minutes a side, until pink all the way through.'] },
  { name: 'Tuna tomato pasta', serves: 3, minutes: 25, needs: [n('Pasta, dry', 240), n(['Tuna, canned in water, drained', 'Sardines, canned in oil, drained'], 165), n('Tomato sauce, canned', 245), garlic(12), onion(55), oil(27.2), salt(3)], steps: ['Cook the pasta in salted water as long as the package says. Keep half a cup of the water.', 'Cook garlic and onion in the oil until soft.', 'Add the tomato sauce and simmer for 5 minutes, then stir in the tuna.', 'Mix in the pasta, with some of the water if it is too thick.'] },
  { name: 'Spaghetti with meat sauce', serves: 4, minutes: 40, needs: [n('Pasta, dry', 320), n(['Ground beef, raw, 80% lean', 'Ground pork, raw'], 400), n('Tomato sauce, canned', 490), onion(), garlic(12), oil(), n('Sugar, white', 8.4), salt(3)], steps: ['Cook garlic and onion in the oil until soft.', 'Add the meat and break it up until no pink is left.', 'Add tomato sauce, sugar and salt, and simmer for 20 minutes.', 'Cook the pasta as long as the package says and pour the sauce on top.'] },
  { name: 'Vegetable egg fried rice', serves: 2, minutes: 15, needs: [n(['White rice, cooked', 'Brown rice, cooked'], 400), n('Egg, raw', 100), n('Carrot, raw', 61), n('Cabbage, raw', 89), soy(32), garlic(9), oil(27.2)], steps: ['Scramble the eggs in a little oil until set, and take them out.', 'Cook garlic, carrot and cabbage in the rest of the oil for 3 minutes.', 'Add cold rice and stir on high heat for 4 minutes.', 'Add the soy sauce and the eggs.'] },
  { name: 'Chicken and vegetable stir-fry', serves: 3, minutes: 20, needs: [n(LEAN, 450), n('Red bell pepper, raw', 119), n('Carrot, raw', 122), n(['Bok choy (pechay), raw', 'Cabbage, raw'], 140), soy(32), n('Oyster sauce', 36), n('Cornstarch', 8), garlic(9), oil(27.2)], steps: ['Mix thin strips of chicken with the soy sauce and cornstarch.', 'Cook them in the oil on high heat for 5 to 6 minutes, until white all the way through. Take them out.', 'Cook garlic, carrot and bell pepper for 3 minutes, then the leaves for 1 minute.', 'Put the chicken back with the oyster sauce and a little water.'] },
  { name: 'Tofu and pechay stir-fry', serves: 2, minutes: 20, needs: [n('Tofu, firm', 378), n(['Bok choy (pechay), raw', 'Cabbage, raw', 'Water spinach (kangkong), raw'], 210), n('Carrot, raw', 61), soy(32), n('Oyster sauce', 18), garlic(9), oil(27.2)], steps: ['Dry the tofu, cut it in cubes and fry it in the oil until golden on all sides.', 'Push it aside and cook the garlic and carrot for 2 minutes.', 'Add the leaves, soy and oyster sauce, and stir for 2 minutes.'] },
  { name: 'Roast chicken and potatoes', serves: 3, minutes: 60, needs: [n(DARK, 600), n('Potato, raw, with skin', 426), n('Carrot, raw', 183), garlic(12), oil(27.2), salt(5)], steps: ['Heat the oven to 200 °C.', 'Mix everything in a tray with the oil, salt and pepper. Put the chicken on top, skin up.', 'Roast for 40 to 45 minutes, until the potatoes are brown and the chicken’s juices run clear.'] },
  { name: 'Spinach cheese omelette', serves: 1, minutes: 10, needs: [n('Egg, raw', 150), n('Spinach, raw', 60), n(['Cheddar cheese', 'Mozzarella, whole milk'], 28), n(['Butter, salted', ...OIL], 7), salt(1)], steps: ['Melt the butter and cook the spinach for 1 minute, until soft.', 'Pour in the beaten, salted eggs and pull the edges in as they set.', 'Add the cheese, fold it, and cook until the inside is set too.'] },
  { name: 'Banana pancakes', serves: 2, minutes: 20, needs: [n('Banana', 236), n('Egg, raw', 100), n('Flour, all-purpose', 63), n(['Milk, whole', 'Milk, skim', 'Soy milk, unsweetened'], 120), n(['Butter, salted', ...OIL], 14)], steps: ['Mash the bananas and mix in the eggs, milk and flour.', 'Melt a little butter on medium heat and pour in small pancakes.', 'Turn them when bubbles show, after about 2 minutes, and cook the other side until the middle is firm.'] },
  { name: 'Chickpea spinach stew', serves: 3, minutes: 25, needs: [n(['Chickpeas, boiled', 'Lentils, boiled'], 492), n('Tomato sauce, canned', 245), n('Spinach, raw', 90), onion(), garlic(12), oil(27.2), salt(3)], steps: ['Cook garlic and onion in the oil until soft.', 'Add the tomato sauce, chickpeas, salt and half a cup of water. Simmer for 12 minutes.', 'Stir in the spinach until it is soft.'] },
  { name: 'Lentil soup', serves: 3, minutes: 30, needs: [n('Lentils, boiled', 594), n('Carrot, raw', 122), tomato(246), onion(), garlic(9), oil(), salt(5)], steps: ['Cook onion, carrot and garlic in the oil for 6 minutes.', 'Add the tomatoes and cook until they fall apart.', 'Add the lentils, salt and 4 cups of water. Simmer for 15 minutes.', 'Mash some of the lentils to make it thicker.'] },
  { name: 'Chicken wraps', serves: 2, minutes: 20, needs: [n('Flour tortilla', 98), n(LEAN, 300), n(['Romaine lettuce', 'Cabbage, raw'], 47), tomato(), n(['Greek yogurt, plain, nonfat', 'Mayonnaise'], 60), oil(6.8), salt(2)], steps: ['Season the chicken and fry it in the oil, 5 to 7 minutes a side, until the juices run clear.', 'Let it rest for a few minutes and slice it.', 'Warm the tortillas, spread the yogurt on them and roll everything up.'] },
  { name: 'Tuna sandwich', serves: 1, minutes: 5, needs: [n(['Whole wheat bread', 'White bread'], 60), n('Tuna, canned in water, drained', 82.5), n('Mayonnaise', 13.8), n(['Romaine lettuce', 'Cucumber, with peel', 'Tomato, raw'], 24)], steps: ['Mix the drained tuna with the mayonnaise and pepper.', 'Put it between the bread with the lettuce.'] },
  { name: 'Yogurt with fruit and nuts', serves: 1, minutes: 3, needs: [n(['Greek yogurt, plain, nonfat', 'Yogurt, plain, whole milk'], 170), n(['Banana', 'Mango', 'Strawberries', 'Blueberries', 'Apple, with skin', 'Papaya'], 118), n(['Almonds', 'Walnuts', 'Cashews, dry-roasted, salted', 'Peanuts, dry-roasted, salted'], 15), n('Honey', 10.5)], steps: ['Cut the fruit into the yogurt.', 'Put the nuts and honey on top.'] },
  { name: 'Sayote with pork', serves: 3, minutes: 25, needs: [n('Chayote (sayote), raw', 396), n(['Ground pork, raw', 'Shrimp, raw', 'Tofu, firm'], 200), tomato(), onion(55), garlic(9), patis(18), oil()], steps: ['Cook garlic, onion and tomato in the oil until soft.', 'Add the pork and cook until no pink is left.', 'Add the sayote, fish sauce and half a cup of water. Cover and cook for 8 to 10 minutes, until soft.'] },
  { name: 'Upo with shrimp', serves: 3, minutes: 20, needs: [n('Bottle gourd (upo), raw', 464), n(['Shrimp, raw', 'Ground pork, raw', 'Tofu, firm'], 200), tomato(), onion(55), garlic(9), patis(18), oil()], steps: ['Cook garlic, onion and tomato in the oil until soft.', 'Add the shrimp and cook until pink. Take them out.', 'Add the upo, fish sauce and a little water. Cover and cook for 6 to 8 minutes, until see-through.', 'Put the shrimp back in.'] },
]

export type Cooked = { recipe: Recipe; parts: Food[]; missing: string[]; dish: Dish }

// Picks what you have for each ingredient and adds up the numbers from the Food Bank. null when the Food Bank doesn't know one of them.
export function cook(recipe: Recipe, foods: Map<string, BankFood>, home: Set<string>, serves = recipe.serves): Cooked | null {
  const parts: Food[] = []
  const missing: string[] = []
  for (const [i, need] of recipe.needs.entries()) {
    const { any } = need
    const amount = (need.amount * serves) / recipe.serves
    const known = recipe.ai ? any : any.filter((name) => foods.has(name))
    if (!known.length) return null
    const name = known.find((x) => home.has(x)) ?? known[0]
    if (!home.has(name) && name !== ALWAYS) missing.push(name)
    const food = foods.get(name)
    const part: Food = food?.amount ? { ...fromBank(food, amount / food.amount), name } : { id: '', name, amount, unit: 'g', nutrition: NOTHING, source: 'typed' }
    parts.push({ ...part, id: `${recipe.name}-${i}`, amount })
  }
  return { recipe, parts, missing, dish: { id: '', name: recipe.name, servings: serves, cooked: null, parts, steps: recipe.steps } }
}

// The ones you can make right now come first, then the ones that need the least shopping
export function whatToCook(recipes: Recipe[], foods: BankFood[], home: string[]): Cooked[] {
  const byName = new Map(foods.map((f) => [knownAs(f), f]))
  const have = new Set(home)
  const share = (c: Cooked) => c.missing.length / c.parts.length
  return recipes
    .flatMap((r) => cook(r, byName, have) ?? [])
    .filter((c) => c.parts.some((p) => have.has(p.name) && p.name !== ALWAYS))
    .sort((a, b) => Number(a.missing.length > 0) - Number(b.missing.length > 0) || a.missing.length - b.missing.length || share(a) - share(b) || (a.recipe.name < b.recipe.name ? -1 : 1))
}

export const asDish = (c: Cooked): Dish => ({ ...c.dish, id: newId(), parts: c.parts.map((p) => ({ ...p, id: newId() })) })

// "5 tbsp (80 g)". Only when the spoon or cup amount is close to a round number.
const HALVES: Record<string, number> = { '½': 0.5, '⅓': 1 / 3, '¼': 0.25 }
export function inKitchen(food: BankFood | undefined, amount: number, unit: string): string {
  const exact = `${show(amount, amount < 10 ? 1 : 0)} ${unit}`
  const [, count, what] = /^(\d+|[½⅓¼]) (?!g\b|oz\b)(.+)$/.exec(food?.serving ?? '') ?? []
  if (!food?.amount || !what) return exact
  const n = ((HALVES[count] ?? Number(count)) * amount) / food.amount
  const near = n >= 3 ? Math.round(n) : Math.round(n * 2) / 2
  if (!near || Math.abs(near - n) / n > 0.12) return exact
  const whole = Math.floor(near)
  const words = near > 1 ? what.replace(/^(clove|cup|slice|tortilla|container|can|fruit)\b/, '$1s') : what
  return `${whole || ''}${near % 1 ? '½' : ''} ${words} (${exact})`
}


// The answer comes from an AI, so nothing in it is trusted until it has been checked here. `sent` is the list it got.
export function toRecipes(answer: unknown, sent: string[]): Recipe[] {
  const { recipes } = (answer ?? {}) as { recipes?: unknown }
  const between = (v: unknown, min: number, max: number) => (typeof v === 'number' && v >= min && v <= max ? v : null)
  return (Array.isArray(recipes) ? recipes : []).slice(0, 3).flatMap((r: Record<string, unknown> | null): Recipe[] => {
    const name = typeof r?.name === 'string' ? r.name.replace(/\s+/g, ' ').trim().slice(0, 60) : ''
    const serves = between(r?.serves, 1, 12)
    const minutes = between(r?.minutes, 1, 600)
    const steps = (Array.isArray(r?.steps) ? r.steps : []).flatMap((s) => (typeof s === 'string' && s.trim() ? [s.trim().slice(0, 300)] : [])).slice(0, 8)
    const amounts = new Map<string, number>()
    for (const u of (Array.isArray(r?.uses) ? r.uses : []) as ({ item?: unknown; amount?: unknown } | null)[]) {
      const food = typeof u?.item === 'number' ? sent[u.item] : undefined
      const amount = between(u?.amount, 0.1, 5000)
      if (!food || amount === null) return [] // it uses something nobody has, so the whole recipe is wrong
      amounts.set(food, (amounts.get(food) ?? 0) + amount)
    }
    if (!name || serves === null || minutes === null || !steps.length || !amounts.size) return []
    return [{ name, serves: Math.round(serves), minutes: Math.round(minutes), steps, ai: true, needs: [...amounts].map(([food, amount]) => ({ any: [food], amount })) }]
  })
}
// What the AI gets to work with
export const toSend = (home: string[]) => [...home, ...(home.includes(ALWAYS) ? [] : [ALWAYS])]
