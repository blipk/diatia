/**
 * Food filters: which foods a diet can use, and why a filter removes a
 * food.
 *
 * Most filters are exclusions: a food is removed when any one of its
 * properties is in an exclusion list. Supplements are the opposite: a
 * supplement is removed unless the filters add it.
 *
 * @packageDocumentation
 */

import type {
    AnimalSourceId,
    DietFilters,
    DietStyleId,
    ExclusionReason,
    Food,
    FoodGroupId,
} from "@diatia/shared"
import { ANIMAL_SOURCE_IDS, FOOD_TRAIT_IDS } from "@diatia/shared"

import {
    ALLERGENS,
    ANIMAL_SOURCES,
    DIET_STYLES,
    FOOD_GROUPS,
    FOOD_KINDS,
    FOOD_TRAITS,
    PLANT_FAMILIES,
} from "./taxonomy.ts"

/** The food group of the supplements. */
const SUPPLEMENT_GROUP = "supplements"

/**
 * Make filters that remove no food and add no supplement.
 *
 * @returns empty filters
 */
const emptyFilters = (): DietFilters => ( {
    excludedFoods         : [],
    excludedGroups        : [],
    excludedKinds         : [],
    excludedPlantFamilies : [],
    excludedAnimalSources : [],
    excludedAllergens     : [],
    excludedTraits        : [],
    supplements           : [],
} )

/** The food groups that a new variation removes. */
const DEFAULT_EXCLUDED_GROUPS: readonly FoodGroupId[] = [ "grains", "legumes" ]

/**
 * Make the filters of a new variation: no grains, no legumes, and no
 * canned, processed or refined-sugar foods.
 *
 * @returns the default filters
 */
const defaultFilters = (): DietFilters => ( {
    ...emptyFilters(),
    excludedGroups : [ ...DEFAULT_EXCLUDED_GROUPS ],
    excludedTraits : [ ...FOOD_TRAIT_IDS ],
} )

/**
 * Make a deep copy of a set of filters.
 *
 * @param filters - the filters to copy
 * @returns a copy that shares no arrays with the source
 */
const copyFilters = ( filters: DietFilters ): DietFilters => ( {
    excludedFoods         : [ ...filters.excludedFoods ],
    excludedGroups        : [ ...filters.excludedGroups ],
    excludedKinds         : [ ...filters.excludedKinds ],
    excludedPlantFamilies : [ ...filters.excludedPlantFamilies ],
    excludedAnimalSources : [ ...filters.excludedAnimalSources ],
    excludedAllergens     : [ ...filters.excludedAllergens ],
    excludedTraits        : [ ...filters.excludedTraits ],
    supplements           : [ ...filters.supplements ],
} )

/**
 * Make filters with the same supplements but no exclusions, to find the
 * cost of the exclusions.
 *
 * @param filters - the filters
 * @returns filters that keep only the supplements
 */
const withoutExclusions = ( filters: DietFilters ): DietFilters => ( {
    ...emptyFilters(),
    supplements: [ ...filters.supplements ],
} )

/**
 * Tell if a food is a supplement.
 *
 * @param food - the food
 * @returns true for a food of the supplement group
 */
const isSupplement = ( food: Food ): boolean => food.group === SUPPLEMENT_GROUP

/**
 * List all the reasons why the filters remove a food.
 *
 * @param food - the food
 * @param filters - the filters
 * @returns the reasons, empty when the food is allowed
 */
const exclusionReasons = (
    food: Food,
    filters: DietFilters,
): ExclusionReason[] => {
    const reasons: ExclusionReason[] = []
    if ( isSupplement( food ) && !filters.supplements.includes( food.id ) ) {
        reasons.push( { kind: "supplement" } )
    }
    if ( filters.excludedFoods.includes( food.id ) ) {
        reasons.push( { kind: "food" } )
    }
    if ( filters.excludedGroups.includes( food.group ) ) {
        reasons.push( { kind: "group", id: food.group } )
    }
    for ( const id of food.kinds ) {
        if ( filters.excludedKinds.includes( id ) ) {
            reasons.push( { kind: "food-kind", id } )
        }
    }
    for ( const id of food.plantFamilies ) {
        if ( filters.excludedPlantFamilies.includes( id ) ) {
            reasons.push( { kind: "plant-family", id } )
        }
    }
    for ( const id of food.animalSources ) {
        if ( filters.excludedAnimalSources.includes( id ) ) {
            reasons.push( { kind: "animal-source", id } )
        }
    }
    for ( const id of food.allergens ) {
        if ( filters.excludedAllergens.includes( id ) ) {
            reasons.push( { kind: "allergen", id } )
        }
    }
    for ( const id of food.traits ) {
        if ( filters.excludedTraits.includes( id ) ) {
            reasons.push( { kind: "trait", id } )
        }
    }
    return reasons
}

/**
 * Tell if the filters allow a food.
 *
 * @param food - the food
 * @param filters - the filters
 * @returns true when no filter removes the food
 */
const isFoodAllowed = ( food: Food, filters: DietFilters ): boolean =>
    exclusionReasons( food, filters ).length === 0

/**
 * Select the foods that the filters allow.
 *
 * @param foods - the foods
 * @param filters - the filters
 * @returns the allowed foods, in the order of `foods`
 */
const allowedFoods = (
    foods: readonly Food[],
    filters: DietFilters,
): Food[] => foods.filter( ( food ) => isFoodAllowed( food, filters ) )

/**
 * Find the diet style whose animal-source exclusions are exactly the given
 * ones.
 *
 * @param excluded - the excluded animal sources
 * @returns the diet style, or `null` for a custom combination
 */
const dietStyleOf = (
    excluded: readonly AnimalSourceId[],
): DietStyleId | null => {
    const styles = Object.values( DIET_STYLES )
    const match = styles.find( ( style ) =>
        style.excludedAnimalSources.length === excluded.length
        && style.excludedAnimalSources.every( ( id ) =>
            excluded.includes( id )
        )
    )
    return match?.id ?? null
}

/**
 * Get the animal sources that a diet style removes, in canonical order.
 *
 * @param style - the diet style
 * @returns the excluded animal sources
 */
const animalSourcesExcludedBy = ( style: DietStyleId ): AnimalSourceId[] =>
    ANIMAL_SOURCE_IDS.filter( ( id ) =>
        DIET_STYLES[ style ].excludedAnimalSources.includes( id )
    )

/**
 * Describe an exclusion reason in words, for display.
 *
 * @param reason - the reason
 * @returns a short label, for example "Nightshades (plant family)"
 */
const exclusionLabel = ( reason: ExclusionReason ): string => {
    switch ( reason.kind ) {
        case "food":
            return "Removed by hand"
        case "group":
            return `${FOOD_GROUPS[ reason.id ].name} (food group)`
        case "food-kind":
            return `${FOOD_KINDS[ reason.id ].name} (food kind)`
        case "plant-family":
            return `${PLANT_FAMILIES[ reason.id ].name} (plant family)`
        case "animal-source":
            return `${ANIMAL_SOURCES[ reason.id ].name} (animal source)`
        case "allergen":
            return `${ALLERGENS[ reason.id ].name} (allergen)`
        case "trait":
            return `${FOOD_TRAITS[ reason.id ].name} (processing)`
        case "supplement":
            return "Supplement not added"
    }
}

/**
 * Tell if a set of filters removes no food. The supplement choice does not
 * count: it adds foods, it does not remove them.
 *
 * @param filters - the filters
 * @returns true when all exclusion lists are empty
 */
const hasNoFilters = ( filters: DietFilters ): boolean =>
    filters.excludedFoods.length === 0
    && filters.excludedGroups.length === 0
    && filters.excludedKinds.length === 0
    && filters.excludedPlantFamilies.length === 0
    && filters.excludedAnimalSources.length === 0
    && filters.excludedAllergens.length === 0
    && filters.excludedTraits.length === 0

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
}
