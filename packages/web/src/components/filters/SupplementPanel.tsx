/**
 * The panel of the Supplements tab: the supplement chips (off by default)
 * in groups, and for each added supplement its daily dose and the price of
 * that dose.
 *
 * The dose is in the dose unit of the supplement (for example µg). The
 * price is the price of the daily dose, in the display currency; the app
 * keeps it as a price per dose unit, so a larger dose costs more. An empty
 * price field returns to the estimate.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"

import { doseUnitPrice, SUPPLEMENT_CATEGORIES } from "@diatia/diet"
import type { Food } from "@diatia/shared"
import { SUPPLEMENT_CATEGORY_IDS } from "@diatia/shared"

import { formatDose } from "../../format.ts"
import { supplementDose } from "../../state/workbench.ts"
import { useWorkbench } from "../../state/WorkbenchContext.ts"
import { DoseInput } from "../common/DoseInput.tsx"
import { NumberField } from "../common/NumberField.tsx"
import { SupplementItem } from "./filterItems.tsx"

/** The wheel and drag step of a price. */
const PRICE_STEP = 0.01

/** The decimals of a price field: a small dose can cost less than 0.01. */
const PRICE_DECIMALS = 4

/** The props of {@link PriceInput}. */
interface PriceInputProps {
    /** The supplement. */
    food: Food
}

/**
 * Show the field for the price of the daily dose of a supplement, in the
 * display currency.
 *
 * @param props - the field props
 * @returns the field element
 */
const PriceInput = ( { food }: PriceInputProps ): ReactElement => {
    const { state, dispatch, currency, toDisplay } = useWorkbench()
    const changed =
        state.draft.supplementSettings[ food.id ]?.unitPrice !== undefined
    const dose = supplementDose( state.draft, food )
    const unit = food.dose?.unit ?? ""
    return (
        <span className="limit-field" data-changed={ changed }>
            <NumberField
                className="limit-input"
                name={ `price-${food.id}` }
                value={ toDisplay( doseUnitPrice( food ) * dose ) }
                step={ PRICE_STEP }
                decimals={ PRICE_DECIMALS }
                disabled={ dose <= 0 }
                ariaLabel={ `Price of ${
                    formatDose( dose, unit )
                } of ${food.name} (${currency})` }
                onChange={ ( next ) => {
                    dispatch( {
                        type      : "set-supplement-price",
                        foodId    : food.id,
                        unitPrice : next === null
                            ? null
                            : { amount: next / dose, currency },
                    } )
                } }
            />
            <span className="limit-unit" aria-hidden="true">{ currency }</span>
            { changed && (
                <button
                    type="button"
                    className="icon-button icon-button-tiny"
                    aria-label={ `Use the estimated price of ${food.name}` }
                    title="Estimated price"
                    onClick={ () => {
                        dispatch( {
                            type      : "set-supplement-price",
                            foodId    : food.id,
                            unitPrice : null,
                        } )
                    } }
                >
                    <span aria-hidden="true">↺</span>
                </button>
            ) }
        </span>
    )
}

/**
 * Show the supplement chips in groups, and the settings of the added
 * supplements.
 *
 * @returns the panel content
 */
const SupplementPanel = (): ReactElement => {
    const { state, supplements } = useWorkbench()
    const { filters } = state.draft
    const added = supplements.filter( ( food ) =>
        filters.supplements.includes( food.id )
    )
    return (
        <>
            <div className="supplement-groups">
                { SUPPLEMENT_CATEGORY_IDS.map( ( category ) => {
                    const members = supplements.filter( ( food ) =>
                        food.dose?.category === category
                    )
                    if ( members.length === 0 ) return null
                    return (
                        <fieldset key={ category } className="supplement-group">
                            <legend className="supplement-group-title">
                                { SUPPLEMENT_CATEGORIES[ category ] }
                            </legend>
                            <div className="chip-list">
                                { members.map( ( food ) => (
                                    <SupplementItem
                                        key={ food.id }
                                        foodId={ food.id }
                                    />
                                ) ) }
                            </div>
                        </fieldset>
                    )
                } ) }
            </div>
            { added.length > 0 && (
                <div
                    className="table-wrap"
                    role="region"
                    aria-label="Added supplements"
                    tabIndex={ 0 }
                >
                    <table className="data-table supplement-table">
                        <thead>
                            <tr>
                                <th scope="col">Supplement</th>
                                <th scope="col">Dose a day</th>
                                <th scope="col">Price a day</th>
                            </tr>
                        </thead>
                        <tbody>
                            { added.map( ( food ) => (
                                <tr key={ food.id }>
                                    <th scope="row">
                                        <span
                                            className="food-cell"
                                            data-food={ food.id }
                                        >
                                            <span
                                                className="food-icon"
                                                aria-hidden="true"
                                            >
                                                { food.icon }
                                            </span>
                                            <span className="food-name">
                                                { food.name }
                                            </span>
                                            <span className="cell-sub">
                                                { food.composition.name }
                                            </span>
                                        </span>
                                    </th>
                                    <td>
                                        <DoseInput food={ food } />
                                    </td>
                                    <td>
                                        <PriceInput food={ food } />
                                    </td>
                                </tr>
                            ) ) }
                        </tbody>
                    </table>
                </div>
            ) }
        </>
    )
}

export { SupplementPanel }
