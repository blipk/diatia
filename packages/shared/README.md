# @diatia/shared

The IDs and the DTO types that more than one Diatia package uses. This
package has no logic: only types and the `as const` ID lists that the ID
types come from.

API reference: [docs/api/shared](../../docs/api/shared/index.html).

## Modules

| Module                                 | Contents                                                                                                                                                      | Used by   |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| [`src/lp.ts`](src/lp.ts)               | `LinearProgram`, `LinearConstraint`, `LinearProgramResult`, options                                                                                           | lp, diet  |
| [`src/nutrients.ts`](src/nutrients.ts) | `NUTRIENT_IDS`, `NUTRIENT_CATEGORY_IDS` (display order), `NutrientDefinition`, `NutrientBound`, `NutrientTargets`, `NutrientValues`                           | diet, web |
| [`src/foods.ts`](src/foods.ts)         | `Food`, `FoodUnit`, `FoodPrice`, `FoodDataset`, `ExchangeRates`, `SourceInfo`, `FoodKindDefinition`; the group, kind, trait, family, source, allergen, style, data set and price source IDs | diet, web |
| [`src/presets.ts`](src/presets.ts)     | `RdaPreset`, `PresetValue`, `PresetPopulation`, `PresetFamily`, `Sex`                                                                                         | diet, web |
| [`src/diet.ts`](src/diet.ts)           | `DietFilters`, `FoodLimits`, `FoodLimitOverrides`, `FixedAmounts`, `DietProblem`, `DietOutcome` and its parts (`DietItem`, `NutrientOutcome`, `FoodCandidate`, the infeasibility report) | diet, web |

## Conventions

- Money is in the currency of the data set (`FoodDataset.currency`) unless a
  name says otherwise. Prices are per kg as purchased; costs are per day.
- Nutrient amounts use the units of the nutrient definitions in
  [@diatia/diet](../diet/README.md#nutrients) (kcal, g, mg, µg).
- `NutrientValues` uses `null` for "no data". The model counts it as zero.
- A bound of `null` means "no bound on this side". A bound with
  `enabled: false` is not in the problem.
- Food limits and fixed amounts are edible grams per day. In
  `FoodLimitOverrides`, `null` means "no limit" and a missing food means
  "the default limit". A fixed amount (`FixedAmounts`) replaces the limit of
  its food.
- The price source kind `user` marks a price that the user set (supplements).
- Only a supplement has a `Food.dose` (`SupplementDose`): its category
  (`SUPPLEMENT_CATEGORY_IDS`), its dose unit (`µg`, `mg`, or `%` of the label
  dose), its label dose and its dose step. For a supplement, one gram of
  food amount is one dose unit, so its fixed amount is its daily dose.
- Most filter lists are exclusions; `DietFilters.supplements` is the list of
  added supplements.
- Closed sets (nutrients, nutrient categories, food groups, food kinds,
  processing traits, plant families, animal sources, allergens, diet styles,
  data sets, price sources) are string unions made from `as const` lists, so
  a `Record` over them must have every key. Open sets (food IDs, preset IDs,
  preset family IDs, currency codes) are plain strings.

## Tests

This package has no runtime logic. `pnpm typecheck` checks it, and the
tests of [@diatia/lp](../lp/README.md#tests) and
[@diatia/diet](../diet/README.md#tests) use its types.
