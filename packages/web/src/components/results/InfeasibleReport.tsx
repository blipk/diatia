/**
 * The report of a variation that no diet can meet: conflicting bounds,
 * nutrients that no allowed food gives, and the closest diet's misses.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"

import { NUTRIENTS } from "@diatia/diet"
import type { DietInfeasibility, NutrientId } from "@diatia/shared"

import { formatAmount, formatPercent } from "../../format.ts"
import { useWorkbench } from "../../state/WorkbenchContext.ts"

/** The props of {@link InfeasibleReport}. */
interface InfeasibleReportProps {
    /** The infeasibility report. */
    report: DietInfeasibility
}

/**
 * Join nutrient names into a list.
 *
 * @param ids - the nutrient IDs
 * @returns the names, separated by commas
 */
const nutrientNames = ( ids: readonly NutrientId[] ): string =>
    ids.map( ( id ) => NUTRIENTS[ id ].shortName ).join( ", " )

/**
 * Show why no diet meets the targets, and what to change.
 *
 * @param props - the report props
 * @returns the section element
 */
const InfeasibleReport = (
    { report }: InfeasibleReportProps,
): ReactElement => {
    const { foodIndex } = useWorkbench()
    const count = report.allowedFoodIds.length
    return (
        <section
            className="card notice notice-critical"
            aria-labelledby="infeasible-heading"
        >
            <h2 id="infeasible-heading" className="card-title notice-title">
                <span className="status-icon" aria-hidden="true">!</span>
                No diet meets these targets
            </h2>
            <ul className="notice-list">
                { report.conflicts.length > 0 && (
                    <li>
                        The minimum is larger than the cap for:{" "}
                        <strong>{ nutrientNames( report.conflicts ) }</strong>.
                    </li>
                ) }
                { report.unsupplied.length > 0 && (
                    <li>
                        No allowed food gives:{" "}
                        <strong>{ nutrientNames( report.unsupplied ) }</strong>.
                        {" "}
                        Add a supplement in the Supplements tab of the filters,
                        or turn the nutrient off.
                    </li>
                ) }
                { report.atLimit.length > 0 && (
                    <li>
                        The closest diet uses these foods up to their daily
                        limit:{" "}
                        <strong>
                            { report.atLimit.map( ( id ) =>
                                foodIndex.get( id )?.name ?? id
                            ).join( ", " ) }
                        </strong>. A higher limit can help.
                    </li>
                ) }
                { count === 0 && <li>The filters remove all the foods.</li> }
            </ul>
            { report.shortfalls.length > 0 && (
                <>
                    <p>
                        { count === 1
                            ? "The closest diet of the one allowed food misses these bounds:"
                            : `The closest diet of the ${count} allowed foods misses these bounds:` }
                    </p>
                    <div
                        className="table-wrap"
                        role="region"
                        aria-labelledby="infeasible-heading"
                        tabIndex={ 0 }
                    >
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th scope="col">Bound</th>
                                    <th scope="col" className="num">Target</th>
                                    <th scope="col" className="num">Closest</th>
                                    <th scope="col" className="num">Miss</th>
                                </tr>
                            </thead>
                            <tbody>
                                { report.shortfalls.map( ( shortfall ) => {
                                    const nutrient =
                                        NUTRIENTS[ shortfall.nutrientId ]
                                    return (
                                        <tr
                                            key={ `${shortfall.nutrientId}-${shortfall.bound}` }
                                        >
                                            <th scope="row">
                                                { nutrient.shortName }{" "}
                                                { shortfall.bound === "min"
                                                    ? "minimum"
                                                    : "cap" }
                                            </th>
                                            <td className="num">
                                                { formatAmount(
                                                    shortfall.required,
                                                ) } { nutrient.unit }
                                            </td>
                                            <td className="num">
                                                { formatAmount(
                                                    shortfall.closest,
                                                ) } { nutrient.unit }
                                            </td>
                                            <td className="num">
                                                { formatPercent(
                                                    shortfall.gap,
                                                ) }
                                            </td>
                                        </tr>
                                    )
                                } ) }
                            </tbody>
                        </table>
                    </div>
                </>
            ) }
        </section>
    )
}

export { InfeasibleReport }
