/**
 * Regional defaults from the browser time zone: the food data set, the
 * display currency, the preset region to show first and the default preset
 * family.
 *
 * The app uses these defaults only for a new visitor. A stored choice
 * always wins.
 *
 * @packageDocumentation
 */

import {
    DEFAULT_DATASET_ID,
    PRESET_FAMILIES,
    RATES_SNAPSHOT,
} from "@diatia/diet"
import type { CurrencyCode, DatasetId, PresetFamilyId } from "@diatia/shared"

/** The preset region for visitors outside the mapped regions. */
const INTERNATIONAL_REGION = "International"

/** The regional defaults of a visitor. */
interface RegionDefaults {
    /** The IANA time zone, or an empty string when it is not known. */
    timeZone     : string
    /** The default food data set. */
    datasetId    : DatasetId
    /** The default display currency, or `null` for the data set currency. */
    currency     : CurrencyCode | null
    /** The preset region to show first. */
    presetRegion : string
    /** The default preset family. */
    familyId     : PresetFamilyId
}

/** One rule that maps time zones to regional defaults. */
interface RegionRule {
    /** The exact time zones of the rule. */
    zones?       : readonly string[]
    /** A time zone prefix, for example "Australia/". */
    prefix?      : string
    /** The food data set. */
    datasetId    : DatasetId
    /** The local currency. */
    currency     : CurrencyCode
    /** The preset region. */
    presetRegion : string
}

/** The rules, most specific first. The first rule that matches wins. */
const REGION_RULES: readonly RegionRule[] = [
    {
        zones: [
            "Europe/London",
            "Europe/Belfast",
            "Europe/Guernsey",
            "Europe/Isle_of_Man",
            "Europe/Jersey",
        ],
        datasetId    : "fr",
        currency     : "GBP",
        presetRegion : "United Kingdom",
    },
    {
        zones        : [ "Europe/Zurich", "Europe/Vaduz" ],
        datasetId    : "fr",
        currency     : "CHF",
        presetRegion : "European Union",
    },
    {
        zones        : [ "Europe/Oslo" ],
        datasetId    : "fr",
        currency     : "NOK",
        presetRegion : "European Union",
    },
    {
        zones        : [ "Europe/Stockholm" ],
        datasetId    : "fr",
        currency     : "SEK",
        presetRegion : "European Union",
    },
    {
        zones        : [ "Europe/Copenhagen" ],
        datasetId    : "fr",
        currency     : "DKK",
        presetRegion : "European Union",
    },
    {
        zones        : [ "Europe/Warsaw" ],
        datasetId    : "fr",
        currency     : "PLN",
        presetRegion : "European Union",
    },
    {
        zones        : [ "Europe/Prague" ],
        datasetId    : "fr",
        currency     : "CZK",
        presetRegion : "European Union",
    },
    {
        zones        : [ "Europe/Budapest" ],
        datasetId    : "fr",
        currency     : "HUF",
        presetRegion : "European Union",
    },
    {
        zones        : [ "Europe/Bucharest" ],
        datasetId    : "fr",
        currency     : "RON",
        presetRegion : "European Union",
    },
    {
        zones        : [ "Europe/Istanbul" ],
        datasetId    : "fr",
        currency     : "TRY",
        presetRegion : INTERNATIONAL_REGION,
    },
    {
        zones        : [ "Atlantic/Reykjavik" ],
        datasetId    : "fr",
        currency     : "ISK",
        presetRegion : "European Union",
    },
    {
        prefix       : "Europe/",
        datasetId    : "fr",
        currency     : "EUR",
        presetRegion : "European Union",
    },
    {
        zones        : [ "Pacific/Auckland", "Pacific/Chatham" ],
        datasetId    : "au",
        currency     : "NZD",
        presetRegion : "Australia & New Zealand",
    },
    {
        prefix       : "Australia/",
        datasetId    : "au",
        currency     : "AUD",
        presetRegion : "Australia & New Zealand",
    },
    {
        zones: [
            "America/Toronto",
            "America/Montreal",
            "America/Vancouver",
            "America/Edmonton",
            "America/Winnipeg",
            "America/Regina",
            "America/Halifax",
            "America/St_Johns",
            "America/Moncton",
            "America/Whitehorse",
            "America/Yellowknife",
            "America/Iqaluit",
        ],
        datasetId    : "us",
        currency     : "CAD",
        presetRegion : "United States & Canada",
    },
    {
        zones: [
            "America/Mexico_City",
            "America/Monterrey",
            "America/Merida",
            "America/Cancun",
            "America/Tijuana",
            "America/Chihuahua",
            "America/Hermosillo",
        ],
        datasetId    : "us",
        currency     : "MXN",
        presetRegion : INTERNATIONAL_REGION,
    },
    {
        zones: [
            "America/Sao_Paulo",
            "America/Bahia",
            "America/Fortaleza",
            "America/Manaus",
            "America/Recife",
        ],
        datasetId    : "us",
        currency     : "BRL",
        presetRegion : INTERNATIONAL_REGION,
    },
    {
        prefix       : "America/",
        datasetId    : "us",
        currency     : "USD",
        presetRegion : "United States & Canada",
    },
    {
        zones        : [ "Pacific/Honolulu" ],
        datasetId    : "us",
        currency     : "USD",
        presetRegion : "United States & Canada",
    },
    {
        zones        : [ "Asia/Kolkata", "Asia/Calcutta" ],
        datasetId    : "us",
        currency     : "INR",
        presetRegion : "India",
    },
    {
        zones        : [ "Asia/Tokyo" ],
        datasetId    : "us",
        currency     : "JPY",
        presetRegion : "Japan",
    },
    {
        zones: [
            "Asia/Shanghai",
            "Asia/Chongqing",
            "Asia/Harbin",
            "Asia/Urumqi",
        ],
        datasetId    : "us",
        currency     : "CNY",
        presetRegion : "China",
    },
    {
        zones        : [ "Asia/Hong_Kong" ],
        datasetId    : "us",
        currency     : "HKD",
        presetRegion : "China",
    },
    {
        zones        : [ "Asia/Singapore" ],
        datasetId    : "us",
        currency     : "SGD",
        presetRegion : INTERNATIONAL_REGION,
    },
    {
        zones        : [ "Asia/Seoul" ],
        datasetId    : "us",
        currency     : "KRW",
        presetRegion : INTERNATIONAL_REGION,
    },
    {
        zones        : [ "Asia/Bangkok" ],
        datasetId    : "us",
        currency     : "THB",
        presetRegion : INTERNATIONAL_REGION,
    },
    {
        zones        : [ "Asia/Jakarta" ],
        datasetId    : "us",
        currency     : "IDR",
        presetRegion : INTERNATIONAL_REGION,
    },
    {
        zones        : [ "Asia/Manila" ],
        datasetId    : "us",
        currency     : "PHP",
        presetRegion : INTERNATIONAL_REGION,
    },
    {
        zones        : [ "Asia/Kuala_Lumpur" ],
        datasetId    : "us",
        currency     : "MYR",
        presetRegion : INTERNATIONAL_REGION,
    },
    {
        zones        : [ "Asia/Jerusalem", "Asia/Tel_Aviv" ],
        datasetId    : "us",
        currency     : "ILS",
        presetRegion : INTERNATIONAL_REGION,
    },
    {
        zones        : [ "Africa/Johannesburg" ],
        datasetId    : "us",
        currency     : "ZAR",
        presetRegion : INTERNATIONAL_REGION,
    },
]

/** The data set currencies, to show "(data set)" instead of a copy. */
const DATASET_CURRENCIES: Readonly<Record<DatasetId, CurrencyCode>> = {
    us : "USD",
    fr : "EUR",
    au : "AUD",
}

/**
 * Read the time zone of the browser.
 *
 * @returns the IANA time zone, or an empty string when it is not known
 */
const browserTimeZone = (): string => {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone
    } catch ( error: unknown ) {
        console.warn( "Diatia: cannot read the time zone.", error )
        return ""
    }
}

/**
 * Tell if a rule matches a time zone.
 *
 * @param rule - the rule
 * @param timeZone - the time zone
 * @returns true when the zone is in the rule's list or has its prefix
 */
const matches = ( rule: RegionRule, timeZone: string ): boolean =>
    ( rule.zones?.includes( timeZone ) ?? false )
    || ( rule.prefix !== undefined && timeZone.startsWith( rule.prefix ) )

/**
 * Tell if the stored exchange rates have a currency.
 *
 * @param currency - the currency code
 * @returns true for the base currency and each currency with a rate
 */
const hasRate = ( currency: CurrencyCode ): boolean =>
    currency === RATES_SNAPSHOT.base
    || RATES_SNAPSHOT.rates[ currency ] !== undefined

/**
 * Find the default preset family of a region: the first family of the
 * region with presets for men and women, else the first family of the
 * region, else the first family.
 *
 * @param region - the preset region
 * @returns the family ID
 */
const defaultFamilyOf = ( region: string ): PresetFamilyId => {
    const inRegion = PRESET_FAMILIES.filter( ( family ) =>
        family.region === region
    )
    const bySex = inRegion.find( ( family ) =>
        family.variants.male !== undefined
        && family.variants.female !== undefined
    )
    return ( bySex ?? inRegion.at( 0 ) ?? PRESET_FAMILIES[ 0 ] ).id
}

/**
 * Find the regional defaults of a time zone.
 *
 * @param timeZone - the IANA time zone
 * @returns the defaults
 */
const regionDefaultsFor = ( timeZone: string ): RegionDefaults => {
    const rule = REGION_RULES.find( ( entry ) => matches( entry, timeZone ) )
    if ( rule === undefined ) {
        return {
            timeZone,
            datasetId    : DEFAULT_DATASET_ID,
            currency     : null,
            presetRegion : INTERNATIONAL_REGION,
            familyId     : defaultFamilyOf( INTERNATIONAL_REGION ),
        }
    }
    const sameAsData = DATASET_CURRENCIES[ rule.datasetId ] === rule.currency
    return {
        timeZone,
        datasetId : rule.datasetId,
        currency  : sameAsData || !hasRate( rule.currency )
            ? null
            : rule.currency,
        presetRegion : rule.presetRegion,
        familyId     : defaultFamilyOf( rule.presetRegion ),
    }
}

/** The regional defaults of this browser, found once. */
const REGION_DEFAULTS: RegionDefaults = regionDefaultsFor( browserTimeZone() )

export { REGION_DEFAULTS, regionDefaultsFor }
export type { RegionDefaults }
