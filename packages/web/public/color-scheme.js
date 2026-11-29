/**
 * Apply the stored colour scheme before the first paint.
 *
 * This is a classic (blocking) script in the `<head>` of index.html, so it
 * runs before the page renders. It is a file and not an inline script, so
 * the Content-Security-Policy in `_headers` can allow only `'self'`
 * scripts. Keep the storage key in step with src/theme.ts.
 */
try {
    const scheme = localStorage.getItem( "diatia.color-scheme" )
    const meta = document.querySelector( "meta[name=\"color-scheme\"]" )
    if ( meta !== null && ( scheme === "light" || scheme === "dark" ) ) {
        meta.setAttribute( "content", scheme )
    }
} catch {
    // Storage can be blocked: follow the system scheme.
}
