# Diatia

**▶ Open the app: <https://diatia.blipk.workers.dev/>** (it works in the
browser, with no account and no installation)

Diatia finds the least-cost daily diet that meets a set of nutrient targets.
In 1945 George Stigler asked this question for 77 foods and 1939 prices.
Diatia asks it again with common foods of today, current prices and modern
recommended intakes. Change the targets, the foods, the limits or the
region, and you see the new least-cost diet immediately.

[![Diatia with the United States data set and the US DRI targets for a man: the food filters at the top, the cost of $5.89 a day, the diet table with the amount, limit, cost and price of each food, the foods that the diet nearly chose, and the 30 nutrients with their intake, meter and minimum and maximum fields.](docs/images/diatia-light.png)](https://diatia.blipk.workers.dev/)

## Contents

- [What you can do](#what-you-can-do)
- [Start the app](#start-the-app)
- [Deploy](#deploy)
- [How it works](#how-it-works)
- [Development](#development)
- [Data sources and limits](#data-sources-and-limits)
- [Licence](#licence)

## What you can do

### Choose a region and a currency

The header has two selectors:

- **Foods & prices**: the data set. Each one has about 80 common foods with
  the nutrients of a national food table and current local prices.

  | Data set      | Nutrients              | Main prices                     |
  | ------------- | ---------------------- | ------------------------------- |
  | United States | USDA FoodData Central  | BLS average prices              |
  | France        | ANSES Ciqual 2025      | INSEE average consumer prices   |
  | Australia     | FSANZ AFCD Release 3   | ALDI Australia shelf prices     |

- **Currency**: show all money in the currency of the data set or in one of
  about 30 other currencies (ECB reference rates).

On your first visit, the app uses the time zone of your browser to select
the nearest data set, your local currency and the presets of your region.
After that, it keeps your own choices.

When a price comes from a different source than the main one (for example a
crowd-sourced Open Prices median), the tables show a small tag with the
source.

### Choose targets from around the world

The preset picker at the top of the main area has 12 sources of recommended
daily intakes. The presets of your region are at the top. The **Man** /
**Woman** switch beside the picker selects the values for the reference
adult; it is off for sources with one set of values for all adults.

| Region                  | Presets                                      |
| ----------------------- | -------------------------------------------- |
| United States & Canada  | DRI, FDA Daily Values                        |
| United Kingdom          | Reference Nutrient Intakes                   |
| European Union          | EU NRV (labels), EFSA DRV                    |
| Australia & New Zealand | Nutrient Reference Values                    |
| International           | WHO/FAO RNI, Codex NRV                       |
| India                   | ICMR-NIN RDA                                 |
| Japan                   | Dietary Reference Intakes                    |
| China                   | Chinese Dietary Reference Intakes            |
| Historical              | Stigler 1943 (the nine original nutrients)   |

When a source gives no value for a nutrient, the preset uses the value of a
related preset, and the notes of the nutrient tell you which one.

### Set the nutrient targets

The **Nutrients per day** section has 30 nutrients in three columns: energy
and macronutrients, vitamins, and minerals. For each nutrient you can:

- set a **minimum** and a **maximum** (for example a cap on sugars or
  sodium, or a range for fat);
- **switch it off** to leave it out of the problem.

Each row shows the intake, the percentage of the target and a meter. Point
at the meter, its target tick or its cap tick to see the value. A tag marks
a bound that sets the cost ("binds"). The **i** button of the row gives the
details: what a 10% higher minimum costs a year, the main food sources,
missing data, and where the target comes from.

When a minimum is above its maximum, the row turns red and shows a **!**
icon; point at it to read the error. The diet leaves that nutrient out until
you fix it.

Every number field works in three ways: type a value, turn the mouse wheel
over it to move it one step (Shift for ten steps), or press and drag it
sideways or up and down.

Most essential nutrients are on by default. Less common ones (for example
copper, manganese, vitamin K) are off by default. An essential nutrient that
you switch off gets a warning tag. **Reset targets** goes back to the
preset.

### Remove foods

The filter bar below the header has tabs with icons:

- **★ Favourites**: the chips and foods that you keep at hand (see below).
- **Food groups**: grains, vegetables, fruits, legumes, nuts & seeds, dairy,
  eggs, meat, poultry, seafood, fats & oils, sweets & snacks.
- **Plant families**: nightshades, alliums, brassicas, legumes, gourds and
  15 more botanical families.
- **Animal sources**: meat, poultry, fish, shellfish, dairy and eggs.
- **Allergens**: gluten, peanut, tree nuts and soy.
- **Processing**: canned foods, processed foods (breads, cereals, processed
  meats, spreads, snacks) and foods with refined sugar.
- **Supplements**: see below.
- **Foods**: search the foods, remove or allow each one, and set its daily
  limit.

A new variation starts without **grains**, **legumes**, and **canned,
processed or refined-sugar** foods. Check those chips to allow them again,
or click **Allow all**.

A chip with an arrow inside its right side has **kinds**: open it and its
kinds slide out, attached to it in one strip, so you can remove one kind
only. For example, open **Meat** and remove **Beef** but keep pork and lamb;
open **Fish** and remove **Canned fish**; open **Fats & oils** and keep only
olive oil.

The **Diet style** menu sets the animal sources in one step: omnivore,
pescatarian, vegetarian or vegan. You can also remove a food directly from
the diet table with its 🚫 button.

### Keep favourites

Double-click any chip or food (or press **F** when it has the focus). The
chip changes into a **★ Favourite** button with a ✕ cancel button beside
it. Confirm, and the chip shows a star and goes into the **★** tab, the
first tab of the filter bar. There, the chip works as in its own tab. Do the
same on a favourite to remove it.

A single click on a chip waits a moment for a second click before it
toggles the chip, so a double click never removes or allows a food by
mistake. The favourites stay in your browser, and the ★ tab opens first
when you have favourites.

### See the nutrients of a food

Point at a food (in the diet table, the **Nearly chosen** list, the
**Foods** tab or a food chip) and a card shows its nutrients per 100 g
edible portion (per daily dose for a supplement). Each nutrient shows its
amount, its percentage of your target and a small bar. The card also shows
the price of the portion and, for a food in the diet, its daily amount and
cost. The keyboard focus on a food also opens the card.

### Limit foods

Each food can have a **maximum per day**, so the diet stays near normal
eating. Sane defaults are on for most foods: for example 3 eggs, 30 g of
liver, 40 g of each oil, 50 g of sugar, 50 g of bacon or ham. Foods that you
count use their unit: eggs, slices of bread, bananas.

Change a limit in the **Max per day** column of the diet table or in the
**Foods** tab. Clear the field for no limit; the ↺ button restores the
default. A highlighted limit is in use, and the notes of the food tell you
what a higher limit would save.

### Add supplements

The **Supplements** tab has 27 supplements in three groups. All are off by
default.

- **Combinations**: a multivitamin, a vitamin B complex, calcium with
  vitamin D3, and vitamin D3 with K2.
- **Vitamins**: one supplement for each vitamin (A, C, D3, a vegan D2, E,
  K1, K2, the B vitamins and folic acid).
- **Minerals**: calcium, iron, magnesium, potassium, zinc, copper,
  manganese, selenium and iodine.

For each supplement that you add, set the **dose a day** in the unit of the
active ingredient, for example 50 µg of vitamin D3 or 600 mg of calcium. A
combination product has no single ingredient, so its dose is a percentage of
one tablet (100% is one tablet). The dose starts at the dose of a typical
tablet.

You can also set your own **price a day** for the dose. When you change the
dose, the price changes in proportion. Without your price, the app uses an
estimated store-brand price. The diet then includes exactly that dose and
its cost. For example, a vegan diet can meet the vitamin B12 target with a
B12 supplement.

### Read the result

- **Cost per day and per year**, in the currency that you chose.
- **Cost of the food filters**: how much more the diet costs because of the
  foods that you removed.
- **The diet**: each food with its daily amount, its limit (or the dose of a
  supplement), its cost, its share of the cost and its price. Point at a
  share bar to see its value; point at the name to see the nutrients; the
  **i** button gives the notes of the food.
- **Nearly chosen**: the foods that the diet does not use, with the price cut
  that would bring each one into the diet.

When no diet can meet the targets, the app shows the nutrients that no
allowed food gives, the foods at their limit, and the closest possible diet.

### Save variations

The **Save** button is at the top right of the main area:

- Click **Save** to save the current targets, foods, limits and data set
  with a generic name ("Variation 1"). When a saved variation is open, Save
  updates it.
- Click the ✏️ part of the button to type a name first.

The **Saved variation** picker beside it lists your variations: open,
rename or delete them. A change of the preset keeps the open variation, so
Save updates it. "Start a new variation" keeps the settings but saves them as
a new variation next time. The variations stay in your browser
(`localStorage`).

### Header buttons

- ☀️ / 🌙 switches between light and dark colours (the app follows your
  system setting until you switch).
- ↺ resets all saved data: variations, settings and the colour scheme.
- **i** shows the service, the method, the sources and licences of every
  data set, the reference data, and the licence terms.

The footer tells in two sentences what the app does, which algorithm it
uses, and the size and time of the last solve.

### Live data

The stored data sets work offline. When the network is available, the app
also gets the latest exchange rates. For France, a **Load live prices**
button gets the latest INSEE prices directly from the browser.

## Start the app

You need Node.js 24 or later and pnpm.

```sh
pnpm install
pnpm dev        # development server
pnpm build      # production build in packages/web/dist
pnpm preview    # serve the production build
```

## Deploy

Diatia is a static site, so any static host can serve
`packages/web/dist`. The project has a ready configuration for Cloudflare
(Workers static assets, with security and cache headers). The public site,
<https://diatia.blipk.workers.dev/>, uses it:

```sh
pnpm exec wrangler login   # one time
pnpm deploy:cf             # build and deploy
```

The [Cloudflare deploy guide](docs/deploy-cloudflare.md) gives the full
steps, deploys on each Git push, preview versions and your own domain.

## How it works

### Linear programming core

A dependency-free two-phase simplex solver that also gives the shadow prices
and the reduced costs. See [packages/lp](packages/lp/README.md) and the
[API reference](docs/api/lp/index.html).

### Diet model and data sets

The regional data sets, the supplements, the presets, the filters and limits,
and the model that turns a variation into a linear program. See
[packages/diet](packages/diet/README.md) and the
[API reference](docs/api/diet/index.html).

### Data pipeline

Python scripts that build the data sets from the public sources. See
[scripts/data](scripts/data/README.md).

### Shared types

The IDs and DTO types that the packages share. See
[packages/shared](packages/shared/README.md) and the
[API reference](docs/api/shared/index.html).

### Web app

The React workbench. See [packages/web](packages/web/README.md) and the
[API reference](docs/api/web/index.html).

## Development

| Command           | What it does                                                 |
| ----------------- | ------------------------------------------------------------ |
| `pnpm lintfix`    | Format with dprint, then lint and fix with oxlint            |
| `pnpm lint`       | Lint with oxlint (type-aware rules included)                 |
| `pnpm typecheck`  | Type-check all packages and the tests                        |
| `pnpm test`       | Run the unit tests (Vitest)                                  |
| `pnpm gen-docs`   | Generate the API reference in [docs/api](docs/api)           |
| `pnpm data:build` | Build the data sets again from the sources (needs `uv`)      |
| `pnpm preview:cf` | Build, then serve it with the Cloudflare runtime and headers |
| `pnpm deploy:cf`  | Build and deploy to Cloudflare ([guide](docs/deploy-cloudflare.md)) |
| `pnpm deploy:cf:preview` | Build and upload a Cloudflare version with no traffic |

The tests are in [testing/unit](testing/unit). The test strategy of each
package is in its README.

## Data sources and limits

- Nutrients: USDA FoodData Central SR Legacy (CC0), ANSES Ciqual 2025
  (Etalab 2.0), FSANZ AFCD Release 3 (CC BY-SA 3.0 AU).
- Prices: BLS Average Price Data and USDA ERS (public domain), INSEE through
  DBnomics (Etalab 2.0), ALDI Australia public product pages, Open Food Facts
  Open Prices (ODbL 1.0). Supplement prices are estimates, or your own.
- Exchange rates: ECB reference rates through the Frankfurter API.
- The **i** button in the header lists the sources and licences of every
  data set. The [pipeline README](scripts/data/README.md#regions-and-sources)
  has the details.
- Some tables have no data for some nutrients (USDA: iodine, AFCD:
  vitamin K). The app marks these nutrients "no data" and does not use them
  unless a supplement adds them. A food with no value for a nutrient counts
  as 0 for that nutrient.
- The presets are summaries for one reference adult. See the
  [preset notes](packages/diet/README.md#presets).
- The default food limits keep the diet near normal eating. They are not
  health advice.
- The model has no taste, variety or cooking. It is a study of linear
  programming, not dietary advice.

## Licence

Free use, and changes for free use, are permitted. Commercial use needs a
usage-rights agreement with the owner. The third-party data keeps the
licences of its sources. See [LICENCE.md](LICENCE.md).
