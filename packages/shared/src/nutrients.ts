/**
 * Nutrient IDs and the types for nutrient amounts and targets.
 *
 * All amounts use the canonical units of {@link NutrientDefinition.unit}.
 * Keep the ID list in step with `NUTRIENT_IDS` in
 * scripts/data/common.py, which builds the food data sets.
 *
 * @packageDocumentation
 */

/** The IDs of the nutrients, in display order. */
const NUTRIENT_IDS = [
    "energy",
    "protein",
    "carbohydrate",
    "fat",
    "saturatedFat",
    "sugars",
    "fiber",
    "sodium",
    "calcium",
    "iron",
    "magnesium",
    "phosphorus",
    "potassium",
    "zinc",
    "copper",
    "manganese",
    "selenium",
    "iodine",
    "vitaminA",
    "vitaminC",
    "vitaminD",
    "vitaminE",
    "vitaminK",
    "thiamine",
    "riboflavin",
    "niacin",
    "vitaminB6",
    "folate",
    "vitaminB12",
    "pantothenicAcid",
] as const

/** The categories that group the nutrients in lists, in display order. */
const NUTRIENT_CATEGORY_IDS = [
    "macronutrient",
    "vitamin",
    "mineral",
] as const

/** The ID of one nutrient. */
type NutrientId = ( typeof NUTRIENT_IDS )[ number ]

/** The ID of a nutrient category. */
type NutrientCategoryId = ( typeof NUTRIENT_CATEGORY_IDS )[ number ]

/** The description of one nutrient. */
interface NutrientDefinition {
    /** The nutrient ID. */
    id             : NutrientId
    /** The full display name, for example "Vitamin B1 (thiamine)". */
    name           : string
    /** A short display name, for example "Thiamine". */
    shortName      : string
    /** The canonical unit of all amounts, for example "mg". */
    unit           : string
    /** The list category. */
    category       : NutrientCategoryId
    /**
     * True for a nutrient that a diet must supply. The app warns when an
     * essential nutrient is off. Non-essential nutrients are limits (for
     * example saturated fat) or nutrients with weak data.
     */
    essential      : boolean
    /** True when the nutrient is on in a new variation. */
    defaultEnabled : boolean
    /** False for a nutrient that is always on (energy). */
    toggleable     : boolean
    /** A short note about the nutrient, its unit and its data. */
    description    : string
}

/**
 * The bound for the daily intake of one nutrient. `null` means that there
 * is no bound on that side.
 */
interface NutrientBound {
    /** True when the solver uses this bound. */
    enabled : boolean
    /** The minimum daily intake, or `null` for no minimum. */
    min     : number | null
    /** The maximum daily intake, or `null` for no maximum. */
    max     : number | null
}

/** The daily bounds for all the nutrients. */
type NutrientTargets = Record<NutrientId, NutrientBound>

/** One amount for each nutrient. */
type NutrientAmounts = Record<NutrientId, number>

/** One amount for each nutrient, or `null` when there is no data. */
type NutrientValues = Record<NutrientId, number | null>

/** The side of a bound. */
type BoundSide = "min" | "max"

export { NUTRIENT_CATEGORY_IDS, NUTRIENT_IDS }
export type {
    BoundSide,
    NutrientAmounts,
    NutrientBound,
    NutrientCategoryId,
    NutrientDefinition,
    NutrientId,
    NutrientTargets,
    NutrientValues,
}
