/**
 * A filter chip with kinds: a parent chip (for example "Meat") with a small
 * expand button inside its right side. The button shows a chip for each
 * kind (beef, pork, lamb, …), attached to the parent and to each other in
 * one strip. The kind chips slide in one after the other (the stagger
 * comes from their `--i` index) and the strip fades out when it closes.
 *
 * The parent checkbox has three states: checked (all allowed), mixed (some
 * kinds removed) and unchecked (the whole parent removed). When the parent
 * is removed, the kind chips show as removed and cannot change.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"
import { useId, useState } from "react"

import type { FoodKindId } from "@diatia/shared"

import { useFavouriteGesture } from "../../hooks/useFavouriteGesture.ts"
import type { FavouriteKey } from "../../state/favourites.ts"
import { favouriteKey } from "../../state/favourites.ts"
import { FavouriteConfirm } from "./FavouriteConfirm.tsx"
import { FilterChip } from "./FilterChip.tsx"

/** One kind chip of a family. */
interface KindChip {
    /** The kind ID. */
    id      : FoodKindId
    /** The emoji icon. */
    icon    : string
    /** The label. */
    label   : string
    /** The number of foods of the kind. */
    count   : number
    /** A note for the tooltip. */
    title   : string
    /** True when the kind is allowed. */
    allowed : boolean
}

/** The props of {@link ChipFamily}. */
interface ChipFamilyProps {
    /** The emoji icon of the parent. */
    icon         : string
    /** The label of the parent. */
    label        : string
    /** The number of foods of the parent. */
    count        : number
    /** The number of foods of the parent that no excluded kind removes. */
    kept         : number
    /** A note for the tooltip of the parent. */
    title        : string
    /** True when the parent is not removed as a whole. */
    allowed      : boolean
    /** The form name of the checkboxes. */
    name         : string
    /** The kind chips. */
    kinds        : readonly KindChip[]
    /** Toggle the parent. */
    onToggle     : () => void
    /** Toggle one kind. */
    onToggleKind : ( id: FoodKindId ) => void
    /** The favourite key of the parent. */
    favouriteKey : FavouriteKey
}

/**
 * Show a parent chip and, when open, its kind chips.
 *
 * @param props - the family props
 * @returns the chip family element
 */
const ChipFamily = ( props: ChipFamilyProps ): ReactElement => {
    const {
        icon,
        label,
        count,
        kept,
        title,
        allowed,
        name,
        kinds,
        onToggle,
        onToggleKind,
    } = props
    const [ open, setOpen ] = useState( false )
    const kidsId = useId()
    const partial = allowed && kinds.some( ( entry ) => !entry.allowed )
    const {
        favourite,
        confirming,
        returnFocus,
        onClick,
        onChange,
        onKeyDown,
        confirm,
        cancel,
    } = useFavouriteGesture( props.favouriteKey, onToggle )

    return (
        <span className="chip-family" data-open={ open }>
            { confirming
                ? (
                    <span className="chip chip-confirm">
                        <FavouriteConfirm
                            label={ label }
                            favourite={ favourite }
                            onConfirm={ confirm }
                            onCancel={ cancel }
                        />
                    </span>
                )
                : (
                    <span
                        className="chip chip-parent"
                        data-allowed={ allowed }
                        data-partial={ partial }
                        data-favourite={ favourite }
                        title={ title }
                    >
                        <label
                            className="chip-main"
                            onClick={ onClick }
                            onKeyDown={ onKeyDown }
                        >
                            <input
                                ref={ ( node ) => {
                                    // The mixed state has no attribute: set it on the node.
                                    if ( node !== null ) {
                                        node.indeterminate = partial
                                    }
                                } }
                                type="checkbox"
                                name={ name }
                                checked={ allowed && !partial }
                                onChange={ onChange }
                                autoFocus={ returnFocus }
                            />
                            <span className="chip-icon" aria-hidden="true">
                                { icon }
                            </span>
                            <span className="chip-label">{ label }</span>
                            <span className="chip-count">
                                { partial ? `${kept}/${count}` : count }
                            </span>
                            { favourite && (
                                <span className="chip-star">
                                    <span aria-hidden="true">★</span>
                                    <span className="visually-hidden">
                                        , favourite
                                    </span>
                                </span>
                            ) }
                        </label>
                        <button
                            type="button"
                            className="chip-expand"
                            aria-expanded={ open }
                            aria-controls={ kidsId }
                            aria-label={ `${
                                open ? "Hide" : "Show"
                            } the kinds of ${label}` }
                            title={ `${open ? "Hide" : "Show"} the kinds` }
                            onClick={ () => {
                                setOpen( !open )
                            } }
                        >
                            <span className="chevron" aria-hidden="true" />
                        </button>
                    </span>
                ) }
            <span
                id={ kidsId }
                className="chip-kids"
                role="group"
                aria-label={ `Kinds of ${label}` }
                hidden={ !open }
            >
                { kinds.map( ( entry, index ) => (
                    <FilterChip
                        key={ entry.id }
                        index={ index }
                        name={ `${name}-kind` }
                        icon={ entry.icon }
                        label={ entry.label }
                        title={ entry.title }
                        count={ entry.count }
                        allowed={ allowed && entry.allowed }
                        blocked={ !allowed }
                        favouriteKey={ favouriteKey( "food-kind", entry.id ) }
                        onToggle={ () => {
                            if ( allowed ) onToggleKind( entry.id )
                        } }
                    />
                ) ) }
            </span>
        </span>
    )
}

export { ChipFamily }
export type { KindChip }
