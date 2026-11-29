/**
 * Tests for the pure parts of the web app: the workbench reducer, the
 * stored state reader, the favourite keys and the regional defaults of a
 * time zone.
 */

import {
    kindsOfAnimalSource,
    RATES_SNAPSHOT,
    supplementFoods,
} from "@diatia/diet"
import { describe, expect, it, vi } from "vitest"

import { regionDefaultsFor } from "../../../packages/web/src/locale.ts"
import {
    favouriteKey,
    isFavouriteKey,
    parseFavouriteKey,
} from "../../../packages/web/src/state/favourites.ts"
import { loadWorkbenchState } from "../../../packages/web/src/state/storage.ts"
import type {
    WorkbenchAction,
    WorkbenchState,
} from "../../../packages/web/src/state/types.ts"
import {
    createInitialState,
    draftSaveStatus,
    linkedVariation,
    supplementDose,
    workbenchReducer,
} from "../../../packages/web/src/state/workbench.ts"

/** A fixed time stamp for the tests. */
const TIMESTAMP = "2026-11-28T00:00:00.000Z"

/**
 * Make a new state with the US defaults.
 *
 * @returns the state
 */
const freshState = (): WorkbenchState =>
    createInitialState(
        "draft-1",
        TIMESTAMP,
        regionDefaultsFor( "America/New_York" ),
    )

/**
 * Apply actions one after the other.
 *
 * @param state - the first state
 * @param actions - the actions
 * @returns the last state
 */
const run = (
    state: WorkbenchState,
    ...actions: WorkbenchAction[]
): WorkbenchState => actions.reduce( workbenchReducer, state )

describe( "regionDefaultsFor", () => {
    it( "maps time zones to a data set, a currency and a preset region", () => {
        expect( regionDefaultsFor( "America/New_York" ) ).toMatchObject( {
            datasetId    : "us",
            currency     : null,
            presetRegion : "United States & Canada",
            familyId     : "us-dri",
        } )
        expect( regionDefaultsFor( "Europe/London" ) ).toMatchObject( {
            datasetId    : "fr",
            currency     : "GBP",
            presetRegion : "United Kingdom",
            familyId     : "uk-rni",
        } )
        expect( regionDefaultsFor( "Europe/Paris" ) ).toMatchObject( {
            datasetId : "fr",
            currency  : null,
            familyId  : "efsa",
        } )
        expect( regionDefaultsFor( "Pacific/Auckland" ) ).toMatchObject( {
            datasetId : "au",
            currency  : "NZD",
            familyId  : "anz-nrv",
        } )
        expect( regionDefaultsFor( "America/Toronto" ).currency ).toBe( "CAD" )
        expect( regionDefaultsFor( "Asia/Tokyo" ).familyId ).toBe( "japan-dri" )
    } )

    it( "falls back to the international defaults", () => {
        expect( regionDefaultsFor( "Antarctica/Troll" ) ).toMatchObject( {
            datasetId    : "us",
            currency     : null,
            presetRegion : "International",
            familyId     : "who-fao",
        } )
    } )
} )

describe( "favourite keys", () => {
    it( "reads the keys of closed sets only with known IDs", () => {
        expect( parseFavouriteKey( "group:grains" ) ).toEqual( {
            kind : "group",
            id   : "grains",
        } )
        expect( parseFavouriteKey( "food-kind:beef" ) ).toEqual( {
            kind : "food-kind",
            id   : "beef",
        } )
        expect( parseFavouriteKey( "group:nope" ) ).toBeNull()
        expect( parseFavouriteKey( "trait:" ) ).toBeNull()
    } )

    it( "reads food and supplement keys with any ID", () => {
        expect( parseFavouriteKey( favouriteKey( "food", "eggs" ) ) ).toEqual( {
            kind : "food",
            id   : "eggs",
        } )
        expect( parseFavouriteKey( "supplement:supplement-b12" ) ).toEqual( {
            kind : "supplement",
            id   : "supplement-b12",
        } )
    } )

    it( "refuses values that are not keys", () => {
        expect( isFavouriteKey( "bad" ) ).toBe( false )
        expect( isFavouriteKey( "colour:red" ) ).toBe( false )
        expect( isFavouriteKey( 42 ) ).toBe( false )
        expect( isFavouriteKey( null ) ).toBe( false )
        expect( isFavouriteKey( "allergen:gluten" ) ).toBe( true )
    } )
} )

describe( "workbenchReducer", () => {
    it( "adds and removes a favourite, and keeps the order", () => {
        const grains = favouriteKey( "group", "grains" )
        const eggs = favouriteKey( "food", "eggs" )
        const added = run(
            freshState(),
            { type: "toggle-favourite", key: grains },
            { type: "toggle-favourite", key: eggs },
        )
        expect( added.favourites ).toEqual( [ grains, eggs ] )
        // A favourite does not change the filters.
        expect( added.draft ).toEqual( freshState().draft )
        const removed = run( added, { type: "toggle-favourite", key: grains } )
        expect( removed.favourites ).toEqual( [ eggs ] )
    } )

    it( "toggles a chip with kinds as a three-state checkbox", () => {
        const partial = run( freshState(), {
            type   : "toggle-kind",
            kindId : "beef",
        } )
        expect( partial.draft.filters.excludedKinds ).toEqual( [ "beef" ] )
        // Mixed state: a click allows the whole chip again.
        const allowed = run( partial, {
            type     : "toggle-animal-source",
            sourceId : "meat",
        } )
        expect( allowed.draft.filters.excludedKinds ).toEqual( [] )
        expect( allowed.draft.filters.excludedAnimalSources ).toEqual( [] )
        // All allowed: a click removes the chip.
        const removed = run( allowed, {
            type     : "toggle-animal-source",
            sourceId : "meat",
        } )
        expect( removed.draft.filters.excludedAnimalSources ).toEqual( [
            "meat",
        ] )
    } )

    it( "clears the animal kinds when a diet style is set", () => {
        const state = run(
            freshState(),
            { type: "toggle-kind", kindId: "beef" },
            { type: "toggle-kind", kindId: "wheat" },
            { type: "set-diet-style", styleId: "omnivore" },
        )
        expect( state.draft.filters.excludedKinds ).toEqual( [ "wheat" ] )
        expect( kindsOfAnimalSource( "meat" ).map( ( entry ) => entry.id ) )
            .toContain( "beef" )
    } )

    it( "switches the preset of the family when the sex changes", () => {
        const state = run( freshState(), { type: "set-sex", sex: "female" } )
        expect( state.draft.presetId ).toBe( "us-dri-female" )
        expect( state.draft.targets.iron.min ).toBe( 18 )
        expect( state.revision ).toBe( 1 )
    } )

    it( "keeps the sex for a family with one set of values", () => {
        const state = run(
            freshState(),
            { type: "set-sex", sex: "female" },
            { type: "apply-preset", familyId: "us-fda-dv" },
            { type: "apply-preset", familyId: "uk-rni" },
        )
        expect( state.draft.presetId ).toBe( "uk-rni-female" )
    } )

    it( "keeps the link to the saved variation when the preset changes", () => {
        const saved = run( freshState(), {
            type      : "save",
            id        : "saved-1",
            timestamp : TIMESTAMP,
        } )
        expect( linkedVariation( saved )?.name ).toBe( "Variation 1" )
        const changed = run( saved, { type: "apply-preset", familyId: "efsa" } )
        expect( linkedVariation( changed )?.id ).toBe( "saved-1" )
        expect( draftSaveStatus( changed ) ).toBe( "changed" )
        const resaved = run( changed, {
            type      : "save",
            id        : "unused",
            timestamp : TIMESTAMP,
        } )
        expect( resaved.saved ).toHaveLength( 1 )
        expect( resaved.saved[ 0 ].presetId ).toBe( "efsa-male" )
        const unlinked = run( resaved, {
            type : "new-variation",
            id   : "draft-2",
        } )
        expect( draftSaveStatus( unlinked ) ).toBe( "new" )
    } )

    it( "starts with no grains, no legumes and no processing traits", () => {
        const { filters } = freshState().draft
        expect( filters.excludedGroups ).toEqual( [ "grains", "legumes" ] )
        expect( filters.excludedTraits ).toEqual( [
            "canned",
            "processed",
            "refined-sugar",
        ] )
        const cleared = run( freshState(), { type: "clear-filters" } )
        expect( cleared.draft.filters.excludedGroups ).toEqual( [] )
    } )

    it( "sets and resets the dose and price of a supplement", () => {
        const unitPrice = { amount: 0.0002, currency: "EUR" }
        const state = run(
            freshState(),
            {
                type   : "set-supplement-dose",
                foodId : "supplement-b12",
                dose   : 1000,
            },
            {
                type   : "set-supplement-price",
                foodId : "supplement-b12",
                unitPrice,
            },
        )
        expect( state.draft.supplementSettings ).toEqual( {
            "supplement-b12": { amount: 1000, unitPrice },
        } )
        const noDose = run( state, {
            type   : "set-supplement-dose",
            foodId : "supplement-b12",
            dose   : null,
        } )
        expect( noDose.draft.supplementSettings ).toEqual( {
            "supplement-b12": { unitPrice },
        } )
        const none = run( noDose, {
            type      : "set-supplement-price",
            foodId    : "supplement-b12",
            unitPrice : null,
        } )
        expect( none.draft.supplementSettings ).toEqual( {} )
    } )

    it( "changes stored doses in tablets to dose units", () => {
        const fresh = freshState()
        const stored = {
            ...fresh,
            draft: {
                ...fresh.draft,
                supplementSettings: {
                    "supplement-b12": {
                        dose  : 2,
                        price : { amount: 0.05, currency: "USD" },
                    },
                    "supplement-iron": { amount: 27 },
                },
            },
        }
        vi.stubGlobal( "window", {
            localStorage: { getItem: () => JSON.stringify( stored ) },
        } )
        try {
            const loaded = loadWorkbenchState( fresh )
            const settings = loaded.draft.supplementSettings
            expect( settings[ "supplement-b12" ]?.amount ).toBe( 500 )
            expect( settings[ "supplement-b12" ]?.unitPrice?.amount )
                .toBeCloseTo( 0.0002, 12 )
            expect( settings[ "supplement-iron" ] ).toEqual( { amount: 27 } )
        } finally {
            vi.unstubAllGlobals()
        }
    } )

    it( "uses the label dose of a supplement with no dose setting", () => {
        const b12 = supplementFoods( "USD", RATES_SNAPSHOT ).find( ( food ) =>
            food.id === "supplement-b12"
        )
        expect( b12 ).toBeDefined()
        if ( b12 === undefined ) return
        const fresh = freshState()
        expect( supplementDose( fresh.draft, b12 ) ).toBe( b12.dose?.label )
        const set = run( fresh, {
            type   : "set-supplement-dose",
            foodId : b12.id,
            dose   : 500,
        } )
        expect( supplementDose( set.draft, b12 ) ).toBe( 500 )
    } )

    it( "sets, clears and resets food limits", () => {
        const state = run(
            freshState(),
            { type: "set-food-limit", foodId: "eggs", limit: 200 },
            { type: "set-food-limit", foodId: "liver", limit: null },
        )
        expect( state.draft.foodLimits ).toEqual( { eggs: 200, liver: null } )
        const one = run( state, { type: "reset-food-limit", foodId: "eggs" } )
        expect( one.draft.foodLimits ).toEqual( { liver: null } )
        const all = run( state, { type: "reset-food-limits" } )
        expect( all.draft.foodLimits ).toEqual( {} )
    } )

    it( "keeps the supplements when the filters are cleared", () => {
        const state = run(
            freshState(),
            { type: "toggle-supplement", foodId: "supplement-b12" },
            { type: "toggle-trait", traitId: "canned" },
            { type: "clear-filters" },
        )
        expect( state.draft.filters.supplements ).toEqual( [
            "supplement-b12",
        ] )
        expect( state.draft.filters.excludedTraits ).toEqual( [] )
    } )
} )
