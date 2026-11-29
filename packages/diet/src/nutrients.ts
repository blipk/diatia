/**
 * The nutrients, their canonical units, their categories and their default
 * on/off state.
 *
 * Defaults: the essential nutrients with good data in all three data sets
 * are on. Saturated fat and sodium are on as caps. Carbohydrate, fat and
 * sugars are off (they only matter as ranges). Copper, manganese, iodine,
 * vitamins D and K and pantothenic acid are off: their data is incomplete in
 * one or more data sets, and vitamin D also comes from sunlight.
 *
 * @packageDocumentation
 */

import type {
    NutrientBound,
    NutrientCategoryId,
    NutrientDefinition,
    NutrientId,
    NutrientTargets,
} from "@diatia/shared"
import { NUTRIENT_CATEGORY_IDS, NUTRIENT_IDS } from "@diatia/shared"

/** The nutrients, keyed by ID. */
const NUTRIENTS: Readonly<Record<NutrientId, NutrientDefinition>> = {
    energy: {
        id             : "energy",
        name           : "Energy",
        shortName      : "Energy",
        unit           : "kcal",
        category       : "macronutrient",
        essential      : true,
        defaultEnabled : true,
        toggleable     : false,
        description    : "Food energy in kilocalories. Always on.",
    },
    protein: {
        id             : "protein",
        name           : "Protein",
        shortName      : "Protein",
        unit           : "g",
        category       : "macronutrient",
        essential      : true,
        defaultEnabled : true,
        toggleable     : true,
        description    : "Total protein.",
    },
    carbohydrate: {
        id             : "carbohydrate",
        name           : "Carbohydrate",
        shortName      : "Carbohydrate",
        unit           : "g",
        category       : "macronutrient",
        essential      : false,
        defaultEnabled : false,
        toggleable     : true,
        description:
            "USDA gives carbohydrate by difference (with fibre). Ciqual and AFCD give available carbohydrate (without fibre).",
    },
    fat: {
        id             : "fat",
        name           : "Fat, total",
        shortName      : "Fat",
        unit           : "g",
        category       : "macronutrient",
        essential      : false,
        defaultEnabled : false,
        toggleable     : true,
        description    : "Total fat.",
    },
    saturatedFat: {
        id             : "saturatedFat",
        name           : "Saturated fat",
        shortName      : "Saturated fat",
        unit           : "g",
        category       : "macronutrient",
        essential      : false,
        defaultEnabled : true,
        toggleable     : true,
        description    : "Saturated fatty acids. Usually a cap.",
    },
    sugars: {
        id             : "sugars",
        name           : "Sugars, total",
        shortName      : "Sugars",
        unit           : "g",
        category       : "macronutrient",
        essential      : false,
        defaultEnabled : false,
        toggleable     : true,
        description:
            "Total sugars, including the sugars of fruit and milk. Usually a cap.",
    },
    fiber: {
        id             : "fiber",
        name           : "Dietary fibre",
        shortName      : "Fibre",
        unit           : "g",
        category       : "macronutrient",
        essential      : true,
        defaultEnabled : true,
        toggleable     : true,
        description    : "Total dietary fibre.",
    },
    sodium: {
        id             : "sodium",
        name           : "Sodium",
        shortName      : "Sodium",
        unit           : "mg",
        category       : "mineral",
        essential      : false,
        defaultEnabled : true,
        toggleable     : true,
        description:
            "Sodium in the foods, without salt added at the table. Usually a cap (1 g salt = 393 mg sodium).",
    },
    calcium: {
        id             : "calcium",
        name           : "Calcium",
        shortName      : "Calcium",
        unit           : "mg",
        category       : "mineral",
        essential      : true,
        defaultEnabled : true,
        toggleable     : true,
        description    : "Calcium.",
    },
    iron: {
        id             : "iron",
        name           : "Iron",
        shortName      : "Iron",
        unit           : "mg",
        category       : "mineral",
        essential      : true,
        defaultEnabled : true,
        toggleable     : true,
        description:
            "Total iron. Iron from plants is less available to the body than iron from meat.",
    },
    magnesium: {
        id             : "magnesium",
        name           : "Magnesium",
        shortName      : "Magnesium",
        unit           : "mg",
        category       : "mineral",
        essential      : true,
        defaultEnabled : true,
        toggleable     : true,
        description    : "Magnesium.",
    },
    phosphorus: {
        id             : "phosphorus",
        name           : "Phosphorus",
        shortName      : "Phosphorus",
        unit           : "mg",
        category       : "mineral",
        essential      : true,
        defaultEnabled : true,
        toggleable     : true,
        description    : "Phosphorus.",
    },
    potassium: {
        id             : "potassium",
        name           : "Potassium",
        shortName      : "Potassium",
        unit           : "mg",
        category       : "mineral",
        essential      : true,
        defaultEnabled : true,
        toggleable     : true,
        description    : "Potassium.",
    },
    zinc: {
        id             : "zinc",
        name           : "Zinc",
        shortName      : "Zinc",
        unit           : "mg",
        category       : "mineral",
        essential      : true,
        defaultEnabled : true,
        toggleable     : true,
        description    : "Zinc.",
    },
    copper: {
        id             : "copper",
        name           : "Copper",
        shortName      : "Copper",
        unit           : "mg",
        category       : "mineral",
        essential      : false,
        defaultEnabled : false,
        toggleable     : true,
        description    : "Copper. Some foods have no data.",
    },
    manganese: {
        id             : "manganese",
        name           : "Manganese",
        shortName      : "Manganese",
        unit           : "mg",
        category       : "mineral",
        essential      : false,
        defaultEnabled : false,
        toggleable     : true,
        description    : "Manganese. Some foods have no data.",
    },
    selenium: {
        id             : "selenium",
        name           : "Selenium",
        shortName      : "Selenium",
        unit           : "µg",
        category       : "mineral",
        essential      : true,
        defaultEnabled : true,
        toggleable     : true,
        description    : "Selenium. The amount in plant foods depends on the soil.",
    },
    iodine: {
        id             : "iodine",
        name           : "Iodine",
        shortName      : "Iodine",
        unit           : "µg",
        category       : "mineral",
        essential      : false,
        defaultEnabled : false,
        toggleable     : true,
        description:
            "Iodine. Mostly from iodised salt, which the foods do not include. The USDA SR Legacy table has no iodine data.",
    },
    vitaminA: {
        id             : "vitaminA",
        name           : "Vitamin A",
        shortName      : "Vitamin A",
        unit           : "µg",
        category       : "vitamin",
        essential      : true,
        defaultEnabled : true,
        toggleable     : true,
        description:
            "µg retinol activity equivalents (USDA) or retinol equivalents (Ciqual, AFCD).",
    },
    vitaminC: {
        id             : "vitaminC",
        name           : "Vitamin C",
        shortName      : "Vitamin C",
        unit           : "mg",
        category       : "vitamin",
        essential      : true,
        defaultEnabled : true,
        toggleable     : true,
        description    : "Ascorbic acid.",
    },
    vitaminD: {
        id             : "vitaminD",
        name           : "Vitamin D",
        shortName      : "Vitamin D",
        unit           : "µg",
        category       : "vitamin",
        essential      : false,
        defaultEnabled : false,
        toggleable     : true,
        description:
            "Vitamin D. The skin makes most of it in sunlight, so few foods can meet the target alone.",
    },
    vitaminE: {
        id             : "vitaminE",
        name           : "Vitamin E",
        shortName      : "Vitamin E",
        unit           : "mg",
        category       : "vitamin",
        essential      : true,
        defaultEnabled : true,
        toggleable     : true,
        description    : "Alpha-tocopherol (equivalents).",
    },
    vitaminK: {
        id             : "vitaminK",
        name           : "Vitamin K",
        shortName      : "Vitamin K",
        unit           : "µg",
        category       : "vitamin",
        essential      : false,
        defaultEnabled : false,
        toggleable     : true,
        description:
            "Phylloquinone (vitamin K1). The AFCD table has no vitamin K data.",
    },
    thiamine: {
        id             : "thiamine",
        name           : "Vitamin B1 (thiamine)",
        shortName      : "Thiamine",
        unit           : "mg",
        category       : "vitamin",
        essential      : true,
        defaultEnabled : true,
        toggleable     : true,
        description    : "Thiamine.",
    },
    riboflavin: {
        id             : "riboflavin",
        name           : "Vitamin B2 (riboflavin)",
        shortName      : "Riboflavin",
        unit           : "mg",
        category       : "vitamin",
        essential      : true,
        defaultEnabled : true,
        toggleable     : true,
        description    : "Riboflavin.",
    },
    niacin: {
        id             : "niacin",
        name           : "Vitamin B3 (niacin)",
        shortName      : "Niacin",
        unit           : "mg",
        category       : "vitamin",
        essential      : true,
        defaultEnabled : true,
        toggleable     : true,
        description:
            "Preformed niacin. Targets in mg niacin equivalents also count tryptophan.",
    },
    vitaminB6: {
        id             : "vitaminB6",
        name           : "Vitamin B6",
        shortName      : "Vitamin B6",
        unit           : "mg",
        category       : "vitamin",
        essential      : true,
        defaultEnabled : true,
        toggleable     : true,
        description    : "Pyridoxine and related compounds.",
    },
    folate: {
        id             : "folate",
        name           : "Folate",
        shortName      : "Folate",
        unit           : "µg",
        category       : "vitamin",
        essential      : true,
        defaultEnabled : true,
        toggleable     : true,
        description    : "Dietary folate equivalents.",
    },
    vitaminB12: {
        id             : "vitaminB12",
        name           : "Vitamin B12",
        shortName      : "Vitamin B12",
        unit           : "µg",
        category       : "vitamin",
        essential      : true,
        defaultEnabled : true,
        toggleable     : true,
        description:
            "Cobalamin. Only animal foods and fortified foods supply it, so a vegan diet needs a supplement.",
    },
    pantothenicAcid: {
        id             : "pantothenicAcid",
        name           : "Vitamin B5 (pantothenic acid)",
        shortName      : "Pantothenic acid",
        unit           : "mg",
        category       : "vitamin",
        essential      : false,
        defaultEnabled : false,
        toggleable     : true,
        description    : "Pantothenic acid. Some foods have no data.",
    },
}

/** The nutrients, in display order. */
const NUTRIENT_LIST: readonly NutrientDefinition[] = NUTRIENT_IDS.map(
    ( id ) => NUTRIENTS[ id ],
)

/** The display names of the nutrient categories. */
const NUTRIENT_CATEGORIES: Readonly<Record<NutrientCategoryId, string>> = {
    macronutrient : "Energy & macronutrients",
    mineral       : "Minerals",
    vitamin       : "Vitamins",
}

/** The nutrients of each category, in display order. */
const NUTRIENTS_BY_CATEGORY: ReadonlyArray<
    [ NutrientCategoryId, readonly NutrientDefinition[] ]
> = NUTRIENT_CATEGORY_IDS.map( ( category ) => [
    category,
    NUTRIENT_LIST.filter( ( nutrient ) => nutrient.category === category ),
] )

/**
 * Make a deep copy of a set of targets.
 *
 * @param targets - the targets to copy
 * @returns a copy that shares no objects with the source
 */
const copyTargets = ( targets: NutrientTargets ): NutrientTargets => {
    const entries = NUTRIENT_IDS.map( ( id ) =>
        [ id, { ...targets[ id ] } ] as const
    )
    return Object.fromEntries( entries ) as NutrientTargets
}

/**
 * Tell if a bound is on and has a minimum above its maximum.
 *
 * @param bound - the bound
 * @returns true when no intake can meet the bound
 */
const hasBoundConflict = ( bound: NutrientBound ): boolean =>
    bound.enabled && bound.min !== null && bound.max !== null
    && bound.min > bound.max

/**
 * List the nutrients whose minimum is above their maximum.
 *
 * @param targets - the targets
 * @returns the conflicting nutrients, in display order
 */
const conflictingNutrients = ( targets: NutrientTargets ): NutrientId[] =>
    NUTRIENT_IDS.filter( ( id ) => hasBoundConflict( targets[ id ] ) )

/**
 * Turn off the nutrients whose minimum is above their maximum, so that the
 * rest of the targets can still give a diet while the user fixes them.
 *
 * @param targets - the targets
 * @returns a copy with the conflicting nutrients off
 */
const withoutConflicts = ( targets: NutrientTargets ): NutrientTargets => {
    const copy = copyTargets( targets )
    for ( const id of conflictingNutrients( targets ) ) {
        copy[ id ].enabled = false
    }
    return copy
}

export {
    conflictingNutrients,
    copyTargets,
    hasBoundConflict,
    NUTRIENT_CATEGORIES,
    NUTRIENT_LIST,
    NUTRIENTS,
    NUTRIENTS_BY_CATEGORY,
    withoutConflicts,
}
