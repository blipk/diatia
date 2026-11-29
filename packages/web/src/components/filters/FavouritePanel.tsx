/**
 * The panel of the Favourites tab: the favourite filter items, in the order
 * that the user added them. Each item works as in its own tab, and a double
 * click removes it from the favourites.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"

import type { FavouriteKey } from "../../state/favourites.ts"
import { parseFavouriteKey } from "../../state/favourites.ts"
import { useWorkbench } from "../../state/WorkbenchContext.ts"
import {
    AllergenItem,
    AnimalSourceItem,
    FoodChipItem,
    GroupItem,
    KindItem,
    PlantFamilyItem,
    SupplementItem,
    TraitItem,
} from "./filterItems.tsx"

/**
 * Show the filter item of one favourite.
 *
 * @param props - the props, with the favourite key
 * @returns the item, or `null` for a key that is not valid
 */
const FavouriteItem = (
    { itemKey }: { itemKey: FavouriteKey },
): ReactElement | null => {
    const parsed = parseFavouriteKey( itemKey )
    if ( parsed === null ) return null
    switch ( parsed.kind ) {
        case "group":
            return <GroupItem groupId={ parsed.id } />
        case "food-kind":
            return <KindItem kindId={ parsed.id } />
        case "plant-family":
            return <PlantFamilyItem familyId={ parsed.id } />
        case "animal-source":
            return <AnimalSourceItem sourceId={ parsed.id } />
        case "allergen":
            return <AllergenItem allergenId={ parsed.id } />
        case "trait":
            return <TraitItem traitId={ parsed.id } />
        case "supplement":
            return <SupplementItem foodId={ parsed.id } />
        case "food":
            return <FoodChipItem foodId={ parsed.id } />
    }
}

/**
 * Show the favourites, or how to add one.
 *
 * @returns the panel content
 */
const FavouritePanel = (): ReactElement => {
    const { state } = useWorkbench()
    if ( state.favourites.length === 0 ) {
        return (
            <p className="hint favourite-empty">
                <span aria-hidden="true">★</span>{" "}
                Double-click a chip or a food, or press F on it, to add it here.
            </p>
        )
    }
    return (
        <fieldset className="chip-list">
            <legend className="visually-hidden">Favourites</legend>
            { state.favourites.map( ( key ) => (
                <FavouriteItem key={ key } itemKey={ key } />
            ) ) }
        </fieldset>
    )
}

export { FavouritePanel }
