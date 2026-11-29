/**
 * The types of a least-cost diet problem and of its outcome.
 *
 * Amounts of money are in the currency of the food data set, per day.
 * Nutrient amounts use the canonical units of each nutrient.
 *
 * @packageDocumentation
 */

import type {
    AllergenId,
    AnimalSourceId,
    FoodGroupId,
    FoodId,
    FoodKindId,
    FoodTraitId,
    PlantFamilyId,
} from "./foods.ts"
import type { BoundSide, NutrientId, NutrientTargets } from "./nutrients.ts"

/**
 * The foods that a diet must not use, and the supplements that it can use.
 * A food is removed when any one of its properties is in an exclusion list.
 * A supplement is removed unless it is in `supplements`.
 */
interface DietFilters {
    /** Foods removed one by one. */
    excludedFoods         : FoodId[]
    /** Food groups removed as a whole. */
    excludedGroups        : FoodGroupId[]
    /** Food kinds removed (sub-types of a group or animal source). */
    excludedKinds         : FoodKindId[]
    /** Plant families removed as a whole. */
    excludedPlantFamilies : PlantFamilyId[]
    /** Animal sources removed as a whole (diet styles set these). */
    excludedAnimalSources : AnimalSourceId[]
    /** Allergens removed as a whole. */
    excludedAllergens     : AllergenId[]
    /** Processing traits removed, for example canned foods. */
    excludedTraits        : FoodTraitId[]
    /** The supplements that the diet can use (all others are removed). */
    supplements           : FoodId[]
}

/** Why a filter removes a food. */
type ExclusionReason =
    | { kind: "food" }
    | { kind: "group"; id: FoodGroupId }
    | { kind: "food-kind"; id: FoodKindId }
    | { kind: "plant-family"; id: PlantFamilyId }
    | { kind: "animal-source"; id: AnimalSourceId }
    | { kind: "allergen"; id: AllergenId }
    | { kind: "trait"; id: FoodTraitId }
    | { kind: "supplement" }

/**
 * The maximum daily amount of some foods, in edible grams. A food that is
 * not in the record has no limit. A limit of 0 removes the food.
 */
type FoodLimits = Readonly<Partial<Record<FoodId, number>>>

/**
 * The changes of a variation to the default food limits, in edible grams
 * per day. `null` clears the default limit. A food that is not in the
 * record keeps its default limit.
 */
type FoodLimitOverrides = Readonly<Partial<Record<FoodId, number | null>>>

/**
 * The fixed daily amount of some foods, in edible grams (for example the
 * dose of a supplement). The diet uses exactly this amount of the food. A
 * fixed amount of 0 removes the food.
 */
type FixedAmounts = Readonly<Partial<Record<FoodId, number>>>

/**
 * The input of a diet solve: the nutrient targets, the food filters and the
 * food limits.
 */
interface DietProblem {
    /** The daily nutrient bounds. */
    targets : NutrientTargets
    /** The foods to remove. */
    filters : DietFilters
    /** The maximum daily amount of some foods (none when not given). */
    limits? : FoodLimits
    /** The fixed daily amount of some foods (none when not given). */
    fixed?  : FixedAmounts
}

/** One food of an optimal diet. */
interface DietItem {
    /** The food ID. */
    foodId           : FoodId
    /** The daily amount, edible portion, in grams. */
    edibleGrams      : number
    /** The daily amount as purchased, in grams. */
    purchasedGrams   : number
    /** The daily cost. */
    costPerDay       : number
    /** The fraction of the total daily cost, from 0 to 1. */
    share            : number
    /** The daily limit in edible grams, or `null` for no limit. */
    limit            : number | null
    /** True when the amount is at the limit. */
    atLimit          : boolean
    /** True when the problem fixes the amount (for example a dose). */
    fixed            : boolean
    /**
     * The shadow price of the limit: the change of the daily cost for each
     * extra edible gram of the limit (zero or less). `null` for no limit.
     */
    limitShadowPrice : number | null
}

/** How much one food gives of one nutrient in an optimal diet. */
interface NutrientSource {
    /** The food ID. */
    foodId : FoodId
    /** The daily amount of the nutrient from this food. */
    amount : number
    /** The fraction of the total daily intake, from 0 to 1. */
    share  : number
}

/** The intake of one nutrient in an optimal diet. */
interface NutrientOutcome {
    /** The nutrient ID. */
    nutrientId     : NutrientId
    /** True when the solver used the bounds of this nutrient. */
    enabled        : boolean
    /** False when no food of the data set has data for this nutrient. */
    available      : boolean
    /** The daily intake (foods with no data count as zero). */
    intake         : number
    /** The daily minimum, or `null` for no minimum. */
    min            : number | null
    /** The daily maximum, or `null` for no maximum. */
    max            : number | null
    /** The bound that the intake touches, or `null` when it touches none. */
    binding        : BoundSide | null
    /**
     * The shadow price of the minimum: the extra daily cost for each extra
     * unit of the minimum. `null` when the minimum is not in use.
     */
    minShadowPrice : number | null
    /**
     * The shadow price of the maximum: the change of the daily cost for each
     * extra unit of the maximum (zero or less). `null` when the maximum is
     * not in use.
     */
    maxShadowPrice : number | null
    /** The foods that give this nutrient, largest amount first. */
    sources        : NutrientSource[]
    /** The foods of the diet that have no data for this nutrient. */
    missingData    : FoodId[]
}

/** An allowed food that the optimal diet does not use. */
interface FoodCandidate {
    /** The food ID. */
    foodId           : FoodId
    /**
     * The reduced cost: the extra daily cost for each 100 g (edible) of this
     * food that a diet is forced to use.
     */
    reducedCost      : number
    /**
     * The fraction (0 to 1) by which the price must fall before this food
     * can enter the diet, or `null` when no price fall is enough.
     */
    priceDropToEnter : number | null
}

/** The outcome of a solve that found a least-cost diet. */
interface DietSolution {
    /** The solve found a least-cost diet. */
    status         : "optimal"
    /** The daily cost. */
    costPerDay     : number
    /** The foods of the diet, largest daily cost first. */
    items          : DietItem[]
    /** The intake of each nutrient. */
    nutrients      : NutrientOutcome[]
    /** The allowed foods that the diet does not use, nearest first. */
    candidates     : FoodCandidate[]
    /** The foods that the filters allow. */
    allowedFoodIds : FoodId[]
    /** The number of constraint rows of the linear program. */
    constraints    : number
    /** The number of simplex pivots. */
    iterations     : number
}

/** One bound that no diet of the allowed foods can meet. */
interface NutrientShortfall {
    /** The nutrient ID. */
    nutrientId : NutrientId
    /** The side of the bound that fails. */
    bound      : BoundSide
    /** The value of the bound. */
    required   : number
    /** The nearest intake that the closest diet gets. */
    closest    : number
    /** The relative miss: `|required − closest| / required`. */
    gap        : number
}

/** The outcome of a solve where no diet meets all the bounds. */
interface DietInfeasibility {
    /** No diet meets all the bounds. */
    status         : "infeasible"
    /** Nutrients whose minimum is larger than their maximum. */
    conflicts      : NutrientId[]
    /** Nutrients with a minimum that no allowed food gives. */
    unsupplied     : NutrientId[]
    /** The bounds that the closest diet misses. */
    shortfalls     : NutrientShortfall[]
    /** The foods that are at their limit in the closest diet. */
    atLimit        : FoodId[]
    /** The foods that the filters allow. */
    allowedFoodIds : FoodId[]
}

/** The outcome of a solve that stopped because of a solver failure. */
interface DietSolverFailure {
    /** The solver stopped without a result. */
    status  : "error"
    /** A description of the failure. */
    message : string
}

/** The outcome of a diet solve. */
type DietOutcome = DietSolution | DietInfeasibility | DietSolverFailure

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
}
