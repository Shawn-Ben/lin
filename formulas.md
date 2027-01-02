# Calculation engine: formulas, constants and rules

**Status: all sections (1–12) approved on 2026-12-29, including all assumptions. No app code uses this yet.**
The matching inputs and outputs are in [engine_spec.json](engine_spec.json).

## How to read this

Every number has a tag, so you can see what is science and what is a design choice.

| Tag | Meaning |
|---|---|
| **[P]** | Taken directly from one of your papers |
| **[D]** | Derived: worked out from numbers in your papers |
| **[A]** | Assumption: none of your papers gives this number, so I chose it. **Approved with the spec.** |

The most important **[A]** items are listed in [section 8](#8-approved-decisions) and [section 12](#12-new-flags-and-decisions). Smaller ones are tagged where they appear.

### Sources

| ID | Paper | What I could read |
|---|---|---|
| S1 | Mifflin-St Jeor 1990, PMID 2305711 | Abstract only (contains the equation) |
| S2 | 2024 Adult Compendium, PMC10818145 and pacompendium.com | Full text and tables |
| S3 | Hall 2011, PMC3880593 | Full text and the official mathematical appendix |
| S4 | Schoenfeld 2017, PMID 27433992 | Abstract only |
| S5 | Zourdos 2016, PMID 26049792 | Abstract only |
| S6 | Reynolds 2006, PMID 16937972 | Abstract only (contains two equations) |
| S7 | Haugen 2023, PMC10426227 | Full text |
| S8 | Lopez 2021, PMC8126497 | Full text |
| S9 | Tsartsapakis 2026, PMC12922048 | Full text |
| S10 | Jäger 2017 (ISSN protein), PMC5477153 | Full text |
| S11 | Aragon 2017 (ISSN diets), PMC5470183 | Full text |
| S12 | Barakat 2020, DOI 10.1519/SSC.0000000000000584 | Full text |
| S13 | Body recomposition in adults, PMC13757920 | Full text |
| S14 | Sayer et al., PMC12676439 | Full text |
| S15 | Meals and glycaemia, PMC11538917 | Full text |
| S16 | Postprandial sleepiness review, PMC12566848 | Full text |
| S17 | Mental fatigue meta-analysis, PMC8744602 | Full text |
| S18 | Mental energy scoping review, 10.1080/27697061.2023.2244031 | Abstract only |
| S19 | Cheat meals scoping review 2025, PMC12512235 | Full text |
| S20 | ISSN nutrient timing 2017, PMC5596471 | Full text |
| S21 | ISSN meal frequency, PMC3070624 | Full text |
| S22 | ISSN supplement review 2018, PMC6090881 | Full text |
| S23 | Kassiano 2022 (exercise variation), PMID 35438660 | Abstract only |
| S24 | Schoenfeld & Grgic 2020 (range of motion), PMC6977096 | Full text |
| S25 | Longer-muscle-length training review 2025, PMC12869050 | Full text |
| S26 | Muscle length and regional growth 2025, PMID 40570881 | Abstract only |
| S27 | Gentil 2015 (single vs multi-joint), PMC4592763 | Full text |
| S28 | Brigatto 2020 (single vs multi-joint), PMC7745915 | Abstract only |
| S29 | Lifting technique review 2024, PMC10801605 | Full text |
| S30 | WHO 2020 guidelines on physical activity, PMC7719906 | Search summary only |
| S31 | ACSM 2009 (activity for weight loss), PMID 19127177 | Abstract only |
| S32 | Paluch 2022 (steps a day), PMC9289978 | Search summary only |
| S33 | Murphy and Koehler 2022 (eating less and muscle), PMID 34623696 | Abstract only |
| S34 | Ribeiro 2020 (warm-up sets for bench press and squat), PMC7558980 | Full text |
| S35 | Iversen 2021 (training in little time), PMC8449772 | Full text |
| S36 | Neves 2025 (warming up again between lifts), PMC12115624 | Full text |
| S37 | Ramos-Campo 2024 (split or full body, meta-analysis), DOI 10.1519/JSC.0000000000004774 | Abstract only |
| S38 | Pedersen 2022 (upper/lower or full body), PMC9107721 | Full text |
| S39 | Evangelista 2021 (split or full body), PMC8372753 | Full text |
| S40 | [ACE 2014](https://www.acefitness.org/continuing-education/prosource/research-special-issue-2015/5319/ace-study-reveals-best-biceps-exercises/) (8 biceps exercises, 16 people) | Search summary only |
| S41 | Counts 2016 (curls without a weight), PMID 27329807 | Abstract only |
| S42 | [ACE 2011](https://www.acefitness.org/certifiednewsarticle/1562/ace-study-identifies-best-triceps-exercises/) (8 triceps exercises, 15 women) | Search summary only |
| S43 | [ACE 2014](https://www.acefitness.org/continuing-education/prosource/research-special-issue-2015/5320/dynamite-delts-ace-research-identifies-top-shoulder-exercises/) (10 shoulder exercises, 16 men) | Search summary only |
| S44 | [ACE 2018](https://www.acefitness.org/continuing-education/certified/april-2018/6959/ace-sponsored-research-what-is-the-best-back-exercise/) (8 back exercises, 19 men) | Search summary only |
| S45 | Ekstrom 2008 (lower back exercises), PMID 19195137 | Abstract only |
| S46 | Ekstrom 2003 (trapezius exercises), PMID 12774999 | Abstract only |
| S47 | Moore 2020 (gluteus medius review, 56 studies), PMC7727410 | Abstract and part of the text |
| S48 | Wei 2023 (bodyweight or barbell squats), PMC10439966 | Full text |
| S49 | Kinoshita 2023 (standing or seated calf raises), PMC10753835 | Full text |
| S50 | Alonso-Fernandez 2019 (reverse Nordic), PMID 30293403 | Abstract only |
| S51 | Cabral 2022 (flat or incline bench press), PMID 34644424 | Abstract only |
| S52 | Mausehund 2019 (split squats), PMID 29870422 | Abstract only |
| S53 | Escamilla 2006 (ab exercises), PMID 16649890 | Abstract only |
| S54 | [High-density EMG of 9 hamstring exercises](https://eprints.glos.ac.uk/8862/) (2019) | Search summary only |

Food data: [Open Food Facts](https://openfoodfacts.github.io/openfoodfacts-server/api/), [USDA FoodData Central](https://fdc.nal.usda.gov/api-guide), [DOST-FNRI PhilFCT](https://i.fnri.dost.gov.ph/fct/library).

---

## 1. Units and conversions

Store everything in metric. Convert only when showing or reading a value.

| Conversion | Value |
|---|---|
| 1 lb | 0.45359237 kg (exact) |
| 1 in | 2.54 cm (exact) |
| 1 mile | 1.609344 km (exact) |
| 1 kcal | 4.184 kJ [P: S3] |
| 1 MET | 1 kcal per kg per hour, or 3.5 mL O₂/kg/min [P: S2] |
| Protein, carbohydrate | 4 kcal/g (standard food-label factor) [A] |
| Fat | 9 kcal/g (standard food-label factor) [A] |

**Rounding:** keep full precision inside the engine. Round only for display: calories to 10, grams to 1, body weight to 0.1 kg, and lifting load down to the user's smallest plate jump. [A]

---

## 2. Module 1: energy needs and timeline

### 2.1 Resting energy (Mifflin-St Jeor) [P: S1]

```
Male:    RMR = 10 × kg + 6.25 × cm − 5 × age + 5
Female:  RMR = 10 × kg + 6.25 × cm − 5 × age − 161      (kcal/day)
```

Studied in 498 healthy people aged 19–78, R² = 0.71. It is a good estimate, not a measurement.

### 2.2 Maintenance calories (TDEE)

```
TDEE = RMR × PAL + averageExerciseKcalPerDay
```

**Your papers do not contain the usual "×1.2, ×1.55" activity table.** The only multiplier they give is 1.5 for a sedentary day [P: S3]. I built the others from Compendium METs:

```
PAL = 1.5 + Σ hours × (MET of activity − 1.3) ÷ 24      (1.3 = sitting at a computer, code 11582)
```

| Level | Typical day, **not counting workouts** | PAL | Tag |
|---|---|---|---|
| `sedentary` | Mostly sitting | 1.50 | [P: S3] |
| `light` | +1 h walking (3.5 METs), +1 h standing (1.8) | 1.61 | [D] |
| `active` | +2 h walking, +3 h standing | 1.75 | [D] |
| `very_active` | 8 h light manual work (2.8) | 2.00 | [D] |

The MET values are [P]; the hours in each typical day are [A].

### 2.3 Workout calories [P: S2 for METs]

```
grossKcal = MET × kg × minutes ÷ 60
netKcal   = (MET − 1) × kg × minutes ÷ 60        ← the engine uses this one
averageExerciseKcalPerDay = Σ weekly netKcal ÷ 7
```

**Why net?** TDEE already counts resting energy for all 24 hours. Adding gross calories counts that part twice. Example: 45 min of lifting at 3.5 METs for a 70 kg person is 184 kcal gross but **131 kcal net**.

Common entries (`engine_spec.json` has a starter list of 66; the Compendium has many more):

| Activity | Code | MET |
|---|---|---|
| Lifting, multiple exercises, 8–15 reps | 02054 | 3.5 |
| Lifting, squats/deadlifts | 02052 | 5.0 |
| Lifting, vigorous | 02050 | 6.0 |
| Walking 2.8–3.4 mph | 17190 | 3.8 |
| Running 5 mph | 12030 | 8.5 |
| Stationary bike, general | 01200 | 6.8 |
| Basketball, general | 15055 | 7.5 |

Limits the paper states: ages 19–59, not for pregnancy, and not a precise value for one individual.

### 2.4 Weight change over time (Hall model) [P: S3]

This replaces the "3,500 kcal per pound" rule. That rule ignores that the body burns less as it shrinks. The engine simulates one day at a time.

**Starting body fat**, used when the user does not know theirs:

```
BMI = kg ÷ (cm ÷ 100)²
Male:    fatKg = kg ÷ 100 × (0.14 × age + 37.31 × ln(BMI) − 103.94)
Female:  fatKg = kg ÷ 100 × (0.14 × age + 39.96 × ln(BMI) − 102.01)
FFM (fat-free mass) = kg − fatKg
```

**Starting state**

```
EIb  = TDEE                                baseline intake, at stable weight
δ0   = (0.9 × TDEE ÷ RMR − 1) × RMR ÷ kg    activity cost per kg
Δδ   = newExerciseKcalPerDay ÷ kg           only for workouts that are new
CIb  = 0.5 × EIb                            baseline carbohydrate share [A]
G0   = 0.5 kg glycogen;   kG = CIb ÷ G0²
F = fatKg;  ΔL = 0;  ΔECF = 0;  AT = 0
```

**Every day** (ΔEI = intake − EIb, CI = carbohydrate calories)

```
dG/dt    = (CI − kG × G²) ÷ ρG
dECF/dt  = (−ξNa × ΔECF − ξCI × (1 − CI ÷ CIb)) ÷ Na        (salt intake held constant [A])
dAT/dt   = (0.14 × ΔEI − AT) ÷ 14

p  = C ÷ (C + F)                      share of energy going to or from lean tissue
q  = p × ηL ÷ ρL + (1 − p) × ηF ÷ ρF
BW = kg + ΔF + ΔL + 3.7 × (G − G0) + ΔECF        (1 g glycogen holds 2.7 g water)

base = EIb + γF × ΔF + γL × ΔL + (δ0 + Δδ) × BW − δ0 × kg + 0.1 × ΔEI + AT
EE   = (base + (intake − ρG × dG/dt) × q) ÷ (1 + q)

imbalance = intake − EE − ρG × dG/dt
dF/dt = (1 − p) × imbalance ÷ ρF
dL/dt = p × imbalance ÷ ρL
```

| Constant | Paper value | In kcal |
|---|---|---|
| ρF energy in fat | 39.5 MJ/kg | 9,441 kcal/kg |
| ρL energy in lean tissue | 7.6 MJ/kg | 1,816 kcal/kg |
| ρG energy in glycogen | 17.6 MJ/kg | 4,207 kcal/kg |
| γF, γL upkeep of fat, lean | 13, 92 kJ/kg/day | 3.11, 21.99 |
| ηF, ηL cost of building fat, lean | 750, 960 kJ/kg | 179.3, 229.4 |
| C | 10.4 kg × ρL ÷ ρF | 2.001 kg |
| Na, ξNa, ξCI | 3,220 mg/L; 3,000 mg/L/day; 4,000 mg/day | |

**Numerical method:** 4th-order Runge-Kutta with a 1-day step [A]. Steps of 0.25, 0.5 and 1 day gave the same weight to 3 decimals.

### 2.5 Calories needed to hit a deadline [D]

Search for the intake where the simulated weight on the deadline equals the target. Use bisection between TDEE − 6,000 and TDEE + 6,000, for 45 rounds.

### 2.6 How well it matches the paper

| Test | Paper | Engine | Result |
|---|---|---|---|
| 100 kg, 180 cm, 23 y man → 80 kg in 180 days | about −1,200 kcal/day | **−1,192** | Match |
| Same man, keeping 80 kg long term | about 2,600 kcal/day | **2,590** | Match |
| 100 kg man, −480 kcal/day, final weight | about 75 kg | 76–78 kg | Close, 1–3 kg off |
| Same man, loss in year 1 | about 11 kg | 13 kg | Close, 2 kg off |

The paper does not give the age, height or body fat behind the last two rows, so I could not reproduce them exactly.

**Built-in uncertainty:** the paper says baseline needs are uncertain by at least 5%. The app must show a range and correct itself from real weigh-ins ([section 5.4](#54-correcting-from-real-data)).

---

## 3. Module 2: training

### 3.1 Weekly sets per muscle [P: S4]

| Sets per muscle per week | Tier | Message |
|---|---|---|
| under 5 | `low` | Still useful. Adding sets is likely to help. |
| 5 to 9.5 | `moderate` | Good progress zone. |
| 10 or more | `high` | Highest-growth tier in the paper. |

- Each extra weekly set was linked to about 0.37% more growth.
- **The three tiers were only a trend (P = 0.074).** Treat them as guidance, not pass or fail.
- Suggested range: beginners 10–15, trained 10–20 [P: S13]. Above 20, show a recovery warning.
- Count every set, easy ones too: **1 for the main muscle, 0.5 for each helper muscle** [A]. Until 2 January 2027 only sets from RPE 7 counted. The papers counted hard sets, so a week of easy sets grows less muscle than this number suggests. XP still shows the difference: 10 for a hard set, 2 for an easy one.
- Helpers count toward the tracked muscle they belong to: front or rear shoulders → shoulders, middle back and lower back → back. Inner thighs are not tracked, so they add nothing [A].
- One set never counts twice for the same muscle. If a muscle is both main and helper, use 1.
- Example: 10 pulldown sets and 4 curl sets give back **10** and biceps 4 + 10 × 0.5 = **9**.
- Add at most 2 sets per muscle per week [A].

### 3.2 RPE and reps in reserve [P: S5]

```
RIR = 10 − RPE        RPE 10 = 0 reps left, 9 = 1, 8 = 2, 7 = 3
```

Below RPE 6, store "easy" and do not calculate from it [A].

### 3.3 One-rep max [D: S6]

```
effectiveReps = reps + RIR
pct1RM        = 1 − 0.0289 × (effectiveReps − 1)
e1RM          = load ÷ pct1RM            only when effectiveReps ≤ 10
```

**Where 0.0289 comes from:** Reynolds' chest press equation makes a 5-rep max about 88.4% of 1RM. A straight line through that point and 100% at 1 rep drops 2.89% per rep. Lopez uses different data and defines 8RM as 80% and 15RM as 60%. This line gives 79.8% and 59.5%, so the two papers agree.

For a true 5-rep max (RIR 0) on these machines, use the paper's exact equations [P: S6]:

```
Chest press: 1RM = 1.1307 × 5RM + 0.6999      typical error ±3 kg
Leg press:   1RM = 1.0970 × 5RM + 14.2546     typical error ±16 kg
```

| Effective reps | Confidence shown |
|---|---|
| 1–5 | Higher |
| 6–10 | Lower |
| **over 10** | **No 1RM is calculated** (hard cap) |

Only chest and leg press were tested (70 people aged 18–69). Every other lift is an extrapolation and must be labelled "estimate".

### 3.4 Load for the next session [A]

Zourdos defines the scale but gives **no load percentages** in the part I could read. This rule is mine, using the 2.89% step above:

```
surplus  = (reps − targetReps) + (RIR − targetRIR)
change   = clamp(0.0289 × surplus, −10%, +5%)
nextLoad = roundDown(load × (1 + change), plateIncrement)
```

```
Pain reported?                        → stop; do not progress; suggest a swap or a professional
Beginner and surplus came from RIR?   → need surplus ≥ 1 in 2 sessions in a row
                                        (S5: beginners judged effort less accurately)
surplus ≥ 1 but load did not change   → keep the load, aim for +1 rep
surplus = 0                           → keep the load, aim for +1 rep
surplus < 0                           → use the lower load
Missed target 2 sessions in a row     → −10% and rebuild
```

Example: 60 kg × 8 at RPE 7, with a target of 8 reps at RPE 8. Surplus is 1, so +2.9% = 61.7 kg. That rounds down to 60 kg, so the app says "60 kg, aim for 9 reps".

### 3.5 Load ranges [P: S8]

| Goal | Load | Reps | Effort |
|---|---|---|---|
| Muscle size | Any load works | Flexible, 5–30 [A] | RPE 7–9 [P: S13] |
| Maximum strength | **≥ 80% 1RM** | 8 or fewer | RPE 7–9 |

- Growth did not differ between loads (P = 0.113–0.469). Strength clearly favoured heavy over light (SMD 0.60).
- Heavy over moderate for strength was not quite significant (P = 0.068), so moderate loads are allowed and simply ranked second.
- Those studies trained to failure. "Near failure" (RPE 7–9) comes from S13.

### 3.6 Swapping exercises [P: S7]

```
Goal = muscle size → any exercise for the same main muscle; free weight and machine count equally
Goal = strength    → prefer the same equipment type as the lift being trained;
                     otherwise allow it with a "less specific" note
Always             → reset the load; never copy kg from one exercise to another
```

- Growth: no difference (SMD −0.055, P = 0.751).
- Strength in free-weight tests: free weights better (P = 0.023). Machines in machine tests: a trend only (P = 0.064).
- Cable machines were not studied. Treat them as equal for size, marked [A].

### 3.7 Advanced methods [P: S9]

```
Trained ≥ 12 months AND user turned the toggle on?
 ├─ no  → traditional sets only
 └─ yes → goal is strength → offer rest-pause, velocity-based, eccentric overload, cluster
          goal is size     → stay with traditional sets; rest-pause optional
```

- Strength: moderate benefit (g = 0.351). Size: no meaningful benefit (g = 0.046, P = 0.370).
- **Cluster sets matched traditional sets; they did not beat them.** Describe them as a fatigue-management tool.
- Studied in ages 18–45, mostly young men. Outside that range, add a note.

---

## 4. Module 3: food, macros and recomposition

### 4.1 User profile [P: S13]

Check from top to bottom and stop at the first match. The order runs from most to least cautious [A].

| # | Profile | Condition | Max deficit | Max loss per week |
|---|---|---|---|---|
| 1 | `lean` | Body fat ≤ 12% men, ≤ 22% women | 10% | 0.5% |
| 2 | `older` | Age ≥ 60 | 15% | 0.5% |
| 3 | `trained` | ≥ 12 months structured lifting | 15% | 0.5% |
| 4 | `novice_high_bf` | Body fat ≥ 20% men, ≥ 30% women | 25% | 1.0% |
| 5 | `novice` | Everyone else | 20% | 0.7% |

> **Typo in the paper:** Table 1 prints beginner loss as "0.5–**7.0**%" per week. The same table's notes and other rows make clear this should be 0.7%. The engine uses 0.7%.

### 4.2 Protein, always in g/kg

Your brief anchors protein to body weight and not to a percentage of calories, and S14 measures it the same way.

| Profile | Low | Default | High | Per kg of | Source |
|---|---|---|---|---|---|
| Not in a deficit | 1.4 | 1.6 | 2.0 | body weight | S10 |
| `novice` | 1.8 | 2.0 | 2.4 | body weight | S13 |
| `novice_high_bf` | 1.8 | 1.8 | 2.4 | body weight | S13 |
| `trained` | 2.0 | 2.2 | 2.7 | body weight | S13 |
| `older` | 1.2 | 1.6 | 1.8 | body weight | S13 |
| `lean` in a deficit | 2.3 | 2.7 | 3.1 | **fat-free mass** | S11 |

The ranges are [P]; the default inside each range is [A].

```
Use HIGH if the deficit is over 15% [P: S13] or the guardrail was triggered
proteinG = min(value × basisKg, 3.1 × FFM)      cap stops very large targets at high body fat [D: S11]
```

**S14 is weaker evidence than it sounds.** It is a one-time comparison of 203 people, so it shows a link, not a cause. It also notes little extra benefit above about 1.6 g/kg.

### 4.3 Meals and pre-sleep protein

```
meals       = 4 by default, 3–6 allowed [A]
perMeal     = proteinG ÷ meals
minPerMeal  = 0.25 g/kg (age 60+: 0.40 g/kg)      [P: S10, S13]
spacing     = every 3–4 hours                     [P: S10]
```

If `perMeal` is under the minimum, suggest fewer, larger protein meals.

**Pre-sleep casein:** optional 30–40 g about 30 minutes before bed [P: S10]. It counts **inside** the daily protein and calories, never on top. Hide it for milk allergy. Total daily protein matters more than timing.

### 4.4 Macro presets [P: S11 for ranges]

Diets work about equally well when calories and protein match, so presets are personal preference.

```
1. proteinG from 4.2
2. fatMinG = 0.6 g/kg   (0.8 g/kg for lean and older)      [P: S13]
3. remaining = kcal − 4 × proteinG
```

| Preset | Fat | Carbohydrate |
|---|---|---|
| `balanced` (default) | 30% of calories [A] | the rest |
| `low_fat` | 25% of calories (paper range 20–35%) | the rest |
| `low_carb` | the rest | 20% of calories, kept within 50–150 g |

Fat never goes below `fatMinG`. If carbohydrate falls under 50 g, warn `CARBS_VERY_LOW`. A ketogenic preset is left out of version 1.

### 4.5 Recomposition decision tree [P: S12, S13]

```
Goal = lose fat and gain muscle at the same time
│
├─ lean (≤12% men / ≤22% women)
│     likelihood LOW → deficit 0–10%; suggest choosing "maintain" or "gain" instead
├─ age ≥ 60
│     likelihood MODERATE → start at maintenance, then up to 15%; larger protein meals
├─ trained ≥ 12 months
│     likelihood MODEST → deficit 5–15%, never over 500 kcal/day
├─ beginner, high body fat
│     likelihood HIGH → deficit 15–25%, reduce as body fat falls
└─ beginner, other
      likelihood HIGH → deficit 10–20%

Every branch requires: ≥3 lifting sessions/week [S12], protein from 4.2, sleep ≥7 h [S13]
Missing lifting → do not promise muscle gain; relabel the goal "fat loss"
```

- In trained people, a deficit near 500 kcal/day cancelled muscle gain. That is why the cap exists.
- **Sex** changes the body-fat cutoffs. For women, cycle changes trigger "reduce the deficit and consider seeing a doctor".
- Scale weight may not move during recomposition, so track waist and strength too.

### 4.6 Gaining weight

Surplus 5–10% of TDEE, at most 0.5% body weight per week [A]. S13 says large surpluses mostly add fat but gives no exact number.

### 4.7 Adjusting along the way [P: S13]

| Signal | Action |
|---|---|
| Loss stalls for 2+ weeks | −100 to −200 kcal/day, or 10–20 min easy cardio |
| Strength drops | +150 to +250 kcal/day, less HIIT |
| 4–6 weeks of dieting and performance fading (`trained`) | 5–7 days at maintenance |
| Same, `lean` profile | Every 3–4 weeks |

No adjustment may break the guardrails in section 5.

---

## 5. The chained pipeline

**Inputs:** height, weight, age, sex, activity level, target weight, allotted time. **Optional:** body fat %, training experience, workouts.

### 5.1 Steps

```
0. Safety screen (5.2) ─ blocked? → stop, no calorie target
1. RMR → TDEE → body fat → profile
2. Hall model → intake needed to hit the deadline
3. MUSCLE-PRESERVATION GUARDRAIL
      a. intake < 1,200 kcal/day?               → INTAKE_BELOW_FLOOR
      b. deficit % > profile maximum?           → DEFICIT_OVER_CAP
      c. fastest weekly loss > profile maximum? → RATE_OVER_CAP
      │
      ├─ none → accept the plan
      └─ any  → do not offer the requested plan. Instead:
                · safeIntake = lowest intake passing a, b and c
                · safeWeeks  = first week the model reaches the target at that intake
                · protein    = HIGH value
                · show both dates and the reason
4. Macros from the accepted intake
5. Re-check after 4 weeks of real data (5.4)
```

**Details**

- Deficit % = (TDEE including new workouts − intake) ÷ TDEE including new workouts.
- Weekly loss is checked **from day 14 on**, because early loss is mostly water [A]. It is the largest 7-day drop as a % of weight at the start of that week.
- 1,200 kcal is the top of the "low-energy diet" range in S11 (800–1,200). Going lower needs medical supervision.
- If the target is not reached within 104 weeks, offer the week-52 weight as a first milestone [A].

### 5.2 Safety screen

| Check | Result | Tag |
|---|---|---|
| Age under 18 | Block: adult-only models | [P: S3] |
| Pregnant or breastfeeding | Block calorie targets | [P: S2] pregnancy, [A] breastfeeding |
| Current or past eating disorder | Block deficits; show support message | [A] |
| Kidney disease, or diabetes on medication | Block targets; ask a doctor | [A] |
| Target BMI under 18.5 | Block the target; offer the weight at BMI 18.5 | [A] |
| Current BMI under 18.5 and losing | Block | [A] |
| Projected body fat below the lean cutoff | Warn | [D: S13] |
| Age 60+ | Allow, use `older`, note lower MET accuracy | [P: S2] |
| Inputs outside 120–230 cm or 30–300 kg | Ask to re-check units | [A] |

### 5.3 Worked examples

All computed with the formulas above.

**Example 1: realistic goal, accepted.** Man, 20, 170 cm, 70 kg, `light`, beginner, 65 kg in 12 weeks

| Step | Result |
|---|---|
| RMR → TDEE | 1,668 → 2,685 kcal |
| Body fat (estimated) | 17.8% → `novice` |
| Intake needed | 2,190 kcal (18.4% deficit) |
| Fastest week | 0.6% (limit 0.7%) |
| Guardrail | **Pass** |
| Protein | 168 g (2.4 g/kg, because deficit > 15%) |
| Balanced macros | 168 g protein, 73 g fat, 215 g carbohydrate |

**Example 2: rushed goal, extended.** Woman, 21, 160 cm, 60 kg, `sedentary`, beginner, 50 kg in 9 weeks

| Step | Requested | Recommended |
|---|---|---|
| Intake | **785 kcal** | **1,610 kcal** |
| Deficit | 60.8% (limit 20%) | 19.5% |
| Fastest week | 1.8% (limit 0.7%) | 0.5% |
| Time | 9 weeks | **45 weeks** |
| Flags | All three | None |
| Protein | | 136 g (limited by 3.1 g/kg FFM) |

**Example 3: rushed goal, higher body fat.** Man, 20, 175 cm, 80 kg, `light`, beginner, 70 kg in 9 weeks. Needs 1,608 kcal (44.5% deficit), so it is flagged. Recommended: **2,180 kcal for 20 weeks**, 192 g protein.

**Why not the old rule?** For a woman losing 15 kg in 34 weeks, "7,700 kcal per kg" says cut 485 kcal/day. The Hall model says **766**. The old rule would leave her short of the goal.

### 5.4 Correcting from real data [A]

After 4 weeks with at least 3 weigh-ins per week, compare the 7-day average weight with the model. Adjust TDEE until they match, limited to ±15%, then re-run the pipeline. S3 supports the need for this but gives no method.

---

## 6. Module 4: "How are you feeling?"

### 6.1 Decision tree

```
feeling = "sleepy" or "low energy"
│
├─ red flag? (fainting, chest pain, confusion)          → get medical help; no food tips [A]
├─ takes diabetes medication?                           → no glucose tips; follow care plan [A]
├─ slept under 7 h?                                     → say sleep is the likely cause first [P: S13 for 7 h]
│
├─ ate within the last 2–3 h?   (glucose peaks ~1 h, back to normal by 2–3 h [P: S15])
│     NOW:       10-min easy walk
│     NEXT MEAL: 1. protein and healthy fat first, carbohydrate last      [P: S15]
│                2. soluble-fibre, low-GI carbohydrate, not simple sugar  [P: S15]
│                3. pair fruit or carbohydrate with protein or fat        [P: S15]
│
└─ not eaten recently?  → balanced snack: protein + high-fibre carbohydrate
                          exclude every food tagged evening_only

happening on most days for 2+ weeks → suggest seeing a doctor [A]
```

Meal-order tips apply to the **next** meal, because they cannot change food already eaten.

### 6.2 How strong the evidence is

| Advice | Evidence |
|---|---|
| Protein/fat before carbohydrate | Supported for **blood sugar**. Not shown to reduce sleepiness directly. |
| Low-GI, soluble fibre | Same as above. |
| **10-minute** walk | The studies tested **2–3 minute** walks every 20–30 min. They reduced fatigue in one study and glucose in one of three. Ten minutes comes from your brief. |
| Caffeine | Mixed: S16 says it reduces sleepiness, S17 found no overall effect on reaction time or accuracy. |
| Bright light after lunch | Raised alertness in one study [P: S16]. A good extra tip. |

So the app should say "**may help**", never "will fix".

### 6.3 Food tags

| Food | Tag | Daytime dip | Evening | Evidence |
|---|---|---|---|---|
| Dark chocolate | `focus` | Yes | No [A] | Early (S18) |
| Coffee, black tea | `alertness` | Yes, not within 8 h of bed [A] | No | Mixed (S16, S17) |
| Chamomile | `evening_only` | **Never** | Yes | Early (S18) |
| Tart cherry | `evening_only` | **Never** | Yes | Early (S18) |
| Walnuts | `evening_only` | **Never** | Yes | **Not found** in any source I could read; from your brief |
| Green tea | `conflict` | Not suggested | Not suggested | S18 lists it for **sleep**, yet it contains caffeine |
| Ginseng, lion's mane, ashwagandha, valerian, turmeric, maca, lavender | `info_only` | Not suggested | Not suggested | Early; supplements can interact with medicine [A] |
| Energy drinks | `info_only` | Not suggested | Not suggested | Small reaction-time benefit (S17) |

**Finding "good" carbohydrates:** food databases rarely include GI. Until yours does, use at least 1 g fibre per 10 g carbohydrate, and under 10 g sugar per serving [A].

---

## 7. All flags in one place

| Code | Level | When |
|---|---|---|
| `AGE_UNDER_18`, `PREGNANT_OR_BREASTFEEDING`, `ED_HISTORY`, `MEDICAL_REVIEW` | block | 5.2 |
| `TARGET_BMI_LOW`, `ALREADY_UNDERWEIGHT` | block | 5.2 |
| `INTAKE_BELOW_FLOOR`, `DEFICIT_OVER_CAP`, `RATE_OVER_CAP` | extend | 5.1 |
| `SURPLUS_OVER_CAP` | extend | 4.6 |
| `TARGET_BEYOND_104_WEEKS` | extend | 5.1 |
| `PROJECTED_VERY_LEAN` | warn | 5.2 |
| `BODY_FAT_ESTIMATED`, `OUTSIDE_STUDIED_AGE` | info | 2.4, 5.2 |
| `CHECK_UNITS` | warn | 5.2 |
| `CARBS_VERY_LOW`, `PROTEIN_PER_MEAL_LOW` | warn | 4.3, 4.4 |
| `E1RM_REPS_OVER_10`, `E1RM_UNTESTED_LIFT` | info | 3.3 |
| `VOLUME_OVER_20` | warn | 3.1 |
| `PAIN_REPORTED` | block | 3.4 |
| `SWAP_LESS_SPECIFIC` | info | 3.6 |
| `ADVANCED_LOCKED` | info | 3.7 |
| `SEE_DOCTOR` | warn | 6.1 |

`block` = no result. `extend` = offer the safer plan. `warn` and `info` = show a message.

---

## 8. Approved decisions

### Where the papers did not fully support the brief

| Your brief | What I found | What I did |
|---|---|---|
| TDEE from the papers | No activity multiplier table | Built one from METs (2.2) |
| RPE changes the next weight | No percentages available | Used 2.89% per rep (3.4) |
| `>80%` 1RM for strength | Paper defines heavy as **≥ 80%** | Used ≥ 80% |
| Cluster sets as an advanced method | Equal to traditional, not better | Kept, described honestly |
| 10-minute walk | Studies used 2–3 minutes | Kept 10, worded "may help" |
| Walnuts promote sleep | Not in any source I could read | Kept your rule, marked unverified |
| Foods for alertness vs sleep | Green tea is listed under sleep | Never suggested either way |

### Assumptions that matter most

| # | Assumption | Default |
|---|---|---|
| 1 | Hours in each activity level | Section 2.2 |
| 2 | Load change per session | −10% to +5% |
| 3 | Protein default within each range | Section 4.2 |
| 4 | Weight gain limits | 5–10% surplus, 0.5%/week |
| 5 | Medical and eating-disorder blocks, minimum BMI 18.5 | On |
| 6 | Self-correction limit | ±15% after 4 weeks |
| 7 | Caffeine cutoff | 8 h before bed |

If you have the full PDFs of S1, S4, S5, S6 and S18 through your school library, send them and I can replace some assumptions with real numbers.

**This engine gives general fitness information, not medical advice.** The app should say so on the plan screen.

---

# Modules 5–7

**Status: approved on 2026-12-29, including all assumptions.**

## 9. Module 5: treat meals, meal timing and supplements

### 9.1 Planned treat meals [P: S19]

The app calls these **"planned treat meals"**, not "cheat meals". S19 links framing them as cheating, or as a reward for strict dieting, with disordered eating.

**What the app may say**

| Claim | Allowed? | Why |
|---|---|---|
| "A planned break can help you stick to your diet" | Yes, with "may" | Some evidence |
| "It boosts your metabolism" | **Never** | Evidence is inconclusive |
| "It protects muscle" or "improves your workouts" | **Never** | Mixed or insufficient evidence |

**Budget it before, never punish after**

```
usualMeal  = dailyKcal ÷ mealsPerDay
extra      = treatMealKcal − usualMeal
reserve    = extra ÷ 6                          taken from the other 6 days
otherDays  = dailyKcal − reserve
treatDay   = dailyKcal + extra                  weekly total stays the same
```

| Limit | Value | Tag |
|---|---|---|
| How often | At most 1 per week | [A]; S19 says "minor and occasional" |
| Meal size | Up to 1,000 kcal, or 1.5 × the usual meal if that is larger | 1,000 [P: S19], 1.5 × [A] |
| Reserve | At most 10% of daily calories | [A] |
| Other days | Never under 1,200 kcal | Same floor as 5.1 |

If it does not fit, suggest a smaller meal or a slightly later goal date. Do not cut the other days further. The deficit limits in section 5 apply to the **weekly average**; the 1,200 kcal floor applies to **every day**.

**Example:** 2,190 kcal/day, 4 meals, planned 950 kcal dinner. The usual meal is 548, so extra = 402 and reserve = 67. Six days at **2,123**, treat day **2,592**, weekly total unchanged at 15,330.

### 9.2 Unplanned eating check

S19 rates a cheat meal of 1,000 kcal or more as meeting the size of a binge episode, and warns about strict dieting or exercise straight afterwards to "make up for it".

```
Unplanned meal logged
│
├─ always → "One meal does not undo your progress. Carry on with your normal plan."
│           NEVER suggest skipping meals, eating less tomorrow, or extra exercise
│
├─ 2 or more unplanned meals of ≥1,000 kcal in 14 days [A]
│     → EATING_PATTERN_CHECK: ask privately "Did it feel out of control?"
│         ├─ no  → offer a smaller deficit or a week at maintenance
│         └─ yes → EATING_SUPPORT
│
└─ next day under 1,200 kcal, or extra exercise logged to compensate → EATING_SUPPORT

EATING_SUPPORT → pause the deficit (show maintenance), hide treat budgeting and streaks,
                 suggest talking to a doctor or counsellor
```

The app describes a pattern. It **never diagnoses**. The meal count and time window are mine [A], because S19 gives no cutoff.

### 9.3 Meal timing and frequency [P: S20, S21]

```
Priority 1: total daily protein (section 4.2)
Priority 2: spread it: 20–40 g, or 0.25–0.40 g/kg, per meal, every 3–4 h, in 3+ meals
Priority 3: some protein within 2 h after training
```

- Meal count is the user's choice (3–6). **More meals do not raise metabolism** [P: S21] and rarely change weight, but they may help with hunger.
- Show the per-meal range as max(20, 0.25 × kg) to max(40, 0.40 × kg) g [D]. For 70 kg that is 20–40 g; for 110 kg it is 28–44 g.
- Age 60+ keeps the higher minimum from section 4.3.
- A meal above the range is not wasted and gets no warning; the total still counts [A].

### 9.4 Supplements [P: S22]

S22 sorts supplements into three evidence tiers. The app shows them like this:

| Tier | Meaning | In the app |
|---|---|---|
| I | Strong evidence, apparently safe | Can be suggested |
| II | Limited or mixed | Information only |
| III | Little or no evidence, or unsafe | Never suggested; if searched, explain why |

| Goal | Tier I options | Dose |
|---|---|---|
| **Muscle gain** | Creatine monohydrate | 3–5 g/day. Optional loading: 0.3 g/kg/day for 5–7 days |
| | Whey, casein or other protein | Only to fill the gap to the daily target |
| | HMB, essential amino acids | HMB 1.5–3 g/day, mostly helps beginners. EAAs add little if protein is met [A] |
| **Weight gain** | Extra food first, then creatine and protein | Gainers: see below |
| **Weight loss** | Protein to fill the gap | Protects muscle; does not burn fat |
| | Caffeine, for training performance | 3–6 mg/kg, 30–60 min before [P: S13] |

**Where the paper differs from your brief**

- **Gainers are not rated as a product.** S22 rates protein and carbohydrate separately and treats gainers as a *convenience* way to get calories. The app labels them "convenient calories", never "strong evidence", and counts them inside the surplus limit (4.6).
- **There is no "weight loss" tier list in S22.** It says caffeine raises energy use and can promote weight loss, but rates caffeine for *performance*. The app will not sell caffeine as a fat burner.
- **Fat burners:** the paper does not rate mixed products. The ingredients it does cover, carnitine and CLA, are tier III. Blends are never suggested.
- **Glutamine, tribulus, ZMA and testosterone-type boosters** are tier III. BCAAs are tier II.

**Safety gates**

```
Blocked by the safety screen (5.2)?                → no supplement suggestions
Takes any medicine, or has heart or kidney issues? → ask a doctor first [A]
Caffeine → start at 3 mg/kg; never above 400 mg/day in total [A];
           not within 8 h of bed (section 8)
Creatine → expect 1–2 kg of water weight [A]; ignore the first 2 weeks
           of weigh-ins when correcting TDEE (5.4) [A]
Always   → "Food first. Choose third-party tested products."
```

---

## 10. Module 6: food database

### 10.1 What I tested on 29 December 2026

| Source | Result |
|---|---|
| Open Food Facts, barcode | Works (Nutella, Lucky Me Pancit Canton BBQ) |
| Open Food Facts, name search | The normal search now needs an account. Their separate Search-a-licious service works. |
| Lucky Me by name | 6 results, **3 with no nutrition values** |
| USDA FoodData Central | Works (egg, chicken breast) |
| PhilFCT | **Not reachable.** The address you sent does not resolve from here. |

### 10.2 Lookup order

Your brief lists one fixed order. I route by **how the user searches** instead, because a strict 1-2-3 would show packaged products first when someone types "egg".

```
Barcode scanned
  1. Our saved copy → 2. Open Food Facts → 3. not found: "Add it from the label" form

Text typed (send after a pause, never on every key)
  1. User's recent and saved foods
  2. PhilFCT local file          Filipino dishes and staples
  3. USDA                        whole foods: Foundation, then SR Legacy
  4. Open Food Facts             branded; moves to step 2 if the text contains a known brand

Homemade dish not found → recipe builder: add ingredients ÷ servings
```

Every result shows its source. Values from different sources are **never averaged**.

### 10.3 One shape for every food

All sources are converted to nutrients **per 100 g of edible portion** (or per 100 ml for drinks).

| Field | Open Food Facts | USDA | PhilFCT |
|---|---|---|---|
| kcal | `energy-kcal_100g`, else kJ ÷ 4.184 | nutrient 1008, else 2048, else 2047 | Energy |
| Protein, fat | `proteins_100g`, `fat_100g` | 1003, 1004 | Protein, Total Fat |
| Carbohydrate | `carbohydrates_100g` | 1005 | Total Carbohydrate |
| Fibre, sugar | `fiber_100g`, `sugars_100g` | 1079, 2000 | if listed |
| Sodium (mg) | `sodium_100g` × 1,000 | 1093 | if listed |

The USDA fallback matters: raw chicken breast has no value under 1008. PhilFCT column names are expected, not confirmed, because I could not open it.

### 10.4 Portion math

```
gramsEaten = weight of the part you eat
             or  weightAsBought × ediblePortionPct ÷ 100      (bones, peel and shells removed)
nutrient   = per100g × gramsEaten ÷ 100
```

Checked with real data: Lucky Me BBQ is 405 kcal per 100 g, so an 80 g pack is **324 kcal**, the same as its label.

### 10.5 Quality checks before saving [A]

| Check | Action |
|---|---|
| Value missing | Store **empty, never 0**, and show "not listed" |
| kcal missing but protein, fat and carbohydrate present | Calculate 4/4/9 and mark "estimated" |
| Any of the 4 main values missing and not calculable | `FOOD_INCOMPLETE`: ask for the label |
| Between −1 and 0 | Set to 0 (USDA has −0.4 g carbohydrate for one chicken entry) |
| Below −1, over 900 kcal, or P + F + C over 105 g | Reject |
| kcal differs from 4/4/9 by over 20% and 20 kcal | `NUTRITION_MISMATCH` warning (skip for alcohol) |

Raw and cooked versions are separate foods, and the app must show which one was picked. A diary entry saves a **copy** of the values, so later database changes never rewrite past days.

### 10.6 Where it runs

```
iPhone app → Supabase Edge Function "food-lookup" (barcode) or "food-search" (words) → saved copy → outside source
```

- **USDA key stays on the server.** USDA switches off keys found in public code. Its limit is 1,000 requests an hour.
- **Open Food Facts limits:** 15 product lookups and 10 searches a minute per IP address. All users share the function's address, so saved copies matter. Keep them 30 days [A].
- It asks apps to identify themselves with a name and contact email. Use a project email, not your personal one.
- Send only the barcode or search words, **never** who is asking.
- If a source is down, use the next one and tell the user.
- A search result shows the calories of one serving when the source lists one, else of 100 g or ml.
- Results where the calories are more than 30% (and 40 kcal) away from 4/4/9 are likely typing mistakes, so they come last [A].

### 10.7 Licences

| Source | Rule |
|---|---|
| Open Food Facts | Credit it. Its share-alike database licence means **keeping its rows in their own table**, not blended with other data. |
| USDA | Public domain (CC0); credit requested |
| PhilFCT | **I could not read its terms.** Get written permission from DOST-FNRI before copying the table. |

**PhilFCT plan:** the import format is ready in `engine_spec.json`, but the seed is **empty**. I will not guess nutrition values for Filipino dishes. Until then, use the recipe builder or labels.

---

## 11. Module 7: exercise database, form and targeting

### 11.1 What each exercise stores

| Field | Example (Romanian deadlift) |
|---|---|
| `jointType` | `compound` or `isolation` |
| `primaryMuscle`, `region` | hamstrings, hip-side |
| `secondaryMuscles` | glutes, lower back |
| `equipment`, `pattern` | free weight, hinge |
| `hardestPosition` | `lengthened`, `mid` or `shortened` |
| `metCode` | 02052 |
| `cues` | The six parts in 11.5 |

The list has 93 exercises: the first 34, and 59 more since 2 January 2027 ([11.6](#116-something-for-every-muscle-and-any-gear)). Their region and position tags come from general anatomy, **not from your papers** [A].

**The specific muscles in each group** (approved on 2026-12-30) are those regions with a name:

| Group | Specific muscles |
|---|---|
| Chest | Upper chest, middle chest, lower chest |
| Back | Lats, middle back, upper traps, lower back |
| Shoulders | Front delts, side delts, rear delts |
| Biceps | Long head, short head, brachialis |
| Triceps | Long head, side head |
| Quads | Rectus femoris, vastus muscles |
| Hamstrings | Upper hamstrings, lower hamstrings |
| Glutes | Gluteus maximus, gluteus medius |
| Calves | Gastrocnemius, soleus |
| Core | Front abs, obliques, deep core |

- They only show where a group's sets went. Levels, XP and the 10-set goal stay per group.
- A set counts **1** for the exercise's own part and **0.5** for a helping part, when the list names one (front, side or rear shoulders, middle or lower back). Other helping sets count for the group only.
- An exercise is listed under the part it works most. It still works the others.

### 11.2 Stretched position: a tiebreaker, not a priority

Your brief asks to **prioritize** stretched-position exercises. Your sources disagree with each other:

| Source | Finding |
|---|---|
| S29 technique review (2024) | Recommends emphasising long muscle lengths |
| S25 review of 8 studies (2025) | May be better, but evidence is mixed; mostly untrained people and mostly quads |
| **S26 meta-analysis of 12 studies (2025)** | **Similar growth** at long and short lengths; differences trivial |

So the app prefers the stretched option **only when two exercises are otherwise equal**. It never replaces an exercise the user likes, and says "may slightly help".

### 11.3 Choosing exercises

```
1. FILTER   equipment available, no pain reported, right skill level
2. GOAL     strength → include the lift being trained, same equipment, same range (S7, S24)
3. COVERAGE each main muscle's regions are trained across the week
4. TIME     under 45 min [A] → compounds first; add isolation where a region is missing
5. TASTE    user's preference
6. TIEBREAK stretched position (11.2)
```

**Compound or isolation?**
- Beginners: lat pulldowns and curls grew the biceps equally (6.1% and 5.8%) [P: S27].
- Trained men: strength gains were similar with either type [P: S28].
- So the choice depends on time, equipment and preference [P: S27]. Using isolation for a **lagging** muscle is reasonable, but neither paper tested it [A].

### 11.4 Variation without randomness [P: S23]

S23 found that some planned variation may help different regions grow, while frequent random changes may hurt progress. It covers 8 studies, all young men, and I could read only the abstract. The numbers below are mine [A].

```
Per muscle per week: 1–3 different exercises
Keep each exercise at least 6 weeks, so load progress (3.4) can be tracked
Redundant = same muscle + region + pattern + hardest position → suggest replacing one

Swap early only for: pain, no equipment, dislike,
                     or 3 sessions without progress despite good sleep and food
User wants to swap sooner → allow it, but show EXERCISE_CHANGED_EARLY
```

### 11.5 Form cards

Every exercise card has the same six parts:

| Part | Default rule | Evidence |
|---|---|---|
| 1. Set up | Standard position for that lift | [A]; S29 found little direct research |
| 2. Brace | Stable body, steady breathing | [A] |
| 3. Lower | **Controlled**, about 2–3 s | Control [P: S29]; seconds [A] |
| 4. Range | **Full range**, reaching a comfortable stretch | Lower body [P: S24]; upper body evidence conflicts |
| 5. Lift | About 1–2 s, little swinging | Seconds [A] |
| 6. Stop if | Sharp pain, or form breaks down | [A] |

- **Whole rep: 2–8 seconds** [P: S29]. Neither a slow lowering nor a slow lifting phase is clearly better.
- **Strength goal:** train the range you want to be strong in, because strength is specific to it [P: S24].
- **Swinging the weight:** no study has directly compared strict and loose form for growth. Say "keeps the work on the target muscle", not "cheating kills gains".
- **Stretched half-reps:** optional for intermediate and advanced users; early evidence only (S29).
- Form cards are general guidance and cannot see the user. Show "stop if it hurts" on every card.

### 11.6 Something for every muscle and any gear

There are 26 specific muscles and 3 kinds of gear, so 78 lists. Before 2 January 2027, 29 of them were empty. Now each one has an exercise whose main work is that muscle, and a test fails if one is ever empty again.

**What the sources say about the new ones:**

| Muscle | Exercise | Finding |
|---|---|---|
| Upper chest | Incline barbell press | At 45 degrees the work moves up toward the collarbone [P: S51] |
| Biceps | Concentration curl | More biceps activity than the 7 others tested [P: S40] |
| Biceps | Self-resisted curl | Curling as hard as possible **without a weight** grew the arms about as much as 70% of max, in 13 people. Strength grew less [P: S41] |
| Triceps | Diamond push-up, kickback, chair dip | The top 3 of 8 exercises [P: S42] |
| Side and rear delts | Bent-arm lateral raise, chest-supported row | Among the highest of 10 exercises [P: S43] |
| Middle back | Inverted row, I-Y-T raise | Among the best 4 of 8 [P: S44] |
| Upper traps | Shrugs | The highest of 10 exercises, with one arm at a time [P: S46] |
| Lower back | Superman | 77 to 82% of the strongest squeeze. Bridges and arm or leg raises stayed under 50% [P: S45] |
| Quads | Bodyweight squat | Muscle thickness grew with bodyweight and with barbell squats, but 13 women are too few to call them equal [P: S48] |
| Quads | Split squat | About the same quad activity as other one-leg squats [P: S52] |
| Rectus femoris | Reverse Nordic curl | Thicker after 8 weeks in 26 people. Nobody trained another way to compare with [P: S50] |
| Hamstrings | Straight-leg bridge | Among the highest of 9 exercises [P: S54] |
| Gluteus medius | Side-lying leg raise, side step-up | Often above 40%, which counts as high, but studies differ a lot [P: S47] |
| Soleus | Any calf raise | Grew about the same standing and seated. The upper calf grew much more standing [P: S49] |
| Front abs | Hanging knee raise, reverse crunch | Among the highest. The versions tested used straps and a sloped bench [P: S53] |

- Most of these measured **muscle activity**, not growth. High activity doesn't prove that a muscle grows more.
- No study here measured the short and long head of the biceps apart for these curls. Which head a curl is listed under comes from the position of the arm: in front of the body for the short head, beside or behind it for the long head [A].
- Push-ups with the feet up or the hands up are listed under upper and lower chest because of the angle, like an incline and a decline press. I found no study that measured those two parts in push-ups [A].
- The exercises that aren't in the table are common ones, listed by general anatomy [A].
- **No gear** may use things from home: a backpack with books, water bottles, a towel, a chair, a step, a heavy table or a wall. The card says when something mustn't slide or tip.

---

## 12. New flags and decisions

### New flags

| Code | Level | When |
|---|---|---|
| `TREAT_OVER_BUDGET` | warn | 9.1 |
| `EATING_PATTERN_CHECK` | warn | 9.2 |
| `EATING_SUPPORT` | pause | 9.2 |
| `SUPPLEMENT_LOW_EVIDENCE`, `CREATINE_WATER_WEIGHT` | info | 9.4 |
| `SUPPLEMENT_ASK_DOCTOR` | block | 9.4 |
| `CAFFEINE_OVER_LIMIT` | warn | 9.4 |
| `FOOD_NOT_FOUND`, `FOOD_INCOMPLETE`, `NUTRITION_MISMATCH` | warn | 10.5 |
| `FOOD_SOURCE_DOWN` | info | 10.6 |
| `EXERCISE_REDUNDANT`, `EXERCISE_CHANGED_EARLY` | info | 11.4 |

`pause` = replace the deficit with maintenance calories.

### Where I changed your brief

| Your brief | What I found | What I did |
|---|---|---|
| "Cheat meals" | The wording itself is linked to risk | Renamed to "planned treat meals" |
| Gainers have strong evidence | Not rated as a product | "Convenient calories" |
| Prioritize stretched-position exercises | Newest meta-analysis: similar growth | Tiebreaker only |
| Fixed 3-source order | Would show packaged food first for "egg" | Order depends on the search type |
| PhilFCT seed file | Site unreachable, terms unknown | Format ready, seed empty |

### New assumptions that matter most

| # | Assumption | Default |
|---|---|---|
| 1 | Treat meals | 1 per week, reserve up to 10% |
| 2 | Eating-pattern check | 2 unplanned meals of ≥1,000 kcal in 14 days |
| 3 | Caffeine ceiling | 400 mg/day |
| 4 | Keep an exercise | At least 6 weeks |
| 5 | Exercise position and region tags | General anatomy |
| 6 | Food quality limits | Section 10.5 |
| 7 | Helper muscle credit | 0.5 set |

### Change to an earlier rule

Section 3.1 used to count **0 sets** for helper muscles. It now counts **0.5**, approved on 2026-12-29. S27 found that pulldowns grew the biceps as much as curls did in beginners, so 0 probably undercounted arms. The paper does not give a number; the 0.5 is an assumption [A].

Lower back used to count for nothing. Since 2026-12-30 it counts toward back, so a Romanian deadlift now gives back 0.5 a set. Sets logged before that keep what they counted for.

---

## 13. How the app uses these rules (30 December 2026)

Everything here is an assumption [A], added while building. The approved rules above stay the same unless it says so.

### 13.1 Next load (3.4)

- **Target reps** follow how the person already trains: up to 6 reps → 5, 7 to 12 → 8, 13 or more → 15, all at RPE 8.
- The first set at the heaviest weight of the last workout counts.
- **Plate step:** 2.5 kg, or 1 kg under 20 kg.
- **Small change to 3.4:** with light weights one step is more than 5%, so rounding down would keep the weight the same forever. The app takes one step once the extra reps cover it: `2.89% × surplus ≥ step ÷ load`.
- Bodyweight adds a rep. A plank or side plank adds 5 seconds.
- "Beginner" = the first workout was logged less than half a year ago.
- After "It hurt", the app leaves that exercise out for 2 weeks.

### 13.2 What to train today (11.3)

- Only muscles that weren't trained in the last 2 days. At most 5 exercises of 3 sets, which stays under 45 minutes. The goal can change these numbers: see 13.13.
- Muscles with the fewest sets this week come first. The aim is 10 sets, or 14 for a muscle the person wants to build. Biceps, triceps, calves and core come a little later, because the big lifts already work the arms.
- An exercise done in the last 6 weeks is kept (11.4). After that: a region that is still missing, a compound lift, then the stretched position as a tiebreak.

**When someone taps a muscle on the body,** the list shows only that muscle, or that part of it, until they let go of it:

- First its own exercises. When there are fewer than 3, exercises that help that muscle fill the list up to 3, with a line that says so.
- For a whole group: the best 2 of every part, so the list stays short. Tapping one part shows all of that part. What was done today and what someone added themselves always stays.
- Under each muscle next to the body: the names of its first 3 exercises that fit the gear.
- With a gym or dumbbells, bodyweight exercises come last and only fill the list up to 3. Things from home, such as a backpack, only show up without gear (11.6).
- Exercises from the last 6 weeks first, then big lifts. Harder ones come last for people who are new to lifting.
- What was done today stays in the list with a tick. What hurt in the last 14 days is left out.

### 13.3 Correcting the calorie goal (5.4)

- **Changed:** 5.4 asks for 3 weigh-ins a week. Lin asks for one, on Saturday, so it needs at least 4 weigh-ins over at least 28 days, and food logged on 70% of those days.
- Because one weigh-in a week jumps around, each correction goes only halfway, at most 200 kcal a day, and never under 1,200. Changes under 50 kcal are skipped.
- It never changes a goal that was set by hand. The first 14 days after a first creatine log are skipped (water weight).
- The person sees every change and can undo it with one tap.

### 13.4 Treat meals and big meals (9.1, 9.2)

- Meals a day start at 3, not 4, because the app counts breakfast, lunch and dinner. The person can change it from 3 to 6.
- Foods logged within an hour of each other count as one meal. Days where everything was logged at once are skipped.
- Foods added on a later day are left out of the big meal check, because nobody knows when they were eaten.
- A big meal is 1,000 kcal, or 1.5 × the usual meal if that is more (the same limit as 9.1).
- **Not built:** the "next day under 1,200 kcal, or extra exercise" sign from 9.2. A day with little food is usually a day that wasn't logged, so the app can't tell.
- "Yes, it felt out of control" sets calories to maintenance, removes treat meals, and turns off weigh-ins and the weight-shaped body. Streaks stay, because they never count calories.

### 13.5 Meal ideas and feelings (6, 9.3)

- A meal idea is protein + carb + vegetable, or fruit in the morning, from the Food Bank. Its size is the calories left ÷ meals left, at most 1.15 × the usual meal.
- Pork is only suggested to people who said they eat it. Someone who only ticked beans or eggs gets no meat or fish.
- No calorie numbers for people under 18, or who ticked a health reason.
- "Most days for 2 weeks" = 9 of the last 14 days.
- Close to bedtime the only tip is to sleep. No coffee tip for people under 18, or who ticked a health reason.

### 13.6 Rest timer (3.2)

- After a set is ticked off, Lin counts down 2:00 for exercises that work several joints and 1:30 for the rest. The person can change both, or turn it off.
- These lengths are common gym habits, **not from your papers**.

### 13.7 Progress for each exercise (3.3)

- The best set of a workout is the heaviest one, and with the same weight the one with the most reps. Without weight it is the most reps, and for planks the longest time.
- The estimated one-rep max uses the 2.89% per rep from 3.3. It only counts sets at RPE 7 or higher where the person could have done at most 10 reps in total, because the estimate gets worse above that.
- "New best" needs an earlier workout to beat, so the first one never counts.

### 13.8 Cardio

- Runs and rides count as a workout for the week. Walks only add exercise minutes.
- No calories are shown, because the maintenance calories in section 2 already include how active someone is. Adding them again would count them twice.
- Cardio gives no XP, because the levels are about muscles.
- Speeds above 25 km/h for a run, 10 for a walk and 60 for a ride are asked about, because they are probably typos. A "fastest" needs at least 1 km.

### 13.9 Streak warning

- Sent once, at 20:00 unless the person picks another time. Only when yesterday had a finished goal and today has none yet.
- Never sent to people who ticked a health reason, or who said a big meal felt out of control (6, 9.2).

### 13.10 Barcodes

- Numbers come from Open Food Facts, which anyone can edit, so the person always checks them before saving. A number that isn't there stays empty and is never guessed.
- Everyone shares one limit there, so Lin asks at most 12 times a minute. A found product is kept for 30 days, and an unknown one is asked again after a day.

### 13.11 Supplements (9.4)

- The guide asks about medicine and about heart or kidney conditions every time, and doesn't save the answer. A yes, being under 18, or a health reason in the questions leads to "ask your doctor first" instead of a list.
- The protein gap is the goal minus the average of the last 7 days, using only days with food. It needs 3 of those days, and a gap of 5 g or less counts as none.
- The caffeine tip is 3 mg per kg, at most 400 mg a day, and not in the last 8 hours before bedtime.

### 13.12 Your own exercises

- Up to 50. The person picks the muscle it trains and the helpers, and it counts exactly like the ones on the list.

### 13.13 The question after each weigh-in

After a weigh-in Lin asks "Do you want to…" with six goals. The last answer is already picked. The answer sets calories, protein, steps, workouts, cardio, what to train and the meal ideas.

| Goal | Calories | Protein | Sets a week per muscle (one to build) | Exercises | Workouts a week | Cardio a week | Steps a day |
|---|---|---|---|---|---|---|---|
| Lose weight | cut from 4 | 4.2 | 8 (12) | 4 | 3 | 250 min | 10,000 |
| Lose weight and gain muscle | smaller cut | top of 4.2 | 10 (14) | 5 | 3 | 150 min | 10,000 |
| Maintain weight | what you burn | 1.6 g/kg | 10 (14) | 4 | 3 | 150 min | 8,000 |
| Gain weight | surplus from 4.6 | 1.6 g/kg | 10 (14) | 5 | 3 | 150 min | 8,000 |
| Gain muscle | what you burn, or a surplus if the dream weight is higher | 2.0 g/kg | 12 (16) | 5 | 4 | 150 min | 8,000 |
| Gain weight and gain muscle | surplus from 4.6 | 2.0 g/kg | 12 (16) | 5 | 4 | 150 min | 8,000 |

**What the papers say**

- Adults need 150 to 300 minutes of moderate movement a week, or half of that if it is hard, plus strength training on 2 days or more [P: S30]. So nobody gets less than 150, and a minute of running counts as two.
- 150 to 250 minutes a week gives only a small weight loss. More than 250 gives a clear one [P: S31]. So losing weight gets 250.
- More steps help up to 8,000 to 10,000 a day under 60, and 6,000 to 8,000 from 60 on [P: S32]. So from 60 on, the goal is never over 8,000.
- Eating about 500 kcal a day too little stops muscle growth [P: S33]. So losing weight and gaining muscle never cuts more than 500.

**What I chose** [A]

- The smaller cut: 5% for lean people, 10% for older people, 15% for beginners, 20% for beginners with more body fat. These are inside the ranges of 4.5.
- The sets, exercises and workouts for each goal. For the two muscle goals, the first 2 big lifts get a 4th set, so a workout has at most 17 sets.
- Cardio left for the week is split over the days left: 15 to 45 minutes at a time. Lin suggests what someone did most in the last 6 weeks, or a walk. For gaining weight it is always an easy walk.
- Meal ideas for losing weight prefer the bigger serving of vegetables, and less than 35% of the calories from fat. For gaining they prefer foods with more calories in fewer grams, up to 1,000 kcal a meal.

**How a goal changes**

- The plan uses the average weight of the last 7 days, because one weigh-in jumps around.
- **Same answer:** calories change at most 200 at a time (4.7). Changes under 50 kcal or 5 g of protein are skipped.
- **Another answer:** the new numbers count right away.
- A dream weight that no longer fits the goal is asked again. Losing is off when it would lead to a BMI under 18.5.
- A number that was set by hand stays. Lin shows its own number next to it, with a button to use it.
- A day or week that was already reached stays reached, even when the new goal is higher.
- The start of the 4 weeks in 13.3 doesn't move, so weighing in every week doesn't stop that correction.
- Everything can be undone at once.
- Not asked: people under 18, people who ticked a health reason, and when an earlier day is fixed. For them, and for people who skipped the questions, training stays as in 13.2 and there is no cardio goal.

**When a question was skipped**

Each of the first 6 questions can be skipped on its own.

| Skipped | What Lin does |
|---|---|
| Weight, height, age, sex or normal day | No plan. The daily goals stay as they are: 2,000 kcal and 100 g of protein at the start. The last screen says what is missing. |
| Weight, height or age | No BMI, and no question about a dream weight, because Lin can't tell which weights are healthy |
| Dream weight, with a goal to lose or gain weight | Calories for staying at the weight now (2.2). The next weigh-in asks for the dream weight. |
| Goal | Calories, steps and workouts as for "Maintain weight", with no cardio goal. The next weigh-in asks for the goal. |
| Days, foods or muscles | The same as choosing none |

- Losing is off when it would lead to a BMI under 18.5, also without a dream weight.
- An age under 18 or a health reason that was filled in still counts when the rest of that question is skipped.

### 13.14 Homemade dishes and recipes

- One serving is everything that went in, divided by the number of servings. If the person weighed the finished dish, a portion in grams is that part of the whole.
- **Raw weights go in, nothing is added or taken away for cooking.** Water that boils off changes the weight but not the calories, which is why weighing the finished dish works. Two things are ignored: fat that is poured away, and vitamins and salt that get lost. So calories can be a little too high for food that is drained.
- When an ingredient doesn't list a number, such as sugar, the dish shows "at least" for it. A missing number never counts as 0.
- The numbers of the raw ingredients come from USDA FoodData Central, like the other starter foods (10).
- The built-in recipes were written for Lin and don't come from your papers. Their calories are worked out the same way. With recipes from the AI, the AI only picks the ingredients and the amounts, and Lin does the math.
- Every recipe with raw meat, fish or eggs says how to tell that it is cooked through, because undercooked food can make someone ill.

### 13.15 Saved workouts and copied food

- Starting a saved workout fills in the sets of the last time. The advice from 13.1 stays next to it. A set only counts once the person saves it, so skipped exercises add nothing.
- Food copied from the day before keeps its time of day. Otherwise a whole copied day would look like one big meal in the check from 13.4.
- A recent food that is added again gets the time it was added.

### 13.16 Swapping an exercise (11.3, 11.4)

- First come exercises for the same part of the muscle, then other parts of it. Exercises that only help that muscle are shown when there are fewer than 3 others, because their sets count half (3.1).
- Other parts of the muscle only fill the list up to 8.
- Left out: what hurt in the last 14 days, what was done today, and what comes later in the same workout.
- A swap is for today. To change it for good there is a tick, which reminds people that about 6 weeks with one exercise makes progress easier to see (11.4).

### 13.17 Warm-up sets

```
set 1 = 40% of today's weight × 6        set 2 = 80% of today's weight × 6        [P: S34]
rest 60 s after set 1, and the normal rest after set 2                            [A]
```

- S34 tested this on 40 trained men with 3 × 6 at 80% of their max. Both warm-up sets together worked best for the bench press, and the 80% set alone for the squat. The 40% set alone was the weakest. The app keeps both for every big lift, so there is one rule to remember [A].
- S35 recommends warming up with the lift itself, mainly before heavy weights. It found no proof that warming up prevents injuries, so the app never says that.
- When the muscle already did an exercise today, only the 80% set is left. In S36 (22 men) warming up again helped the squat after the bench press, but not the bench press after the squat [D, then A].
- Only for big lifts, from 10 kg and up to 15 reps. A barbell never goes below 20 kg [A].
- Warm-up sets are not saved and don't count as sets or XP, because they are far from hard (3.1).

### 13.18 The weekly recap

- Shown on Sunday for this week and on Monday for last week.
- Averages only use days with something logged, and leave out today because it isn't over. The app says how many days that were, so 2 logged days don't look like a whole week.
- The weight is the average of the week's weigh-ins, compared with the last earlier week that has one, up to 8 weeks back.
- Nobody under 18 and nobody with a health reason sees calories or weight here.
- It says what happened and never judges a number.

### 13.19 Cheers

- One flame a day for each friend. It only reacts to what friends can already see: the streak and whether today is locked in.
- No counts, no ranking and no XP for it. A cheer disappears after 3 days.

### 13.20 Workout plans

**Which plan is best?** None, when the number of sets is the same:

| Source | Finding |
|---|---|
| **S37 meta-analysis of 14 studies, 392 people (2024)** | Split and full body gave about the same strength and muscle |
| S38: 50 women new to lifting, 12 weeks | No difference between 2 full-body days and 4 upper/lower days |
| S39: 67 people new to lifting, 8 weeks | No difference between training a muscle 2 or 4 times a week |

So the app says "pick the days you can keep up" [P: S37], and recommends by the workout goal [A]:

| Workouts a week | Plan | Why |
|---|---|---|
| 1 to 3, or when too much hurts for the others | Full body A, B | A missed day costs the least |
| 4 | Upper A, Lower A, Upper B, Lower B | Everything twice |
| 5 | Push, Pull, Legs, Upper, Lower | Everything twice |
| 6 or 7 | Push, Pull, Legs, two rounds | Everything twice |

Upper, Core, Legs is there for people who want it. It trains the upper body once a week, and the app says so.

**Whose turn it is** [A]. The workouts come one after the other, whatever day it is:

```
a workout counts when at least half of its exercises were done that day, also when they were logged without the plan
next = the one after the last workout that counted
picking another one for today → the plan goes on after that one
most of its muscles were trained yesterday → say that resting is fine
```

**Filling a workout** [A]. Every kind of day is a list of muscles, the most important first. For each one the app takes the exercise that fits best:

```
+4 the right part of the muscle    +3 done in the last 6 weeks    +1.5 big lift    +0.3 stretched position (11.2)
−2.5 already in another workout of the plan, so Upper A and Upper B differ
−2   a bodyweight exercise, when there is a gym or there are dumbbells (not for one done in the last 6 weeks)
never: no gear for it, hurt in the last 14 days, twice in one workout
```

- Exercises that are harder to learn are only for people who did them before, or when a muscle would be left out otherwise.
- A muscle someone wants to build moves up 3 places and gets one more exercise when there is room.
- A workout has one exercise more than 13.13 gives for the goal (5 or 6), and not that extra one from 6 workouts a week. With 3 sets each that is about 45 minutes: 45 seconds for a set, and the rest time from Settings.
- More than 20 sets a week for a muscle → a note about recovery (3.1). Only 6 days of Push, Pull, Legs gets there, for the shoulders.

### 13.21 Losing XP, and the redemption streak

A game rule, not science: nobody gets weaker on day 8. The muscle levels and the 3D body therefore never drop, only the overall level.

```
streak to lose     = a goal reached 3 days in a row
loss               = 50 XP of the overall level after 7 whole days without a goal
redemption streak  = a goal reached 3 days in a row after that → half of it comes back
```

- It costs 50 XP once, however long the break is. There is nothing more to lose until there is a new streak of 3 days.
- One goal within those 7 days is enough to keep everything. The app warns on day 6 and day 7, and sends a notification on the evening of day 6.
- Any goal counts, such as water, steps or sleep. Nobody has to train, and it never depends on eating less.
- Never more than someone has. Half of an odd number is rounded up.
- Nothing is saved for it. It follows from the days that were logged, so fixing an earlier day also fixes the XP.
- Days before 3 January 2027, when this came out, never count as missed.
- People who told the app that a doctor should set their goals don't lose XP, the same as with the streak warning.
