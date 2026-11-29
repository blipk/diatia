/**
 * Food limits: the maximum daily amount of a food. Each food can have a
 * default limit from the data set; a variation can change or clear it.
 *
 * @packageDocumentation
 */

import type { Food, FoodLimitOverrides, FoodLimits } from "@diatia/shared"

/**
 * Find the limit of one food: the variation's value when it has one, else
 * the default of the food.
 *
 * @param food - the food
 * @param overrides - the changes of the variation
 * @returns the limit in edible grams per day, or `null` for no limit
 */
const limitOf = (
    food: Food,
    overrides: FoodLimitOverrides,
): number | null => {
    const override = overrides[ food.id ]
    return override === undefined ? food.defaultLimit : override
}

/**
 * Make the limits of a set of foods.
 *
 * @param foods - the foods
 * @param overrides - the changes of the variation
 * @returns the limit of each food that has one, in edible grams per day
 */
const effectiveLimits = (
    foods: readonly Food[],
    overrides: FoodLimitOverrides,
): FoodLimits => {
    const limits: Record<string, number> = {}
    for ( const food of foods ) {
        const limit = limitOf( food, overrides )
        if ( limit !== null ) limits[ food.id ] = limit
    }
    return limits
}

/**
 * Tell if a variation changes the limit of a food.
 *
 * @param food - the food
 * @param overrides - the changes of the variation
 * @returns true when the limit is not the default
 */
const isLimitChanged = (
    food: Food,
    overrides: FoodLimitOverrides,
): boolean => {
    const override = overrides[ food.id ]
    return override !== undefined && override !== food.defaultLimit
}

export { effectiveLimits, isLimitChanged, limitOf }
