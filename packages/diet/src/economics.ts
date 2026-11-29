/**
 * Unit constants of the diet model.
 *
 * @packageDocumentation
 */

/** The days in one year. */
const DAYS_PER_YEAR = 365

/** Grams in one kg. */
const GRAMS_PER_KG = 1000

/** The grams of one model unit: nutrients are given per 100 g. */
const GRAMS_PER_PORTION = 100

/** Model units (100 g portions) in one kg. */
const PORTIONS_PER_KG = GRAMS_PER_KG / GRAMS_PER_PORTION

export { DAYS_PER_YEAR, GRAMS_PER_KG, GRAMS_PER_PORTION, PORTIONS_PER_KG }
