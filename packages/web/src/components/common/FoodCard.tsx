/**
 * The food card: the nutritional breakdown of a food, shown when the mouse
 * stays on any element with a `data-food` attribute (the food chips, the
 * rows of the Foods tab and the food names of the result tables), or when
 * such an element gets keyboard focus.
 *
 * The card shows the nutrients per 100 g edible portion (per daily dose for
 * a supplement), each with its percentage of the daily target and a small
 * bar. One document listener serves all foods.
 *
 * Behaviour:
 * - The card opens after a short delay, and at once when the pointer moves
 *   from one food to the next while a card is open.
 * - The card goes beside the food when it fits (so the foods above and
 *   below stay visible), else below or above it.
 * - The pointer can move onto the card; the card closes a short time after
 *   the pointer leaves the food and the card.
 * - A press, Escape, a scroll or a resize closes the card.
 *
 * The same data is in the tables and the tooltips, so the card is for the
 * mouse and the keyboard focus only, and is `aria-hidden`.
 *
 * @packageDocumentation
 */

import type { CSSProperties, ReactElement } from "react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"

import {
    FOOD_GROUPS,
    FOOD_KINDS,
    GRAMS_PER_DOSE_UNIT,
    GRAMS_PER_KG,
    GRAMS_PER_PORTION,
    NUTRIENT_CATEGORIES,
    NUTRIENTS_BY_CATEGORY,
} from "@diatia/diet"
import type { Food, NutrientBound, NutrientDefinition } from "@diatia/shared"

import {
    formatAmount,
    formatFoodAmount,
    formatMass,
    formatPercent,
    formatPreciseMoney,
} from "../../format.ts"
import { supplementDose } from "../../state/workbench.ts"
import { useWorkbench } from "../../state/WorkbenchContext.ts"

/** The time that the pointer must stay on a food before the card opens, in ms. */
const SHOW_DELAY_MS = 350

/** The time from when the pointer leaves the food or the card to when the card closes, in ms. */
const HIDE_DELAY_MS = 150

/** The gap between the food and the card, in px. */
const CARD_GAP_PX = 6

/** The smallest distance between the card and the viewport edges, in px. */
const VIEWPORT_MARGIN_PX = 8

/** The attribute that holds the food ID of an element. */
const FOOD_ATTRIBUTE = "data-food"

/** The selector of the elements that show a card. */
const FOOD_SELECTOR = `[${FOOD_ATTRIBUTE}]`

/** The selector of the card itself. */
const CARD_SELECTOR = ".food-card"

/** The most kinds that the card names. */
const MAX_KINDS = 3

/** The open card: the food and the box of the element that shows it. */
interface ShownCard {
    /** The food ID. */
    foodId : string
    /** The left edge of the element, in px from the viewport. */
    left   : number
    /** The right edge of the element, in px from the viewport. */
    right  : number
    /** The top edge of the element, in px from the viewport. */
    top    : number
    /** The bottom edge of the element, in px from the viewport. */
    bottom : number
}

/** The side of the element that the card is on. */
type CardSide = "right" | "left" | "below" | "above"

/** The position of the card in the viewport. */
interface CardPlace {
    /** The left edge, in px. */
    left : number
    /** The top edge, in px. */
    top  : number
    /** The side of the element. */
    side : CardSide
}

/**
 * Keep a value between two limits. When the limits cross (a card larger
 * than the viewport), the lower limit wins.
 *
 * @param value - the value
 * @param low - the lower limit
 * @param high - the upper limit
 * @returns the value in the limits
 */
const clamp = ( value: number, low: number, high: number ): number =>
    Math.max( low, Math.min( value, high ) )

/**
 * Find the place of the card. A side place keeps the foods above and
 * below the element visible, so the pointer can go down a list: first the
 * right side, then the left side, then below and above.
 *
 * @param anchor - the box of the element
 * @param width - the width of the card
 * @param height - the height of the card
 * @returns the place of the card
 */
const placeCard = (
    anchor: ShownCard,
    width: number,
    height: number,
): CardPlace => {
    const viewWidth = window.innerWidth
    const viewHeight = window.innerHeight
    const sideTop = clamp(
        anchor.top,
        VIEWPORT_MARGIN_PX,
        viewHeight - height - VIEWPORT_MARGIN_PX,
    )
    if (
        anchor.right + CARD_GAP_PX + width <= viewWidth - VIEWPORT_MARGIN_PX
    ) {
        return { left: anchor.right + CARD_GAP_PX, top: sideTop, side: "right" }
    }
    if ( anchor.left - CARD_GAP_PX - width >= VIEWPORT_MARGIN_PX ) {
        return {
            left : anchor.left - CARD_GAP_PX - width,
            top  : sideTop,
            side : "left",
        }
    }
    const left = clamp(
        anchor.left,
        VIEWPORT_MARGIN_PX,
        viewWidth - width - VIEWPORT_MARGIN_PX,
    )
    const below = anchor.bottom + CARD_GAP_PX
    if ( below + height <= viewHeight - VIEWPORT_MARGIN_PX ) {
        return { left, top: below, side: "below" }
    }
    return {
        left,
        top  : Math.max( VIEWPORT_MARGIN_PX, anchor.top - CARD_GAP_PX - height ),
        side : "above",
    }
}

/** The reference amount of a nutrient that the card compares with. */
interface Reference {
    /** The amount. */
    amount  : number
    /** The side of the bound: a minimum to reach or a maximum to stay below. */
    side    : "min" | "max"
    /** True when the solver uses the bound. */
    enabled : boolean
}

/**
 * Find the amount that the card compares a nutrient with: the minimum of
 * the target, or its maximum when it has no minimum.
 *
 * @param bound - the target of the nutrient
 * @returns the reference, or `null` when the target has no positive amount
 */
const referenceOf = ( bound: NutrientBound ): Reference | null => {
    if ( bound.min !== null && bound.min > 0 ) {
        return { amount: bound.min, side: "min", enabled: bound.enabled }
    }
    if ( bound.max !== null && bound.max > 0 ) {
        return { amount: bound.max, side: "max", enabled: bound.enabled }
    }
    return null
}

/**
 * Find the grams that the card values are for: the daily dose of a
 * supplement (the label dose when the dose is 0), else 100 g.
 *
 * @param food - the food
 * @param dose - the daily dose of a supplement, in its dose unit
 * @returns the grams of the card portion
 */
const portionGrams = ( food: Food, dose: number ): number => {
    if ( food.dose === undefined ) return GRAMS_PER_PORTION
    return ( dose > 0 ? dose : food.dose.label ) * GRAMS_PER_DOSE_UNIT
}

/**
 * Give the label of the card portion.
 *
 * @param food - the food
 * @param grams - the grams of the card portion
 * @returns the label, for example "Per 100 g edible" or "Per dose of
 *   250 µg"
 */
const portionLabel = ( food: Food, grams: number ): string =>
    food.dose === undefined
        ? `Per ${GRAMS_PER_PORTION} g edible`
        : `Per dose of ${formatFoodAmount( grams, food )}`

/**
 * Give the mass of the counting unit of a food.
 *
 * @param food - the food
 * @returns the note, for example "1 egg = 50 g", or `null`
 */
const unitNote = ( food: Food ): string | null =>
    food.unit === null
        ? null
        : `1 ${food.unit.one} = ${formatMass( food.unit.grams )}`

/**
 * Find the price of the card portion, in the data set currency. The price
 * per kg is for the food as purchased, so the edible portion scales it.
 *
 * @param food - the food
 * @param grams - the grams of the card portion
 * @returns the price of the portion
 */
const portionPrice = ( food: Food, grams: number ): number =>
    food.pricePerKg * grams / GRAMS_PER_KG / food.ediblePortion

/** The props of {@link NutrientLine}. */
interface NutrientLineProps {
    /** The nutrient. */
    nutrient : NutrientDefinition
    /** The amount in the card portion, or `null` for no data. */
    amount   : number | null
    /** The target of the nutrient. */
    bound    : NutrientBound
}

/**
 * Show one nutrient of the card: its name, its amount and its share of
 * the target.
 *
 * @param props - the line props
 * @returns the line element
 */
const NutrientLine = (
    { nutrient, amount, bound }: NutrientLineProps,
): ReactElement => {
    const reference = referenceOf( bound )
    const ratio = amount === null || reference === null
        ? null
        : amount / reference.amount
    const barStyle = {
        "--fill": `${Math.min( ratio ?? 0, 1 ) * 100}%`,
    } as CSSProperties
    return (
        <div
            className="food-card-line"
            data-empty={ amount === null }
            data-off={ reference !== null && !reference.enabled }
            data-side={ reference?.side }
        >
            <span className="food-card-name">{ nutrient.shortName }</span>
            <span className="food-card-value">
                { amount === null
                    ? "–"
                    : `${formatAmount( amount )} ${nutrient.unit}` }
            </span>
            <span className="food-card-share">
                { ratio === null ? "" : formatPercent( ratio ) }
            </span>
            <span className="food-card-bar" style={ barStyle } />
        </div>
    )
}

/** The props of {@link FoodCardBody}. */
interface FoodCardBodyProps {
    /** The food. */
    food: Food
}

/**
 * Show the content of the card of one food.
 *
 * @param props - the body props
 * @returns the card content
 */
const FoodCardBody = ( { food }: FoodCardBodyProps ): ReactElement => {
    const { state, outcome, currency, toDisplay } = useWorkbench()
    const { targets } = state.draft
    const grams = portionGrams( food, supplementDose( state.draft, food ) )
    const scale = grams / GRAMS_PER_PORTION
    const item = outcome.status === "optimal"
        ? outcome.items.find( ( entry ) => entry.foodId === food.id )
        : undefined
    const kinds = food.kinds.slice( 0, MAX_KINDS ).map( ( id ) =>
        FOOD_KINDS[ id ].name
    )
    const note = unitNote( food )
    return (
        <div className="food-card-body">
            <div className="food-card-head">
                <span className="food-card-icon">{ food.icon }</span>
                <span className="food-card-title">
                    <span className="food-card-food">{ food.name }</span>
                    <span className="food-card-sub">
                        { [ FOOD_GROUPS[ food.group ].name, ...kinds ].join(
                            " · ",
                        ) }
                    </span>
                </span>
            </div>
            <div className="food-card-meta">
                <span>{ portionLabel( food, grams ) }</span>
                <span className="food-card-price">
                    { formatPreciseMoney(
                        toDisplay( portionPrice( food, grams ) ),
                        currency,
                    ) }
                </span>
                { note !== null && <span>{ note }</span> }
                { item !== undefined && (
                    <span className="food-card-diet">
                        In the diet:{" "}
                        { formatFoodAmount( item.edibleGrams, food ) } ·{" "}
                        { formatPreciseMoney(
                            toDisplay( item.costPerDay ),
                            currency,
                        ) }
                    </span>
                ) }
            </div>
            <div className="food-card-grid">
                { NUTRIENTS_BY_CATEGORY.map( ( [ category, nutrients ] ) => (
                    <div key={ category } className="food-card-column">
                        <span className="food-card-heading">
                            { NUTRIENT_CATEGORIES[ category ] }
                        </span>
                        { nutrients.map( ( nutrient ) => {
                            const value = food.nutrientsPer100g[ nutrient.id ]
                            return (
                                <NutrientLine
                                    key={ nutrient.id }
                                    nutrient={ nutrient }
                                    amount={ value === null
                                        ? null
                                        : value * scale }
                                    bound={ targets[ nutrient.id ] }
                                />
                            )
                        } ) }
                    </div>
                ) ) }
            </div>
        </div>
    )
}

/**
 * Read the box and the food of an element that shows a card.
 *
 * @param anchor - the element with the food attribute
 * @returns the card to show, or `null` when the element has no food ID
 */
const cardFor = ( anchor: Element ): ShownCard | null => {
    const foodId = anchor.getAttribute( FOOD_ATTRIBUTE ) ?? ""
    if ( foodId === "" ) return null
    const { left, right, top, bottom } = anchor.getBoundingClientRect()
    return { foodId, left, right, top, bottom }
}

/**
 * Show the food card of the food under the pointer or in focus.
 *
 * @returns the card element, or `null` when no card is open
 */
const FoodCard = (): ReactElement | null => {
    const { foodIndex } = useWorkbench()
    const [ shown, setShown ] = useState<ShownCard | null>( null )
    const cardRef = useRef<HTMLDivElement>( null )

    useEffect( () => {
        let showTimer = 0
        let hideTimer = 0
        /** The element of the open or pending card. */
        let current: Element | null = null
        let open = false

        /** Stop the pending show and hide. */
        const clearTimers = (): void => {
            window.clearTimeout( showTimer )
            window.clearTimeout( hideTimer )
        }
        /** Open the card of an element. */
        const show = ( anchor: Element ): void => {
            const next = cardFor( anchor )
            if ( next === null ) return
            open = true
            setShown( next )
        }
        /** Close the card, but remember the element so that it does not open again at once. */
        const close = (): void => {
            clearTimers()
            open = false
            setShown( null )
        }
        /** Close the card and forget the element. */
        const reset = (): void => {
            close()
            current = null
        }
        /** Follow the mouse from element to element. */
        const handleOver = ( event: PointerEvent ): void => {
            if ( event.pointerType !== "mouse" ) return
            const { target } = event
            if ( !( target instanceof Element ) ) return
            if ( target.closest( CARD_SELECTOR ) !== null ) {
                window.clearTimeout( hideTimer )
                return
            }
            const anchor = target.closest( FOOD_SELECTOR )
            if ( anchor !== null && anchor === current ) {
                window.clearTimeout( hideTimer )
                return
            }
            clearTimers()
            current = anchor
            if ( anchor === null ) {
                if ( open ) {
                    hideTimer = window.setTimeout( reset, HIDE_DELAY_MS )
                }
                return
            }
            if ( open ) show( anchor )
            else {
                showTimer = window.setTimeout( () => {
                    show( anchor )
                }, SHOW_DELAY_MS )
            }
        }
        /** Open the card of an element that gets keyboard focus. */
        const handleFocusIn = ( event: FocusEvent ): void => {
            const { target } = event
            if (
                !( target instanceof Element )
                || !target.matches( ":focus-visible" )
            ) return
            const anchor = target.closest( FOOD_SELECTOR )
            if ( anchor === null ) return
            clearTimers()
            current = anchor
            show( anchor )
        }
        /** Close the card on Escape. */
        const handleKey = ( event: KeyboardEvent ): void => {
            if ( event.key === "Escape" && open ) close()
        }
        document.addEventListener( "pointerover", handleOver, {
            passive: true,
        } )
        document.addEventListener( "pointerdown", close, { passive: true } )
        document.addEventListener( "focusin", handleFocusIn )
        document.addEventListener( "focusout", reset )
        document.addEventListener( "keydown", handleKey )
        document.addEventListener( "scroll", reset, {
            capture : true,
            passive : true,
        } )
        document.documentElement.addEventListener( "pointerleave", reset )
        window.addEventListener( "resize", reset )
        return () => {
            clearTimers()
            document.removeEventListener( "pointerover", handleOver )
            document.removeEventListener( "pointerdown", close )
            document.removeEventListener( "focusin", handleFocusIn )
            document.removeEventListener( "focusout", reset )
            document.removeEventListener( "keydown", handleKey )
            document.removeEventListener( "scroll", reset, { capture: true } )
            document.documentElement.removeEventListener(
                "pointerleave",
                reset,
            )
            window.removeEventListener( "resize", reset )
        }
    }, [] )

    useLayoutEffect( () => {
        const node = cardRef.current
        if ( node === null || shown === null ) return
        const { width, height } = node.getBoundingClientRect()
        const { left, top, side } = placeCard( shown, width, height )
        node.style.left = `${left}px`
        node.style.top = `${top}px`
        node.dataset.side = side
    }, [ shown ] )

    const food = shown === null ? undefined : foodIndex.get( shown.foodId )
    if ( food === undefined ) return null
    return (
        <div ref={ cardRef } className="food-card" aria-hidden="true">
            <FoodCardBody key={ food.id } food={ food } />
        </div>
    )
}

export { FoodCard }
