/**
 * The results: the stat tiles, the diet and the candidates side by side,
 * then the nutrient panel (with the targets) in full width. When there is
 * no diet, the report of why takes the place of the diet.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"

import { useWorkbench } from "../../state/WorkbenchContext.ts"
import { NutrientPanel } from "../nutrients/NutrientPanel.tsx"
import { Candidates } from "./Candidates.tsx"
import { DietTable } from "./DietTable.tsx"
import { InfeasibleReport } from "./InfeasibleReport.tsx"
import { KpiRow } from "./KpiRow.tsx"

/**
 * Show the solved draft variation.
 *
 * @returns the results element
 */
const Results = (): ReactElement => {
    const { outcome } = useWorkbench()
    const solution = outcome.status === "optimal" ? outcome : null
    return (
        <div className="results">
            <div aria-live="polite" className="results-live">
                { solution !== null && <KpiRow solution={ solution } /> }
            </div>
            { solution !== null && (
                <div className="results-grid">
                    <DietTable solution={ solution } />
                    <Candidates solution={ solution } />
                </div>
            ) }
            { outcome.status === "infeasible" && (
                <InfeasibleReport report={ outcome } />
            ) }
            { outcome.status === "error" && (
                <section className="card notice notice-critical">
                    <p className="notice-title">
                        <span className="status-icon" aria-hidden="true">
                            !
                        </span>
                        { outcome.message }
                    </p>
                </section>
            ) }
            <NutrientPanel solution={ solution } />
        </div>
    )
}

export { Results }
