/**
 * The number field for the daily limit of one food, in grams or in the
 * food's counting unit (for example eggs). An empty field removes the
 * limit. A reset button returns a changed limit to the default.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"

import type { Food } from "@diatia/shared"

import { inputToLimit, limitToInput, limitUnit } from "../../format.ts"
import { niceStep } from "../../numbers.ts"
import { useWorkbench } from "../../state/WorkbenchContext.ts"
import { NumberField } from "./NumberField.tsx"

/** The step of a limit in counted units (half a unit). */
const UNIT_STEP = 0.5

/** The reference limit for the gram step of a food with no default. */
const GRAM_STEP_REFERENCE = 100

/** The props of {@link LimitInput}. */
interface LimitInputProps {
    /** The food. */
    food    : Food
    /** The current limit in edible grams, or `null` for no limit. */
    limit   : number | null
    /** True when the limit is not the default. */
    changed : boolean
    /** True when the diet uses the food up to its limit. */
    atLimit : boolean
}

/**
 * Show the limit field of a food.
 *
 * @param props - the field props
 * @returns the field element
 */
const LimitInput = (
    { food, limit, changed, atLimit }: LimitInputProps,
): ReactElement => {
    const { dispatch } = useWorkbench()
    const unit = limitUnit( food )
    const step = food.unit === null
        ? niceStep( food.defaultLimit ?? GRAM_STEP_REFERENCE )
        : UNIT_STEP
    return (
        <span
            className="limit-field"
            data-at-limit={ atLimit }
            data-changed={ changed }
        >
            <NumberField
                className="limit-input"
                name={ `limit-${food.id}` }
                value={ limitToInput( limit, food ) }
                step={ step }
                fallback={ limitToInput( food.defaultLimit, food ) ?? 0 }
                ariaLabel={ `Daily limit of ${food.name} (${unit})` }
                onChange={ ( next ) => {
                    dispatch( {
                        type   : "set-food-limit",
                        foodId : food.id,
                        limit  : next === null
                            ? null
                            : inputToLimit( next, food ),
                    } )
                } }
            />
            <span className="limit-unit" aria-hidden="true" title={ unit }>
                { unit }
            </span>
            { changed && (
                <button
                    type="button"
                    className="icon-button icon-button-tiny"
                    aria-label={ `Use the default limit of ${food.name}` }
                    title="Default limit"
                    onClick={ () => {
                        dispatch( {
                            type   : "reset-food-limit",
                            foodId : food.id,
                        } )
                    } }
                >
                    <span aria-hidden="true">↺</span>
                </button>
            ) }
        </span>
    )
}

export { LimitInput }
