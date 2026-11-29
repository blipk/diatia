/**
 * The workbench reducer: all the changes that the user can make to the
 * draft variation, the saved variations and the display settings.
 *
 * The reducer is pure. Actions that need a new ID or a timestamp carry it,
 * so the event handler makes the ID and the reducer only copies it.
 *
 * @packageDocumentation
 */

import {
    ANIMAL_SOURCES,
    animalSourcesExcludedBy,
    copyFilters,
    copyTargets,
    defaultFilters,
    emptyFilters,
    familyOfPreset,
    kindsOfAnimalSource,
    kindsOfGroup,
    NUTRIENTS,
    presetIdFor,
    resolvePreset,
} from "@diatia/diet"
import type {
    DietFilters,
    Food,
    FoodKindDefinition,
    FoodKindId,
    PresetFamilyId,
    Sex,
} from "@diatia/shared"

import type {
    DietVariation,
    SupplementSetting,
    WorkbenchAction,
    WorkbenchState,
} from "./types.ts"

/** The prefix of the generic name of a saved variation. */
const GENERIC_NAME_PREFIX = "Variation"

/** The sex of the reference adult of a new variation. */
const DEFAULT_SEX: Sex = "male"

/**
 * Find the daily dose of a supplement in a variation: the dose that the
 * user set, else the label dose.
 *
 * @param variation - the variation
 * @param food - the supplement
 * @returns the dose in the dose unit of the supplement (0 for a food with
 *   no dose)
 */
const supplementDose = ( variation: DietVariation, food: Food ): number =>
    variation.supplementSettings[ food.id ]?.amount ?? food.dose?.label ?? 0

/** The settings of a new variation that depend on the visitor's region. */
interface DraftDefaults {
    /** The food data set. */
    datasetId : DietVariation[ "datasetId" ]
    /** The preset family. */
    familyId  : PresetFamilyId
    /** The display currency, or `null` for the data set currency. */
    currency  : WorkbenchState[ "currency" ]
}

/**
 * Make a new draft variation from a preset family.
 *
 * @param id - the ID of the variation
 * @param timestamp - the creation time, as an ISO 8601 string
 * @param defaults - the regional defaults
 * @returns the variation
 */
const createDraft = (
    id: string,
    timestamp: string,
    defaults: DraftDefaults,
): DietVariation => {
    const presetId = presetIdFor( defaults.familyId, DEFAULT_SEX )
    return {
        id,
        name               : "",
        datasetId          : defaults.datasetId,
        presetId,
        sex                : DEFAULT_SEX,
        targets            : resolvePreset( presetId ).targets,
        filters            : defaultFilters(),
        foodLimits         : {},
        supplementSettings : {},
        updatedAt          : timestamp,
    }
}

/**
 * Make the first state of a workbench with no saved data.
 *
 * @param id - the ID of the first draft
 * @param timestamp - the creation time, as an ISO 8601 string
 * @param defaults - the regional defaults
 * @returns the state
 */
const createInitialState = (
    id: string,
    timestamp: string,
    defaults: DraftDefaults,
): WorkbenchState => ( {
    draft      : createDraft( id, timestamp, defaults ),
    saved      : [],
    currency   : defaults.currency,
    favourites : [],
    revision   : 0,
} )

/**
 * Make a deep copy of a variation.
 *
 * @param variation - the variation
 * @returns a copy that shares no objects with the source
 */
const copyVariation = ( variation: DietVariation ): DietVariation => ( {
    ...variation,
    targets            : copyTargets( variation.targets ),
    filters            : copyFilters( variation.filters ),
    foodLimits         : { ...variation.foodLimits },
    supplementSettings : Object.fromEntries(
        Object.entries( variation.supplementSettings ).map( (
            [ id, setting ],
        ) => [
            id,
            { ...setting },
        ] ),
    ),
} )

/**
 * Add a value to a list, or remove it when the list has it.
 *
 * @param list - the list
 * @param value - the value
 * @returns a new list
 */
const toggleIn = <T>( list: readonly T[], value: T ): T[] =>
    list.includes( value )
        ? list.filter( ( entry ) => entry !== value )
        : [ ...list, value ]

/**
 * Remove the kinds of a chip from the excluded kinds.
 *
 * @param excluded - the excluded kinds
 * @param kinds - the kinds of the chip
 * @returns the excluded kinds without the chip's kinds
 */
const withoutKinds = (
    excluded: readonly FoodKindId[],
    kinds: readonly FoodKindDefinition[],
): FoodKindId[] =>
    excluded.filter( ( id ) => !kinds.some( ( entry ) => entry.id === id ) )

/**
 * Make a new state with changed draft filters.
 *
 * @param state - the state
 * @param change - the filter fields to change
 * @returns the new state
 */
const withFilters = (
    state: WorkbenchState,
    change: Partial<DietFilters>,
): WorkbenchState => ( {
    ...state,
    draft: { ...state.draft, filters: { ...state.draft.filters, ...change } },
} )

/**
 * Make a new state with a changed draft.
 *
 * @param state - the state
 * @param change - the draft fields to change
 * @param bumpRevision - true when inputs must show the new values
 * @returns the new state
 */
const withDraft = (
    state: WorkbenchState,
    change: Partial<DietVariation>,
    bumpRevision = false,
): WorkbenchState => ( {
    ...state,
    draft    : { ...state.draft, ...change },
    revision : bumpRevision ? state.revision + 1 : state.revision,
} )

/**
 * Make a new state with a changed setting of one supplement. A field set to
 * `undefined` returns to its default; a setting with no changes is removed.
 *
 * @param state - the state
 * @param foodId - the supplement
 * @param change - the setting fields to change
 * @returns the new state
 */
const withSupplementSetting = (
    state: WorkbenchState,
    foodId: string,
    change: SupplementSetting,
): WorkbenchState => {
    const settings = state.draft.supplementSettings
    const merged: SupplementSetting = { ...settings[ foodId ], ...change }
    const cleaned: SupplementSetting = {}
    if ( merged.amount !== undefined ) cleaned.amount = merged.amount
    if ( merged.unitPrice !== undefined ) cleaned.unitPrice = merged.unitPrice
    const others = Object.fromEntries(
        Object.entries( settings ).filter( ( [ id ] ) => id !== foodId ),
    )
    const empty = cleaned.amount === undefined
        && cleaned.unitPrice === undefined
    return withDraft( state, {
        supplementSettings: empty ? others : { ...others, [ foodId ]: cleaned },
    } )
}

/**
 * Toggle a chip that has kinds, as a three-state checkbox: an excluded
 * chip or a chip with some excluded kinds becomes fully allowed; a fully
 * allowed chip becomes excluded.
 *
 * @param state - the state
 * @param excluded - the chip is excluded as a whole
 * @param kinds - the kinds of the chip
 * @param exclude - the filter change that excludes the chip
 * @param allow - the filter change that allows the chip as a whole
 * @returns the new state
 */
const toggleWithKinds = (
    state: WorkbenchState,
    excluded: boolean,
    kinds: readonly FoodKindDefinition[],
    exclude: Partial<DietFilters>,
    allow: Partial<DietFilters>,
): WorkbenchState => {
    const { excludedKinds } = state.draft.filters
    const partial = kinds.some( ( entry ) =>
        excludedKinds.includes( entry.id )
    )
    if ( excluded || partial ) {
        return withFilters( state, {
            ...allow,
            excludedKinds: withoutKinds( excludedKinds, kinds ),
        } )
    }
    return withFilters( state, exclude )
}

/**
 * Make the next generic name: "Variation N" with the lowest free N.
 *
 * @param saved - the saved variations
 * @returns the name
 */
const nextGenericName = ( saved: readonly DietVariation[] ): string => {
    const names = new Set( saved.map( ( entry ) => entry.name ) )
    let index = saved.length + 1
    while ( names.has( `${GENERIC_NAME_PREFIX} ${index}` ) ) index += 1
    return `${GENERIC_NAME_PREFIX} ${index}`
}

/**
 * Find the saved variation that the draft is linked to.
 *
 * @param state - the state
 * @returns the linked variation, or `undefined`
 */
const linkedVariation = ( state: WorkbenchState ): DietVariation | undefined =>
    state.saved.find( ( entry ) => entry.id === state.draft.id )

/**
 * Tell if the draft differs from its saved version.
 *
 * @param state - the state
 * @returns `"new"` when the draft is not linked, `"saved"` when it is the
 *   same as its saved version, otherwise `"changed"`
 */
const draftSaveStatus = (
    state: WorkbenchState,
): "new" | "saved" | "changed" => {
    const saved = linkedVariation( state )
    if ( saved === undefined ) return "new"
    const { draft } = state
    const same = saved.datasetId === draft.datasetId
        && saved.presetId === draft.presetId
        && saved.sex === draft.sex
        && JSON.stringify( saved.targets ) === JSON.stringify( draft.targets )
        && JSON.stringify( saved.filters ) === JSON.stringify( draft.filters )
        && JSON.stringify( saved.foodLimits )
            === JSON.stringify( draft.foodLimits )
        && JSON.stringify( saved.supplementSettings )
            === JSON.stringify( draft.supplementSettings )
    return same ? "saved" : "changed"
}

/**
 * Store the draft under its ID in the saved list (newest first).
 *
 * @param state - the state
 * @param stored - the variation to store
 * @returns the new state, linked to the stored variation
 */
const storeDraft = (
    state: WorkbenchState,
    stored: DietVariation,
): WorkbenchState => ( {
    ...state,
    draft : stored,
    saved : [
        copyVariation( stored ),
        ...state.saved.filter( ( entry ) => entry.id !== stored.id ),
    ],
} )

/**
 * Apply one action to the workbench state.
 *
 * @param state - the current state
 * @param action - the action
 * @returns the next state
 */
const workbenchReducer = (
    state: WorkbenchState,
    action: WorkbenchAction,
): WorkbenchState => {
    const { draft } = state
    const { filters } = draft
    switch ( action.type ) {
        case "apply-preset": {
            // The draft stays linked to its saved variation, if any.
            const presetId = presetIdFor( action.familyId, draft.sex )
            return withDraft(
                state,
                { presetId, targets: resolvePreset( presetId ).targets },
                true,
            )
        }
        case "set-sex": {
            const presetId = presetIdFor(
                familyOfPreset( draft.presetId ).id,
                action.sex,
            )
            if ( presetId === draft.presetId ) {
                return withDraft( state, { sex: action.sex } )
            }
            return withDraft(
                state,
                {
                    sex     : action.sex,
                    presetId,
                    targets : resolvePreset( presetId ).targets,
                },
                true,
            )
        }
        case "set-bound": {
            const targets = copyTargets( draft.targets )
            targets[ action.nutrientId ][ action.side ] = action.value
            return withDraft( state, { targets } )
        }
        case "toggle-nutrient": {
            if ( !NUTRIENTS[ action.nutrientId ].toggleable ) return state
            const targets = copyTargets( draft.targets )
            const bound = targets[ action.nutrientId ]
            bound.enabled = !bound.enabled
            return withDraft( state, { targets } )
        }
        case "reset-targets":
            return withDraft(
                state,
                { targets: resolvePreset( draft.presetId ).targets },
                true,
            )
        case "set-dataset":
            return withDraft( state, { datasetId: action.datasetId } )
        case "set-currency":
            return { ...state, currency: action.currency }
        case "toggle-food":
            return withFilters( state, {
                excludedFoods: toggleIn( filters.excludedFoods, action.foodId ),
            } )
        case "set-foods-excluded": {
            const others = filters.excludedFoods.filter( ( id ) =>
                !action.foodIds.includes( id )
            )
            return withFilters( state, {
                excludedFoods: action.excluded
                    ? [ ...others, ...action.foodIds ]
                    : others,
            } )
        }
        case "toggle-group":
            return toggleWithKinds(
                state,
                filters.excludedGroups.includes( action.groupId ),
                kindsOfGroup( action.groupId ),
                {
                    excludedGroups: [
                        ...filters.excludedGroups,
                        action.groupId,
                    ],
                },
                {
                    excludedGroups: filters.excludedGroups.filter( ( id ) =>
                        id !== action.groupId
                    ),
                },
            )
        case "toggle-kind":
            return withFilters( state, {
                excludedKinds: toggleIn( filters.excludedKinds, action.kindId ),
            } )
        case "toggle-plant-family":
            return withFilters( state, {
                excludedPlantFamilies: toggleIn(
                    filters.excludedPlantFamilies,
                    action.familyId,
                ),
            } )
        case "toggle-animal-source":
            return toggleWithKinds(
                state,
                filters.excludedAnimalSources.includes( action.sourceId ),
                kindsOfAnimalSource( action.sourceId ),
                {
                    excludedAnimalSources: [
                        ...filters.excludedAnimalSources,
                        action.sourceId,
                    ],
                },
                {
                    excludedAnimalSources: filters.excludedAnimalSources.filter(
                        ( id ) => id !== action.sourceId,
                    ),
                },
            )
        case "toggle-allergen":
            return withFilters( state, {
                excludedAllergens: toggleIn(
                    filters.excludedAllergens,
                    action.allergenId,
                ),
            } )
        case "toggle-trait":
            return withFilters( state, {
                excludedTraits: toggleIn(
                    filters.excludedTraits,
                    action.traitId,
                ),
            } )
        case "toggle-supplement":
            return withFilters( state, {
                supplements: toggleIn( filters.supplements, action.foodId ),
            } )
        case "set-supplement-dose":
            return withSupplementSetting( state, action.foodId, {
                amount: action.dose ?? undefined,
            } )
        case "set-supplement-price":
            return withSupplementSetting( state, action.foodId, {
                unitPrice: action.unitPrice ?? undefined,
            } )
        case "set-diet-style": {
            // A diet style sets the animal sources and clears their kinds.
            const animalKinds = Object.values( ANIMAL_SOURCES ).flatMap(
                ( source ) => kindsOfAnimalSource( source.id ),
            )
            return withFilters( state, {
                excludedAnimalSources: animalSourcesExcludedBy(
                    action.styleId,
                ),
                excludedKinds: withoutKinds(
                    filters.excludedKinds,
                    animalKinds,
                ),
            } )
        }
        case "clear-filters":
            return withFilters( state, {
                ...emptyFilters(),
                supplements: filters.supplements,
            } )
        case "set-food-limit":
            return withDraft( state, {
                foodLimits: {
                    ...draft.foodLimits,
                    [ action.foodId ]: action.limit,
                },
            } )
        case "reset-food-limit": {
            const foodLimits = Object.fromEntries(
                Object.entries( draft.foodLimits ).filter( ( [ id ] ) =>
                    id !== action.foodId
                ),
            )
            return withDraft( state, { foodLimits }, true )
        }
        case "reset-food-limits":
            return withDraft( state, { foodLimits: {} }, true )
        case "save": {
            const linked = linkedVariation( state )
            if ( linked !== undefined ) {
                return storeDraft( state, {
                    ...copyVariation( draft ),
                    name      : linked.name,
                    updatedAt : action.timestamp,
                } )
            }
            return storeDraft( state, {
                ...copyVariation( draft ),
                id        : action.id,
                name      : nextGenericName( state.saved ),
                updatedAt : action.timestamp,
            } )
        }
        case "save-as":
            return storeDraft( state, {
                ...copyVariation( draft ),
                id        : action.id,
                name      : action.name.trim() || nextGenericName( state.saved ),
                updatedAt : action.timestamp,
            } )
        case "new-variation":
            // Keep the settings, but unlink them from the saved variation.
            return withDraft( state, { id: action.id, name: "" } )
        case "load-variation": {
            const found = state.saved.find( ( entry ) =>
                entry.id === action.id
            )
            if ( found === undefined ) return state
            return {
                ...state,
                draft    : copyVariation( found ),
                revision : state.revision + 1,
            }
        }
        case "rename-variation": {
            const name = action.name.trim()
            if ( name === "" ) return state
            return {
                ...state,
                draft : draft.id === action.id ? { ...draft, name } : draft,
                saved : state.saved.map( ( entry ) =>
                    entry.id === action.id ? { ...entry, name } : entry
                ),
            }
        }
        case "delete-variation":
            return {
                ...state,
                // Deleting the linked variation keeps the draft, unlinked.
                draft: draft.id === action.id
                    ? { ...draft, id: action.newDraftId, name: "" }
                    : draft,
                saved: state.saved.filter( ( entry ) =>
                    entry.id !== action.id
                ),
            }
        case "replace-state":
            return {
                ...action.state,
                revision: state.revision + action.state.revision + 1,
            }
        case "toggle-favourite":
            return {
                ...state,
                favourites: toggleIn( state.favourites, action.key ),
            }
    }
}

export {
    createInitialState,
    draftSaveStatus,
    linkedVariation,
    nextGenericName,
    supplementDose,
    workbenchReducer,
}
export type { DraftDefaults }
