/**
 * The number field of the app, after the cosmic-weather `NumberField`. Three
 * ways set its value:
 *
 * - **type** it (an empty field gives `null`);
 * - **scroll** the mouse wheel over it to nudge it by one step (ten steps
 *   with Shift);
 * - **press and drag** it to scrub, with the pointer-lock gesture of
 *   {@link usePointerLockScrub}.
 *
 * The wheel listener is not passive, so a nudge does not also scroll the
 * page. While the page scrolls, a wheel event over a field keeps scrolling
 * the page, so a field that passes under the pointer does not change. Every
 * nudged value is snapped to the step and clamped to the range.
 *
 * The field shows the state value, except while it has focus: then it keeps
 * the text that the user types (a partial value such as "1." stays).
 *
 * @packageDocumentation
 */

import type { ChangeEvent, ReactElement } from "react"
import { useEffect, useRef, useState } from "react"

import { formatInputValue } from "../../format.ts"
import { usePointerLockScrub } from "../../hooks/usePointerLockScrub.tsx"
import { snapToStep } from "../../numbers.ts"

/** Pixels of drag for one step. */
const SCRUB_PX_PER_STEP = 6

/** The multiple of the step for a wheel nudge with Shift. */
const SHIFT_MULTIPLIER = 10

/** After a page scroll, wheel events scroll the page for this time, in ms. */
const SCROLL_LATCH_MS = 400

/** The time of the last page scroll. */
let lastPageScroll = Number.NEGATIVE_INFINITY

/** True after the page scroll listener is in place. */
let scrollLatchInstalled = false

/** Record each page scroll, once for all fields. */
const installScrollLatch = (): void => {
    if ( scrollLatchInstalled ) return
    scrollLatchInstalled = true
    window.addEventListener(
        "scroll",
        () => {
            lastPageScroll = performance.now()
        },
        { passive: true, capture: true },
    )
}

/** The props of {@link NumberField}. */
interface NumberFieldProps {
    /** The value, or `null` for an empty field. */
    value        : number | null
    /** Set the value (`null` for an empty field). */
    onChange     : ( value: number | null ) => void
    /** The wheel and drag step. */
    step         : number
    /** The accessible name. */
    ariaLabel    : string
    /** The smallest value. */
    min?         : number
    /** The largest value. */
    max?         : number
    /** The start value of a nudge in an empty field. */
    fallback?    : number
    /** The class of the input. */
    className?   : string
    /** The placeholder of an empty field. */
    placeholder? : string
    /** True when the field is off. */
    disabled?    : boolean
    /** True when the value is not valid. */
    invalid?     : boolean
    /** The ID of the element that describes the field. */
    describedBy? : string
    /** The form name. */
    name?        : string
    /** The most decimals that the field shows (two when not given). */
    decimals?    : number
}

/**
 * Show a number field that the user can type in, scroll and drag.
 *
 * @param props - the field props
 * @returns the input and the stand-in cursor of a drag
 */
const NumberField = ( props: NumberFieldProps ): ReactElement => {
    const {
        value,
        onChange,
        step,
        ariaLabel,
        min = 0,
        max = Number.POSITIVE_INFINITY,
        fallback = 0,
        className,
        placeholder = "—",
        disabled = false,
        invalid = false,
        describedBy,
        name,
        decimals,
    } = props
    const inputRef = useRef<HTMLInputElement | null>( null )
    const [ editing, setEditing ] = useState<string | null>( null )
    const shown = editing ?? formatInputValue( value, decimals )

    /** Clamp a value to the range and snap it to the step. */
    const clampSnap = ( raw: number ): number =>
        Math.max( min, Math.min( max, snapToStep( raw, min, step ) ) )

    /** Set a nudged value and show it, also while the field has focus. */
    const commit = ( next: number ): void => {
        onChange( next )
        if ( editing !== null ) setEditing( formatInputValue( next, decimals ) )
    }

    const scrub = usePointerLockScrub<number>( {
        onStart : () => ( disabled ? null : value ?? fallback ),
        onScrub : ( delta, base ) => {
            commit(
                clampSnap(
                    base + Math.round( delta / SCRUB_PX_PER_STEP ) * step,
                ),
            )
        },
    } )

    // The latest values for the native wheel listener.
    const latest = useRef( {
        value,
        fallback,
        disabled,
        commit,
        clampSnap,
        step,
    } )
    useEffect( () => {
        latest.current = { value, fallback, disabled, commit, clampSnap, step }
    } )

    useEffect( () => {
        installScrollLatch()
        const input = inputRef.current
        if ( input === null ) return
        /** Nudge the value by one step, unless the page is scrolling. */
        const handleWheel = ( event: WheelEvent ): void => {
            const current = latest.current
            if ( current.disabled || event.deltaY === 0 ) return
            if ( performance.now() - lastPageScroll < SCROLL_LATCH_MS ) return
            event.preventDefault()
            const size = current.step
                * ( event.shiftKey ? SHIFT_MULTIPLIER : 1 )
            const base = current.value ?? current.fallback
            current.commit(
                current.clampSnap( base + ( event.deltaY < 0 ? size : -size ) ),
            )
        }
        input.addEventListener( "wheel", handleWheel, { passive: false } )
        return () => {
            input.removeEventListener( "wheel", handleWheel )
        }
    }, [] )

    const handleChange = ( event: ChangeEvent<HTMLInputElement> ): void => {
        const input = event.currentTarget
        setEditing( input.value )
        if ( input.value.trim() === "" ) {
            onChange( null )
            return
        }
        const parsed = input.valueAsNumber
        if ( Number.isFinite( parsed ) && parsed >= min && parsed <= max ) {
            onChange( parsed )
        }
    }

    return (
        <>
            <input
                ref={ inputRef }
                className={ className }
                type="number"
                inputMode="decimal"
                min={ min }
                max={ Number.isFinite( max ) ? max : undefined }
                step="any"
                name={ name }
                aria-label={ ariaLabel }
                aria-invalid={ invalid }
                aria-describedby={ describedBy }
                placeholder={ placeholder }
                title="Type, scroll or drag"
                value={ shown }
                disabled={ disabled }
                data-scrubbing={ scrub.scrubbing }
                onFocus={ () => {
                    setEditing( shown )
                } }
                onChange={ handleChange }
                onBlur={ () => {
                    setEditing( null )
                } }
                onPointerDown={ scrub.onPointerDown }
                onPointerMove={ scrub.onPointerMove }
                onPointerUp={ scrub.onPointerUp }
                onPointerCancel={ scrub.onPointerCancel }
            />
            { scrub.ghost }
        </>
    )
}

export { NumberField }
export type { NumberFieldProps }
