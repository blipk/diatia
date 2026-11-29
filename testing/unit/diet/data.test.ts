/**
 * Tests for the generated data sets, the taxonomy, the presets, the filters
 * and the currency helpers, plus a feasibility check of the main presets on
 * the real data sets.
 */

import {
    allowedFoods,
    animalSourcesExcludedBy,
    availableNutrients,
    conflictingNutrients,
    convertCurrency,
    dataFoods,
    DATASET_LIST,
    defaultFilters,
    dietStyleOf,
    doseUnitPrice,
    effectiveLimits,
    emptyFilters,
    exclusionReasons,
    familyOfPreset,
    FOOD_GROUPS,
    FOOD_KINDS,
    FOOD_TRAITS,
    GRAMS_PER_KG,
    GRAMS_PER_PORTION,
    hasSexVariants,
    kindsOfAnimalSource,
    kindsOfGroup,
    labelDoseOf,
    limitOf,
    NUTRIENTS,
    PLANT_FAMILIES,
    PRESET_FAMILIES,
    presetById,
    presetIdFor,
    RATES_SNAPSHOT,
    RDA_PRESETS,
    RDA_PRESETS_BY_ID,
    resolvePreset,
    solveDiet,
    STIGLER_PRESET_ID,
    SUPPLEMENT_PERCENT_UNIT,
    supplementFoods,
    SUPPLEMENTS,
    withoutConflicts,
    withoutExclusions,
} from "@diatia/diet"
import type { ExchangeRates, Food, NutrientId } from "@diatia/shared"
import { DIET_STYLE_IDS, NUTRIENT_IDS } from "@diatia/shared"
import { describe, expect, it } from "vitest"

/** The dose units that a supplement can use. */
const DOSE_UNITS = [ "µg", "mg", SUPPLEMENT_PERCENT_UNIT ]

/** Minerals that stores do not sell as a single supplement. */
const NO_SINGLE_SUPPLEMENT: ReadonlySet<NutrientId> = new Set( [
    "sodium",
    "phosphorus",
] )

/** A data set must have at least this many foods. */
const MIN_FOODS_PER_DATASET = 60

/** A plausible price per kg range in the local currency. */
const PRICE_RANGE = { min: 0.2, max: 150 } as const

/** The largest plausible default limit of one food, in grams a day. */
const MAX_DEFAULT_LIMIT_GRAMS = 1000

describe.each( DATASET_LIST )( "the $name data set", ( dataset ) => {
    it( "has enough foods with unique IDs", () => {
        expect( dataset.foods.length ).toBeGreaterThanOrEqual(
            MIN_FOODS_PER_DATASET,
        )
        const ids = dataset.foods.map( ( food ) => food.id )
        expect( new Set( ids ).size ).toBe( ids.length )
    } )

    it( "has plausible prices and edible portions", () => {
        for ( const food of dataset.foods ) {
            expect( food.pricePerKg, food.id ).toBeGreaterThan(
                PRICE_RANGE.min,
            )
            expect( food.pricePerKg, food.id ).toBeLessThan( PRICE_RANGE.max )
            expect( food.ediblePortion, food.id ).toBeGreaterThan( 0 )
            expect( food.ediblePortion, food.id ).toBeLessThanOrEqual( 1 )
            expect( dataset.priceSources[ food.price.source ], food.id )
                .toBeDefined()
        }
    } )

    it( "has energy for every food and no negative nutrient values", () => {
        for ( const food of dataset.foods ) {
            expect( food.nutrientsPer100g.energy, food.id ).not.toBeNull()
            for ( const id of NUTRIENT_IDS ) {
                const value = food.nutrientsPer100g[ id ]
                if ( value !== null ) {
                    expect( value, `${food.id} ${id}` ).toBeGreaterThanOrEqual(
                        0,
                    )
                }
            }
        }
    } )

    it( "counts the nutrient coverage correctly", () => {
        for ( const id of NUTRIENT_IDS ) {
            const count =
                dataset.foods.filter( ( food ) =>
                    food.nutrientsPer100g[ id ] !== null
                ).length
            expect( dataset.nutrientCoverage[ id ], id ).toBe( count )
        }
    } )

    it.each( [ "us-dri-male", "us-dri-female", "uk-rni-female", "efsa-male" ] )(
        "gives a diet for the %s preset",
        ( presetId ) => {
            const outcome = solveDiet(
                {
                    targets : resolvePreset( presetId ).targets,
                    filters : emptyFilters(),
                },
                dataset.foods,
            )
            expect( outcome.status ).toBe( "optimal" )
        },
    )

    it( "gives a vegan diet when vitamin B12 is off", () => {
        const { targets } = resolvePreset( "us-dri-female" )
        targets.vitaminB12.enabled = false
        const filters = {
            ...emptyFilters(),
            excludedAnimalSources: animalSourcesExcludedBy( "vegan" ),
        }
        const outcome = solveDiet( { targets, filters }, dataset.foods )
        expect( outcome.status ).toBe( "optimal" )
    } )

    it( "has plausible units and default limits", () => {
        for ( const food of dataset.foods ) {
            if ( food.unit !== null ) {
                expect( food.unit.grams, food.id ).toBeGreaterThan( 0 )
            }
            if ( food.defaultLimit !== null ) {
                expect( food.defaultLimit, food.id ).toBeGreaterThan( 0 )
                expect( food.defaultLimit, food.id ).toBeLessThanOrEqual(
                    MAX_DEFAULT_LIMIT_GRAMS,
                )
            }
        }
    } )

    it.each( [ "us-dri-male", "us-dri-female", "uk-rni-female", "efsa-male" ] )(
        "gives a diet for the %s preset with the default food limits",
        ( presetId ) => {
            const outcome = solveDiet(
                {
                    targets : resolvePreset( presetId ).targets,
                    filters : emptyFilters(),
                    limits  : effectiveLimits( dataset.foods, {} ),
                },
                dataset.foods,
            )
            expect( outcome.status ).toBe( "optimal" )
            if ( outcome.status !== "optimal" ) return
            for ( const item of outcome.items ) {
                if ( item.limit !== null ) {
                    expect( item.edibleGrams, item.foodId ).toBeLessThanOrEqual(
                        item.limit * ( 1 + 1e-9 ),
                    )
                }
            }
        },
    )

    it( "gives a vegan diet with vitamin B12 from a supplement", () => {
        const foods = [
            ...dataset.foods,
            ...supplementFoods( dataset.currency, RATES_SNAPSHOT ),
        ]
        // No processed foods: fortified soy milk and cereals cannot give B12.
        const filters = {
            ...emptyFilters(),
            excludedAnimalSources : animalSourcesExcludedBy( "vegan" ),
            excludedTraits        : [ "processed" as const ],
            supplements           : [ "supplement-b12" ],
        }
        const outcome = solveDiet(
            {
                targets : resolvePreset( "us-dri-female" ).targets,
                filters,
                limits  : effectiveLimits( foods, {} ),
            },
            foods,
        )
        expect( outcome.status ).toBe( "optimal" )
        if ( outcome.status !== "optimal" ) return
        const b12 = outcome.items.find( ( item ) =>
            item.foodId === "supplement-b12"
        )
        expect( b12?.edibleGrams ).toBeGreaterThan( 0 )
        expect( b12?.edibleGrams ).toBeLessThanOrEqual(
            ( labelDoseOf( "supplement-b12" ) ?? 0 ) + 1e-9,
        )
    } )

    it.each( [ "us-dri-male", "us-dri-female", "uk-rni-female", "efsa-male" ] )(
        "gives a diet for the %s preset with the default filters and limits",
        ( presetId ) => {
            const filters = defaultFilters()
            const outcome = solveDiet(
                {
                    targets : resolvePreset( presetId ).targets,
                    filters,
                    limits  : effectiveLimits( dataset.foods, {} ),
                },
                dataset.foods,
            )
            expect( outcome.status ).toBe( "optimal" )
            if ( outcome.status !== "optimal" ) return
            for ( const item of outcome.items ) {
                const food = dataset.foods.find( ( entry ) =>
                    entry.id === item.foodId
                )
                expect( food?.group, item.foodId ).not.toBe( "grains" )
                expect( food?.group, item.foodId ).not.toBe( "legumes" )
                expect( food?.traits, item.foodId ).toEqual( [] )
            }
        },
    )

    it( "removes the foods of an excluded kind or trait", () => {
        const filters = {
            ...emptyFilters(),
            excludedKinds  : [ "beef" as const ],
            excludedTraits : [ "canned" as const ],
        }
        for ( const food of allowedFoods( dataset.foods, filters ) ) {
            expect( food.kinds, food.id ).not.toContain( "beef" )
            expect( food.traits, food.id ).not.toContain( "canned" )
        }
    } )
} )

describe( "the taxonomy", () => {
    const foods: Food[] = [
        ...DATASET_LIST.flatMap( ( dataset ) => dataset.foods ),
        ...supplementFoods( "USD", RATES_SNAPSHOT ),
    ]

    it( "gives every food group and plant family at least one food", () => {
        for ( const group of Object.keys( FOOD_GROUPS ) ) {
            expect( foods.some( ( food ) => food.group === group ), group )
                .toBe( true )
        }
        for ( const family of Object.values( PLANT_FAMILIES ) ) {
            expect(
                foods.some( ( food ) =>
                    food.plantFamilies.includes( family.id )
                ),
                family.id,
            ).toBe( true )
        }
    } )

    it( "gives every food kind and trait at least one food", () => {
        for ( const entry of Object.values( FOOD_KINDS ) ) {
            expect(
                foods.some( ( food ) => food.kinds.includes( entry.id ) ),
                entry.id,
            )
                .toBe( true )
        }
        for ( const entry of Object.values( FOOD_TRAITS ) ) {
            expect(
                foods.some( ( food ) => food.traits.includes( entry.id ) ),
                entry.id,
            )
                .toBe( true )
        }
    } )

    it( "puts each food's kinds in its own group", () => {
        for ( const food of foods ) {
            for ( const id of food.kinds ) {
                expect( FOOD_KINDS[ id ].group, `${food.id} ${id}` ).toBe(
                    food.group,
                )
            }
        }
    } )

    it( "lists the kinds of a group and of an animal source", () => {
        expect( kindsOfGroup( "meat" ).map( ( entry ) => entry.id ) ).toEqual(
            [ "beef", "pork", "lamb", "offal" ],
        )
        expect( kindsOfAnimalSource( "dairy" ).map( ( entry ) => entry.id ) )
            .toEqual( [ "milk", "yogurt", "cheese", "butter", "ice-cream" ] )
    } )
} )

describe( "the supplements", () => {
    const supplements = supplementFoods( "EUR", RATES_SNAPSHOT )

    it( "have unique IDs, a dose unit and a label dose", () => {
        const ids = SUPPLEMENTS.map( ( supplement ) => supplement.id )
        expect( new Set( ids ).size ).toBe( ids.length )
        for ( const supplement of SUPPLEMENTS ) {
            expect( DOSE_UNITS, supplement.id ).toContain( supplement.unit )
            expect( supplement.label, supplement.id ).toBeGreaterThan( 0 )
            expect( supplement.step, supplement.id ).toBeGreaterThan( 0 )
            expect( supplement.priceUsd, supplement.id ).toBeGreaterThan( 0 )
            const single = supplement.category !== "combination"
            if ( single ) {
                expect( Object.keys( supplement.nutrients ), supplement.id )
                    .toHaveLength( 1 )
            }
        }
    } )

    it( "give the label nutrients for the label dose", () => {
        for ( const supplement of SUPPLEMENTS ) {
            const food = supplements.find( ( entry ) =>
                entry.id === supplement.id
            )
            expect( food?.dose?.label, supplement.id ).toBe( supplement.label )
            expect( food?.unit, supplement.id ).toBeNull()
            for ( const id of NUTRIENT_IDS ) {
                const per100g = food?.nutrientsPer100g[ id ] ?? 0
                expect(
                    per100g / GRAMS_PER_PORTION * supplement.label,
                    `${supplement.id} ${id}`,
                ).toBeCloseTo( supplement.nutrients[ id ] ?? 0, 9 )
            }
        }
    } )

    it( "have an estimated price and a label-dose limit", () => {
        for ( const food of supplements ) {
            expect( food.pricePerKg, food.id ).toBeGreaterThan( 0 )
            expect( food.price.source ).toBe( "estimate" )
            expect( limitOf( food, {} ) ).toBe( food.dose?.label )
        }
    } )

    it( "cover each vitamin and each mineral with a single supplement", () => {
        const covered = new Set(
            SUPPLEMENTS
                .filter( ( supplement ) =>
                    supplement.category !== "combination"
                )
                .flatMap( ( supplement ) =>
                    Object.keys( supplement.nutrients )
                ),
        )
        for ( const nutrient of Object.values( NUTRIENTS ) ) {
            if ( nutrient.category === "macronutrient" ) continue
            if ( NO_SINGLE_SUPPLEMENT.has( nutrient.id ) ) continue
            expect( covered.has( nutrient.id ), nutrient.id ).toBe( true )
        }
    } )

    it( "use a price per dose unit that the user sets", () => {
        const unitPrice = 0.0002
        const priced = supplementFoods( "EUR", RATES_SNAPSHOT, {
            "supplement-b12": unitPrice,
        } )
        const b12 = priced.find( ( food ) => food.id === "supplement-b12" )
        expect( b12?.price.source ).toBe( "user" )
        expect( b12 === undefined ? 0 : doseUnitPrice( b12 ) )
            .toBeCloseTo( unitPrice, 12 )
        expect( ( b12?.pricePerKg ?? 0 ) / GRAMS_PER_KG )
            .toBeCloseTo( unitPrice, 12 )
        const d3 = priced.find( ( food ) => food.id === "supplement-vitamin-d" )
        expect( d3?.price.source ).toBe( "estimate" )
    } )

    it( "are removed unless the filters add them", () => {
        const added = {
            ...emptyFilters(),
            supplements: [ "supplement-iodine" ],
        }
        expect( allowedFoods( supplements, emptyFilters() ) ).toEqual( [] )
        expect( allowedFoods( supplements, added ).map( ( food ) => food.id ) )
            .toEqual( [ "supplement-iodine" ] )
        expect( withoutExclusions( { ...added, excludedKinds: [ "beef" ] } ) )
            .toEqual( added )
    } )

    it( "make a nutrient available only when the filters add them", () => {
        const us = DATASET_LIST[ 0 ]
        const foods = [ ...us.foods, ...supplements ]
        expect(
            availableNutrients( dataFoods( foods, emptyFilters() ) ).has(
                "iodine",
            ),
        )
            .toBe( false )
        const added = {
            ...emptyFilters(),
            supplements: [ "supplement-iodine" ],
        }
        expect(
            availableNutrients( dataFoods( foods, added ) ).has( "iodine" ),
        )
            .toBe( true )
    } )
} )

describe( "the food limits", () => {
    const eggs = DATASET_LIST[ 0 ].foods.find( ( food ) => food.id === "eggs" )
    if ( eggs === undefined ) throw new Error( "missing food" )

    it( "use the default, a changed value, or no limit", () => {
        expect( limitOf( eggs, {} ) ).toBe( eggs.defaultLimit )
        expect( limitOf( eggs, { eggs: 200 } ) ).toBe( 200 )
        expect( limitOf( eggs, { eggs: null } ) ).toBeNull()
        expect( effectiveLimits( [ eggs ], { eggs: null } ) ).toEqual( {} )
    } )

    it( "count eggs in eggs", () => {
        expect( eggs.unit?.one ).toBe( "egg" )
        expect( ( eggs.defaultLimit ?? 0 ) / ( eggs.unit?.grams ?? 1 ) ).toBe(
            3,
        )
    } )
} )

describe( "the presets", () => {
    it( "have unique IDs and fallbacks that exist", () => {
        expect( new Set( RDA_PRESETS.map( ( preset ) => preset.id ) ).size )
            .toBe( RDA_PRESETS.length )
        for ( const preset of RDA_PRESETS ) {
            if ( preset.fallbackPresetId !== null ) {
                expect(
                    RDA_PRESETS_BY_ID.has( preset.fallbackPresetId ),
                    preset.id,
                )
                    .toBe( true )
            }
        }
    } )

    it( "resolve a value for every nutrient", () => {
        for ( const preset of RDA_PRESETS ) {
            const { targets, origins } = resolvePreset( preset.id )
            for ( const id of NUTRIENT_IDS ) {
                const { min, max } = targets[ id ]
                expect( min !== null || max !== null, `${preset.id} ${id}` )
                    .toBe( true )
                expect( origins[ id ], `${preset.id} ${id}` ).not.toBeNull()
            }
        }
    } )

    it( "keep energy always on and use the default on/off state", () => {
        const { targets } = resolvePreset( "us-dri-male" )
        for ( const id of NUTRIENT_IDS ) {
            expect( targets[ id ].enabled, id ).toBe(
                NUTRIENTS[ id ].defaultEnabled,
            )
        }
    } )

    it( "turn on only the nine Stigler nutrients for the Stigler preset", () => {
        const { targets } = resolvePreset( STIGLER_PRESET_ID )
        const enabled = NUTRIENT_IDS.filter( ( id ) => targets[ id ].enabled )
        expect( enabled ).toHaveLength( 9 )
        expect( targets.vitaminA.min ).toBe( 1500 )
    } )

    it( "report the fallback origin of values the source does not give", () => {
        const { origins } = resolvePreset( "india-icmr-male" )
        expect( origins.energy ).toBe( "india-icmr-male" )
        expect( origins.selenium ).toBe( "who-fao-male" )
        expect( origins.phosphorus ).toBe( "us-dri-male" )
    } )

    it( "group into families with one preset for each sex", () => {
        const familyCount = 12
        expect( PRESET_FAMILIES ).toHaveLength( familyCount )
        const uk = familyOfPreset( "uk-rni-female" )
        expect( uk.id ).toBe( "uk-rni" )
        expect( hasSexVariants( uk ) ).toBe( true )
        expect( presetIdFor( "uk-rni", "male" ) ).toBe( "uk-rni-male" )
        expect( presetIdFor( "uk-rni", "female" ) ).toBe( "uk-rni-female" )
        const fda = familyOfPreset( "us-fda-dv" )
        expect( hasSexVariants( fda ) ).toBe( false )
        expect( presetIdFor( fda.id, "female" ) ).toBe( "us-fda-dv" )
        for ( const family of PRESET_FAMILIES ) {
            for ( const presetId of Object.values( family.variants ) ) {
                expect( presetById( presetId ).id ).toBe( presetId )
            }
        }
    } )
} )

describe( "the nutrient bound conflicts", () => {
    it( "find and turn off the nutrients with a minimum above the maximum", () => {
        const { targets } = resolvePreset( "us-dri-male" )
        targets.protein.max = 10
        expect( conflictingNutrients( targets ) ).toEqual( [ "protein" ] )
        const fixed = withoutConflicts( targets )
        expect( fixed.protein.enabled ).toBe( false )
        expect( targets.protein.enabled ).toBe( true )
        expect( conflictingNutrients( fixed ) ).toEqual( [] )
    } )
} )

describe( "the filters", () => {
    it( "list every reason that removes a food", () => {
        const food = DATASET_LIST[ 0 ].foods.find( ( entry ) =>
            entry.id === "cookies"
        )
        if ( food === undefined ) throw new Error( "missing food" )
        const reasons = exclusionReasons( food, {
            ...emptyFilters(),
            excludedAnimalSources : [ "eggs" ],
            excludedAllergens     : [ "gluten" ],
        } )
        expect( reasons ).toEqual( [
            { kind: "animal-source", id: "eggs" },
            { kind: "allergen", id: "gluten" },
        ] )
    } )

    it( "find the diet style of each style's own exclusions", () => {
        for ( const style of DIET_STYLE_IDS ) {
            expect( dietStyleOf( animalSourcesExcludedBy( style ) ) ).toBe(
                style,
            )
        }
        expect( dietStyleOf( [ "dairy" ] ) ).toBeNull()
    } )
} )

describe( "convertCurrency", () => {
    const rates: ExchangeRates = {
        base   : "EUR",
        date   : "2026-11-27",
        rates  : { USD: 1.1, AUD: 1.65 },
        source : "test",
    }

    it( "converts through the base currency", () => {
        expect( convertCurrency( 1.1, "USD", "EUR", rates ) ).toBeCloseTo(
            1,
            12,
        )
        expect( convertCurrency( 1.1, "USD", "AUD", rates ) ).toBeCloseTo(
            1.65,
            12,
        )
        expect( convertCurrency( 5, "AUD", "AUD", rates ) ).toBe( 5 )
    } )

    it( "returns null for an unknown currency", () => {
        expect( convertCurrency( 1, "XYZ", "EUR", rates ) ).toBeNull()
    } )

    it( "has a snapshot with the data set currencies", () => {
        for ( const dataset of DATASET_LIST ) {
            expect(
                convertCurrency( 1, dataset.currency, "EUR", RATES_SNAPSHOT ),
                dataset.currency,
            ).not.toBeNull()
        }
    } )
} )
