/**
 * The horizontal filter bar below the header: the diet style dropdown, a
 * tab per filter group (with icons), and the items of the selected tab.
 *
 * - Favourites (the first tab, a star): the items that the user added with
 *   a double click (or F) on an item.
 * - Food groups and animal sources have kinds: an expand button inside the
 *   chip shows a chip for each kind.
 * - Processing removes canned, processed or refined-sugar foods.
 * - Supplements are off by default; a chip adds one.
 * - Foods lists each food with its own checkbox and daily limit.
 *
 * @packageDocumentation
 */

import type { KeyboardEvent, ReactElement } from "react"
import { useState } from "react"

import {
    ALLERGENS,
    allowedFoods,
    ANIMAL_SOURCES,
    FOOD_GROUPS,
    FOOD_TRAITS,
    hasNoFilters,
    kindsOfAnimalSource,
    PLANT_FAMILIES,
} from "@diatia/diet"
import type { DietFilters } from "@diatia/shared"

import { useWorkbench } from "../../state/WorkbenchContext.ts"
import { DietStyleMenu } from "./DietStyleMenu.tsx"
import { FavouritePanel } from "./FavouritePanel.tsx"
import {
    AllergenItem,
    AnimalSourceItem,
    GroupItem,
    PlantFamilyItem,
    TraitItem,
} from "./filterItems.tsx"
import { FoodList } from "./FoodList.tsx"
import { SupplementPanel } from "./SupplementPanel.tsx"

/** The filter tabs. A tab with no label shows only its icon. */
const TABS = [
    { id: "favourites", label: "", name: "Favourites", icon: "★" },
    { id: "groups", label: "Food groups", name: "Food groups", icon: "🧺" },
    {
        id    : "plants",
        label : "Plant families",
        name  : "Plant families",
        icon  : "🌿",
    },
    {
        id    : "animals",
        label : "Animal sources",
        name  : "Animal sources",
        icon  : "🐄",
    },
    { id: "allergens", label: "Allergens", name: "Allergens", icon: "⚠️" },
    { id: "processing", label: "Processing", name: "Processing", icon: "🏭" },
    {
        id    : "supplements",
        label : "Supplements",
        name  : "Supplements",
        icon  : "💊",
    },
    { id: "foods", label: "Foods", name: "Foods", icon: "🔎" },
] as const

/** The ID of a filter tab. */
type TabId = ( typeof TABS )[ number ][ "id" ]

/**
 * Count the changed entries of each tab: removed entries, or added
 * supplements. The Favourites tab has no count.
 *
 * @param filters - the filters
 * @returns the count per tab
 */
const changeCounts = ( filters: DietFilters ): Record<TabId, number> => {
    const animalKinds = filters.excludedKinds.filter( ( id ) =>
        Object.values( ANIMAL_SOURCES ).some( ( source ) =>
            kindsOfAnimalSource( source.id ).some( ( entry ) =>
                entry.id === id
            )
        )
    )
    return {
        favourites  : 0,
        groups      : filters.excludedGroups.length + filters.excludedKinds.length,
        plants      : filters.excludedPlantFamilies.length,
        animals     : filters.excludedAnimalSources.length + animalKinds.length,
        allergens   : filters.excludedAllergens.length,
        processing  : filters.excludedTraits.length,
        supplements : filters.supplements.length,
        foods       : filters.excludedFoods.length,
    }
}

/**
 * Show the items of one filter tab.
 *
 * @param props - the props, with the tab to show
 * @returns the panel content
 */
const TabItems = ( { tab }: { tab: TabId } ): ReactElement => {
    const { foods } = useWorkbench()
    switch ( tab ) {
        case "favourites":
            return <FavouritePanel />
        case "foods":
            return <FoodList />
        case "supplements":
            return <SupplementPanel />
        case "groups":
            return (
                <fieldset className="chip-list">
                    <legend className="visually-hidden">Food groups</legend>
                    { Object.values( FOOD_GROUPS )
                        .filter( ( group ) => group.id !== "supplements" )
                        .map( ( group ) => (
                            <GroupItem key={ group.id } groupId={ group.id } />
                        ) ) }
                </fieldset>
            )
        case "plants":
            return (
                <fieldset className="chip-list">
                    <legend className="visually-hidden">Plant families</legend>
                    { Object.values( PLANT_FAMILIES )
                        .filter( ( family ) =>
                            foods.some( ( food ) =>
                                food.plantFamilies.includes( family.id )
                            )
                        )
                        .map( ( family ) => (
                            <PlantFamilyItem
                                key={ family.id }
                                familyId={ family.id }
                            />
                        ) ) }
                </fieldset>
            )
        case "animals":
            return (
                <fieldset className="chip-list">
                    <legend className="visually-hidden">Animal sources</legend>
                    { Object.values( ANIMAL_SOURCES ).map( ( source ) => (
                        <AnimalSourceItem
                            key={ source.id }
                            sourceId={ source.id }
                        />
                    ) ) }
                </fieldset>
            )
        case "allergens":
            return (
                <fieldset className="chip-list">
                    <legend className="visually-hidden">Allergens</legend>
                    { Object.values( ALLERGENS ).map( ( allergen ) => (
                        <AllergenItem
                            key={ allergen.id }
                            allergenId={ allergen.id }
                        />
                    ) ) }
                </fieldset>
            )
        case "processing":
            return (
                <fieldset className="chip-list">
                    <legend className="visually-hidden">Processing</legend>
                    { Object.values( FOOD_TRAITS ).map( ( trait ) => (
                        <TraitItem key={ trait.id } traitId={ trait.id } />
                    ) ) }
                </fieldset>
            )
    }
}

/**
 * Show the filter bar.
 *
 * @returns the search landmark element
 */
const FilterBar = (): ReactElement => {
    const { state, dispatch, foods } = useWorkbench()
    const [ active, setActive ] = useState<TabId>( () =>
        state.favourites.length > 0 ? "favourites" : "groups"
    )
    const { filters } = state.draft
    const counts = changeCounts( filters )
    const allowedCount = allowedFoods( foods, filters ).length

    /** Select a tab and focus it. */
    const selectTab = ( id: TabId ): void => {
        setActive( id )
        document.getElementById( `filter-tab-${id}` )?.focus()
    }

    /** Arrow keys, Home and End move the selection (selection follows focus). */
    const handleTabKeys = ( event: KeyboardEvent<HTMLDivElement> ): void => {
        const index = TABS.findIndex( ( tab ) => tab.id === active )
        let next = -1
        if ( event.key === "ArrowRight" ) next = ( index + 1 ) % TABS.length
        else if ( event.key === "ArrowLeft" ) {
            next = ( index - 1 + TABS.length ) % TABS.length
        } else if ( event.key === "Home" ) next = 0
        else if ( event.key === "End" ) next = TABS.length - 1
        if ( next < 0 ) return
        event.preventDefault()
        selectTab( TABS[ next ].id )
    }

    return (
        <search className="filter-bar" aria-label="Food filters">
            <div className="filter-bar-inner">
                <div className="filter-head">
                    <DietStyleMenu />
                    <div
                        role="tablist"
                        aria-label="Food filters"
                        className="tablist"
                        onKeyDown={ handleTabKeys }
                    >
                        { TABS.map( ( tab ) => (
                            <button
                                key={ tab.id }
                                id={ `filter-tab-${tab.id}` }
                                type="button"
                                role="tab"
                                aria-selected={ active === tab.id }
                                aria-controls="filter-panel"
                                aria-label={ tab.label === ""
                                    ? tab.name
                                    : undefined }
                                title={ tab.label === ""
                                    ? tab.name
                                    : undefined }
                                tabIndex={ active === tab.id ? 0 : -1 }
                                className={ tab.label === ""
                                    ? "tab tab-icon"
                                    : "tab" }
                                onClick={ () => {
                                    setActive( tab.id )
                                } }
                            >
                                <span aria-hidden="true">{ tab.icon }</span>
                                { tab.label !== "" && (
                                    <span>{ tab.label }</span>
                                ) }
                                { counts[ tab.id ] > 0 && (
                                    <span
                                        className="tab-badge"
                                        data-kind={ tab.id === "supplements"
                                            ? "added"
                                            : "removed" }
                                    >
                                        { counts[ tab.id ] }
                                        <span className="visually-hidden">
                                            { tab.id === "supplements"
                                                ? " added"
                                                : " removed" }
                                        </span>
                                    </span>
                                ) }
                            </button>
                        ) ) }
                    </div>
                    <div className="filter-summary">
                        <p className="hint" aria-live="polite">
                            { allowedCount } of { foods.length } foods allowed
                        </p>
                        <button
                            type="button"
                            className="button button-small"
                            onClick={ () => {
                                dispatch( { type: "clear-filters" } )
                            } }
                            disabled={ hasNoFilters( filters ) }
                        >
                            Allow all
                        </button>
                    </div>
                </div>
                <div
                    role="tabpanel"
                    id="filter-panel"
                    aria-labelledby={ `filter-tab-${active}` }
                    className="filter-panel"
                >
                    <div key={ active } className="filter-panel-content">
                        <TabItems tab={ active } />
                    </div>
                </div>
            </div>
        </search>
    )
}

export { FilterBar }
