/**
 * A dense two-phase simplex solver for small linear programs.
 *
 * The solver:
 *
 * 1. Normalises each constraint so that its right-hand side is not negative.
 * 2. Adds a slack column to each `<=` row, a surplus column to each `>=` row
 *    and an artificial column to each `>=` and `=` row. The slack and
 *    artificial columns make the first basis (an identity matrix).
 * 3. Phase 1 minimises the sum of the artificial variables. A positive
 *    minimum means that the program is infeasible.
 * 4. Phase 2 optimises the real objective. Artificial columns cannot enter
 *    the basis in phase 2.
 *
 * Pivot selection uses Bland's rule (the lowest eligible column index, ties
 * in the ratio test go to the lowest basic column index). Bland's rule
 * prevents cycling on degenerate programs. The problems of this project are
 * small (about 80 columns and 20 rows), so the full tableau is fast.
 *
 * The solver keeps the identity columns of the first basis in the tableau.
 * At the optimum these columns hold the inverse of the basis matrix, so the
 * dual values come out without a second solve.
 *
 * @packageDocumentation
 */

import type {
    ConstraintRelation,
    LinearConstraint,
    LinearProgram,
    LinearProgramResult,
    SimplexOptions,
} from "@diatia/shared"

/** The default numeric tolerance. */
const DEFAULT_TOLERANCE = 1e-9

/** The default maximum number of pivots over the two phases. */
const DEFAULT_MAX_ITERATIONS = 10_000

/** The sign that keeps a normalised row the same as its source row. */
const SAME_SIGN = 1

/** The sign that flips a normalised row against its source row. */
const FLIPPED_SIGN = -1

/** The result of one simplex phase. */
type PhaseOutcome = "optimal" | "unbounded" | "iteration-limit"

/**
 * The simplex tableau. Each row holds one coefficient for each column and
 * the right-hand side as its last value.
 */
interface Tableau {
    /** The constraint rows. The last value of each row is the right side. */
    rows        : number[][]
    /** The basic column of each row. */
    basis       : number[]
    /** The number of columns, without the right-hand side. */
    columnCount : number
}

/** A constraint with a right-hand side that is not negative. */
interface NormalizedConstraint {
    /** The coefficients, with the sign of the normalised row. */
    coefficients : number[]
    /** The relation, flipped when the row was negated. */
    relation     : ConstraintRelation
    /** The right-hand side, zero or more. */
    rhs          : number
    /** `-1` when the row was negated, otherwise `1`. */
    rowSign      : number
}

/** The column layout of a tableau. */
interface ColumnLayout {
    /** The column of the first basis for each row (slack or artificial). */
    unitColumns       : number[]
    /** The first artificial column. All later columns are artificial. */
    firstArtificial   : number
    /** The number of columns. */
    columnCount       : number
    /** The slack or surplus column of each row, or `null` for `=` rows. */
    slackColumns      : Array<number | null>
    /** The sign of each slack column: `+1` slack, `-1` surplus. */
    slackSigns        : number[]
    /** The artificial column of each row, or `null` for `<=` rows. */
    artificialColumns : Array<number | null>
}

/** The pivot count and the outcome of one phase. */
interface PhaseResult {
    /** How the phase ended. */
    outcome    : PhaseOutcome
    /** The number of pivots in the phase. */
    iterations : number
}

/**
 * Return the relation that a negation of both sides gives.
 *
 * @param relation - the relation of the source row
 * @returns the relation of the negated row
 */
const flipRelation = ( relation: ConstraintRelation ): ConstraintRelation => {
    if ( relation === "<=" ) return ">="
    if ( relation === ">=" ) return "<="
    return "="
}

/**
 * Make a copy of a constraint with a right-hand side that is not negative.
 *
 * @param constraint - the source constraint
 * @returns the normalised constraint
 */
const normalizeConstraint = (
    constraint: LinearConstraint,
): NormalizedConstraint => {
    if ( constraint.rhs >= 0 ) {
        return {
            coefficients : [ ...constraint.coefficients ],
            relation     : constraint.relation,
            rhs          : constraint.rhs,
            rowSign      : SAME_SIGN,
        }
    }
    return {
        coefficients : constraint.coefficients.map( ( value ) => -value ),
        relation     : flipRelation( constraint.relation ),
        rhs          : -constraint.rhs,
        rowSign      : FLIPPED_SIGN,
    }
}

/**
 * Give each row its slack, surplus and artificial columns. The artificial
 * columns come last, so a column is artificial when its index is
 * `firstArtificial` or more.
 *
 * @param variableCount - the number of decision variables
 * @param constraints - the normalised constraints
 * @returns the column layout
 */
const layoutColumns = (
    variableCount: number,
    constraints: readonly NormalizedConstraint[],
): ColumnLayout => {
    let next = variableCount
    const slackColumns: Array<number | null> = []
    const slackSigns: number[] = []
    for ( const constraint of constraints ) {
        if ( constraint.relation === "=" ) {
            slackColumns.push( null )
            slackSigns.push( 0 )
        } else {
            slackColumns.push( next )
            slackSigns.push( constraint.relation === "<=" ? 1 : -1 )
            next += 1
        }
    }
    const firstArtificial = next
    const artificialColumns: Array<number | null> = []
    const unitColumns: number[] = []
    constraints.forEach( ( constraint, row ) => {
        if ( constraint.relation === "<=" ) {
            artificialColumns.push( null )
            unitColumns.push( slackColumns[ row ] ?? -1 )
        } else {
            artificialColumns.push( next )
            unitColumns.push( next )
            next += 1
        }
    } )
    return {
        unitColumns,
        firstArtificial,
        columnCount: next,
        slackColumns,
        slackSigns,
        artificialColumns,
    }
}

/**
 * Make the first tableau. Its basis is the slack and artificial columns.
 *
 * @param constraints - the normalised constraints
 * @param layout - the column layout
 * @returns the first tableau
 */
const buildTableau = (
    constraints: readonly NormalizedConstraint[],
    layout: ColumnLayout,
): Tableau => {
    const rows = constraints.map( ( constraint, rowIndex ) => {
        const row = new Array<number>( layout.columnCount + 1 ).fill( 0 )
        constraint.coefficients.forEach( ( value, column ) => {
            row[ column ] = value
        } )
        const slack = layout.slackColumns[ rowIndex ]
        if ( slack !== null ) row[ slack ] = layout.slackSigns[ rowIndex ]
        const artificial = layout.artificialColumns[ rowIndex ]
        if ( artificial !== null ) row[ artificial ] = 1
        row[ layout.columnCount ] = constraint.rhs
        return row
    } )
    return {
        rows,
        basis       : [ ...layout.unitColumns ],
        columnCount : layout.columnCount,
    }
}

/**
 * Pivot the tableau on one entry. The column enters the basis and the
 * basic column of the row leaves it.
 *
 * @param tableau - the tableau to change in place
 * @param pivotRow - the row of the pivot entry
 * @param pivotColumn - the column of the pivot entry
 * @param tolerance - values of the right side closer to zero become zero
 */
const pivot = (
    tableau: Tableau,
    pivotRow: number,
    pivotColumn: number,
    tolerance: number,
): void => {
    const row = tableau.rows[ pivotRow ]
    const factor = row[ pivotColumn ]
    for ( let column = 0; column < row.length; column++ ) {
        row[ column ] /= factor
    }
    row[ pivotColumn ] = 1
    const rhsIndex = tableau.columnCount
    tableau.rows.forEach( ( other, rowIndex ) => {
        if ( rowIndex === pivotRow ) return
        const multiplier = other[ pivotColumn ]
        if ( multiplier === 0 ) return
        for ( let column = 0; column < other.length; column++ ) {
            other[ column ] -= multiplier * row[ column ]
        }
        other[ pivotColumn ] = 0
        // Remove the small negative drift that floating point leaves.
        if ( other[ rhsIndex ] < 0 && other[ rhsIndex ] > -tolerance ) {
            other[ rhsIndex ] = 0
        }
    } )
    tableau.basis[ pivotRow ] = pivotColumn
}

/**
 * Calculate the reduced cost of one column for a cost vector.
 *
 * @param tableau - the current tableau
 * @param costs - one cost for each column
 * @param column - the column
 * @returns `cost[column] − c_B · B⁻¹ A[column]`
 */
const reducedCostOf = (
    tableau: Tableau,
    costs: readonly number[],
    column: number,
): number => {
    let value = costs[ column ]
    tableau.rows.forEach( ( row, rowIndex ) => {
        value -= costs[ tableau.basis[ rowIndex ] ] * row[ column ]
    } )
    return value
}

/**
 * Select the entering column by Bland's rule: the lowest eligible
 * non-basic column with a negative reduced cost.
 *
 * @param tableau - the current tableau
 * @param costs - one cost for each column
 * @param eligibleColumns - the number of leading columns that can enter
 * @param tolerance - reduced costs above `-tolerance` count as zero
 * @returns the entering column, or `-1` when the basis is optimal
 */
const selectEntering = (
    tableau: Tableau,
    costs: readonly number[],
    eligibleColumns: number,
    tolerance: number,
): number => {
    const isBasic = new Array<boolean>( tableau.columnCount ).fill( false )
    for ( const column of tableau.basis ) isBasic[ column ] = true
    for ( let column = 0; column < eligibleColumns; column++ ) {
        if ( isBasic[ column ] ) continue
        if ( reducedCostOf( tableau, costs, column ) < -tolerance ) {
            return column
        }
    }
    return -1
}

/**
 * Select the leaving row by the minimum ratio test. Ties go to the row
 * with the lowest basic column index (Bland's rule).
 *
 * @param tableau - the current tableau
 * @param entering - the entering column
 * @param tolerance - pivot entries at or below this value are not used
 * @returns the leaving row, or `-1` when the column is unbounded
 */
const selectLeaving = (
    tableau: Tableau,
    entering: number,
    tolerance: number,
): number => {
    const rhsIndex = tableau.columnCount
    let leaving = -1
    let bestRatio = Number.POSITIVE_INFINITY
    tableau.rows.forEach( ( row, rowIndex ) => {
        const entry = row[ entering ]
        if ( entry <= tolerance ) return
        const ratio = row[ rhsIndex ] / entry
        const isBetter = ratio < bestRatio - tolerance
        const isTie = Math.abs( ratio - bestRatio ) <= tolerance
            && leaving >= 0
            && tableau.basis[ rowIndex ] < tableau.basis[ leaving ]
        if ( isBetter || isTie ) {
            leaving = rowIndex
            bestRatio = ratio
        }
    } )
    return leaving
}

/**
 * Run simplex pivots until the basis is optimal for the costs, the
 * objective is unbounded or the pivot budget is used.
 *
 * @param tableau - the tableau to change in place
 * @param costs - one cost for each column (minimisation)
 * @param eligibleColumns - the number of leading columns that can enter
 * @param tolerance - the numeric tolerance
 * @param budget - the maximum number of pivots
 * @returns the outcome and the number of pivots
 */
const runPhase = (
    tableau: Tableau,
    costs: readonly number[],
    eligibleColumns: number,
    tolerance: number,
    budget: number,
): PhaseResult => {
    let iterations = 0
    for ( ;; ) {
        const entering = selectEntering(
            tableau,
            costs,
            eligibleColumns,
            tolerance,
        )
        if ( entering < 0 ) return { outcome: "optimal", iterations }
        if ( iterations >= budget ) {
            return { outcome: "iteration-limit", iterations }
        }
        const leaving = selectLeaving( tableau, entering, tolerance )
        if ( leaving < 0 ) return { outcome: "unbounded", iterations }
        pivot( tableau, leaving, entering, tolerance )
        iterations += 1
    }
}

/**
 * After phase 1, pivot the artificial columns that are still basic (at
 * zero) out of the basis. A row with no usable entry is redundant. Its
 * artificial column stays basic at zero and cannot change.
 *
 * @param tableau - the tableau to change in place
 * @param firstArtificial - the first artificial column
 * @param tolerance - entries at or below this size are not used
 * @returns the number of pivots
 */
const removeArtificialsFromBasis = (
    tableau: Tableau,
    firstArtificial: number,
    tolerance: number,
): number => {
    let pivots = 0
    const rhsIndex = tableau.columnCount
    tableau.rows.forEach( ( row, rowIndex ) => {
        if ( tableau.basis[ rowIndex ] < firstArtificial ) return
        let bestColumn = -1
        let bestSize = tolerance
        for ( let column = 0; column < firstArtificial; column++ ) {
            if ( tableau.basis.includes( column ) ) continue
            const size = Math.abs( row[ column ] )
            if ( size > bestSize ) {
                bestColumn = column
                bestSize = size
            }
        }
        if ( bestColumn < 0 ) return
        row[ rhsIndex ] = 0
        pivot( tableau, rowIndex, bestColumn, tolerance )
        pivots += 1
    } )
    return pivots
}

/**
 * Throw when a program has wrong dimensions or values that are not finite.
 *
 * @param program - the program to check
 * @throws RangeError when a constraint has the wrong number of coefficients
 *   or when a number is not finite
 */
const validateProgram = ( program: LinearProgram ): void => {
    const variableCount = program.objective.length
    if ( !program.objective.every( Number.isFinite ) ) {
        throw new RangeError( "The objective has a value that is not finite." )
    }
    program.constraints.forEach( ( constraint, index ) => {
        if ( constraint.coefficients.length !== variableCount ) {
            throw new RangeError(
                `Constraint ${index} has ${constraint.coefficients.length} coefficients. The objective has ${variableCount}.`,
            )
        }
        if (
            !constraint.coefficients.every( Number.isFinite )
            || !Number.isFinite( constraint.rhs )
        ) {
            throw new RangeError(
                `Constraint ${index} has a value that is not finite.`,
            )
        }
    } )
}

/**
 * Set values that are nearer to zero than the tolerance to exactly zero.
 *
 * @param value - the value
 * @param tolerance - the tolerance
 * @returns the cleaned value
 */
const clean = ( value: number, tolerance: number ): number =>
    Math.abs( value ) <= tolerance ? 0 : value

/**
 * Solve a linear program with the two-phase simplex method.
 *
 * All variables are non-negative. Duals and reduced costs are in the sense
 * of the program: a dual is the change of the objective value for each
 * unit of increase of that constraint's right-hand side.
 *
 * @example
 * ```ts
 * const result = solveLinearProgram( {
 *     sense       : "maximize",
 *     objective   : [ 3, 5 ],
 *     constraints : [
 *         { coefficients: [ 1, 0 ], relation: "<=", rhs: 4 },
 *         { coefficients: [ 0, 2 ], relation: "<=", rhs: 12 },
 *         { coefficients: [ 3, 2 ], relation: "<=", rhs: 18 },
 *     ],
 * } )
 * // result.status === "optimal", result.values ≈ [ 2, 6 ]
 * ```
 *
 * @param program - the linear program
 * @param options - the solver options
 * @returns the solution, or the reason that no optimum was found
 * @throws RangeError when the program has wrong dimensions or values that
 *   are not finite
 */
const solveLinearProgram = (
    program: LinearProgram,
    options: SimplexOptions = {},
): LinearProgramResult => {
    validateProgram( program )
    const tolerance = options.tolerance ?? DEFAULT_TOLERANCE
    const maxIterations = options.maxIterations ?? DEFAULT_MAX_ITERATIONS
    const variableCount = program.objective.length
    const senseSign = program.sense === "maximize" ? -1 : 1

    const constraints = program.constraints.map( normalizeConstraint )
    const layout = layoutColumns( variableCount, constraints )
    const tableau = buildTableau( constraints, layout )
    const rhsIndex = layout.columnCount
    let iterations = 0

    // Phase 1: minimise the sum of the artificial variables.
    if ( layout.firstArtificial < layout.columnCount ) {
        const phaseOneCosts = new Array<number>( layout.columnCount )
            .fill( 0 )
            .fill( 1, layout.firstArtificial )
        const phaseOne = runPhase(
            tableau,
            phaseOneCosts,
            layout.firstArtificial,
            tolerance,
            maxIterations,
        )
        iterations += phaseOne.iterations
        if ( phaseOne.outcome === "iteration-limit" ) {
            return { status: "iteration-limit", iterations }
        }
        const largestRhs = constraints.reduce(
            ( largest, constraint ) => Math.max( largest, constraint.rhs ),
            1,
        )
        const infeasibility = tableau.rows.reduce(
            ( sum, row, rowIndex ) =>
                tableau.basis[ rowIndex ] >= layout.firstArtificial
                    ? sum + row[ rhsIndex ]
                    : sum,
            0,
        )
        if ( infeasibility > tolerance * largestRhs * constraints.length ) {
            return { status: "infeasible", iterations }
        }
        iterations += removeArtificialsFromBasis(
            tableau,
            layout.firstArtificial,
            tolerance,
        )
    }

    // Phase 2: optimise the real objective (as a minimisation).
    const costs = new Array<number>( layout.columnCount ).fill( 0 )
    program.objective.forEach( ( value, column ) => {
        costs[ column ] = senseSign * value
    } )
    const phaseTwo = runPhase(
        tableau,
        costs,
        layout.firstArtificial,
        tolerance,
        maxIterations - iterations,
    )
    iterations += phaseTwo.iterations
    if ( phaseTwo.outcome !== "optimal" ) {
        return { status: phaseTwo.outcome, iterations }
    }

    const values = new Array<number>( variableCount ).fill( 0 )
    tableau.basis.forEach( ( column, rowIndex ) => {
        if ( column < variableCount ) {
            values[ column ] = Math.max( 0, tableau.rows[ rowIndex ][ rhsIndex ] )
        }
    } )
    const cleanedValues = values.map( ( value ) => clean( value, tolerance ) )
    const objectiveValue = program.objective.reduce(
        ( sum, value, column ) => sum + value * cleanedValues[ column ],
        0,
    )
    const duals = constraints.map( ( constraint, row ) => {
        const unitColumn = layout.unitColumns[ row ]
        const internal = tableau.rows.reduce(
            ( sum, tableauRow, rowIndex ) =>
                sum + costs[ tableau.basis[ rowIndex ] ] * tableauRow[ unitColumn ],
            0,
        )
        return clean( senseSign * constraint.rowSign * internal, tolerance )
    } )
    const reducedCosts = cleanedValues.map( ( _value, column ) =>
        clean(
            senseSign * reducedCostOf( tableau, costs, column ),
            tolerance,
        )
    )
    return {
        status : "optimal",
        values : cleanedValues,
        objectiveValue,
        duals,
        reducedCosts,
        iterations,
    }
}

export { DEFAULT_MAX_ITERATIONS, DEFAULT_TOLERANCE, solveLinearProgram }
