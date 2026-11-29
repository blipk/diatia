/**
 * Number, money and amount formats for display.
 *
 * @packageDocumentation
 */

import { GRAMS_PER_DOSE_UNIT, SUPPLEMENT_PERCENT_UNIT } from "@diatia/diet"
import type { CurrencyCode, Food } from "@diatia/shared"

/** The locale of all number formats (the browser default). */
const LOCALE = undefined

/** Grams in one kilogram. */
const GRAMS_PER_KILOGRAM = 1000

/** Below this amount, money shows up to four significant decimals. */
const SMALL_MONEY_LIMIT = 1

/** Decimal places of the values in the target inputs. */
const INPUT_DECIMALS = 2

/** Counts of units show one decimal: round with this factor. */
const COUNT_DECIMAL_FACTOR = 10

/** Counts below this show two significant digits (for example 0.0096). */
const SMALL_COUNT_LIMIT = 0.1

/** The cache of money formats, keyed by currency and style. */
const moneyFormats = new Map<string, Intl.NumberFormat>()

/**
 * Get a cached money format.
 *
 * @param currency - the currency
 * @param precise - true for up to four decimals
 * @param signed - true to always show the sign
 * @returns the format
 */
const moneyFormat = (
    currency: CurrencyCode,
    precise: boolean,
    signed: boolean,
): Intl.NumberFormat => {
    const key = `${currency}|${precise}|${signed}`
    const cached = moneyFormats.get( key )
    if ( cached !== undefined ) return cached
    const format = new Intl.NumberFormat( LOCALE, {
        style                 : "currency",
        currency,
        currencyDisplay       : "narrowSymbol",
        signDisplay           : signed ? "exceptZero" : "auto",
        minimumFractionDigits : 2,
        maximumFractionDigits : precise ? 4 : 2,
    } )
    moneyFormats.set( key, format )
    return format
}

/** Percentages with no decimals. */
const percentFormat = new Intl.NumberFormat( LOCALE, {
    style                 : "percent",
    maximumFractionDigits : 0,
} )

/** Percentages with one decimal, for small shares. */
const smallPercentFormat = new Intl.NumberFormat( LOCALE, {
    style                 : "percent",
    maximumFractionDigits : 1,
} )

/** Signed percentages with no decimals. */
const signedPercentFormat = new Intl.NumberFormat( LOCALE, {
    style                 : "percent",
    signDisplay           : "exceptZero",
    maximumFractionDigits : 0,
} )

/**
 * Format money with two decimals.
 *
 * @param amount - the amount, or `null` when it cannot be converted
 * @param currency - the currency
 * @returns the formatted amount, for example "$39.66", or "–"
 */
const formatMoney = ( amount: number | null, currency: CurrencyCode ): string =>
    amount === null
        ? "–"
        : moneyFormat( currency, false, false ).format( amount )

/**
 * Format money with up to four decimals below one unit (daily costs and
 * unit prices).
 *
 * @param amount - the amount, or `null` when it cannot be converted
 * @param currency - the currency
 * @returns the formatted amount, for example "$0.1087", or "–"
 */
const formatPreciseMoney = (
    amount: number | null,
    currency: CurrencyCode,
): string => {
    if ( amount === null ) return "–"
    const precise = Math.abs( amount ) < SMALL_MONEY_LIMIT
    return moneyFormat( currency, precise, false ).format( amount )
}

/**
 * Format a signed money difference.
 *
 * @param amount - the difference, or `null`
 * @param currency - the currency
 * @returns the formatted difference, for example "+$4.10", or "–"
 */
const formatMoneyChange = (
    amount: number | null,
    currency: CurrencyCode,
): string =>
    amount === null
        ? "–"
        : moneyFormat( currency, false, true ).format( amount )

/**
 * Format a fraction as a percentage.
 *
 * @param fraction - the fraction (1 is 100%)
 * @returns the percentage
 */
const formatPercent = ( fraction: number ): string =>
    fraction > 0 && fraction < 0.1
        ? smallPercentFormat.format( fraction )
        : percentFormat.format( fraction )

/**
 * Format a signed fraction as a percentage.
 *
 * @param fraction - the fraction (1 is 100%)
 * @returns the percentage, for example "+31%"
 */
const formatPercentChange = ( fraction: number ): string =>
    signedPercentFormat.format( fraction )

/**
 * Format a nutrient amount with a precision that suits its size.
 *
 * @param value - the amount
 * @returns the formatted amount, without a unit
 */
const formatAmount = ( value: number ): string => {
    const size = Math.abs( value )
    let digits = 2
    if ( size >= 100 ) digits = 0
    else if ( size >= 10 ) digits = 1
    return value.toLocaleString( LOCALE, { maximumFractionDigits: digits } )
}

/**
 * Format a mass in grams or kilograms.
 *
 * @param grams - the mass in grams
 * @returns the mass, for example "372 g" or "13.6 kg"
 */
const formatMass = ( grams: number ): string =>
    grams >= GRAMS_PER_KILOGRAM
        ? `${formatAmount( grams / GRAMS_PER_KILOGRAM )} kg`
        : `${formatAmount( grams )} g`

/**
 * Format a bound for a number input: at most two decimals by default.
 *
 * @param value - the bound, or `null`
 * @param decimals - the most decimals to show
 * @returns the input text
 */
const formatInputValue = (
    value: number | null,
    decimals = INPUT_DECIMALS,
): string => {
    if ( value === null ) return ""
    const factor = 10 ** decimals
    return String( Math.round( value * factor ) / factor )
}

/**
 * Format a number of counted units, for example "2.5".
 *
 * @param count - the number of units
 * @returns the formatted number, with at most one decimal
 */
const formatCount = ( count: number ): string =>
    count > 0 && count < SMALL_COUNT_LIMIT
        ? count.toLocaleString( LOCALE, { maximumSignificantDigits: 2 } )
        : count.toLocaleString( LOCALE, { maximumFractionDigits: 1 } )

/**
 * Format a supplement dose with its unit.
 *
 * @param amount - the dose, in the dose unit
 * @param unit - the dose unit
 * @returns the dose, for example "250 µg" or "50%"
 */
const formatDose = ( amount: number, unit: string ): string =>
    unit === SUPPLEMENT_PERCENT_UNIT
        ? `${formatAmount( amount )}%`
        : `${formatAmount( amount )} ${unit}`

/**
 * Format an amount of a food: as a dose for a supplement (for example
 * "250 µg"), in its counting unit when it has one (for example "3 eggs"),
 * else as a mass.
 *
 * @param grams - the edible grams
 * @param food - the food
 * @returns the formatted amount
 */
const formatFoodAmount = ( grams: number, food: Food ): string => {
    if ( food.dose !== undefined ) {
        return formatDose( grams / GRAMS_PER_DOSE_UNIT, food.dose.unit )
    }
    if ( food.unit === null ) return formatMass( grams )
    const count = grams / food.unit.grams
    const rounded = Math.round( count * COUNT_DECIMAL_FACTOR )
        / COUNT_DECIMAL_FACTOR
    return `${formatCount( count )} ${
        rounded === 1 ? food.unit.one : food.unit.many
    }`
}

/**
 * Give the unit name of the limit input of a food.
 *
 * @param food - the food
 * @returns the dose unit of a supplement, the plural unit name, or "g"
 */
const limitUnit = ( food: Food ): string =>
    food.dose?.unit ?? food.unit?.many ?? "g"

/**
 * Turn a limit in grams into the value of the limit input of a food.
 *
 * @param grams - the limit in edible grams, or `null`
 * @param food - the food
 * @returns the limit in the input's unit, or `null`
 */
const limitToInput = ( grams: number | null, food: Food ): number | null => {
    if ( grams === null ) return null
    return food.unit === null ? grams : grams / food.unit.grams
}

/**
 * Turn the value of the limit input of a food into grams.
 *
 * @param value - the value in the input's unit
 * @param food - the food
 * @returns the limit in edible grams
 */
const inputToLimit = ( value: number, food: Food ): number =>
    food.unit === null ? value : value * food.unit.grams

export {
    formatAmount,
    formatCount,
    formatDose,
    formatFoodAmount,
    formatInputValue,
    formatMass,
    formatMoney,
    formatMoneyChange,
    formatPercent,
    formatPercentChange,
    formatPreciseMoney,
    inputToLimit,
    limitToInput,
    limitUnit,
}
