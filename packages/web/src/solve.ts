/**
 * A timed diet solve: the outcome of `solveDiet` and the wall-clock time
 * that it took. The time is for display only (the footer); the outcome does
 * not depend on it.
 *
 * @packageDocumentation
 */

import { solveDiet } from "@diatia/diet"
import type { DietOutcome, DietProblem, Food } from "@diatia/shared"

/** The outcome of a solve and its time. */
interface TimedOutcome {
    /** The outcome. */
    outcome : DietOutcome
    /** The time of the solve, in ms. */
    solveMs : number
}

/**
 * Solve a diet problem and measure the time.
 *
 * @param problem - the diet problem
 * @param foods - the foods and supplements
 * @returns the outcome and the solve time
 */
const timedSolve = (
    problem: DietProblem,
    foods: readonly Food[],
): TimedOutcome => {
    const start = performance.now()
    const outcome = solveDiet( problem, foods )
    return { outcome, solveMs: performance.now() - start }
}

export { timedSolve }
export type { TimedOutcome }
