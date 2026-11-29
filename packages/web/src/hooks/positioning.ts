/**
 * Fallback placement of popovers for browsers without CSS anchor
 * positioning.
 *
 * @packageDocumentation
 */

/** The gap between the trigger and the panel, in px. */
const PANEL_GAP_PX = 4

/** The smallest distance between the panel and the viewport edge, in px. */
const VIEWPORT_MARGIN_PX = 8

/**
 * Tell if the browser supports CSS anchor positioning.
 *
 * @returns true when `position-area` is supported
 */
const supportsAnchorPositioning = (): boolean =>
    typeof CSS !== "undefined" && CSS.supports( "position-area", "block-end" )

/**
 * Place a panel below its trigger (or above, when there is no room below),
 * clamped to the viewport.
 *
 * @param trigger - the trigger element
 * @param panel - the panel element
 */
const placeBelow = ( trigger: HTMLElement, panel: HTMLElement ): void => {
    const rect = trigger.getBoundingClientRect()
    const width = panel.offsetWidth
    const height = panel.offsetHeight
    const maxLeft = window.innerWidth - width - VIEWPORT_MARGIN_PX
    const left = Math.max( VIEWPORT_MARGIN_PX, Math.min( rect.left, maxLeft ) )
    let top = rect.bottom + PANEL_GAP_PX
    const above = rect.top - height - PANEL_GAP_PX
    if (
        top + height > window.innerHeight - VIEWPORT_MARGIN_PX
        && above >= VIEWPORT_MARGIN_PX
    ) {
        top = above
    }
    panel.style.left = `${left}px`
    panel.style.top = `${Math.max( VIEWPORT_MARGIN_PX, top )}px`
}

/**
 * Make a CSS anchor name from a React ID.
 *
 * @param prefix - a short prefix, for example "tip"
 * @param id - the React ID (it can hold characters that CSS does not allow)
 * @returns a dashed ident, for example "--tip-r1"
 */
const anchorName = ( prefix: string, id: string ): string =>
    `--${prefix}-${id.replace( /[^a-zA-Z0-9_-]/g, "" )}`

export { anchorName, placeBelow, supportsAnchorPositioning }
