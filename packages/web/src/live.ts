/**
 * Live data from public APIs that allow browser calls: exchange rates
 * (Frankfurter, ECB reference rates) and INSEE average prices (through
 * DBnomics). Each result is cached in `localStorage`; the app falls back to
 * the stored snapshot when a call fails.
 *
 * @packageDocumentation
 */

import type { CurrencyCode, ExchangeRates, Food, FoodId } from "@diatia/shared"

/** The Frankfurter API (ECB reference rates). */
const RATES_URL = "https://api.frankfurter.dev/v1/latest"

/** The base currency of the live rates. */
const RATES_BASE: CurrencyCode = "EUR"

/** The DBnomics series API. */
const DBNOMICS_SERIES_URL = "https://api.db.nomics.world/v22/series"

/** The DBnomics dataset of the INSEE average prices. */
const INSEE_DATASET = "INSEE/IPC-PM-2015"

/** The `localStorage` key of the cached live rates. */
const RATES_CACHE_KEY = "diatia.rates.v1"

/** Cached rates are used again for this long (6 hours). */
const RATES_CACHE_MS = 6 * 60 * 60 * 1000

/** Grams in one kg. */
const GRAMS_PER_KG = 1000

/** A live price of one food. */
interface LivePrice {
    /** The price per kg as purchased. */
    pricePerKg : number
    /** The period of the price, for example "2026-11". */
    period     : string
}

/** A plain object with unknown values, for parsing API responses. */
type JsonRecord = Record<string, unknown>

/**
 * Tell if a value is a plain object.
 *
 * @param value - the value
 * @returns true for a non-null object that is not an array
 */
const isRecord = ( value: unknown ): value is JsonRecord =>
    typeof value === "object" && value !== null && !Array.isArray( value )

/**
 * Tell if a value is an array, with items of unknown type.
 *
 * @param value - the value
 * @returns true for an array
 */
const isList = ( value: unknown ): value is readonly unknown[] =>
    Array.isArray( value )

/**
 * Read a rates response of the Frankfurter API.
 *
 * @param value - the parsed JSON
 * @returns the rates, or `null` when the shape is wrong
 */
const readRates = ( value: unknown ): ExchangeRates | null => {
    if ( !isRecord( value ) || !isRecord( value.rates ) ) return null
    const { base, date } = value
    if ( typeof base !== "string" || typeof date !== "string" ) return null
    const rates: Record<CurrencyCode, number> = {}
    for ( const [ code, rate ] of Object.entries( value.rates ) ) {
        if ( typeof rate === "number" && rate > 0 ) rates[ code ] = rate
    }
    return {
        base,
        date,
        rates,
        source: "ECB reference rates via Frankfurter (live)",
    }
}

/**
 * Read the cached live rates when they are still fresh.
 *
 * @returns the cached rates, or `null`
 */
const cachedRates = (): ExchangeRates | null => {
    try {
        const raw = window.localStorage.getItem( RATES_CACHE_KEY )
        if ( raw === null ) return null
        const parsed: unknown = JSON.parse( raw )
        if ( !isRecord( parsed ) || typeof parsed.fetchedAt !== "number" ) {
            return null
        }
        if ( Date.now() - parsed.fetchedAt > RATES_CACHE_MS ) return null
        return readRates( parsed.rates )
    } catch ( error: unknown ) {
        console.warn( "Diatia: cannot read the cached rates.", error )
        return null
    }
}

/**
 * Fetch the latest ECB reference rates (base EUR), or use the cache.
 *
 * @param signal - aborts the request
 * @returns the rates
 * @throws Error when the request fails or the response is not valid
 */
const fetchLiveRates = async (
    signal: AbortSignal,
): Promise<ExchangeRates> => {
    const cached = cachedRates()
    if ( cached !== null ) return cached
    const response = await fetch( `${RATES_URL}?base=${RATES_BASE}`, {
        signal,
    } )
    if ( !response.ok ) {
        throw new Error( `Rates request failed: ${response.status}` )
    }
    const body: unknown = await response.json()
    const rates = readRates( body )
    if ( rates === null ) throw new Error( "The rates response is not valid." )
    try {
        window.localStorage.setItem(
            RATES_CACHE_KEY,
            JSON.stringify( { fetchedAt: Date.now(), rates: body } ),
        )
    } catch ( error: unknown ) {
        console.warn( "Diatia: cannot cache the rates.", error )
    }
    return rates
}

/**
 * Fetch the latest INSEE average prices of the foods that have an INSEE
 * series.
 *
 * @param foods - the foods of the data set
 * @param signal - aborts the request
 * @returns the live price of each food that has one
 * @throws Error when the request fails
 */
const fetchInseePrices = async (
    foods: readonly Food[],
    signal: AbortSignal,
): Promise<Map<FoodId, LivePrice>> => {
    const priced = foods.filter( ( food ) =>
        food.price.source === "insee" && food.price.seriesId !== undefined
    )
    const prices = new Map<FoodId, LivePrice>()
    if ( priced.length === 0 ) return prices
    const ids = priced
        .map( ( food ) => `${INSEE_DATASET}/${food.price.seriesId ?? ""}` )
        .join( "," )
    const response = await fetch(
        `${DBNOMICS_SERIES_URL}?observations=1&series_ids=${
            encodeURIComponent( ids )
        }`,
        { signal },
    )
    if ( !response.ok ) {
        throw new Error( `Price request failed: ${response.status}` )
    }
    const body: unknown = await response.json()
    if ( !isRecord( body ) || !isRecord( body.series ) ) return prices
    const docs = isList( body.series.docs ) ? body.series.docs : []
    for ( const doc of docs ) {
        if ( !isRecord( doc ) ) continue
        const { series_code: code, period, value } = doc
        if ( !isList( period ) || !isList( value ) ) continue
        let index = value.length - 1
        while ( index >= 0 && typeof value[ index ] !== "number" ) index -= 1
        const latest = value[ index ]
        const latestPeriod = period[ index ]
        if ( typeof latest !== "number" || typeof latestPeriod !== "string" ) {
            continue
        }
        for ( const food of priced ) {
            if ( food.price.seriesId !== code ) continue
            const grams = food.price.seriesGrams ?? GRAMS_PER_KG
            prices.set( food.id, {
                pricePerKg : latest / ( grams / GRAMS_PER_KG ),
                period     : latestPeriod,
            } )
        }
    }
    return prices
}

/**
 * Tell if a data set has prices that the app can refresh live.
 *
 * @param foods - the foods of the data set
 * @returns true when at least one food has an INSEE series
 */
const hasLivePrices = ( foods: readonly Food[] ): boolean =>
    foods.some( ( food ) => food.price.source === "insee" )

export { fetchInseePrices, fetchLiveRates, hasLivePrices }
export type { LivePrice }
