/**
 * A toggletip: a small "i" button that shows notes in a popover.
 *
 * The notes open when the pointer rests on the button, when the button
 * gets keyboard focus, and when the user clicks or taps it. A click keeps
 * them open until the user presses Escape or clicks elsewhere. The pointer
 * can move onto the notes without closing them (WCAG 1.4.13).
 *
 * The popover is `popover="hint"` where the browser supports it, so it does
 * not close open menus; elsewhere it is `popover="auto"`.
 *
 * @packageDocumentation
 */

import type { PointerEvent, ReactElement, ReactNode, ToggleEvent } from "react"
import { useEffect, useId, useRef, useState } from "react"

import {
    anchorName,
    placeBelow,
    supportsAnchorPositioning,
} from "../../hooks/positioning.ts"

/** The wait before the notes open on hover, in ms. */
const SHOW_DELAY_MS = 250

/** The wait before the notes close when the pointer leaves, in ms. */
const HIDE_DELAY_MS = 150

/** The popover type: "hint" where supported, else "auto". */
const POPOVER_TYPE: "hint" | "auto" = ( () => {
    if ( typeof document === "undefined" ) return "auto"
    const probe = document.createElement( "div" )
    probe.setAttribute( "popover", "hint" )
    return probe.popover === "hint" ? "hint" : "auto"
} )()

/** The props of {@link InfoTip}. */
interface InfoTipProps {
    /** The accessible name of the button, for example "About protein". */
    label      : string
    /** The notes. */
    children   : ReactNode
    /** An extra class for the button, for example to show a state. */
    className? : string
    /** The text of the button (the default is "i"). */
    symbol?    : string
    /** The ID of the popover, so other elements can refer to the notes. */
    tipId?     : string
}

/**
 * Show an "i" button with notes in a popover.
 *
 * @param props - the tip props
 * @returns the button and its popover
 */
const InfoTip = ( props: InfoTipProps ): ReactElement => {
    const { label, children, className, symbol = "i" } = props
    const reactId = useId()
    const tipId = props.tipId ?? `tip-${reactId}`
    const anchor = anchorName( "tip", reactId )
    const triggerRef = useRef<HTMLButtonElement | null>( null )
    const tipRef = useRef<HTMLDivElement | null>( null )
    const timer = useRef<number | undefined>( undefined )
    const pinned = useRef( false )
    const [ open, setOpen ] = useState( false )

    useEffect( () => () => {
        window.clearTimeout( timer.current )
    }, [] )

    /** Tell if the popover is open now. */
    const isOpen = (): boolean =>
        tipRef.current?.matches( ":popover-open" ) ?? false

    /** Open the notes after a wait (0 for no wait). */
    const showSoon = ( delay: number ): void => {
        window.clearTimeout( timer.current )
        timer.current = window.setTimeout( () => {
            if ( !isOpen() ) tipRef.current?.showPopover()
        }, delay )
    }

    /** Close the notes after a short wait, unless a click pinned them. */
    const hideSoon = (): void => {
        window.clearTimeout( timer.current )
        if ( pinned.current ) return
        timer.current = window.setTimeout( () => {
            if ( isOpen() ) tipRef.current?.hidePopover()
        }, HIDE_DELAY_MS )
    }

    /** Hover opens the notes for a mouse; touch uses the click. */
    const handleEnter = ( event: PointerEvent<HTMLElement> ): void => {
        if ( event.pointerType === "mouse" ) showSoon( SHOW_DELAY_MS )
    }

    /** Follow the popover state; place it where anchor positioning is missing. */
    const handleToggle = ( event: ToggleEvent<HTMLDivElement> ): void => {
        const nowOpen = event.newState === "open"
        setOpen( nowOpen )
        if ( !nowOpen ) {
            pinned.current = false
            return
        }
        const trigger = triggerRef.current
        if ( trigger !== null && !supportsAnchorPositioning() ) {
            placeBelow( trigger, event.currentTarget )
        }
    }

    return (
        <>
            <button
                ref={ triggerRef }
                type="button"
                className={ className === undefined
                    ? "info-tip"
                    : `info-tip ${className}` }
                aria-label={ label }
                aria-expanded={ open }
                popoverTarget={ tipId }
                popoverTargetAction="show"
                style={ { anchorName: anchor } }
                onClick={ () => {
                    pinned.current = true
                    window.clearTimeout( timer.current )
                } }
                onPointerEnter={ handleEnter }
                onPointerLeave={ hideSoon }
                onFocus={ ( event ) => {
                    if ( event.currentTarget.matches( ":focus-visible" ) ) {
                        showSoon( 0 )
                    }
                } }
                onBlur={ hideSoon }
            >
                <span aria-hidden="true">{ symbol }</span>
            </button>
            <div
                ref={ tipRef }
                id={ tipId }
                popover={ POPOVER_TYPE }
                role="tooltip"
                className="info-tip-panel"
                style={ { positionAnchor: anchor } }
                onToggle={ handleToggle }
                onPointerEnter={ () => {
                    window.clearTimeout( timer.current )
                } }
                onPointerLeave={ hideSoon }
            >
                { children }
            </div>
        </>
    )
}

export { InfoTip }
