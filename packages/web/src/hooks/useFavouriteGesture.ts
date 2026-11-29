/**
 * The favourite gesture of a filter item (a chip or a food row): a double
 * click (or the F key) changes the item into a "confirm favourite" control
 * with an inline cancel button.
 *
 * A single click must not toggle the item at once, or a double click would
 * toggle it first. So a single mouse click waits for the double-click
 * window, and then toggles. If the second click comes after the toggle (a
 * slow double click), the hook toggles back. A keyboard activation (Space)
 * has no click count and toggles at once.
 *
 * React sends the `change` event of a checkbox from its `click` event, so
 * the checkbox must use {@link FavouriteGesture.onChange}: it ignores the
 * change of a mouse click (the delayed toggle does that work). For one
 * click, React calls the `onClick` of the label before the `onChange` of
 * the checkbox, so the click can mark its change first.
 *
 * @packageDocumentation
 */

import type { KeyboardEvent, MouseEvent } from "react"
import { useEffect, useRef, useState } from "react"

import type { FavouriteKey } from "../state/favourites.ts"
import { useWorkbench } from "../state/WorkbenchContext.ts"

/** The wait of a single click for a second click, in ms. */
const DOUBLE_CLICK_MS = 260

/** A second click this soon after a delayed toggle undoes it, in ms. */
const SLOW_DOUBLE_CLICK_MS = 650

/** The key that starts the favourite confirm from the keyboard. */
const FAVOURITE_KEY = "f"

/** The click count of the second click of a double click. */
const DOUBLE_CLICK_COUNT = 2

/** The value of {@link useFavouriteGesture}. */
interface FavouriteGesture {
    /** True when the item is a favourite. */
    favourite   : boolean
    /** True while the item shows the confirm control. */
    confirming  : boolean
    /** True after a confirm or a cancel: the item takes the focus back. */
    returnFocus : boolean
    /** Put on the item's `onClick`: delays the toggle, finds a double click. */
    onClick     : ( event: MouseEvent<HTMLElement> ) => void
    /** Put on the checkbox's `onChange`: toggles, except for a delayed click. */
    onChange    : () => void
    /** Put on the item's `onKeyDown`: F starts the confirm. */
    onKeyDown   : ( event: KeyboardEvent<HTMLElement> ) => void
    /** Add or remove the favourite, and end the confirm. */
    confirm     : () => void
    /** End the confirm with no change. */
    cancel      : () => void
}

/**
 * Wire the favourite gesture of a filter item.
 *
 * @param key - the favourite key of the item, or `undefined` for an item
 *   that cannot be a favourite (then a click toggles at once)
 * @param onToggle - the single-click action of the item
 * @returns the state and the handlers
 */
const useFavouriteGesture = (
    key: FavouriteKey | undefined,
    onToggle: () => void,
): FavouriteGesture => {
    const { state, dispatch } = useWorkbench()
    const favourite = key !== undefined && state.favourites.includes( key )
    const [ confirming, setConfirming ] = useState( false )
    const [ returnFocus, setReturnFocus ] = useState( false )
    const timer = useRef<number | undefined>( undefined )
    const toggledAt = useRef( Number.NEGATIVE_INFINITY )
    const latestToggle = useRef( onToggle )
    /** True when the click in progress is a delayed mouse click. */
    const delayedClick = useRef( false )

    useEffect( () => {
        latestToggle.current = onToggle
    } )

    useEffect( () => () => {
        window.clearTimeout( timer.current )
    }, [] )

    /** Show the confirm control. */
    const startConfirm = (): void => {
        setReturnFocus( false )
        setConfirming( true )
    }

    /** End the confirm and give the focus back to the item. */
    const endConfirm = (): void => {
        setConfirming( false )
        setReturnFocus( true )
    }

    const onClick = ( event: MouseEvent<HTMLElement> ): void => {
        // No key, or a keyboard activation: the native toggle runs at once.
        delayedClick.current = key !== undefined && event.detail > 0
        if ( !delayedClick.current ) return
        event.preventDefault()
        if ( event.detail >= DOUBLE_CLICK_COUNT ) {
            if ( timer.current !== undefined ) {
                window.clearTimeout( timer.current )
                timer.current = undefined
            } else if (
                performance.now() - toggledAt.current < SLOW_DOUBLE_CLICK_MS
            ) {
                latestToggle.current()
            }
            startConfirm()
            return
        }
        window.clearTimeout( timer.current )
        timer.current = window.setTimeout( () => {
            timer.current = undefined
            toggledAt.current = performance.now()
            latestToggle.current()
        }, DOUBLE_CLICK_MS )
    }

    const onChange = (): void => {
        if ( delayedClick.current ) {
            delayedClick.current = false
            return
        }
        onToggle()
    }

    const onKeyDown = ( event: KeyboardEvent<HTMLElement> ): void => {
        if ( key === undefined || event.key.toLowerCase() !== FAVOURITE_KEY ) {
            return
        }
        if ( event.ctrlKey || event.metaKey || event.altKey ) return
        event.preventDefault()
        startConfirm()
    }

    const confirm = (): void => {
        if ( key !== undefined ) dispatch( { type: "toggle-favourite", key } )
        endConfirm()
    }

    return {
        favourite,
        confirming,
        returnFocus,
        onClick,
        onChange,
        onKeyDown,
        confirm,
        cancel: endConfirm,
    }
}

export { useFavouriteGesture }
export type { FavouriteGesture }
