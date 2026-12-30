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
| `src/screens` | The login page, the 6 first-time questions, and the pages: Home, Workout, Diet, Food Bank, Friends. `Shell.tsx` holds the bottom bar, the + menu and the sheets. |
| `src/widgets` | The cards on Home |
| `src/food`, `src/workout` | Logging food and exercises, meal ideas, treat meals, what to train, form tips, levels, the weigh-in |
| `src/body` | Draws the 3D body |
| `model` | The Blender file of the body, and the two scripts that make it from Z-Anatomy |
| `src/engine` | The math. Rules come from `formulas.md` and `engine_spec.json`. |
| `src/lib` | Saved data, syncing between devices, login, dates, photo sending, the connection to Bukas |
| `supabase/functions/read-food` | Runs on Supabase. Sends a food photo, or typed food names, to Gemini and returns the answer. |
| `supabase/functions/remind` | Runs on Supabase whenever a reminder is due. Sends your own reminders and the Saturday weigh-in. |
| `supabase/migrations` | The database: names, photos, friends, blocking, the Food Bank, synced logs and reminders |
| `public/push.js` | Shows the reminder on your phone while Lin is closed |

## Levels and the 3D body

Levels are worked out from the sets that were logged, so nothing extra is saved. The rules are in `src/engine/levels.ts`:

- `RANKS` is the list of ranks and the level each one starts at.
- `HARD` and `EASY` are the XP for one set. Helping muscles get half.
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

Changed something in `supabase/migrations`? Run `npx supabase db push` first. Changed `supabase/functions`? Run `npx supabase functions deploy read-food --use-api` first (or `remind`).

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

On Google's free tier:

- There is a daily limit, shared by everyone who uses the app. See yours at aistudio.google.com/rate-limit.
- Google may use the photos to improve its products, and people may review them. Don't send private photos.
- It is not for apps aimed at people under 18, or for users in the EEA, Switzerland or the UK. Those need the paid tier.

## How syncing works

Everything is saved on the device first, so Lin opens fast and works without internet. `src/lib/flat.ts` cuts your data into small pieces, such as "water on December 30", and `src/lib/sync.ts` sends the pieces that changed. When two devices changed the same piece, the newest change wins. New foods and exercises are separate pieces, so both are kept.

Added a new kind of data? Add it to `src/lib/flat.ts` and raise `FORMAT` in `src/lib/sync.ts`, so devices that were updated later read everything again.

## Bukas

`src/lib/bukas.ts` puts workout days, the Saturday weigh-in and goals in Bukas, the task manager, as normal tasks. The key in `src/lib/bukasConfig.ts` is Bukas' public web key. It only says which Firebase project to talk to; the Firebase rules decide who can read and change what. The Bukas password is used once to log in and is never saved.

## License

CC BY-SA 4.0. The 3D body is made from Z-Anatomy and BodyParts3D. See [LICENSE.md](LICENSE.md).
