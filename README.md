# Lin

Short for Locked In. A calorie, food and workout tracker that you add to your Home Screen like an app.

Built with React, TypeScript and Vite. Accounts and the photo reader use Supabase.

## Run it

You need Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

Other commands: `npm test`, `npm run lint`, `npm run build`.

Without any keys the app opens in "look around" mode with sample data. What you log is saved on that device only.

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/screens` | The login page, the 6 first-time questions, and the pages: Home, Workout, Diet, Food Bank, Friends. `Shell.tsx` holds the bottom bar, the + menu, the search and the sheets. |
| `src/widgets` | The cards, and everything about arranging them. `Pieces.tsx` moves, resizes and removes the parts of a page. `places.ts` lists every list and card, so a new one goes in there too. |
| `src/components` | Parts used on several pages, such as the sheets, and everything in Settings: reminders, rest timer, your data, privacy. `Recap.tsx` is the look back on your week. `AskAi.tsx` is the chat and `Find.tsx` the search. |
| `src/looks` | The theme maker: styles, fonts, color themes and backdrops |
| `src/food`, `src/workout` | Logging food (photo, barcode, online search, saved meals, recent foods), adding to the Food Bank, homemade dishes, recipes, exercises, workout plans, saved workouts, swaps, warm-up sets and cardio, meal ideas, treat meals, supplements, what to train, form tips, the rest timer, progress charts, levels, the weigh-in and the goal question after it |
| `src/body` | Draws the 3D body |
| `model` | The Blender file of the body, and the two scripts that make it from Z-Anatomy |
| `src/engine` | The math. Rules come from `formulas.md` and `engine_spec.json`. |
| `src/lib` | Saved data, syncing between devices, login, dates, photo sending, the connection to Bukas |
| `supabase/functions/read-food` | Runs on Supabase. Sends a food photo, or typed food names, to Gemini and returns the answer. |
| `supabase/functions/ask` | Runs on Supabase. Sends a question, or the ingredients someone has at home, to Gemini and returns the answer or the recipes. |
| `supabase/functions/remind` | Runs on Supabase whenever a reminder is due. Sends your own reminders, the Saturday weigh-in, the streak warning, the XP warning, the weekly recap and cheers from friends. |
| `supabase/functions/food-lookup` | Runs on Supabase. Looks up a barcode in Open Food Facts and keeps a copy, so the next person gets it faster. |
| `supabase/functions/food-search` | Runs on Supabase. Searches Open Food Facts and USDA FoodData Central by name, and keeps a copy of the answers. |
| `supabase/migrations` | The database: names, photos, friends, cheers, blocking, the Food Bank, scanned products, online searches, synced logs, reminders, how many AI questions someone asked today, and deleting an account |
| `public/push.js` | Shows the reminder on your phone while Lin is closed |
| `public/theme.js` | Picks dark or light before the page shows, so it never flashes the wrong one |

## Dark and light mode

Everyone starts in dark. The choice is in Settings and stays on that device.

All colors are in the CSS as `light-dark(light, dark)`, with the shared ones at the top of `src/index.css`. Adding something new? Use those names, such as `var(--ink)` for text, and look at it in both modes. The celebration and the camera stay dark in both. Two pictures are drawn by code and have their light colors there: the login wave in `src/components/Wave.tsx` and the 3D body in `src/body/view.ts`.

## The theme maker

It has the same styles, fonts, color themes and backdrops as Bukas. Lin's own look is the "Default" preset and can't be deleted. What you have on now stays on that device. Presets you save sync to your other devices, and a picture of your own never leaves the device.

- A style in `src/looks/styles.css` only changes shapes, shadows and letters, through names such as `--radius-card` and `--k-shadow`.
- A color theme is two colors in `src/looks/looks.ts`. `src/looks/colors.ts` makes every other color from them, and keeps text readable (at least 4.5 to 1).
- The backdrops are in `src/looks/scenes`. They stand still for people who turned on "reduce motion".

## Undo

Everything that saves something shows a message with an Undo button for 8 seconds. Adding something new? Make the change inside `undoable('What happened', () => …)` from `src/lib/undo.ts`.

- It only puts back what that change touched, so things logged in between stay.
- A control that is tapped many times in a row, like + and −, gets one message for all taps. Give it a name with `steps`.
- Changes that go to the server first, such as friends and the Food Bank, use `undoOnline`. The database remembers a friendship you ended for a minute.
- Deleting your account can't be undone, so it asks first.

## Arranging the pages

Home, Workout, Diet and Friends are made of pieces. The order, the hidden ones and the sizes are saved per page. Cards can change size, lists stay full width. Friend requests, problems and questions from Lin always stay at the top and can't be moved. The rules are in `src/lib/arrange.ts`.

## Workout plans

A plan is a few workouts that take turns, such as push, pull, legs. Everything about them is in `src/lib/split.ts`:

- `SPLITS` is the list of plans, and `KINDS` says which muscles each kind of day trains. To add a plan, add it to `SPLITS`, and its id to `SplitId` in `src/lib/store.ts`.
- `fillDay` picks the exercises, and `turnOf` works out which workout is next from what was logged. Nothing extra is saved for that.
- The plan has its own workouts, so choosing one never touches the saved workouts.

The reasons and the papers behind it are in section 13.20 of `formulas.md`.

## Levels and the 3D body

Levels are worked out from the sets that were logged, so nothing extra is saved. The rules are in `src/engine/levels.ts`:

- `RANKS` is the list of ranks and the level each one starts at.
- `HARD` and `EASY` are the XP for one set. Helping muscles get half.
- A week without a goal takes 50 XP off the overall level, and 3 days in a row win half of it back. That is in `src/lib/stake.ts`. The notification on day 6 uses the same rules in the newest `due_now()` in `supabase/migrations`, so change both.
- Every set counts toward the week, easy ones too. Only XP looks at how hard it was.
- Tapping a muscle on the body fills "What to train" with exercises for it: `exercisesFor` in `src/lib/suggest.ts`.
- To add an exercise, put it in `engine_spec.json`, `src/engine/exercises.ts`, `src/engine/training.ts` and `src/workout/form.ts`. The tests say what is missing, and fail when a muscle has nothing for the gym, dumbbells or no gear.
- `xpToReach` decides how slow it is. Now it takes about a year of 10 hard sets a week per muscle to reach Gold.

The body is made by two scripts, not by hand. To change it:

1. Download `Z-Anatomy.zip` from https://github.com/Z-Anatomy/Models-of-human-anatomy and unzip it. `Startup.blend` is inside.
2. Take the muscles out of it. You only need to do this once:

```bash
/Applications/Blender.app/Contents/MacOS/Blender --background --disable-autoexec Startup.blend --python model/take_parts.py -- parts.npz
```

3. Change the shapes in `model/make_body.py`, then run this. It replaces `public/body-male.bin`, `public/body-female.bin` and `model/lin-body.blend`:

```bash
/Applications/Blender.app/Contents/MacOS/Blender --background --python model/make_body.py -- parts.npz
```

Every point of the body also knows its single muscle, such as the rear delts. Those are numbers in the order of `PARTS` in `src/engine/exercises.ts`. Changed that list? Change `SINGLE` in `model/make_body.py` too and run step 3 again. A test fails when the two don't match.

Changes made inside `lin-body.blend` don't reach the app.

## Connect accounts

1. Create a project on supabase.com.
2. Copy `.env.example` to `.env.local` and fill in the project URL and the **publishable** key.
3. Restart `npm run dev`.

## Update the live site

Lin is online at https://lin-locked-in.vercel.app, hosted on Vercel. Changes on your laptop show up there only after you run these two commands:

```bash
npx vercel build --prod
npx vercel deploy --prebuilt --prod
```

Changed something in `supabase/migrations`? Run `npx supabase db push` first. Changed `supabase/functions`? Run `npx supabase functions deploy read-food --use-api` first (or `ask`, `remind`, or `food-lookup`).

The first one builds the site using your `.env.local`. The second uploads the finished site. `vercel.json` lists which outside services the page may talk to, so add any new one there.

In Supabase, under Authentication, then URL Configuration, the Site URL is the live address, and both `https://lin-locked-in.vercel.app/**` and `http://localhost:5173/**` are Redirect URLs.

## Connect food photos

Do "Connect accounts" first. Only logged-in people can use the photo reader.

1. Make a free Gemini key at aistudio.google.com.
2. In Supabase, open Edge Functions, then Secrets. Add `GEMINI_API_KEY` with your key.
3. In Edge Functions, choose Deploy a new function, then Via Editor. Name it `read-food`, paste in `supabase/functions/read-food/index.ts`, and deploy.

The Gemini key belongs only in Supabase. Never put it in `.env.local`, in a name that starts with `VITE_`, or in this repo.

The reader refuses sexual photos and photos without food, a drink or a nutrition label. Two things check this: Google's own filter (`SAFETY`) and the "shows" rules, both near the top of `supabase/functions/read-food/index.ts`. Refused photos still count toward the daily limit.

When Gemini is overloaded, the reader tries once more, then uses a smaller backup model whose guesses may be less exact. To use other models, change `MODEL` or `BACKUP` at the top of that file and deploy again:

```bash
npx supabase functions deploy read-food --use-api
```

## LinAI and recipe ideas

These use the same `GEMINI_API_KEY`, in their own function:

```bash
npx supabase db push
npx supabase functions deploy ask --use-api
```

- It uses other models than the photo reader (`MODEL` and `BACKUP` in `supabase/functions/ask/models.ts`), so a long chat doesn't use up the free photos.
- Everyone gets 30 questions a day. The number is in `ask_ai()` in `supabase/migrations`.
- Google only gets the last 12 messages of the chat. Today's numbers go along only when someone turns that switch on. Questions and answers are not saved by Lin.
- For a recipe, Gemini only picks ingredients and amounts. The calories are always worked out by Lin, with the numbers from the Food Bank.
- It is hidden for people under 18.

## Google's free tier

- There is a daily limit, shared by everyone who uses the app. See yours at aistudio.google.com/rate-limit.
- Google may use the photos and questions to improve its products, and people may review them. Don't send private things.
- It is not for apps aimed at people under 18, or for users in the EEA, Switzerland or the UK. Those need the paid tier.

## Barcodes

The phone reads the bars itself with [zxing-wasm](https://github.com/Sec-ant/zxing-wasm). It is only downloaded when someone opens the scanner. Browsers need `'wasm-unsafe-eval'` in the security rules of `vercel.json` for that. It only allows this kind of file, not other code.

The number then goes to `food-lookup`, which asks [Open Food Facts](https://world.openfoodfacts.org). They like apps to say who is asking. If you want that, add a Supabase secret `FOOD_LOOKUP_AGENT` with an app name and an email you don't mind sharing, like `Lin/1.0 (name@example.com)`. It works without it too.

Data from Open Food Facts is under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/), so Lin names the source next to every scanned food. Scanned products are kept in their own table and never mixed into the Food Bank.

## Searching online

```bash
npx supabase db push
npx supabase functions deploy food-search --use-api
```

`food-search` asks Open Food Facts right away, without a key. For foods from [USDA FoodData Central](https://fdc.nal.usda.gov) it needs a free key:

1. Fill in the form at https://fdc.nal.usda.gov/api-key-signup. The key comes by email.
2. In Supabase, open Edge Functions, then Secrets. Add one with the name `USDA_API_KEY` and paste the key as the value.

Never put the key in the code or in `.env.local`. USDA turns off keys it finds in public code.

- It only searches after a tap on Search, because Open Food Facts allows 10 searches a minute for all of Lin together.
- Foods from USDA are public domain, so they can go in the Food Bank. Foods from Open Food Facts can only go in someone's own log, with the source named, because of the ODbL.
- Editing a USDA food in the Food Bank keeps the first version, so "Back to USDA numbers" always works.

## Your data

In Settings, under Your data, everyone can download everything they logged, or delete their account. `delete_account()` in `supabase/migrations` removes the login, photo, friends, reminders and logs. Foods they added to the Food Bank stay, without a link to them. Their other devices clear themselves the next time Lin opens there.

Changed what Lin saves or where it sends things? Update `src/components/Privacy.tsx` and its date too.

## How syncing works

Everything is saved on the device first, so Lin opens fast and works without internet. `src/lib/flat.ts` cuts your data into small pieces, such as "water on December 30", and `src/lib/sync.ts` sends the pieces that changed. When two devices changed the same piece, the newest change wins. New foods and exercises are separate pieces, so both are kept.

Added a new kind of data? Add it to `src/lib/flat.ts` and raise `FORMAT` in `src/lib/sync.ts`, so devices that were updated later read everything again.

## Bukas

`src/lib/bukas.ts` puts workout days, the Saturday weigh-in and goals in Bukas, the task manager, as normal tasks. The key in `src/lib/bukasConfig.ts` is Bukas' public web key. It only says which Firebase project to talk to; the Firebase rules decide who can read and change what. The Bukas password is used once to log in and is never saved.

## License

CC BY-SA 4.0. The 3D body is made from Z-Anatomy and BodyParts3D. See [LICENSE.md](LICENSE.md).
