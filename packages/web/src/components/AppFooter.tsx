/**
 * The page footer: two sentences about the usage, the algorithm and the
 * last solve, and the licence note.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"

import { useWorkbench } from "../state/WorkbenchContext.ts"

/** Decimals of the solve time. */
const SOLVE_MS_DECIMALS = 1

/**
 * Show the footer.
 *
 * @returns the footer element
 */
const AppFooter = (): ReactElement => {
    const { outcome, solveMs } = useWorkbench()
    const time = `${solveMs.toFixed( SOLVE_MS_DECIMALS )} ms`
    const solve = outcome.status === "optimal"
        ? `The last solve took ${time} in your browser: ${outcome.constraints} constraints, ${outcome.allowedFoodIds.length} variables and ${outcome.iterations} pivots.`
        : `The last solve took ${time} in your browser and found no feasible diet.`
    return (
        <footer className="app-footer">
            <div className="app-footer-inner footer-text">
                <p>
                    Diatia plans least-cost diets from public food composition
                    and retail price data, with a dense two-phase simplex
                    (Bland’s rule) that also gives shadow prices and reduced
                    costs. { solve }
                </p>
                <p className="footer-legal">
                    © 2026 the owner · commercial use under licence
                </p>
            </div>
        </footer>
    )
}

export { AppFooter }
