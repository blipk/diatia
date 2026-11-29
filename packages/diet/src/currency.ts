/**
 * Currency conversion with a set of exchange rates.
 *
 * @packageDocumentation
 */

import type { CurrencyCode, ExchangeRates } from "@diatia/shared"

/**
 * Convert an amount between two currencies.
 *
 * @param amount - the amount in the source currency
 * @param from - the source currency
 * @param to - the target currency
 * @param rates - the exchange rates (units of each currency per base unit)
 * @returns the amount in the target currency, or `null` when a rate is missing
 */
const convertCurrency = (
    amount: number,
    from: CurrencyCode,
    to: CurrencyCode,
    rates: ExchangeRates,
): number | null => {
    if ( from === to ) return amount
    const fromRate = from === rates.base ? 1 : rates.rates[ from ]
    const toRate = to === rates.base ? 1 : rates.rates[ to ]
    if ( fromRate === undefined || toRate === undefined || fromRate <= 0 ) {
        return null
    }
    return amount / fromRate * toRate
}

/**
 * List the currencies of a set of rates, base first, then sorted.
 *
 * @param rates - the exchange rates
 * @returns the currency codes
 */
const currencyCodes = ( rates: ExchangeRates ): CurrencyCode[] => [
    rates.base,
    ...Object.keys( rates.rates )
        .filter( ( code ) => code !== rates.base )
        .sort(),
]

export { convertCurrency, currencyCodes }
