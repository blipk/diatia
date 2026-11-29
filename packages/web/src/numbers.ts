/**
 * Number helpers of the number fields: snap a value to a step grid, and
 * choose a step that suits the size of a value.
 *
 * Ported from the cosmic-weather `stepGrid` module: snapping in binary
 * floating point can give values such as 0.35000000000000003, so the result
 * is rounded to the number of decimals that the grid can have. Snapping
 * twice gives the same value.
 *
 * @packageDocumentation
 */

/** The most decimals that a step grid can use. */
const MAX_STEP_DECIMALS = 10

/** A step is one tenth of the order of magnitude of the reference value. */
const STEP_MAGNITUDE_OFFSET = 1

/**
 * Find how many decimals a step grid can land on.
 *
 * @param step - the step
 * @returns the number of decimals of the step, from 0 to 10
 */
const stepDecimals = ( step: number ): number => {
    if ( !Number.isFinite( step ) || step === 0 ) return 0
    const text = Math.abs( step ).toExponential()
    const exponent = Number( text.slice( text.indexOf( "e" ) + 1 ) )
    const digits =
        ( text.slice( 0, text.indexOf( "e" ) ).split( "." )[ 1 ] ?? "" )
            .length
    return Math.max( 0, Math.min( MAX_STEP_DECIMALS, digits - exponent ) )
}

/**
 * Find the nearest point of the `min`-based grid of `step`, rounded to the
 * decimals that the grid can land on.
 *
 * @param value - the value
 * @param min - the start of the grid
 * @param step - the step of the grid
 * @returns the snapped value
 */
const snapToStep = ( value: number, min: number, step: number ): number => {
    if ( !Number.isFinite( value ) ) return value
    if ( !Number.isFinite( step ) || step <= 0 ) return value
    const base = Number.isFinite( min ) ? min : 0
    const places = Math.max( stepDecimals( step ), stepDecimals( base ) )
    return Number(
        ( base + Math.round( ( value - base ) / step ) * step ).toFixed(
            places,
        ),
    )
}

/**
 * Choose a wheel and drag step for a value: one tenth of its order of
 * magnitude, for example 100 for 2,600 and 0.1 for 2.4.
 *
 * @param reference - a typical value of the field
 * @param fallback - the step when there is no positive reference
 * @returns the step
 */
const niceStep = ( reference: number | null, fallback = 1 ): number => {
    if (
        reference === null || !Number.isFinite( reference ) || reference <= 0
    ) {
        return fallback
    }
    return 10
        ** ( Math.floor( Math.log10( reference ) ) - STEP_MAGNITUDE_OFFSET )
}

export { niceStep, snapToStep }
