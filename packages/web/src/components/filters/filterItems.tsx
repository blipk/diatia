/**
 * The filter items of the filter bar, one component for each kind of item:
 * food groups, food kinds, plant families, animal sources, allergens,
 * processing traits, supplements and foods. The tabs and the Favourites
 * tab show the same components, so an item works the same in both places.
 * Each item has the favourite gesture.
 *
 * @packageDocumentation
 */

import type { ReactElement } from "react"

import {
    ALLERGENS,
    ANIMAL_SOURCES,
    DATASET_LIST,
    exclusionLabel,
    exclusionReasons,
    FOOD_GROUPS,
    FOOD_KINDS,
    FOOD_TRAITS,
    kindsOfAnimalSource,
    kindsOfGroup,
    PLANT_FAMILIES,
} from "@diatia/diet"
import type {
    AllergenId,
    AnimalSourceId,
    DietFilters,
    Food,
    FoodGroupId,
    FoodKindDefinition,
    FoodKindId,
    FoodTraitId,
    PlantFamilyId,
} from "@diatia/shared"

import { favouriteKey } from "../../state/favourites.ts"
import { useWorkbench } from "../../state/WorkbenchContext.ts"
import type { KindChip } from "./ChipFamily.tsx"
import { ChipFamily } from "./ChipFamily.tsx"
import { FilterChip } from "./FilterChip.tsx"

/**
 * Make the kind chips of a parent chip.
 *
 * @param kinds - the kinds of the parent
 * @param foods - the foods of the data set
 * @param filters - the filters
 * @returns the kind chips that have at least one food
 */
const kindChips = (
    kinds: readonly FoodKindDefinition[],
    foods: readonly Food[],
    filters: DietFilters,
): KindChip[] =>
    kinds
        .map( ( entry ) => ( {
            id    : entry.id,
            icon  : entry.icon,
            label : entry.name,
            title : entry.description,
            count : foods.filter( ( food ) => food.kinds.includes( entry.id ) )
                .length,
            allowed: !filters.excludedKinds.includes( entry.id ),
        } ) )
        .filter( ( entry ) => entry.count > 0 )

/**
 * Count the foods of a chip that no excluded kind removes.
 *
 * @param members - the foods of the chip
 * @param filters - the filters
 * @returns the number of foods that the kinds keep
 */
const keptCount = ( members: readonly Food[], filters: DietFilters ): number =>
    members.filter( ( food ) =>
        !food.kinds.some( ( id ) => filters.excludedKinds.includes( id ) )
    ).length

/**
 * Show the chip of a food group (with its kinds when it has more than one).
 *
 * @param props - the props, with the group
 * @returns the chip
 */
const GroupItem = ( { groupId }: { groupId: FoodGroupId } ): ReactElement => {
    const { state, dispatch, foods } = useWorkbench()
    const { filters } = state.draft
    const group = FOOD_GROUPS[ groupId ]
    const members = foods.filter( ( food ) => food.group === groupId )
    const kinds = kindChips( kindsOfGroup( groupId ), foods, filters )
    const allowed = !filters.excludedGroups.includes( groupId )
    const key = favouriteKey( "group", groupId )
    const onToggle = (): void => {
        dispatch( { type: "toggle-group", groupId } )
    }
    if ( kinds.length > 1 ) {
        return (
            <ChipFamily
                name="food-group"
                icon={ group.icon }
                label={ group.name }
                title={ group.description }
                count={ members.length }
                kept={ keptCount( members, filters ) }
                allowed={ allowed }
                kinds={ kinds }
                favouriteKey={ key }
                onToggle={ onToggle }
                onToggleKind={ ( kindId ) => {
                    dispatch( { type: "toggle-kind", kindId } )
                } }
            />
        )
    }
    return (
        <FilterChip
            name="food-group"
            icon={ group.icon }
            label={ group.name }
            title={ group.description }
            count={ members.length }
            allowed={ allowed }
            favouriteKey={ key }
            onToggle={ onToggle }
        />
    )
}

/**
 * Show the chip of one food kind (for the Favourites tab).
 *
 * @param props - the props, with the kind
 * @returns the chip
 */
const KindItem = ( { kindId }: { kindId: FoodKindId } ): ReactElement => {
    const { state, dispatch, foods } = useWorkbench()
    const { filters } = state.draft
    const kind = FOOD_KINDS[ kindId ]
    const parentRemoved = filters.excludedGroups.includes( kind.group )
        || ( kind.animalSource !== null
            && filters.excludedAnimalSources.includes( kind.animalSource ) )
    return (
        <FilterChip
            name="food-kind"
            icon={ kind.icon }
            label={ kind.name }
            title={ kind.description }
            count={ foods.filter( ( food ) => food.kinds.includes( kindId ) )
                .length }
            allowed={ !parentRemoved
                && !filters.excludedKinds.includes( kindId ) }
            blocked={ parentRemoved }
            favouriteKey={ favouriteKey( "food-kind", kindId ) }
            onToggle={ () => {
                if ( !parentRemoved ) {
                    dispatch( { type: "toggle-kind", kindId } )
                }
            } }
        />
    )
}

/**
 * Show the chip of a plant family.
 *
 * @param props - the props, with the family
 * @returns the chip
 */
const PlantFamilyItem = (
    { familyId }: { familyId: PlantFamilyId },
): ReactElement => {
    const { state, dispatch, foods } = useWorkbench()
    const family = PLANT_FAMILIES[ familyId ]
    return (
        <FilterChip
            name="plant-family"
            icon={ family.icon }
            label={ family.name }
            title={ `${family.botanicalName}: ${family.description}` }
            count={ foods.filter( ( food ) =>
                food.plantFamilies.includes( familyId )
            ).length }
            allowed={ !state.draft.filters.excludedPlantFamilies.includes(
                familyId,
            ) }
            favouriteKey={ favouriteKey( "plant-family", familyId ) }
            onToggle={ () => {
                dispatch( { type: "toggle-plant-family", familyId } )
            } }
        />
    )
}

/**
 * Show the chip of an animal source (with its kinds when it has more than
 * one).
 *
 * @param props - the props, with the source
 * @returns the chip
 */
const AnimalSourceItem = (
    { sourceId }: { sourceId: AnimalSourceId },
): ReactElement => {
    const { state, dispatch, foods } = useWorkbench()
    const { filters } = state.draft
    const source = ANIMAL_SOURCES[ sourceId ]
    const members = foods.filter( ( food ) =>
        food.animalSources.includes( sourceId )
    )
    const kinds = kindChips( kindsOfAnimalSource( sourceId ), foods, filters )
    const allowed = !filters.excludedAnimalSources.includes( sourceId )
    const key = favouriteKey( "animal-source", sourceId )
    const onToggle = (): void => {
        dispatch( { type: "toggle-animal-source", sourceId } )
    }
    if ( kinds.length > 1 ) {
        return (
            <ChipFamily
                name="animal-source"
                icon={ source.icon }
                label={ source.name }
                title={ source.description }
                count={ members.length }
                kept={ keptCount( members, filters ) }
                allowed={ allowed }
                kinds={ kinds }
                favouriteKey={ key }
                onToggle={ onToggle }
                onToggleKind={ ( kindId ) => {
                    dispatch( { type: "toggle-kind", kindId } )
                } }
            />
        )
    }
    return (
        <FilterChip
            name="animal-source"
            icon={ source.icon }
            label={ source.name }
            title={ source.description }
            count={ members.length }
            allowed={ allowed }
            favouriteKey={ key }
            onToggle={ onToggle }
        />
    )
}

/**
 * Show the chip of an allergen.
 *
 * @param props - the props, with the allergen
 * @returns the chip
 */
const AllergenItem = (
    { allergenId }: { allergenId: AllergenId },
): ReactElement => {
    const { state, dispatch, foods } = useWorkbench()
    const allergen = ALLERGENS[ allergenId ]
    return (
        <FilterChip
            name="allergen"
            icon={ allergen.icon }
            label={ allergen.name }
            title={ allergen.description }
            count={ foods.filter( ( food ) =>
                food.allergens.includes( allergenId )
            ).length }
            allowed={ !state.draft.filters.excludedAllergens.includes(
                allergenId,
            ) }
            favouriteKey={ favouriteKey( "allergen", allergenId ) }
            onToggle={ () => {
                dispatch( { type: "toggle-allergen", allergenId } )
            } }
        />
    )
}

/**
 * Show the chip of a processing trait.
 *
 * @param props - the props, with the trait
 * @returns the chip
 */
const TraitItem = ( { traitId }: { traitId: FoodTraitId } ): ReactElement => {
    const { state, dispatch, foods } = useWorkbench()
    const trait = FOOD_TRAITS[ traitId ]
    return (
        <FilterChip
            name="processing"
            icon={ trait.icon }
            label={ trait.name }
            title={ trait.description }
            count={ foods.filter( ( food ) => food.traits.includes( traitId ) )
                .length }
            allowed={ !state.draft.filters.excludedTraits.includes( traitId ) }
            favouriteKey={ favouriteKey( "trait", traitId ) }
            onToggle={ () => {
                dispatch( { type: "toggle-trait", traitId } )
            } }
        />
    )
}

/**
 * Show the chip of a supplement (an opt-in chip).
 *
 * @param props - the props, with the supplement
 * @returns the chip, or `null` for an unknown supplement
 */
const SupplementItem = (
    { foodId }: { foodId: string },
): ReactElement | null => {
    const { state, dispatch, supplements } = useWorkbench()
    const food = supplements.find( ( entry ) => entry.id === foodId )
    if ( food === undefined ) return null
    return (
        <FilterChip
            name="supplement"
            variant="include"
            icon={ food.icon }
            label={ food.name }
            title={ food.composition.name }
            allowed={ state.draft.filters.supplements.includes( foodId ) }
            favouriteKey={ favouriteKey( "supplement", foodId ) }
            foodId={ foodId }
            onToggle={ () => {
                dispatch( { type: "toggle-supplement", foodId } )
            } }
        />
    )
}

/**
 * Find the name and icon of a food in any data set (a favourite food can be
 * missing from the selected data set).
 *
 * @param foodId - the food
 * @returns the food of the first data set that has it, or `undefined`
 */
const foodInAnyDataset = ( foodId: string ): Food | undefined =>
    DATASET_LIST.flatMap( ( dataset ) => dataset.foods ).find( ( food ) =>
        food.id === foodId
    )

/**
 * Show the chip of a single food (for the Favourites tab).
 *
 * @param props - the props, with the food
 * @returns the chip, or `null` for an unknown food
 */
const FoodChipItem = (
    { foodId }: { foodId: string },
): ReactElement | null => {
    const { state, dispatch, foods } = useWorkbench()
    const { filters } = state.draft
    const food = foods.find( ( entry ) => entry.id === foodId )
    const fallback = food ?? foodInAnyDataset( foodId )
    if ( fallback === undefined ) return null
    const reasons = food === undefined
        ? []
        : exclusionReasons( food, filters ).filter( ( reason ) =>
            reason.kind !== "food"
        )
    const title = food === undefined
        ? "Not in this data set"
        : reasons.length > 0
        ? `Removed by ${reasons.map( exclusionLabel ).join( ", " )}`
        : FOOD_GROUPS[ food.group ].name
    return (
        <FilterChip
            name="food"
            icon={ fallback.icon }
            label={ fallback.name }
            title={ title }
            allowed={ food !== undefined
                && !filters.excludedFoods.includes( foodId ) }
            blocked={ food === undefined || reasons.length > 0 }
            favouriteKey={ favouriteKey( "food", foodId ) }
            foodId={ food === undefined ? undefined : foodId }
            onToggle={ () => {
                if ( food !== undefined ) {
                    dispatch( { type: "toggle-food", foodId } )
                }
            } }
        />
    )
}

export {
    AllergenItem,
    AnimalSourceItem,
    FoodChipItem,
    GroupItem,
    KindItem,
    PlantFamilyItem,
    SupplementItem,
    TraitItem,
}
