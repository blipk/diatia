/**
 * Tests for the two-phase simplex solver: textbook programs with known
 * optima, duals and reduced costs, plus the infeasible, unbounded,
 * degenerate and malformed cases.
 */

import { solveLinearProgram } from "@diatia/lp"
import type { LinearProgram, OptimalSolution } from "@diatia/shared"
import { describe, expect, it } from "vitest"

/** Decimal places for `toBeCloseTo` on exact textbook answers. */
const PRECISION = 9

/**
 * Solve a program and fail the test when the result is not optimal.
 *
 * @param program - the program
 * @returns the optimal solution
 */
const solveOptimal = ( program: LinearProgram ): OptimalSolution => {
    const result = solveLinearProgram( program )
    if ( result.status !== "optimal" ) {
        throw new Error( `Expected optimal, got ${result.status}` )
    }
    return result
}

/**
 * Compare two number lists element by element.
 *
 * @param actual - the actual values
 * @param expected - the expected values
 */
const expectCloseList = ( actual: number[], expected: number[] ): void => {
    expect( actual ).toHaveLength( expected.length )
    expected.forEach( ( value, index ) => {
        expect( actual[ index ] ).toBeCloseTo( value, PRECISION )
    } )
}

describe( "solveLinearProgram", () => {
    it( "solves a maximisation with <= rows (Hillier & Lieberman)", () => {
        const result = solveOptimal( {
            sense       : "maximize",
            objective   : [ 3, 5 ],
            constraints : [
                { coefficients: [ 1, 0 ], relation: "<=", rhs: 4 },
                { coefficients: [ 0, 2 ], relation: "<=", rhs: 12 },
                { coefficients: [ 3, 2 ], relation: "<=", rhs: 18 },
            ],
        } )
        expectCloseList( result.values, [ 2, 6 ] )
        expect( result.objectiveValue ).toBeCloseTo( 36, PRECISION )
        expectCloseList( result.duals, [ 0, 1.5, 1 ] )
    } )

    it( "solves a minimisation with >= rows and gives its duals", () => {
        const result = solveOptimal( {
            sense       : "minimize",
            objective   : [ 2, 3 ],
            constraints : [
                { coefficients: [ 1, 1 ], relation: ">=", rhs: 4 },
                { coefficients: [ 1, 3 ], relation: ">=", rhs: 6 },
            ],
        } )
        expectCloseList( result.values, [ 3, 1 ] )
        expect( result.objectiveValue ).toBeCloseTo( 9, PRECISION )
        expectCloseList( result.duals, [ 1.5, 0.5 ] )
        expectCloseList( result.reducedCosts, [ 0, 0 ] )
    } )

    it( "gives reduced costs for variables that are zero", () => {
        const result = solveOptimal( {
            sense       : "minimize",
            objective   : [ 1, 4 ],
            constraints : [ { coefficients: [ 1, 2 ], relation: ">=", rhs: 2 } ],
        } )
        expectCloseList( result.values, [ 2, 0 ] )
        expectCloseList( result.duals, [ 1 ] )
        // 4 − 1 · 2: each unit of the second variable adds 2 to the cost.
        expectCloseList( result.reducedCosts, [ 0, 2 ] )
    } )

    it( "solves equality rows", () => {
        const result = solveOptimal( {
            sense       : "minimize",
            objective   : [ 1, 1 ],
            constraints : [
                { coefficients: [ 1, 2 ], relation: "=", rhs: 4 },
                { coefficients: [ 1, -1 ], relation: "=", rhs: 1 },
            ],
        } )
        expectCloseList( result.values, [ 2, 1 ] )
        expect( result.objectiveValue ).toBeCloseTo( 3, PRECISION )
    } )

    it( "normalises negative right sides and keeps the dual sign", () => {
        // −x <= −2 is x >= 2. A larger rhs (for example −1) is a looser
        // bound, so the objective falls: the dual is −1.
        const result = solveOptimal( {
            sense       : "minimize",
            objective   : [ 1 ],
            constraints : [ { coefficients: [ -1 ], relation: "<=", rhs: -2 } ],
        } )
        expectCloseList( result.values, [ 2 ] )
        expectCloseList( result.duals, [ -1 ] )
    } )

    it( "matches finite differences of the objective for duals", () => {
        const base: LinearProgram = {
            sense       : "minimize",
            objective   : [ 0.6, 0.35 ],
            constraints : [
                { coefficients: [ 5, 7 ], relation: ">=", rhs: 8 },
                { coefficients: [ 4, 2 ], relation: ">=", rhs: 15 },
                { coefficients: [ 2, 1 ], relation: ">=", rhs: 3 },
            ],
        }
        const result = solveOptimal( base )
        const delta = 1e-4
        base.constraints.forEach( ( constraint, index ) => {
            const bumped = solveOptimal( {
                ...base,
                constraints: base.constraints.map( ( other, otherIndex ) =>
                    otherIndex === index
                        ? { ...constraint, rhs: constraint.rhs + delta }
                        : other
                ),
            } )
            const slope = ( bumped.objectiveValue - result.objectiveValue )
                / delta
            expect( slope ).toBeCloseTo( result.duals[ index ], 6 )
        } )
    } )

    it( "reports an infeasible program", () => {
        const result = solveLinearProgram( {
            sense       : "minimize",
            objective   : [ 1 ],
            constraints : [
                { coefficients: [ 1 ], relation: ">=", rhs: 5 },
                { coefficients: [ 1 ], relation: "<=", rhs: 3 },
            ],
        } )
        expect( result.status ).toBe( "infeasible" )
    } )

    it( "reports an unbounded program", () => {
        const result = solveLinearProgram( {
            sense       : "maximize",
            objective   : [ 1, 0 ],
            constraints : [ {
                coefficients : [ 1, -1 ],
                relation     : "<=",
                rhs          : 1,
            } ],
        } )
        expect( result.status ).toBe( "unbounded" )
    } )

    it( "does not cycle on Beale's degenerate example", () => {
        const result = solveOptimal( {
            sense       : "minimize",
            objective   : [ -0.75, 20, -0.5, 6 ],
            constraints : [
                {
                    coefficients : [ 0.25, -8, -1, 9 ],
                    relation     : "<=",
                    rhs          : 0,
                },
                {
                    coefficients : [ 0.5, -12, -0.5, 3 ],
                    relation     : "<=",
                    rhs          : 0,
                },
                { coefficients: [ 0, 0, 1, 0 ], relation: "<=", rhs: 1 },
            ],
        } )
        expect( result.objectiveValue ).toBeCloseTo( -1.25, PRECISION )
        expectCloseList( result.values, [ 1, 0, 1, 0 ] )
    } )

    it( "handles a redundant equality row", () => {
        const result = solveOptimal( {
            sense       : "minimize",
            objective   : [ 1, 0 ],
            constraints : [
                { coefficients: [ 1, 1 ], relation: "=", rhs: 2 },
                { coefficients: [ 2, 2 ], relation: "=", rhs: 4 },
            ],
        } )
        expectCloseList( result.values, [ 0, 2 ] )
        expect( result.objectiveValue ).toBeCloseTo( 0, PRECISION )
    } )

    it( "solves a program with no constraints", () => {
        const result = solveOptimal( {
            sense       : "minimize",
            objective   : [ 1, 2 ],
            constraints : [],
        } )
        expectCloseList( result.values, [ 0, 0 ] )
    } )

    it( "reports a program with no variables and an unmet row", () => {
        const result = solveLinearProgram( {
            sense       : "minimize",
            objective   : [],
            constraints : [ { coefficients: [], relation: ">=", rhs: 1 } ],
        } )
        expect( result.status ).toBe( "infeasible" )
    } )

    it( "stops at the iteration limit", () => {
        const result = solveLinearProgram(
            {
                sense       : "maximize",
                objective   : [ 3, 5 ],
                constraints : [
                    { coefficients: [ 1, 0 ], relation: "<=", rhs: 4 },
                    { coefficients: [ 0, 2 ], relation: "<=", rhs: 12 },
                    { coefficients: [ 3, 2 ], relation: "<=", rhs: 18 },
                ],
            },
            { maxIterations: 1 },
        )
        expect( result.status ).toBe( "iteration-limit" )
    } )

    it( "throws on rows with the wrong number of coefficients", () => {
        expect( () =>
            solveLinearProgram( {
                sense       : "minimize",
                objective   : [ 1, 1 ],
                constraints : [ {
                    coefficients : [ 1 ],
                    relation     : ">=",
                    rhs          : 1,
                } ],
            } )
        ).toThrow( RangeError )
    } )

    it( "throws on values that are not finite", () => {
        expect( () =>
            solveLinearProgram( {
                sense       : "minimize",
                objective   : [ Number.NaN ],
                constraints : [],
            } )
        ).toThrow( RangeError )
    } )
} )
