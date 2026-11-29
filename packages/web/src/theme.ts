/**
 * The light and dark colour scheme toggle.
 *
 * The page follows the system scheme by default. The toggle stores an
 * override ("light" or "dark") only when it differs from the system
 * scheme; toggling back to the system scheme removes the override. The
 * override goes into `<meta name="color-scheme">`, and the stylesheet maps
 * that element to the CSS `color-scheme` property, so all `light-dark()`
 * colours follow it. The blocking script public/color-scheme.js (loaded in
 * the `<head>` of index.html) applies the stored override before the first
 * paint.
 *
 * @packageDocumentation
 */

import { useCallback, useEffect, useState } from "react"

/** A colour scheme. */
type ColorScheme = "light" | "dark"

/**
 * The `localStorage` key of the override. Keep in step with
 * public/color-scheme.js.
 */
const COLOR_SCHEME_KEY = "diatia.color-scheme"

/** The meta element content that follows the system scheme. */
const FOLLOW_SYSTEM = "light dark"

/** The media query of the dark system scheme. */
const DARK_QUERY = "(prefers-color-scheme: dark)"

/**
 * Tell if a value is a colour scheme.
 *
 * @param value - the value
 * @returns true for "light" and "dark"
 */
const isColorScheme = ( value: unknown ): value is ColorScheme =>
    value === "light" || value === "dark"

/**
 * Read the stored override.
 *
 * @returns the override, or `null` to follow the system scheme
 */
const readOverride = (): ColorScheme | null => {
    try {
        const value = window.localStorage.getItem( COLOR_SCHEME_KEY )
        return isColorScheme( value ) ? value : null
    } catch ( error: unknown ) {
        console.warn( "Diatia: cannot read the colour scheme.", error )
        return null
    }
}

/**
 * Store or remove the override.
 *
 * @param override - the override, or `null` to follow the system scheme
 */
const writeOverride = ( override: ColorScheme | null ): void => {
    try {
        if ( override === null ) {
            window.localStorage.removeItem( COLOR_SCHEME_KEY )
        } else {
            window.localStorage.setItem( COLOR_SCHEME_KEY, override )
        }
    } catch ( error: unknown ) {
        console.warn( "Diatia: cannot store the colour scheme.", error )
    }
}

/**
 * Put the override into the color-scheme meta element.
 *
 * @param override - the override, or `null` to follow the system scheme
 */
const applyOverride = ( override: ColorScheme | null ): void => {
    const meta = document.querySelector<HTMLMetaElement>(
        "meta[name=\"color-scheme\"]",
    )
    if ( meta !== null ) meta.content = override ?? FOLLOW_SYSTEM
}

/**
 * Read the system colour scheme.
 *
 * @returns the system scheme
 */
const systemScheme = (): ColorScheme =>
    window.matchMedia( DARK_QUERY ).matches ? "dark" : "light"

/** The value of {@link useColorScheme}. */
interface ColorSchemeControl {
    /** The scheme on the screen now. */
    scheme   : ColorScheme
    /** True when the user overrides the system scheme. */
    override : boolean
    /** Switch to the opposite of the scheme on the screen. */
    toggle   : () => void
    /** Remove the override and follow the system scheme. */
    reset    : () => void
}

/**
 * Control the colour scheme of the page.
 *
 * @returns the scheme on the screen and the toggle
 */
const useColorScheme = (): ColorSchemeControl => {
    const [ override, setOverride ] = useState<ColorScheme | null>(
        readOverride,
    )
    const [ system, setSystem ] = useState<ColorScheme>( systemScheme )

    useEffect( () => {
        const query = window.matchMedia( DARK_QUERY )
        /** Follow changes of the system scheme. */
        const handleChange = (): void => {
            setSystem( systemScheme() )
        }
        /** Follow changes of the override in another tab. */
        const handleStorage = ( event: StorageEvent ): void => {
            if ( event.key !== COLOR_SCHEME_KEY && event.key !== null ) return
            setOverride( readOverride() )
        }
        query.addEventListener( "change", handleChange )
        window.addEventListener( "storage", handleStorage )
        return () => {
            query.removeEventListener( "change", handleChange )
            window.removeEventListener( "storage", handleStorage )
        }
    }, [] )

    useEffect( () => {
        applyOverride( override )
    }, [ override ] )

    const scheme = override ?? system

    const toggle = useCallback( (): void => {
        const target: ColorScheme = scheme === "dark" ? "light" : "dark"
        // Back to the system scheme: remove the override, do not pin it.
        const next = target === systemScheme() ? null : target
        writeOverride( next )
        setOverride( next )
    }, [ scheme ] )

    const reset = useCallback( (): void => {
        writeOverride( null )
        setOverride( null )
    }, [] )

    return { scheme, override: override !== null, toggle, reset }
}

export { COLOR_SCHEME_KEY, useColorScheme }
export type { ColorScheme, ColorSchemeControl }
