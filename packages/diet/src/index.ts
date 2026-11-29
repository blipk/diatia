/**
 * `@diatia/diet`: the regional food data sets, the supplements, the food
 * taxonomy, the recommended-intake presets, the food filters and limits,
 * and the least-cost diet model.
 *
 * Start with {@link solveDiet}. The types are in `@diatia/shared`.
 *
 * @packageDocumentation
 */

export { convertCurrency, currencyCodes } from "./currency.ts"
export {
    DATASET_LIST,
    datasetById,
    DATASETS,
    DEFAULT_DATASET_ID,
    foodsById,
    indexFoods,
    PRICE_SOURCE_LABELS,
    PRICE_SOURCE_SHORT_LABELS,
    RATES_SNAPSHOT,
} from "./datasets.ts"
export {
    DAYS_PER_YEAR,
    GRAMS_PER_KG,
    GRAMS_PER_PORTION,
    PORTIONS_PER_KG,
} from "./economics.ts"
export {
    allowedFoods,
    animalSourcesExcludedBy,
    copyFilters,
    DEFAULT_EXCLUDED_GROUPS,
    defaultFilters,
    dietStyleOf,
    emptyFilters,
    exclusionLabel,
    exclusionReasons,
    hasNoFilters,
    isFoodAllowed,
    isSupplement,
    withoutExclusions,
} from "./filters.ts"
export { effectiveLimits, isLimitChanged, limitOf } from "./limits.ts"
export {
    availableNutrients,
    buildDietProgram,
    dataFoods,
    portionCost,
    solveDiet,
} from "./model.ts"
export {
    conflictingNutrients,
    copyTargets,
    hasBoundConflict,
    NUTRIENT_CATEGORIES,
    NUTRIENT_LIST,
    NUTRIENTS,
    NUTRIENTS_BY_CATEGORY,
    withoutConflicts,
} from "./nutrients.ts"
export {
    DEFAULT_PRESET_ID,
    familyOfPreset,
    hasSexVariants,
    PRESET_FAMILIES,
    PRESET_FAMILIES_BY_ID,
    presetById,
    presetIdFor,
    RDA_PRESETS,
    RDA_PRESETS_BY_ID,
    resolvePreset,
    STIGLER_PRESET_ID,
} from "./presets.ts"
export {
    doseUnitPrice,
    GRAMS_PER_DOSE_UNIT,
    labelDoseOf,
    SUPPLEMENT_CATEGORIES,
    SUPPLEMENT_PERCENT_UNIT,
    supplementFoods,
    SUPPLEMENTS,
} from "./supplements.ts"
export {
    ALLERGENS,
    ANIMAL_SOURCES,
    DIET_STYLES,
    FOOD_GROUPS,
    FOOD_KINDS,
    FOOD_TRAITS,
    kindsOfAnimalSource,
    kindsOfGroup,
    PLANT_FAMILIES,
} from "./taxonomy.ts"

export type { ResolvedPreset } from "./presets.ts"
export type { SupplementDefinition } from "./supplements.ts"
