/**
 * `@diatia/shared`: the IDs and the DTO types that more than one Diatia
 * package uses.
 *
 * - {@link "lp"}: linear programs and their solutions.
 * - {@link "nutrients"}: nutrient IDs, amounts and targets.
 * - {@link "foods"}: food records, data sets, exchange rates and taxonomy IDs.
 * - {@link "presets"}: recommended-intake presets.
 * - {@link "diet"}: diet problems and their outcomes.
 *
 * This package has no runtime logic other than the ID lists.
 *
 * @packageDocumentation
 */

export {
    ALLERGEN_IDS,
    ANIMAL_SOURCE_IDS,
    DATASET_IDS,
    DIET_STYLE_IDS,
    FOOD_GROUP_IDS,
    FOOD_KIND_IDS,
    FOOD_TRAIT_IDS,
    PLANT_FAMILY_IDS,
    PRICE_SOURCE_KINDS,
    SUPPLEMENT_CATEGORY_IDS,
} from "./foods.ts"
export { NUTRIENT_CATEGORY_IDS, NUTRIENT_IDS } from "./nutrients.ts"

export type {
    DietFilters,
    DietInfeasibility,
    DietItem,
    DietOutcome,
    DietProblem,
    DietSolution,
    DietSolverFailure,
    ExclusionReason,
    FixedAmounts,
    FoodCandidate,
    FoodLimitOverrides,
    FoodLimits,
    NutrientOutcome,
    NutrientShortfall,
    NutrientSource,
} from "./diet.ts"
export type {
    AllergenId,
    AnimalSourceId,
    CurrencyCode,
    DatasetId,
    DietStyleDefinition,
    DietStyleId,
    ExchangeRates,
    Food,
    FoodDataset,
    FoodGroupId,
    FoodId,
    FoodKindDefinition,
    FoodKindId,
    FoodPrice,
    FoodTraitId,
    FoodUnit,
    PlantFamilyDefinition,
    PlantFamilyId,
    PriceSourceKind,
    SourceInfo,
    SupplementCategoryId,
    SupplementDose,
    TaxonDefinition,
} from "./foods.ts"
export type {
    ConstraintRelation,
    LinearConstraint,
    LinearProgram,
    LinearProgramResult,
    LinearProgramStatus,
    NonOptimalSolution,
    OptimalSolution,
    OptimizationSense,
    SimplexOptions,
} from "./lp.ts"
export type {
    BoundSide,
    NutrientAmounts,
    NutrientBound,
    NutrientCategoryId,
    NutrientDefinition,
    NutrientId,
    NutrientTargets,
    NutrientValues,
} from "./nutrients.ts"
export type {
    PresetFamily,
    PresetFamilyId,
    PresetPopulation,
    PresetValue,
    RdaPreset,
    RdaPresetId,
    Sex,
} from "./presets.ts"
