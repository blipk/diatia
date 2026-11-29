/**
 * The pointer tooltip of the charts: one small label that follows the mouse
 * over any element with a `data-tip` attribute (the parts of the nutrient
 * meters and the cost share bars).
 *
 * The charts are `aria-hidden`, and their values are also in the text
 * beside them, so the tooltip is for the mouse only and is `aria-hidden`
 * too. One document listener serves all charts.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"
import { useEffect, useState } from "react"

/** The distance of the tooltip from the pointer, in px. */
const POINTER_OFFSET_PX = 14

/** The tooltip flips to the left of the pointer within this edge band, in px. */
const EDGE_BAND_PX = 260

/** The tooltip flips above the pointer within this bottom band, in px. */
const BOTTOM_BAND_PX = 72

/** The visible tooltip. */
interface TipState {
    /** The text. */
    text : string
    /** The pointer position. */
    x    : number
    /** The pointer position. */
    y    : number
}

/**
 * Show the pointer tooltip.
 *
 * @returns the tooltip element, or `null` when no tip is under the pointer
 */
const PointerTip = (): ReactElement | null => {
    const [ tip, setTip ] = useState<TipState | null>( null )

    useEffect( () => {
        let frame = 0
        /** Show the tip of the element under a mouse pointer, once per frame. */
        const handleMove = ( event: PointerEvent ): void => {
            if ( event.pointerType !== "mouse" ) return
            const { target, clientX, clientY } = event
            window.cancelAnimationFrame( frame )
            frame = window.requestAnimationFrame( () => {
                const owner = target instanceof Element
                    ? target.closest( "[data-tip]" )
                    : null
                const text = owner?.getAttribute( "data-tip" ) ?? ""
                setTip( text === "" ? null : { text, x: clientX, y: clientY } )
            } )
        }
        /** Hide the tip when the pointer leaves the page. */
        const handleLeave = (): void => {
            window.cancelAnimationFrame( frame )
            setTip( null )
        }
        document.addEventListener( "pointermove", handleMove, {
            passive: true,
        } )
        document.documentElement.addEventListener( "pointerleave", handleLeave )
        return () => {
            window.cancelAnimationFrame( frame )
            document.removeEventListener( "pointermove", handleMove )
            document.documentElement.removeEventListener(
                "pointerleave",
                handleLeave,
            )
        }
    }, [] )

    if ( tip === null ) return null
    const flip = tip.x > window.innerWidth - EDGE_BAND_PX
    const above = tip.y > window.innerHeight - BOTTOM_BAND_PX
    return (
        <div
            className="pointer-tip"
            aria-hidden="true"
            style={ {
                left  : flip ? undefined : tip.x + POINTER_OFFSET_PX,
                right : flip
                    ? window.innerWidth - tip.x + POINTER_OFFSET_PX
                    : undefined,
                top    : above ? undefined : tip.y + POINTER_OFFSET_PX,
                bottom : above
                    ? window.innerHeight - tip.y + POINTER_OFFSET_PX
                    : undefined,
            } }
        >
            { tip.text }
        </div>
    )
}

export { PointerTip }
