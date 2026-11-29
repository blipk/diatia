/**
 * Save and load the workbench state in `localStorage`.
 *
 * Loaded data is checked field by field. Data that does not have the
 * expected shape is replaced by defaults, so an old or damaged entry cannot
 * break the app. Fields that older versions did not save (the sex, the food
 * limits, the newer filter lists) get their defaults. Supplement doses in
 * tablets from older versions change to dose units.
 *
 * @packageDocumentation
 */

import {
    DEFAULT_DATASET_ID,
    DEFAULT_PRESET_ID,
    labelDoseOf,
    NUTRIENTS,
    presetById,
    RDA_PRESETS_BY_ID,
} from "@diatia/diet"
import type {
    DatasetId,
    DietFilters,
    FoodId,
    NutrientBound,
    NutrientTargets,
    Sex,
} from "@diatia/shared"
import {
    ALLERGEN_IDS,
    ANIMAL_SOURCE_IDS,
    DATASET_IDS,
    FOOD_GROUP_IDS,
    FOOD_KIND_IDS,
    FOOD_TRAIT_IDS,
    NUTRIENT_IDS,
    PLANT_FAMILY_IDS,
} from "@diatia/shared"

import { isFavouriteKey } from "./favourites.ts"
import type {
    DietVariation,
    SupplementSetting,
    UserPrice,
    WorkbenchState,
} from "./types.ts"

/** The `localStorage` key of the workbench state (v2: modern data sets). */
const STORAGE_KEY = "diatia.workbench.v2"

/** The prefix of all `localStorage` keys of the app. */
const STORAGE_PREFIX = "diatia."

/** The length of an ISO 4217 currency code. */
const CURRENCY_CODE_LENGTH = 3

/**
 * A plain object with unknown values. Loaded JSON has no static type, so
 * the type guards below start from `unknown`.
 */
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
 * Read a bound value: a finite non-negative number or `null`.
 *
 * @param value - the loaded value
 * @returns the bound value, or `undefined` when it is not valid
 */
const readBoundValue = ( value: unknown ): number | null | undefined => {
    if ( value === null ) return null
    if ( typeof value === "number" && Number.isFinite( value ) && value >= 0 ) {
        return value
    }
    return undefined
}

/**
 * Read the nutrient targets.
 *
 * @param value - the loaded value
 * @returns the targets, or `null` when they are not valid
 */
const readTargets = ( value: unknown ): NutrientTargets | null => {
    if ( !isRecord( value ) ) return null
    const entries: Array<[ string, NutrientBound ]> = []
    for ( const id of NUTRIENT_IDS ) {
        const bound = value[ id ]
        if ( !isRecord( bound ) ) return null
        const min = readBoundValue( bound.min )
        const max = readBoundValue( bound.max )
        if ( min === undefined || max === undefined ) return null
        const enabled = !NUTRIENTS[ id ].toggleable || bound.enabled === true
        entries.push( [ id, { enabled, min, max } ] )
    }
    return Object.fromEntries( entries ) as NutrientTargets
}

/**
 * Read a list of IDs and keep only the known ones.
 *
 * @param value - the loaded value
 * @param known - the known IDs, or `null` to keep every string
 * @returns the IDs
 */
const readIds = <T extends string>(
    value: unknown,
    known: readonly T[] | null,
): T[] => {
    if ( !Array.isArray( value ) ) return []
    return value.filter( ( entry ): entry is T =>
        typeof entry === "string"
        && ( known === null || known.some( ( id ) => id === entry ) )
    )
}

/**
 * Read the food filters.
 *
 * @param value - the loaded value
 * @returns the filters, or `null` when they are not an object
 */
const readFilters = ( value: unknown ): DietFilters | null => {
    if ( !isRecord( value ) ) return null
    return {
        excludedFoods         : readIds<string>( value.excludedFoods, null ),
        excludedGroups        : readIds( value.excludedGroups, FOOD_GROUP_IDS ),
        excludedKinds         : readIds( value.excludedKinds, FOOD_KIND_IDS ),
        excludedPlantFamilies : readIds(
            value.excludedPlantFamilies,
            PLANT_FAMILY_IDS,
        ),
        excludedAnimalSources: readIds(
            value.excludedAnimalSources,
            ANIMAL_SOURCE_IDS,
        ),
        excludedAllergens : readIds( value.excludedAllergens, ALLERGEN_IDS ),
        excludedTraits    : readIds( value.excludedTraits, FOOD_TRAIT_IDS ),
        supplements       : readIds<string>( value.supplements, null ),
    }
}

/**
 * Read the food limit changes: finite non-negative numbers or `null`.
 *
 * @param value - the loaded value
 * @returns the valid entries (an empty record for a missing value)
 */
const readFoodLimits = (
    value: unknown,
): Partial<Record<FoodId, number | null>> => {
    if ( !isRecord( value ) ) return {}
    const limits: Partial<Record<FoodId, number | null>> = {}
    for ( const [ id, limit ] of Object.entries( value ) ) {
        const read = readBoundValue( limit )
        if ( read !== undefined ) limits[ id ] = read
    }
    return limits
}

/**
 * Read the sex of a variation, or take it from its preset.
 *
 * @param value - the loaded value
 * @param presetId - the preset of the variation
 * @returns the sex
 */
const readSex = ( value: unknown, presetId: string ): Sex => {
    if ( value === "male" || value === "female" ) return value
    return presetById( presetId ).sex === "female" ? "female" : "male"
}

/**
 * Read a user price: a finite non-negative amount and a currency code.
 *
 * @param value - the loaded value
 * @returns the price, or `undefined` when it is not valid
 */
const readUserPrice = ( value: unknown ): UserPrice | undefined => {
    if ( !isRecord( value ) ) return undefined
    const amount = readBoundValue( value.amount )
    const currency = readCurrency( value.currency )
    if ( amount === undefined || amount === null || currency === null ) {
        return undefined
    }
    return { amount, currency }
}

/**
 * Read the setting of one supplement. Older versions saved the dose in
 * tablets (`dose`) and the price per tablet (`price`); one tablet was the
 * label dose, so the reader converts them to dose units.
 *
 * @param id - the supplement ID
 * @param entry - the loaded setting
 * @returns the setting (empty when nothing is valid)
 */
const readSupplementSetting = (
    id: FoodId,
    entry: JsonRecord,
): SupplementSetting => {
    const setting: SupplementSetting = {}
    const label = labelDoseOf( id )
    const amount = readBoundValue( entry.amount )
    const tablets = readBoundValue( entry.dose )
    if ( amount !== undefined && amount !== null ) {
        setting.amount = amount
    } else if ( tablets !== undefined && tablets !== null && label !== null ) {
        setting.amount = tablets * label
    }
    const unitPrice = readUserPrice( entry.unitPrice )
    const tabletPrice = readUserPrice( entry.price )
    if ( unitPrice !== undefined ) {
        setting.unitPrice = unitPrice
    } else if ( tabletPrice !== undefined && label !== null && label > 0 ) {
        setting.unitPrice = {
            amount   : tabletPrice.amount / label,
            currency : tabletPrice.currency,
        }
    }
    return setting
}

/**
 * Read the supplement settings: valid doses and prices only.
 *
 * @param value - the loaded value
 * @returns the settings (an empty record for a missing value)
 */
const readSupplementSettings = (
    value: unknown,
): Partial<Record<FoodId, SupplementSetting>> => {
    if ( !isRecord( value ) ) return {}
    const settings: Partial<Record<FoodId, SupplementSetting>> = {}
    for ( const [ id, entry ] of Object.entries( value ) ) {
        if ( !isRecord( entry ) ) continue
        const setting = readSupplementSetting( id, entry )
        if ( setting.amount !== undefined || setting.unitPrice !== undefined ) {
            settings[ id ] = setting
        }
    }
    return settings
}

/**
 * Read a data set ID.
 *
 * @param value - the loaded value
 * @returns the data set ID, the default when it is not valid
 */
const readDatasetId = ( value: unknown ): DatasetId =>
    DATASET_IDS.find( ( id ) => id === value ) ?? DEFAULT_DATASET_ID

/**
 * Read one variation.
 *
 * @param value - the loaded value
 * @returns the variation, or `null` when it is not valid
 */
const readVariation = ( value: unknown ): DietVariation | null => {
    if ( !isRecord( value ) ) return null
    const { id, name, presetId, updatedAt } = value
    const targets = readTargets( value.targets )
    const filters = readFilters( value.filters )
    if (
        typeof id !== "string" || typeof name !== "string"
        || typeof presetId !== "string" || typeof updatedAt !== "string"
        || targets === null || filters === null
    ) return null
    const knownPresetId = RDA_PRESETS_BY_ID.has( presetId )
        ? presetId
        : DEFAULT_PRESET_ID
    return {
        id,
        name,
        datasetId          : readDatasetId( value.datasetId ),
        presetId           : knownPresetId,
        sex                : readSex( value.sex, knownPresetId ),
        targets,
        filters,
        foodLimits         : readFoodLimits( value.foodLimits ),
        supplementSettings : readSupplementSettings( value.supplementSettings ),
        updatedAt,
    }
}

/**
 * Read the display currency.
 *
 * @param value - the loaded value
 * @returns the currency code, or `null` for the data set currency
 */
const readCurrency = ( value: unknown ): string | null =>
    typeof value === "string" && value.length === CURRENCY_CODE_LENGTH
        ? value
        : null

/**
 * Load the workbench state from `localStorage`.
 *
 * @param fallback - the state to use when nothing valid is stored
 * @returns the stored state, or the fallback
 */
const loadWorkbenchState = ( fallback: WorkbenchState ): WorkbenchState => {
    let raw: string | null = null
    try {
        raw = window.localStorage.getItem( STORAGE_KEY )
    } catch ( error: unknown ) {
        console.warn( "Diatia: cannot read localStorage.", error )
        return fallback
    }
    if ( raw === null ) return fallback
    let parsed: unknown = null
    try {
        parsed = JSON.parse( raw )
    } catch ( error: unknown ) {
        console.warn( "Diatia: the stored state is not valid JSON.", error )
        return fallback
    }
    if ( !isRecord( parsed ) ) return fallback
    const draft = readVariation( parsed.draft )
    const saved = Array.isArray( parsed.saved )
        ? parsed.saved
            .map( readVariation )
            .filter( ( entry ): entry is DietVariation => entry !== null )
        : []
    const favourites = Array.isArray( parsed.favourites )
        ? parsed.favourites.filter( isFavouriteKey )
        : []
    return {
        draft      : draft ?? fallback.draft,
        saved,
        currency   : readCurrency( parsed.currency ),
        favourites : [ ...new Set( favourites ) ],
        revision   : 0,
    }
}

/**
 * Save the workbench state to `localStorage`. The revision counter is not
 * saved.
 *
 * @param state - the state
 */
const saveWorkbenchState = ( state: WorkbenchState ): void => {
    const { draft, saved, currency, favourites } = state
    try {
        window.localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify( { draft, saved, currency, favourites } ),
        )
    } catch ( error: unknown ) {
        console.warn( "Diatia: cannot write localStorage.", error )
    }
}

/**
 * Delete everything that the app stored in `localStorage`: the workbench
 * state, the saved variations, the colour scheme and the cached rates.
 */
const clearStoredData = (): void => {
    try {
        const keys: string[] = []
        for ( let index = 0; index < window.localStorage.length; index += 1 ) {
            const key = window.localStorage.key( index )
            if ( key?.startsWith( STORAGE_PREFIX ) === true ) keys.push( key )
        }
        for ( const key of keys ) window.localStorage.removeItem( key )
    } catch ( error: unknown ) {
        console.warn( "Diatia: cannot clear localStorage.", error )
    }
}

export { clearStoredData, loadWorkbenchState, saveWorkbenchState, STORAGE_KEY }
