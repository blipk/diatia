/**
 * The pointer-lock scrub gesture, ported from cosmic-weather: a press and
 * drag past a dead zone locks the pointer (with pointer capture as the
 * fallback) for travel with no screen edge, adds up the pixel movement on
 * the axis of the first movement, shows a stand-in cursor, and ends when the
 * button goes up, the lock or the focus is lost, or the pointer rests.
 *
 * The consumer maps the movement to its value in `onScrub`, from a start
 * value that `onStart` gives. Only a mouse starts a scrub, so touch scrolling
 * is not affected.
 *
 * @packageDocumentation
 */

import type { PointerEvent as ReactPointerEvent, ReactNode } from "react"
import { useCallback, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"

/** The movement before a scrub starts, in px. */
const DEAD_ZONE_PX = 4

/** A scrub with no movement for this time ends itself, in ms. */
const IDLE_RELEASE_MS = 2200

/** The stand-in cursor moves along the axis in a band of this half-size, in px. */
const GHOST_RUN_PX = 44

/** The axis of a scrub. */
type ScrubAxis = "x" | "y"

/** The options of {@link usePointerLockScrub}. */
interface PointerLockScrubOptions<Context> {
    /** Give the start value of a gesture, or `null` to refuse it. */
    onStart : () => Context | null
    /** Map the movement (px, right and up are positive) to the value. */
    onScrub : ( delta: number, context: Context ) => void
}

/** The handlers and the state of a scrub. */
interface PointerLockScrubApi {
    /** Put on the element's `onPointerDown`. */
    onPointerDown   : ( event: ReactPointerEvent<HTMLElement> ) => void
    /** Put on the element's `onPointerMove`. */
    onPointerMove   : ( event: ReactPointerEvent<HTMLElement> ) => void
    /** Put on the element's `onPointerUp`. */
    onPointerUp     : ( event: ReactPointerEvent<HTMLElement> ) => void
    /** Put on the element's `onPointerCancel`. */
    onPointerCancel : () => void
    /** True while a scrub is active. */
    scrubbing       : boolean
    /** The stand-in cursor while the pointer is locked, or `null`. */
    ghost           : ReactNode
}

/** The state of one gesture. */
interface DragState<Context> {
    /** The start position. */
    startX  : number
    /** The start position. */
    startY  : number
    /** The axis of the scrub. */
    axis    : ScrubAxis
    /** The movement so far, in px. */
    accum   : number
    /** True after the dead zone. */
    active  : boolean
    /** The start value. */
    context : Context
}

/**
 * Wire the pointer-lock scrub gesture.
 *
 * @param options - the start and scrub callbacks
 * @returns the handlers, the state and the stand-in cursor
 */
const usePointerLockScrub = <Context,>(
    options: PointerLockScrubOptions<Context>,
): PointerLockScrubApi => {
    const { onStart, onScrub } = options
    const drag = useRef<DragState<Context> | null>( null )
    const idleTimer = useRef<number | undefined>( undefined )
    const [ scrubbing, setScrubbing ] = useState( false )
    const [ ghost, setGhost ] = useState<
        { x: number; y: number; axis: ScrubAxis } | null
    >( null )

    /** End the gesture and release the pointer. */
    const endScrub = useCallback( (): void => {
        window.clearTimeout( idleTimer.current )
        if ( document.pointerLockElement !== null ) document.exitPointerLock()
        document.body.style.userSelect = ""
        drag.current = null
        setScrubbing( false )
        setGhost( null )
    }, [] )

    useEffect( () => {
        if ( !scrubbing ) return
        /** End the scrub when the lock is lost (Escape or a focus change). */
        const handleLockChange = (): void => {
            if (
                drag.current?.active === true
                && document.pointerLockElement === null
            ) {
                endScrub()
            }
        }
        /** End the scrub when the tab hides. */
        const handleVisibility = (): void => {
            if ( document.hidden ) endScrub()
        }
        document.addEventListener( "pointerlockchange", handleLockChange )
        document.addEventListener( "visibilitychange", handleVisibility )
        window.addEventListener( "blur", endScrub )
        window.addEventListener( "pointerup", endScrub )
        window.addEventListener( "pointercancel", endScrub )
        return () => {
            document.removeEventListener(
                "pointerlockchange",
                handleLockChange,
            )
            document.removeEventListener( "visibilitychange", handleVisibility )
            window.removeEventListener( "blur", endScrub )
            window.removeEventListener( "pointerup", endScrub )
            window.removeEventListener( "pointercancel", endScrub )
        }
    }, [ scrubbing, endScrub ] )

    useEffect( () => () => {
        window.clearTimeout( idleTimer.current )
        document.body.style.userSelect = ""
    }, [] )

    return {
        onPointerDown: ( event ) => {
            if ( event.button !== 0 || event.pointerType !== "mouse" ) return
            const context = onStart()
            if ( context === null ) return
            drag.current = {
                startX : event.clientX,
                startY : event.clientY,
                axis   : "x",
                accum  : 0,
                active : false,
                context,
            }
        },
        onPointerMove: ( event ) => {
            const state = drag.current
            if ( state === null ) return
            const locked = document.pointerLockElement === event.currentTarget
            if ( !state.active ) {
                const dx = event.clientX - state.startX
                const dy = event.clientY - state.startY
                if ( Math.hypot( dx, dy ) < DEAD_ZONE_PX ) return
                state.axis = Math.abs( dx ) >= Math.abs( dy ) ? "x" : "y"
                state.accum = state.axis === "x" ? dx : -dy
                state.active = true
                setScrubbing( true )
                document.body.style.userSelect = "none"
                event.currentTarget.requestPointerLock()
                    .catch( ( error: unknown ) => {
                        // No pointer lock: capture the pointer instead.
                        console.warn(
                            "Diatia: pointer lock failed; using capture.",
                            error,
                        )
                        if ( drag.current !== null ) {
                            event.currentTarget.setPointerCapture(
                                event.pointerId,
                            )
                        }
                    } )
            } else if ( locked ) {
                state.accum += state.axis === "x"
                    ? event.movementX
                    : -event.movementY
            } else {
                state.accum = state.axis === "x"
                    ? event.clientX - state.startX
                    : state.startY - event.clientY
            }
            if ( event.movementX !== 0 || event.movementY !== 0 ) {
                window.clearTimeout( idleTimer.current )
                idleTimer.current = window.setTimeout(
                    endScrub,
                    IDLE_RELEASE_MS,
                )
            }
            onScrub( state.accum, state.context )
            const band = 2 * GHOST_RUN_PX
            const run =
                ( ( ( state.accum + GHOST_RUN_PX ) % band ) + band ) % band
                - GHOST_RUN_PX
            setGhost(
                state.axis === "x"
                    ? { x: state.startX + run, y: state.startY, axis: "x" }
                    : { x: state.startX, y: state.startY - run, axis: "y" },
            )
        },
        onPointerUp: ( event ) => {
            if (
                drag.current?.active === true
                && event.currentTarget.hasPointerCapture( event.pointerId )
            ) {
                event.currentTarget.releasePointerCapture( event.pointerId )
            }
            endScrub()
        },
        onPointerCancel : endScrub,
        scrubbing,
        ghost           : ghost === null
            ? null
            : createPortal(
                <span
                    className="scrub-cursor"
                    style={ { left: ghost.x, top: ghost.y } }
                >
                    <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="square"
                        aria-hidden="true"
                    >
                        { ghost.axis === "y"
                            ? (
                                <>
                                    <path d="M12 4V20" />
                                    <path d="M8 8L12 4L16 8" />
                                    <path d="M8 16L12 20L16 16" />
                                </>
                            )
                            : (
                                <>
                                    <path d="M4 12H20" />
                                    <path d="M8 8L4 12L8 16" />
                                    <path d="M16 8L20 12L16 16" />
                                </>
                            ) }
                    </svg>
                </span>,
                document.body,
            ),
    }
}

export { usePointerLockScrub }
export type { PointerLockScrubApi }
