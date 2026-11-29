/**
 * A filter chip: a checkbox styled as a pill with an icon.
 *
 * For an exclusion filter (the default), checked means "allowed" and an
 * unchecked chip is struck through. For an opt-in filter (supplements),
 * checked means "added" and an unchecked chip looks neutral.
 *
 * A chip with a favourite key has the favourite gesture: a single click
 * toggles after the double-click window, and a double click (or F) changes
 * the chip into the "confirm favourite" control. A favourite shows a star.
 * A chip of a food (`foodId`) shows the nutrient card on hover.
 *
 * @packageDocumentation
 */

import type { CSSProperties, ReactElement } from "react"

import { useFavouriteGesture } from "../../hooks/useFavouriteGesture.ts"
import type { FavouriteKey } from "../../state/favourites.ts"
import { FavouriteConfirm } from "./FavouriteConfirm.tsx"

/** The meaning of the chip's checked state. */
type ChipVariant = "exclude" | "include"

/** The props of {@link FilterChip}. */
interface FilterChipProps {
    /** The emoji icon. */
    icon          : string
    /** The label. */
    label         : string
    /** True when the item is allowed (or added, for an opt-in chip). */
    allowed       : boolean
    /** Toggle the item. */
    onToggle      : () => void
    /** The number of foods, shown after the label. */
    count?        : number
    /** A note for the tooltip, for example a description. */
    title?        : string
    /** True when another filter removes the item anyway. */
    blocked?      : boolean
    /** The form name of the checkbox. */
    name          : string
    /** The meaning of the checked state. */
    variant?      : ChipVariant
    /** The position in a group, for the stagger of an entrance animation. */
    index?        : number
    /** The favourite key of the item, for the favourite gesture. */
    favouriteKey? : FavouriteKey
    /** The food of a food chip, for the nutrient card. */
    foodId?       : string
}

/**
 * Show one filter chip.
 *
 * @param props - the chip props
 * @returns the chip element, or its favourite confirm control
 */
const FilterChip = ( props: FilterChipProps ): ReactElement => {
    const {
        icon,
        label,
        allowed,
        onToggle,
        count,
        title,
        blocked = false,
        name,
        variant = "exclude",
        index,
        favouriteKey,
        foodId,
    } = props
    const {
        favourite,
        confirming,
        returnFocus,
        onClick,
        onChange,
        onKeyDown,
        confirm,
        cancel,
    } = useFavouriteGesture( favouriteKey, onToggle )
    const style = index === undefined
        ? undefined
        : ( { "--i": index } as CSSProperties )

    if ( confirming ) {
        return (
            <span className="chip chip-confirm" style={ style }>
                <FavouriteConfirm
                    label={ label }
                    favourite={ favourite }
                    onConfirm={ confirm }
                    onCancel={ cancel }
                />
            </span>
        )
    }
    return (
        <label
            className="chip"
            data-allowed={ allowed }
            data-blocked={ blocked }
            data-variant={ variant }
            data-favourite={ favourite }
            data-food={ foodId }
            title={ title }
            style={ style }
            onClick={ onClick }
            onKeyDown={ onKeyDown }
        >
            <input
                type="checkbox"
                name={ name }
                checked={ allowed }
                onChange={ onChange }
                autoFocus={ returnFocus }
            />
            <span className="chip-icon" aria-hidden="true">{ icon }</span>
            <span className="chip-label">{ label }</span>
            { count !== undefined && (
                <span className="chip-count">{ count }</span>
            ) }
            { favourite && (
                <span className="chip-star">
                    <span aria-hidden="true">★</span>
                    <span className="visually-hidden">, favourite</span>
                </span>
            ) }
        </label>
    )
}

export { FilterChip }
export type { ChipVariant }
