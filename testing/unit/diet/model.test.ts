/**
 * Tests for the diet model: the classic Stigler optimum (as a regression
 * fixture), filters, caps, shadow prices, price cuts and the infeasibility
 * report.
 */

import {
    DAYS_PER_YEAR,
    emptyFilters,
    portionCost,
    solveDiet,
} from "@diatia/diet"
import type {
    DietFilters,
    DietInfeasibility,
    DietOutcome,
    DietProblem,
    DietSolution,
    Food,
    NutrientId,
    NutrientTargets,
} from "@diatia/shared"
import { NUTRIENT_IDS } from "@diatia/shared"
import { describe, expect, it } from "vitest"

import { STIGLER_FOODS } from "../fixtures/stiglerFoods.ts"

/**
 * The annual spend on each food of the optimum, in 1939 dollars, from the
 * Google OR-Tools Stigler sample (GLOP).
 */
const STIGLER_ANNUAL_SPEND: Readonly<Record<string, number>> = {
    "wheat-flour"      : 10.774458,
    "beef-liver"       : 0.690783,
    "cabbage"          : 4.093269,
    "spinach"          : 1.827796,
    "navy-beans-dried" : 22.275426,
}

/** The annual cost of the optimum, in 1939 dollars. */
const STIGLER_ANNUAL_COST = 39.661732

/** Decimal places for annual dollar amounts. */
const DOLLAR_PRECISION = 5

/** The 1943 minimums of the nine Stigler nutrients (vitamin A in IU). */
const STIGLER_MINIMUMS: Partial<Record<NutrientId, number>> = {
    energy     : 3000,
    protein    : 70,
    calcium    : 800,
    iron       : 12,
    vitaminA   : 5000,
    thiamine   : 1.8,
    riboflavin : 2.7,
    niacin     : 18,
    vitaminC   : 75,
}

/**
 * Make the targets of the Stigler problem: the nine minimums, all other
 * nutrients off.
 *
 * @returns the targets
 */
const stiglerTargets = (): NutrientTargets =>
    Object.fromEntries(
        NUTRIENT_IDS.map( ( id ) => {
            const min = STIGLER_MINIMUMS[ id ]
            return [
                id,
                { enabled: min !== undefined, min: min ?? null, max: null },
            ]
        } ),
    ) as NutrientTargets

/**
 * Make the Stigler problem with optional filters and targets.
 *
 * @param filters - changes to the empty filters
 * @param targets - the targets (the Stigler targets by default)
 * @returns the problem
 */
const stiglerProblem = (
    filters: Partial<DietFilters> = {},
    targets: NutrientTargets = stiglerTargets(),
): DietProblem => ( {
    targets,
    filters: { ...emptyFilters(), ...filters },
} )

/**
 * Fail the test when an outcome is not a solution.
 *
 * @param outcome - the outcome
 * @returns the solution
 */
const expectSolution = ( outcome: DietOutcome ): DietSolution => {
    if ( outcome.status !== "optimal" ) {
        throw new Error( `Expected optimal, got ${outcome.status}` )
    }
    return outcome
}

/**
 * Fail the test when an outcome is not an infeasibility report.
 *
 * @param outcome - the outcome
 * @returns the report
 */
const expectInfeasible = ( outcome: DietOutcome ): DietInfeasibility => {
    if ( outcome.status !== "infeasible" ) {
        throw new Error( `Expected infeasible, got ${outcome.status}` )
    }
    return outcome
}

/**
 * Get a fixture food by ID.
 *
 * @param id - the food ID
 * @returns the food
 */
const fixtureFood = ( id: string ): Food => {
    const food = STIGLER_FOODS.find( ( entry ) => entry.id === id )
    if ( food === undefined ) throw new Error( `Unknown food ${id}` )
    return food
}

describe( "solveDiet: the original Stigler problem (fixture)", () => {
    const solution = expectSolution(
        solveDiet( stiglerProblem(), STIGLER_FOODS ),
    )

    it( "costs $39.66 a year at 1939 prices", () => {
        expect( solution.costPerDay * DAYS_PER_YEAR ).toBeCloseTo(
            STIGLER_ANNUAL_COST,
            DOLLAR_PRECISION,
        )
    } )

    it( "uses the five foods of the known optimum", () => {
        const ids = solution.items.map( ( item ) => item.foodId ).sort()
        expect( ids ).toEqual( Object.keys( STIGLER_ANNUAL_SPEND ).sort() )
        for ( const item of solution.items ) {
            expect( item.costPerDay * DAYS_PER_YEAR ).toBeCloseTo(
                STIGLER_ANNUAL_SPEND[ item.foodId ],
                DOLLAR_PRECISION,
            )
        }
    } )

    it( "binds five nutrients and reports the disabled ones as off", () => {
        const binding = solution.nutrients
            .filter( ( outcome ) => outcome.binding === "min" )
            .map( ( outcome ) => outcome.nutrientId )
        expect( binding ).toHaveLength( solution.items.length )
        const fiber = solution.nutrients.find( ( outcome ) =>
            outcome.nutrientId === "fiber"
        )
        expect( fiber?.enabled ).toBe( false )
        expect( fiber?.available ).toBe( false )
    } )

    it( "gives shadow prices that match a finite difference", () => {
        const delta = 1
        for ( const outcome of solution.nutrients ) {
            if ( outcome.min === null || outcome.minShadowPrice === null ) {
                continue
            }
            const targets = stiglerTargets()
            targets[ outcome.nutrientId ].min = outcome.min + delta
            const bumped = expectSolution(
                solveDiet( stiglerProblem( {}, targets ), STIGLER_FOODS ),
            )
            const slope = ( bumped.costPerDay - solution.costPerDay ) / delta
            expect( slope ).toBeCloseTo( outcome.minShadowPrice, 8 )
        }
    } )

    it( "gives a price cut that brings a candidate into the diet", () => {
        const candidate = solution.candidates.find( ( entry ) =>
            entry.priceDropToEnter !== null && entry.priceDropToEnter > 0.05
        )
        if ( candidate?.priceDropToEnter === undefined ) {
            throw new Error( "Expected a candidate with a price cut" )
        }
        if ( candidate.priceDropToEnter === null ) {
            throw new Error( "Expected a finite price cut" )
        }
        const drop = candidate.priceDropToEnter
        /** Scale the candidate's price by a factor. */
        const withPriceFactor = ( factor: number ): Food[] =>
            STIGLER_FOODS.map( ( food ) =>
                food.id === candidate.foodId
                    ? { ...food, pricePerKg: food.pricePerKg * factor }
                    : food
            )
        const margin = 0.01
        const cheaper = expectSolution(
            solveDiet( stiglerProblem(), withPriceFactor( 1 - drop - margin ) ),
        )
        expect( cheaper.items.map( ( item ) => item.foodId ) ).toContain(
            candidate.foodId,
        )
        const notCheapEnough = expectSolution(
            solveDiet( stiglerProblem(), withPriceFactor( 1 - drop + margin ) ),
        )
        expect( notCheapEnough.items.map( ( item ) => item.foodId ) ).not
            .toContain( candidate.foodId )
    } )
} )

describe( "solveDiet: variations", () => {
    it( "removes a food group", () => {
        const solution = expectSolution(
            solveDiet(
                stiglerProblem( { excludedGroups: [ "legumes" ] } ),
                STIGLER_FOODS,
            ),
        )
        for ( const item of solution.items ) {
            expect( fixtureFood( item.foodId ).group ).not.toBe( "legumes" )
        }
        expect( solution.costPerDay * DAYS_PER_YEAR ).toBeGreaterThan(
            STIGLER_ANNUAL_COST,
        )
    } )

    it( "obeys a cap and gives it a negative shadow price", () => {
        const targets = stiglerTargets()
        // The unbounded optimum has about 147 g of protein.
        const proteinCap = 100
        targets.protein.max = proteinCap
        const solution = expectSolution(
            solveDiet( stiglerProblem( {}, targets ), STIGLER_FOODS ),
        )
        const protein = solution.nutrients.find( ( outcome ) =>
            outcome.nutrientId === "protein"
        )
        expect( protein?.intake ).toBeLessThanOrEqual(
            proteinCap * ( 1 + 1e-9 ),
        )
        expect( protein?.binding ).toBe( "max" )
        expect( protein?.maxShadowPrice ).toBeLessThan( 0 )
    } )

    it( "ignores a disabled bound", () => {
        const targets = stiglerTargets()
        targets.vitaminC.enabled = false
        const solution = expectSolution(
            solveDiet( stiglerProblem( {}, targets ), STIGLER_FOODS ),
        )
        expect( solution.costPerDay * DAYS_PER_YEAR ).toBeLessThanOrEqual(
            STIGLER_ANNUAL_COST + 1e-9,
        )
        const vitaminC = solution.nutrients.find( ( outcome ) =>
            outcome.nutrientId === "vitaminC"
        )
        expect( vitaminC?.enabled ).toBe( false )
        expect( vitaminC?.minShadowPrice ).toBeNull()
    } )

    it( "uses the cost per edible portion", () => {
        const food: Food = {
            ...fixtureFood( "cabbage" ),
            pricePerKg    : 4,
            ediblePortion : 0.8,
        }
        expect( portionCost( food ) ).toBeCloseTo( 0.5, 12 )
    } )

    it( "costs nothing when there are no bounds", () => {
        const targets = stiglerTargets()
        for ( const bound of Object.values( targets ) ) bound.enabled = false
        const solution = expectSolution(
            solveDiet( stiglerProblem( {}, targets ), STIGLER_FOODS ),
        )
        expect( solution.costPerDay ).toBe( 0 )
        expect( solution.items ).toEqual( [] )
    } )
} )

describe( "solveDiet: food limits", () => {
    const base = expectSolution( solveDiet( stiglerProblem(), STIGLER_FOODS ) )
    const beans = base.items.find( ( item ) =>
        item.foodId === "navy-beans-dried"
    )
    if ( beans === undefined ) {
        throw new Error( "Expected beans in the optimum" )
    }
    const limit = beans.edibleGrams / 2

    /**
     * Solve the Stigler problem with a limit on the beans.
     *
     * @param grams - the limit in edible grams per day
     * @returns the solution
     */
    const withBeanLimit = ( grams: number ): DietSolution =>
        expectSolution(
            solveDiet(
                { ...stiglerProblem(), limits: { "navy-beans-dried": grams } },
                STIGLER_FOODS,
            ),
        )

    it( "keeps a limited food at its limit and reports the limit", () => {
        const solution = withBeanLimit( limit )
        const item = solution.items.find( ( entry ) =>
            entry.foodId === "navy-beans-dried"
        )
        expect( item?.edibleGrams ).toBeCloseTo( limit, 9 )
        expect( item?.limit ).toBe( limit )
        expect( item?.atLimit ).toBe( true )
        expect( solution.costPerDay ).toBeGreaterThan( base.costPerDay )
    } )

    it( "gives a limit shadow price that matches a finite difference", () => {
        const solution = withBeanLimit( limit )
        const item = solution.items.find( ( entry ) =>
            entry.foodId === "navy-beans-dried"
        )
        if ( item?.limitShadowPrice === null || item === undefined ) {
            throw new Error( "Expected a limit shadow price" )
        }
        expect( item.limitShadowPrice ).toBeLessThan( 0 )
        const delta = limit / 100
        const raised = withBeanLimit( limit + delta )
        const slope = ( raised.costPerDay - solution.costPerDay ) / delta
        expect( slope ).toBeCloseTo( item.limitShadowPrice, 8 )
    } )

    it( "reports a limit that does not bind as not at the limit", () => {
        const solution = withBeanLimit( beans.edibleGrams * 2 )
        const item = solution.items.find( ( entry ) =>
            entry.foodId === "navy-beans-dried"
        )
        expect( item?.atLimit ).toBe( false )
        expect( item?.limitShadowPrice ).toBeCloseTo( 0, 12 )
        expect( solution.costPerDay ).toBeCloseTo( base.costPerDay, 12 )
    } )

    it( "removes a food with a limit of zero", () => {
        const solution = withBeanLimit( 0 )
        expect( solution.allowedFoodIds ).not.toContain( "navy-beans-dried" )
    } )

    it( "lists the foods at their limit in an infeasibility report", () => {
        // One fixture portion (100 g) is one 1939 dollar of food.
        const tiny = 0.01
        const limits = Object.fromEntries(
            STIGLER_FOODS.map( ( food ) => [ food.id, tiny ] ),
        )
        const report = expectInfeasible(
            solveDiet( { ...stiglerProblem(), limits }, STIGLER_FOODS ),
        )
        expect( report.atLimit.length ).toBeGreaterThan( 0 )
        expect( report.shortfalls.length ).toBeGreaterThan( 0 )
    } )
} )

describe( "solveDiet: fixed amounts", () => {
    const base = expectSolution( solveDiet( stiglerProblem(), STIGLER_FOODS ) )

    /**
     * Solve the Stigler problem with a fixed amount of one food.
     *
     * @param foodId - the food
     * @param grams - the fixed edible grams per day
     * @returns the solution
     */
    const withFixed = ( foodId: string, grams: number ): DietSolution =>
        expectSolution(
            solveDiet(
                { ...stiglerProblem(), fixed: { [ foodId ]: grams } },
                STIGLER_FOODS,
            ),
        )

    it( "uses exactly the fixed amount of a food", () => {
        const grams = 2
        const solution = withFixed( "sugar", grams )
        const item = solution.items.find( ( entry ) =>
            entry.foodId === "sugar"
        )
        expect( item?.edibleGrams ).toBeCloseTo( grams, 9 )
        expect( item?.fixed ).toBe( true )
        expect( item?.limit ).toBeNull()
        expect( solution.costPerDay ).toBeGreaterThanOrEqual(
            base.costPerDay - 1e-12,
        )
    } )

    it( "replaces the limit of a food with its fixed amount", () => {
        const grams = 3
        const solution = expectSolution(
            solveDiet(
                {
                    ...stiglerProblem(),
                    limits : { sugar: 1 },
                    fixed  : { sugar: grams },
                },
                STIGLER_FOODS,
            ),
        )
        const item = solution.items.find( ( entry ) =>
            entry.foodId === "sugar"
        )
        expect( item?.edibleGrams ).toBeCloseTo( grams, 9 )
    } )

    it( "removes a food with a fixed amount of zero", () => {
        const solution = withFixed( "wheat-flour", 0 )
        expect( solution.allowedFoodIds ).not.toContain( "wheat-flour" )
    } )

    it( "counts the constraint rows", () => {
        const solution = withFixed( "sugar", 1 )
        expect( solution.constraints ).toBe( base.constraints + 1 )
    } )
} )

describe( "solveDiet: infeasible variations", () => {
    it( "reports nutrients that no allowed food gives", () => {
        const allButSugar = STIGLER_FOODS
            .map( ( food ) => food.id )
            .filter( ( id ) => id !== "sugar" )
        const report = expectInfeasible(
            solveDiet(
                stiglerProblem( { excludedFoods: allButSugar } ),
                STIGLER_FOODS,
            ),
        )
        expect( report.allowedFoodIds ).toEqual( [ "sugar" ] )
        expect( report.unsupplied ).toContain( "protein" )
        expect( report.unsupplied ).not.toContain( "energy" )
        const protein = report.shortfalls.find( ( entry ) =>
            entry.nutrientId === "protein"
        )
        expect( protein?.gap ).toBeCloseTo( 1, 9 )
    } )

    it( "reports a minimum that is larger than its maximum", () => {
        const targets = stiglerTargets()
        targets.energy.max = 2000
        const report = expectInfeasible(
            solveDiet( stiglerProblem( {}, targets ), STIGLER_FOODS ),
        )
        expect( report.conflicts ).toEqual( [ "energy" ] )
        expect( report.shortfalls.length ).toBeGreaterThan( 0 )
    } )

    it( "reports the closest diet for an unreachable combination", () => {
        // Cabbage alone: 3000 kcal of cabbage gives about 6,200 mg of
        // vitamin C, so a cap of 1,000 mg cannot hold.
        const targets = stiglerTargets()
        targets.vitaminC.max = 1000
        const allButCabbage = STIGLER_FOODS
            .map( ( food ) => food.id )
            .filter( ( id ) => id !== "cabbage" )
        const report = expectInfeasible(
            solveDiet(
                stiglerProblem( { excludedFoods: allButCabbage }, targets ),
                STIGLER_FOODS,
            ),
        )
        expect( report.conflicts ).toEqual( [] )
        expect( report.unsupplied ).toEqual( [] )
        const ids = report.shortfalls.map( ( entry ) => entry.nutrientId )
        expect( ids.some( ( id ) => id === "vitaminC" || id === "energy" ) )
            .toBe( true )
    } )
} )
