# @diatia/diet

The data and the model of the least-cost diet: the regional food data sets,
the supplements, the nutrients, the food taxonomy, the recommended-intake
presets, the food filters and limits, currency conversion, and the function
that solves a diet variation.

API reference: [docs/api/diet](../../docs/api/diet/index.html). The types
are in [@diatia/shared](../shared/README.md). The data sets come from the
[data pipeline](../../scripts/data/README.md).

## Contents

- [Usage](#usage)
- [Data sets](#data-sets)
- [Supplements](#supplements)
- [Nutrients](#nutrients)
- [Taxonomy and filters](#taxonomy-and-filters)
- [Food limits](#food-limits)
- [Presets](#presets)
- [Model](#model)
- [Sensitivity: shadow prices and reduced costs](#sensitivity-shadow-prices-and-reduced-costs)
- [Infeasible variations](#infeasible-variations)
- [Currency](#currency)
- [Tests](#tests)

## Usage

```ts
import {
    datasetById,
    effectiveLimits,
    emptyFilters,
    presetIdFor,
    RATES_SNAPSHOT,
    resolvePreset,
    solveDiet,
    supplementFoods,
    withoutConflicts,
} from "@diatia/diet"

const dataset = datasetById( "fr" )
const foods = [ ...dataset.foods, ...supplementFoods( dataset.currency, RATES_SNAPSHOT ) ]
const { targets } = resolvePreset( presetIdFor( "efsa", "female" ) )

const outcome = solveDiet(
    {
        targets : withoutConflicts( targets ),
        filters : {
            ...emptyFilters(),
            excludedKinds  : [ "beef" ],
            excludedTraits : [ "canned" ],
            supplements    : [ "supplement-b12" ],
        },
        limits: effectiveLimits( foods, { eggs: 100 } ),
    },
    foods,
)

if ( outcome.status === "optimal" ) {
    outcome.costPerDay // in the data set currency (EUR)
    outcome.items      // the foods of the diet, largest cost first
}
```

`solveDiet` returns one of three outcomes: `optimal` (a
[`DietSolution`](../shared/src/diet.ts)), `infeasible` (a
`DietInfeasibility`) or `error` (a solver failure).

## Data sets

Source: [`src/datasets.ts`](src/datasets.ts) and the generated modules in
[`src/datasets/generated/`](src/datasets/generated). Do not edit the
generated modules. Run `pnpm data:build` to make them again.

| ID   | Name            | Foods | Currency | Main price source    |
| ---- | --------------- | ----- | -------- | -------------------- |
| `us` | United States   | 77    | USD      | BLS average prices   |
| `fr` | France (Europe) | 78    | EUR      | INSEE average prices |
| `au` | Australia       | 78    | AUD      | ALDI shelf prices    |

Each [`Food`](../shared/src/foods.ts) has:

- `nutrientsPer100g`: the amount of each nutrient in 100 g of the edible
  part, or `null` when the table has no value;
- `pricePerKg`: the price of 1 kg **as purchased**, in the data set
  currency;
- `ediblePortion`: the edible fraction of the purchased weight (for example
  0.8 for bananas);
- `kinds` and `traits`: the food kinds (for example `beef`) and processing
  traits (`canned`, `processed`, `refined-sugar`);
- `unit`: the counting unit of a food that people count (for example
  `{ one: "egg", many: "eggs", grams: 50 }`), or `null`;
- `defaultLimit`: the default maximum edible grams per day, or `null`;
- `price`: the price source (`bls`, `ers`, `insee`, `aldi`, `open-prices`,
  `converted`, `estimate` or `user`), its period and a detail text.
  `PRICE_SOURCE_LABELS` and `PRICE_SOURCE_SHORT_LABELS` have labels for each
  source.

`nutrientCoverage` of a data set counts the foods with a value for each
nutrient. `RATES_SNAPSHOT` has the ECB exchange rates of the build day.

## Supplements

Source: [`src/supplements.ts`](src/supplements.ts).

`SUPPLEMENTS` defines 27 supplements in three categories
(`SUPPLEMENT_CATEGORIES`):

| Category    | Supplements                                                            |
| ----------- | ---------------------------------------------------------------------- |
| Combination | Multivitamin & minerals, vitamin B complex (B-50), calcium + D3, D3 + K2 |
| Vitamin     | A, C, D3, D2, E, K1, K2, B1, B2, B3 (niacinamide), B5, B6, folic acid, B12 |
| Mineral     | Calcium, iron, magnesium, potassium, zinc, copper, manganese, selenium, iodine |

Each definition has a **dose unit** (`µg`, `mg`, or `%` for a combination
product), a **label dose** (the dose of one typical tablet, for example
250 µg of vitamin B12), a dose step, an estimated price of the label dose,
and the nutrients of the label dose. The dose is the amount of the active
ingredient (for example elemental calcium), not the mass of the tablet. A
combination product has no single ingredient, so its dose is a percentage of
the label dose (100% is one tablet). A test makes sure that each vitamin and
each mineral (except sodium and phosphorus) has a single supplement.

`supplementFoods( currency, rates, userPrices )` returns the supplements as
`Food` records of the `supplements` group with a `dose`
(`SupplementDose` in [`@diatia/shared`](../shared/README.md)). In the
model, **one gram of a supplement is one dose unit**
(`GRAMS_PER_DOSE_UNIT`), so the model uses a supplement like any other food:
its nutrients per 100 g are the nutrients of 100 dose units, and its daily
amount is its dose. The default limit is the label dose. Prices are
estimates of typical store-brand prices in US dollars (source `estimate`),
converted to the data set currency, or the prices of one dose unit in
`userPrices` (source `user`). `doseUnitPrice( food )` gives the price of one
dose unit, and `labelDoseOf( id )` gives the label dose of a supplement.

A supplement is removed unless `filters.supplements` has its ID. Only the
added supplements count for the available nutrients, so a supplement can add
a nutrient that the data set has no data for (for example iodine in the US
data). The web app gives each added supplement a **fixed amount** (its daily
dose, see [Model](#model)), so the diet takes exactly that dose.

## Nutrients

Source: [`src/nutrients.ts`](src/nutrients.ts).

30 nutrients in three categories, in display order:

| Category                  | Nutrients                                                                                                    |
| ------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Energy and macronutrients | energy (kcal), protein, carbohydrate, fat, saturated fat, sugars, fibre (g)                                  |
| Vitamins                  | A, D, K, folate, B12 (µg); C, E, thiamine, riboflavin, niacin, B6, pantothenic acid (mg)                     |
| Minerals                  | sodium, calcium, iron, magnesium, phosphorus, potassium, zinc, copper, manganese (mg); selenium, iodine (µg) |

Each nutrient has `essential`, `defaultEnabled` and `toggleable` flags.
Energy is always on. The essential nutrients with good table coverage are on
by default. Carbohydrate, fat, sugars, copper, manganese, iodine and vitamins
D, K and pantothenic acid are off by default, because the tables have gaps or
because they are usually limits, not targets.

`conflictingNutrients( targets )` lists the nutrients that are on and have a
minimum above their maximum. `withoutConflicts( targets )` turns them off,
so the rest of the targets can still give a diet while the user fixes them.

## Taxonomy and filters

Sources: [`src/taxonomy.ts`](src/taxonomy.ts), [`src/filters.ts`](src/filters.ts).

Each food has:

- one **food group** (12 groups and the supplements group);
- zero or more **food kinds** (48 kinds, for example wheat, leafy greens,
  citrus, beef, salmon, canned fish, olive oil). Each kind belongs to one
  food group and, for animal foods, to one animal source. `kindsOfGroup` and
  `kindsOfAnimalSource` list them, so the app can show "beef" inside both the
  Meat group chip and the Meat animal-source chip;
- zero or more **plant families** (20 botanical families and plant groups);
- zero or more **animal sources** (meat, poultry, fish, shellfish, dairy,
  eggs);
- zero or more **allergens** (gluten, peanut, tree nut, soy);
- zero or more **processing traits** (canned, processed, refined sugar).

A filter removes a food when **any** of its properties is in an exclusion
list (`DietFilters`), or when its ID is in the excluded foods.
`exclusionReasons` lists all the reasons for a food. `hasNoFilters` ignores
the supplements (they add foods), and `withoutExclusions` keeps the
supplements but clears all exclusions. The four **diet styles** (omnivore,
pescatarian, vegetarian, vegan) are presets of the excluded animal sources.

`emptyFilters()` removes nothing. `defaultFilters()` gives the filters of a
new variation in the app: no grains and no legumes
(`DEFAULT_EXCLUDED_GROUPS`), and no canned, processed or refined-sugar
foods.

## Food limits

Source: [`src/limits.ts`](src/limits.ts).

A food limit is the maximum edible grams per day. A variation stores only
its changes to the defaults (`FoodLimitOverrides`: a number, or `null` for
no limit). `effectiveLimits( foods, overrides )` makes the `FoodLimits` of a
solve, and `limitOf` and `isLimitChanged` give the state of one food. A
limit of 0 removes the food.

## Presets

Source: [`src/presets.ts`](src/presets.ts).

| Family ID    | Presets                                | Authority                    | Year |
| ------------ | -------------------------------------- | ---------------------------- | ---- |
| `us-dri`     | `us-dri-male`, `us-dri-female`         | US/Canada DRI (RDA values)   | 2019 |
| `us-fda-dv`  | `us-fda-dv`                            | US FDA Daily Values (labels) | 2016 |
| `uk-rni`     | `uk-rni-male`, `uk-rni-female`         | UK COMA RNI                  | 1991 |
| `eu-nrv`     | `eu-nrv`                               | EU NRV (labels)              | 2011 |
| `efsa`       | `efsa-male`, `efsa-female`             | EFSA DRV                     | 2017 |
| `anz-nrv`    | `anz-nrv-male`, `anz-nrv-female`       | NHMRC NRV                    | 2017 |
| `who-fao`    | `who-fao-male`, `who-fao-female`       | WHO/FAO RNI                  | 2004 |
| `codex-nrv`  | `codex-nrv`                            | Codex NRV-R (labels)         | 2017 |
| `india-icmr` | `india-icmr-male`, `india-icmr-female` | ICMR-NIN RDA                 | 2020 |
| `japan-dri`  | `japan-dri-male`, `japan-dri-female`   | Japan DRI                    | 2020 |
| `china-dri`  | `china-dri-male`, `china-dri-female`   | Chinese DRIs                 | 2013 |
| `stigler-1943` | `stigler-1943`                       | NRC (the original problem)   | 1943 |

A **family** groups the presets of one source; its ID is the preset ID
without the `-male` or `-female` suffix. `PRESET_FAMILIES` lists them,
`presetIdFor( familyId, sex )` selects the preset for a sex (or the single
preset of a family with one set of values), `familyOfPreset` finds the
family of a preset, and `hasSexVariants` tells if a family has values for
men and women.

A preset gives only the values that its source publishes. A value that the
source does not give comes from the `fallbackPresetId` chain (usually the
US/Canada DRI of the same sex). `resolvePreset` returns the targets and the
origin of each value, so the app can say "Target from the DRI preset".

The `stigler-1943` preset turns on only the nine original nutrients
(`enabledOnly`). Its vitamin A minimum is 1500 µg RAE, the modern
equivalent of 5000 IU of mostly beta-carotene.

These conventions apply:

- **Energy** is a typical value for a moderately active adult.
- **Carbohydrate** and **fat** ranges are the acceptable ranges as a share of
  the preset energy, in grams. **Saturated fat** and **sodium** are caps.
- **Vitamin A** is in µg retinol (activity) equivalents.

Each preset is a summary for one reference adult. Do not use the values as
medical or dietary advice.

## Model

Source: [`src/model.ts`](src/model.ts).

The decision variable `x_f` is the daily amount of food `f` in edible
100 g portions. The cost of one portion is
`c_f = pricePerKg / ediblePortion / 10`. With `n_{i,f}` the amount of
nutrient `i` in 100 g of food `f`, `L_f` the limit of food `f` in grams and
`F_f` its fixed amount in grams (`DietProblem.fixed`, for example a
supplement dose, where one gram is one dose unit):

```text
minimise   Σ_f c_f · x_f
subject to Σ_f n_{i,f} · x_f >= min_i   for each enabled nutrient with a minimum
           Σ_f n_{i,f} · x_f <= max_i   for each enabled nutrient with a maximum
           x_f <= L_f / 100             for each food with a limit
           x_f  = F_f / 100             for each food with a fixed amount
           x_f >= 0
```

- Only the allowed foods with a price, and a limit or fixed amount above 0,
  become variables. A fixed amount replaces the limit of its food.
- A food with no value for a nutrient counts as zero. A nutrient that no
  food of the data set (or of the added supplements) has data for gets no
  row (`availableNutrients( dataFoods( foods, filters ) )`).
- A minimum of zero or less gives no row.
- Each row is divided by its bound, so all right sides are 1 (or 0 for a cap
  of 0). This keeps the tableau values near 1.

The edible weight of a food is `100 · x_f` g, and the purchased weight is
that divided by `ediblePortion`. `DietSolution.constraints` gives the number
of rows; a fixed food has `fixed: true` in its `DietItem`.

## Sensitivity: shadow prices and reduced costs

- **Shadow price of a minimum** (`minShadowPrice`): the extra daily cost for
  each extra unit of that minimum. It is the dual of the row, divided by the
  row scale. It is zero when the minimum does not bind.
- **Shadow price of a cap** (`maxShadowPrice`): zero or less. A higher cap
  can only make the diet cheaper.
- **Shadow price of a food limit** (`limitShadowPrice` of a `DietItem`): the
  change of the daily cost for each extra edible gram of the limit, zero or
  less. `atLimit` tells if the food is at its limit.
- **Price cut to enter** (`priceDropToEnter`): for a food that the diet does
  not use, the reduced cost is `d = c − y · n` (with the shadow prices `y`).
  The price must fall by the fraction `d / c` before the food can enter the
  diet.

## Infeasible variations

When no diet meets the bounds, `diagnoseInfeasibility` solves an elastic
program. Each nutrient row gets a non-negative slack (`+s` on a minimum,
`−s` on a cap), and the objective is the sum of the slacks (relative,
because the rows are scaled) plus a very small cost term. The food limits
and fixed amounts stay hard rows. The result gives:

- `conflicts`: nutrients with a minimum larger than the cap;
- `unsupplied`: nutrients with a minimum that no allowed food gives;
- `shortfalls`: each bound that the closest diet misses, with the target,
  the closest intake and the relative miss;
- `atLimit`: the foods that the closest diet uses up to their limit.

## Currency

Source: [`src/currency.ts`](src/currency.ts).

`convertCurrency( amount, from, to, rates )` converts through the base
currency of the rates (EUR for the ECB rates). It returns `null` when a rate
is missing. The model always works in the data set currency; the app
converts only for display.

## Tests

The tests are in [`testing/unit/diet`](../../testing/unit/diet). They use no
mocks.

- **The classic result** ([`model.test.ts`](../../testing/unit/diet/model.test.ts)):
  a fixture of the 77 Stigler foods
  ([`stiglerFoods.ts`](../../testing/unit/fixtures/stiglerFoods.ts)) in the
  new food format. The original problem costs $39.661732 a year with the five
  foods and the annual spends of the OR-Tools (GLOP) solution.
- **Sensitivity**: each shadow price is equal to a finite difference of the
  cost. A candidate food enters the diet when its price falls by a little
  more than `priceDropToEnter`, and it does not enter when it falls by a
  little less.
- **Food limits**: a limited food stays at its limit, its limit shadow price
  matches a finite difference, a limit that does not bind has no effect, a
  limit of 0 removes the food, and an infeasibility report lists the foods
  at their limit.
- **Fixed amounts**: a fixed food uses exactly its amount, a fixed amount
  replaces the limit, a fixed amount of 0 removes the food, and the row
  count includes the fixed row.
- **Variations**: a food-group filter, a binding cap with a negative shadow
  price, a disabled bound, the edible-portion cost, and no bounds at all.
- **Infeasibility**: unsupplied nutrients, a minimum above its cap, and the
  closest diet for an unreachable combination.
- **Data sets** ([`data.test.ts`](../../testing/unit/diet/data.test.ts)):
  unique IDs, plausible prices, edible portions, units and default limits,
  energy for every food, no negative values, correct coverage counts, a diet
  for the main presets in each data set (with no filters, with the default
  limits, and with the default filters and limits), a vegan diet with
  vitamin B12 off, and a vegan diet without processed foods that gets B12
  from a supplement (at most the label dose).
- **Supplements**: unique IDs, a known dose unit, a positive label dose,
  step and price, one nutrient for each single supplement, the label
  nutrients for the label dose, the label dose as the default limit, a
  single supplement for each vitamin and mineral (except sodium and
  phosphorus), and a user price per dose unit.
- **Taxonomy and filters**: every group, family, kind and trait has foods,
  each kind is in its food's group, supplements are removed until added and
  add their nutrients to the available ones, and kind and trait filters
  remove the right foods.
- **Presets**: unique IDs, existing fallbacks, a value for every nutrient,
  the Stigler preset with nine nutrients, and the 12 families with a preset
  for each sex.
- **Conflicts and currency**: conflicting bounds are found and turned off;
  conversion goes through the base currency, with `null` for an unknown
  currency.

Run them from the repository root with `pnpm test`.
