/**
 * Types for linear programs and their solutions.
 *
 * The `@diatia/lp` solver reads a {@link LinearProgram} and returns a
 * {@link LinearProgramResult}. The `@diatia/diet` model writes these types.
 *
 * @packageDocumentation
 */

/** The relation between the left side and the right side of a constraint. */
type ConstraintRelation = "<=" | ">=" | "="

/** The direction of the optimisation. */
type OptimizationSense = "minimize" | "maximize"

/**
 * One linear constraint: `coefficients · x  relation  rhs`.
 */
interface LinearConstraint {
    /** One coefficient for each variable, in the order of the objective. */
    coefficients : readonly number[]
    /** The relation between the left side and `rhs`. */
    relation     : ConstraintRelation
    /** The right-hand side value. */
    rhs          : number
}

/**
 * A linear program in the form: optimise `objective · x` subject to the
 * constraints and `x >= 0`.
 */
interface LinearProgram {
    /** Minimise or maximise the objective. */
    sense       : OptimizationSense
    /** One objective coefficient for each variable. */
    objective   : readonly number[]
    /** The constraints. All variables are also non-negative. */
    constraints : readonly LinearConstraint[]
}

/** Options that tune the simplex solver. */
interface SimplexOptions {
    /**
     * The numeric tolerance for pivots, reduced costs and feasibility.
     *
     * @defaultValue 1e-9
     */
    tolerance?     : number
    /**
     * The maximum number of pivots over the two phases.
     *
     * @defaultValue 10000
     */
    maxIterations? : number
}

/** The termination status of a solve. */
type LinearProgramStatus =
    | "optimal"
    | "infeasible"
    | "unbounded"
    | "iteration-limit"

/** The result of a solve that found an optimal solution. */
interface OptimalSolution {
    /** The solve found an optimum. */
    status         : "optimal"
    /** The optimal value of each variable. */
    values         : number[]
    /** The objective value at the optimum, in the sense of the program. */
    objectiveValue : number
    /**
     * The dual value (shadow price) of each constraint: the change of the
     * objective value for each unit of increase of that constraint's `rhs`.
     */
    duals          : number[]
    /**
     * The reduced cost of each variable: the change of the objective value
     * for each unit of increase of a variable that is zero at the optimum.
     */
    reducedCosts   : number[]
    /** The number of pivots over the two phases. */
    iterations     : number
}

/** The result of a solve that did not find an optimal solution. */
interface NonOptimalSolution {
    /** Why the solve stopped without an optimum. */
    status     : Exclude<LinearProgramStatus, "optimal">
    /** The number of pivots before the solve stopped. */
    iterations : number
}

/** The result of a solve. */
type LinearProgramResult = OptimalSolution | NonOptimalSolution

export type {
    ConstraintRelation,
    LinearConstraint,
    LinearProgram,
    LinearProgramResult,
    LinearProgramStatus,
    NonOptimalSolution,
    OptimalSolution,
    OptimizationSense,
    SimplexOptions,
}
