# License

Lin, its code and its 3D body are shared under the Creative Commons Attribution-ShareAlike 4.0 International license (CC BY-SA 4.0).
Read it at https://creativecommons.org/licenses/by-sa/4.0/legalcode

In short: you may use, change and share all of it, also to earn money, as long as you say where it came from, say what you changed, and share your version under the same license. There is no warranty.

## The 3D body

The muscles in `model/lin-body.blend`, `public/body-male.bin` and `public/body-female.bin` are made from:

- **Z-Anatomy**, by Gauthier Kervyn and Kousaku Okubo, CC BY-SA 4.0. https://github.com/Z-Anatomy/Models-of-human-anatomy
- **BodyParts3D**, by the Database Center for Life Science, CC BY 4.0. Z-Anatomy is based on it. https://lifesciencedb.jp/bp3d/

Changes made for Lin (`model/take_parts.py` and `model/make_body.py`): only the muscles near the skin were kept, joined into one smooth body and sorted into ten groups and 25 single muscles. The head, hands and feet were made plain. Female, heavier and thinner shapes were added. The people who made the originals did not check or approve this version.

## Other parts

- The fonts in `public/fonts` are not CC BY-SA. They keep their own license, the SIL Open Font License 1.1. The makers are listed in [public/fonts/LICENSE.txt](public/fonts/LICENSE.txt).
- The background scenes and color themes of the theme maker were made for Bukas, the task manager by the same person. `public/starry-night.webp` is Vincent van Gogh's *The Starry Night* (1889), which is in the public domain.
- The starter foods in `supabase/migrations/20261230030100_starter_foods.sql` and `20261231080000_cooking_ingredients.sql` come from USDA FoodData Central, which is public domain.
- The packages in `package.json` keep their own licenses.
