/**
 * The info button of the header and its dialog: a short description of the
 * service and its method, the sources and licences of each data set in the
 * same table form, the reference data, and the licence and usage rights.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"

import {
    DATASET_LIST,
    PRESET_FAMILIES,
    presetById,
    PRICE_SOURCE_LABELS,
} from "@diatia/diet"
import type { FoodDataset, SourceInfo } from "@diatia/shared"
import { PRICE_SOURCE_KINDS } from "@diatia/shared"

import { useDialog } from "../../hooks/useDialog.ts"
import { useWorkbench } from "../../state/WorkbenchContext.ts"

/** One row of a source table. */
interface SourceRow {
    /** What the source gives. */
    role   : string
    /** The source. */
    source : SourceInfo
}

/**
 * List the sources of a data set: the composition table, then the price
 * sources, main source first.
 *
 * @param dataset - the data set
 * @returns the source rows
 */
const sourceRows = ( dataset: FoodDataset ): SourceRow[] => {
    const prices = PRICE_SOURCE_KINDS
        .filter( ( kind ) => dataset.priceSources[ kind ] !== undefined )
        .sort( ( a, b ) =>
            Number( b === dataset.primaryPriceSource )
            - Number( a === dataset.primaryPriceSource )
        )
        .flatMap( ( kind ): SourceRow[] => {
            const source = dataset.priceSources[ kind ]
            if ( source === undefined ) return []
            const role = kind === dataset.primaryPriceSource
                ? "Prices (primary)"
                : `Prices (${PRICE_SOURCE_LABELS[ kind ]})`
            return [ { role, source } ]
        } )
    return [
        { role: "Food composition", source: dataset.composition },
        ...prices,
    ]
}

/**
 * Show the info button and the about dialog.
 *
 * @returns the button and the dialog
 */
const AboutButton = (): ReactElement => {
    const { rates, ratesStatus } = useWorkbench()
    const {
        ref: dialogRef,
        open: openDialog,
        close: closeDialog,
        onBackdropClick,
    } = useDialog()
    return (
        <>
            <button
                type="button"
                className="icon-button"
                aria-label="About Diatia, sources and licences"
                title="About, sources and licences"
                onClick={ openDialog }
            >
                <span className="info-glyph" aria-hidden="true">i</span>
            </button>
            <dialog
                ref={ dialogRef }
                className="dialog dialog-wide"
                aria-labelledby="about-dialog-title"
                closedby="any"
                onClick={ onBackdropClick }
            >
                <div className="dialog-body about">
                    <div className="dialog-head">
                        <div>
                            <h2
                                id="about-dialog-title"
                                className="dialog-title"
                            >
                                Diatia
                            </h2>
                            <p className="about-kicker">
                                Least-cost diet optimisation
                            </p>
                        </div>
                        <button
                            type="button"
                            className="icon-button"
                            aria-label="Close"
                            onClick={ closeDialog }
                        >
                            <span aria-hidden="true">✕</span>
                        </button>
                    </div>

                    <section aria-labelledby="about-service">
                        <h3 id="about-service">1. Service</h3>
                        <p>
                            Diatia computes the lowest-cost combination of foods
                            that meets configurable daily nutrient targets, from
                            public food composition data and regional retail
                            prices. All computation runs in the browser.
                        </p>
                    </section>

                    <section aria-labelledby="about-method">
                        <h3 id="about-method">2. Method</h3>
                        <dl className="about-terms">
                            <div>
                                <dt>Model</dt>
                                <dd>
                                    Linear programme: minimise the daily cost,
                                    subject to nutrient minimums and maximums,
                                    food limits and fixed supplement doses.
                                </dd>
                            </div>
                            <div>
                                <dt>Solver</dt>
                                <dd>
                                    Dense two-phase simplex with Bland’s rule.
                                </dd>
                            </div>
                            <div>
                                <dt>Sensitivity</dt>
                                <dd>
                                    Shadow prices of targets and limits; reduced
                                    costs of unused foods; elastic programme for
                                    infeasible targets.
                                </dd>
                            </div>
                        </dl>
                    </section>

                    <section aria-labelledby="about-sources">
                        <h3 id="about-sources">3. Data sources and licences</h3>
                        { DATASET_LIST.map( ( dataset ) => (
                            <div key={ dataset.id } className="about-dataset">
                                <h4>
                                    { dataset.name }
                                    <span className="about-meta">
                                        { dataset.foods.length } foods ·{" "}
                                        { dataset.currency } · built{" "}
                                        { dataset.builtAt }
                                    </span>
                                </h4>
                                <div className="table-wrap">
                                    <table className="data-table about-table">
                                        <thead>
                                            <tr>
                                                <th scope="col">Data</th>
                                                <th scope="col">Source</th>
                                                <th scope="col">Licence</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            { sourceRows( dataset ).map( (
                                                row,
                                            ) => (
                                                <tr key={ row.role }>
                                                    <th scope="row">
                                                        { row.role }
                                                    </th>
                                                    <td>
                                                        <a
                                                            href={ row.source
                                                                .url }
                                                        >
                                                            { row.source.name }
                                                        </a>
                                                    </td>
                                                    <td>
                                                        { row.source.licence }
                                                    </td>
                                                </tr>
                                            ) ) }
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        ) ) }
                    </section>

                    <section aria-labelledby="about-reference">
                        <h3 id="about-reference">4. Reference data</h3>
                        <div className="table-wrap">
                            <table className="data-table about-table">
                                <thead>
                                    <tr>
                                        <th scope="col">Data</th>
                                        <th scope="col">Source</th>
                                        <th scope="col">Version</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <th scope="row">Exchange rates</th>
                                        <td>
                                            European Central Bank reference
                                            rates, through the Frankfurter API
                                        </td>
                                        <td>
                                            { rates.date }{" "}
                                            ({ ratesStatus === "live"
                                                ? "live"
                                                : "stored" })
                                        </td>
                                    </tr>
                                    <tr>
                                        <th scope="row">Supplement prices</th>
                                        <td>
                                            Diatia estimates of store-brand
                                            retail prices, or prices set by the
                                            user
                                        </td>
                                        <td>2026</td>
                                    </tr>
                                    { PRESET_FAMILIES.map( ( family ) => {
                                        const preset = presetById(
                                            family.variants.male
                                                ?? family.variants.reference
                                                ?? family.variants.female
                                                ?? "",
                                        )
                                        return (
                                            <tr key={ family.id }>
                                                <th scope="row">
                                                    Nutrient targets:{" "}
                                                    { family.shortName }
                                                </th>
                                                <td>{ preset.source }</td>
                                                <td>{ family.year }</td>
                                            </tr>
                                        )
                                    } ) }
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section aria-labelledby="about-licence">
                        <h3 id="about-licence">5. Licence and usage rights</h3>
                        <p>
                            The Diatia software is © 2026 the owner. Use without
                            charge, and changes made for use without charge, are
                            permitted. Commercial use requires a usage-rights
                            agreement with the owner. The full terms are in the
                            LICENCE.md file of the source code.
                        </p>
                        <p>
                            The data sets in section 3 remain under the licences
                            of their sources. Attribution and share-alike terms
                            of those licences apply to any redistribution of the
                            data.
                        </p>
                    </section>
                </div>
            </dialog>
        </>
    )
}

export { AboutButton }
