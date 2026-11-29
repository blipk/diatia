# Data pipeline

The Python scripts in this folder make the food data sets of Diatia. They
read a curated catalogue of common foods, take the nutrients from a national
composition table, find a current price for each food, and write one typed
TypeScript module for each region to
[`packages/diet/src/datasets/generated/`](../../packages/diet/src/datasets/generated).
The app uses these stored files. It does not need the network to work.

How the app uses the data: [@diatia/diet](../../packages/diet/README.md#data-sets).

## Contents

- [Run the pipeline](#run-the-pipeline)
- [Regions and sources](#regions-and-sources)
- [Price order](#price-order)
- [The catalogue](#the-catalogue)
- [Files](#files)
- [Good use of the remote services](#good-use-of-the-remote-services)
- [Checks](#checks)

## Run the pipeline

You need [uv](https://docs.astral.sh/uv/). Each script is a self-contained
`uv` script with its dependencies in the header, so there is no install step.

```sh
pnpm data:build                          # from the repository root
cd scripts/data && ./build_datasets.py   # the same, from this folder
./build_datasets.py --report             # also print each food and its price
```

The script writes `us.ts`, `fr.ts`, `au.ts` and `rates.ts`, and a plain-text
report at `cache/report.txt`. The report lists each food with its price and
price source, and the foods that have no price (these are not in the data
set). After a build, run `pnpm lintfix` and `pnpm test` from the root.

## Regions and sources

| Region        | Nutrients per 100 g                                                                                       | Prices                                                                                    | Currency |
| ------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | -------- |
| United States | [USDA FoodData Central SR Legacy](https://fdc.nal.usda.gov/) (CC0)                                        | BLS Average Price Data, USDA ERS fruit and vegetable prices, Open Prices                  | USD      |
| France        | [ANSES Ciqual 2025](https://ciqual.anses.fr/) (Etalab 2.0 / CC BY 4.0)                                    | INSEE average consumer prices (through DBnomics), Open Prices                             | EUR      |
| Australia     | [FSANZ AFCD Release 3](https://www.foodstandards.gov.au/science-data/food-nutrient-databases/afcd) (CC BY-SA 3.0 AU) | ALDI Australia shelf prices, converted US prices                                          | AUD      |

Exchange rates: ECB reference rates from the
[Frankfurter API](https://frankfurter.dev/), base EUR.

Known gaps in the composition tables:

- USDA SR Legacy has no iodine values.
- AFCD has no vitamin K values.

The app does not use a nutrient that no food of the data set has data for,
and it marks the nutrient "no data".

## Price order

For each food, the first source with a price wins:

1. **The official series of the region**: BLS (US, the latest month of the
   series) or INSEE (France).
2. **USDA ERS** (US produce): the 2023 annual average price, multiplied by
   the change of the BLS fruit and vegetable CPI (`CUUR0000SAF113`) since
   2023.
3. **ALDI Australia** (AU): the unit price on the product tile of the public
   category pages.
4. **Open Prices** (Open Food Facts, ODbL): the median price per kg of the
   region's records of the last 18 months. Loose items come first; packaged
   items are used only when there are no loose records. A median needs at
   least 5 records.
5. **Converted US price** (Australia only): the US price multiplied by the
   median AUD/USD price ratio of the foods that have both prices.

The app shows a tag on each price that does not come from the main source of
the data set.

## The catalogue

[`catalogue.toml`](catalogue.toml) has 91 common foods. Each `[[food]]`
entry has shared fields (ID, name, icon, food group, plant families, animal
sources, allergens, edible fraction, density) and one table for each region:

```toml
[[food]]
id = "wheat-flour"
name = "Wheat flour, white"
icon = "🌾"
group = "grains"
plants = ["grasses"]
allergens = ["gluten"]
op = ["en:wheat-flours"]
us = { usda = "20081", bls = "APU0000701111", bls_grams = 453.6 }
fr = { ciqual = "9435" }
au = { afcd = "F004007", aldi = ["Plain Flour 2kg"] }
```

A food goes into a data set only when its region has a composition code and
a price. The comment at the top of the file describes all the fields. The
taxonomy IDs must be in
[`packages/shared/src/foods.ts`](../../packages/shared/src/foods.ts).

Four tables at the end of the catalogue map an attribute to food IDs, so
each list stays short and easy to check:

| Table      | Example                                         | Output field   |
| ---------- | ----------------------------------------------- | -------------- |
| `[kinds]`  | `beef = ["ground-beef", "beef-stew", "beef-steak"]` | `kinds`        |
| `[traits]` | `canned = ["canned-tuna", …]`                   | `traits`       |
| `[units]`  | `eggs = { one = "egg", many = "eggs", grams = 50 }` | `unit`         |
| `[limits]` | `liver = 30` or `eggs = { units = 3 }`          | `defaultLimit` |

Unit grams are the edible weight of one typical medium item. Limits are
edible grams per day, or a number of units for a food with a unit. The build
stops on an unknown food ID, and on a limit in units for a food without a
unit. The TypeScript type check of the generated modules rejects unknown kind
and trait IDs.

To find codes for a new food, use the curation helper:

```sh
./curate.py search usda lentils raw     # find composition codes by name
./curate.py show ciqual 20587           # print the nutrients of a code
./curate.py columns                     # the source column of each nutrient
./curate.py aldi                        # write the ALDI products to a TSV file
./inspect_sources.py                    # print the headers of the tables
```

## Files

| File                                       | Contents                                                                      |
| ------------------------------------------ | ----------------------------------------------------------------------------- |
| [`build_datasets.py`](build_datasets.py)   | The build: regions, price order, TypeScript output, report                     |
| [`composition.py`](composition.py)         | Loaders of the three composition tables, mapped to the 30 canonical nutrients |
| [`prices.py`](prices.py)                   | BLS, ERS, INSEE, Open Prices, ALDI and Frankfurter clients                     |
| [`common.py`](common.py)                   | Paths, nutrient IDs, cached HTTP requests                                     |
| [`catalogue.toml`](catalogue.toml)         | The curated foods                                                             |
| [`curate.py`](curate.py)                   | Search and inspection commands for curation                                   |
| [`inspect_sources.py`](inspect_sources.py) | Print the headers of the composition tables                                   |
| `cache/`                                   | Downloads and the report (not in git)                                         |

Unit conversions in the loaders:

- Ciqual uses decimal commas. "traces" and "< x" values count as 0, and "-"
  means no data.
- AFCD gives energy in kJ. The loader divides by 4.184.
- Ciqual vitamin A falls back to retinol + β-carotene / 6 when the table has
  no retinol equivalents.

## Good use of the remote services

- Every download goes into `cache/`. Composition tables stay fresh for 30
  days, prices and rates for one day.
- Requests use a generic client name (`diatia-data-pipeline`). They do not
  send personal data.
- The BLS public API v1 has no key and a limit of 25 requests a day, with up
  to 25 series in each request. The build asks for all series in a small
  number of batches.
- Open Prices and ALDI requests have a pause of one second between them.
- ALDI: the `robots.txt` of the site allows the product category pages. The
  JSON API of the site refuses scripts (HTTP 403), so the pipeline reads the
  public HTML category pages only. It reads at most 60 pages for each
  category.

## Checks

The pipeline has no unit tests of its own. The data-set tests in
[`testing/unit/diet/data.test.ts`](../../testing/unit/diet/data.test.ts)
check its output: unique IDs, known taxonomy IDs, finite non-negative values,
a price for each food, plausible units and default limits, each kind in its
food's group, the nutrient coverage of each table, and a feasible diet for
the main presets in each data set, with and without the default limits.
