/**
 * The panel of the Foods tab: a search field, bulk buttons, and a row for
 * each food with its checkbox and its daily limit (the daily dose for an
 * added supplement). A food row has the favourite gesture and shows the
 * nutrient card on hover.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"
import { useId, useState } from "react"

import {
    exclusionLabel,
    exclusionReasons,
    FOOD_GROUPS,
    isLimitChanged,
    limitOf,
} from "@diatia/diet"
import type { Food } from "@diatia/shared"

import { useFavouriteGesture } from "../../hooks/useFavouriteGesture.ts"
import { favouriteKey } from "../../state/favourites.ts"
import { useWorkbench } from "../../state/WorkbenchContext.ts"
import { DoseInput } from "../common/DoseInput.tsx"
import { LimitInput } from "../common/LimitInput.tsx"
import { FavouriteConfirm } from "./FavouriteConfirm.tsx"

/** The props of {@link FoodRow}. */
interface FoodRowProps {
    /** The food. */
    food    : Food
    /** True when the diet uses the food. */
    inDiet  : boolean
    /** True when the diet uses the food up to its limit. */
    atLimit : boolean
}

/**
 * Show the row of one food.
 *
 * @param props - the row props
 * @returns the list item
 */
const FoodRow = ( { food, inDiet, atLimit }: FoodRowProps ): ReactElement => {
    const { state, dispatch } = useWorkbench()
    const { filters, foodLimits } = state.draft
    const onToggle = (): void => {
        dispatch( { type: "toggle-food", foodId: food.id } )
    }
    const {
        favourite,
        confirming,
        returnFocus,
        onClick,
        onChange,
        onKeyDown,
        confirm,
        cancel,
    } = useFavouriteGesture( favouriteKey( "food", food.id ), onToggle )
    const reasons = exclusionReasons( food, filters ).filter( ( reason ) =>
        reason.kind !== "food"
    )
    const blocked = reasons.length > 0
    const allowed = !filters.excludedFoods.includes( food.id )
    const notes = [
        FOOD_GROUPS[ food.group ].name,
        ...( inDiet ? [ "in the diet" ] : [] ),
        ...( blocked
            ? [ `removed by ${reasons.map( exclusionLabel ).join( ", " )}` ]
            : [] ),
    ]
    return (
        <li
            className="food-row"
            data-allowed={ allowed }
            data-blocked={ blocked }
            data-in-diet={ inDiet }
            data-favourite={ favourite }
        >
            { confirming
                ? (
                    <FavouriteConfirm
                        label={ food.name }
                        favourite={ favourite }
                        onConfirm={ confirm }
                        onCancel={ cancel }
                    />
                )
                : (
                    <label
                        className="food-row-main"
                        title={ notes.join( " · " ) }
                        data-food={ food.id }
                        onClick={ onClick }
                        onKeyDown={ onKeyDown }
                    >
                        <input
                            type="checkbox"
                            name="food"
                            checked={ allowed }
                            onChange={ onChange }
                            autoFocus={ returnFocus }
                        />
                        <span className="food-icon" aria-hidden="true">
                            { food.icon }
                        </span>
                        <span className="food-row-name">{ food.name }</span>
                        { favourite && (
                            <span className="chip-star">
                                <span aria-hidden="true">★</span>
                                <span className="visually-hidden">
                                    , favourite
                                </span>
                            </span>
                        ) }
                    </label>
                ) }
            { food.dose === undefined
                ? (
                    <LimitInput
                        food={ food }
                        limit={ limitOf( food, foodLimits ) }
                        changed={ isLimitChanged( food, foodLimits ) }
                        atLimit={ atLimit }
                    />
                )
                : <DoseInput food={ food } /> }
        </li>
    )
}

/**
 * Show the panel of the Foods tab.
 *
 * @returns the panel content
 */
const FoodList = (): ReactElement => {
    const { state, dispatch, foods, supplements, outcome } = useWorkbench()
    const [ query, setQuery ] = useState( "" )
    const searchId = useId()
    const { filters, foodLimits } = state.draft
    const items = outcome.status === "optimal" ? outcome.items : []
    const atLimit = new Set(
        items.filter( ( item ) => item.atLimit ).map( ( item ) => item.foodId ),
    )
    const inDiet = new Set( items.map( ( item ) => item.foodId ) )
    const added = supplements.filter( ( food ) =>
        filters.supplements.includes( food.id )
    )
    const needle = query.trim().toLowerCase()
    const listed = [ ...foods, ...added ].filter( ( food ) =>
        needle === ""
        || food.name.toLowerCase().includes( needle )
        || FOOD_GROUPS[ food.group ].name.toLowerCase().includes( needle )
    )
    const listedIds = listed.map( ( food ) => food.id )
    return (
        <>
            <div className="food-tools">
                <label htmlFor={ searchId } className="visually-hidden">
                    Search foods
                </label>
                <input
                    id={ searchId }
                    type="search"
                    name="food-search"
                    value={ query }
                    onChange={ ( event ) => {
                        setQuery( event.currentTarget.value )
                    } }
                    placeholder="Search foods or groups"
                    autoComplete="off"
                    spellCheck={ false }
                />
                <button
                    type="button"
                    className="button button-small"
                    onClick={ () => {
                        dispatch( {
                            type     : "set-foods-excluded",
                            foodIds  : listedIds,
                            excluded : false,
                        } )
                    } }
                >
                    Allow listed ({ listed.length })
                </button>
                <button
                    type="button"
                    className="button button-small"
                    onClick={ () => {
                        dispatch( {
                            type     : "set-foods-excluded",
                            foodIds  : listedIds,
                            excluded : true,
                        } )
                    } }
                >
                    Remove listed
                </button>
                <button
                    type="button"
                    className="button button-small"
                    disabled={ Object.keys( foodLimits ).length === 0 }
                    onClick={ () => {
                        dispatch( { type: "reset-food-limits" } )
                    } }
                >
                    Default limits
                </button>
            </div>
            <ul className="food-grid" aria-label="Foods and daily limits">
                { listed.map( ( food ) => (
                    <FoodRow
                        key={ food.id }
                        food={ food }
                        inDiet={ inDiet.has( food.id ) }
                        atLimit={ atLimit.has( food.id ) }
                    />
                ) ) }
            </ul>
            { listed.length === 0 && (
                <p className="hint">No food matches “{ query }”.</p>
            ) }
        </>
    )
}

export { FoodList }
