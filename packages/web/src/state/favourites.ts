/**
 * Favourite keys: one string for each item that the user can add to the
 * Favourites tab, for example "group:grains" or "food:eggs".
 *
 * @packageDocumentation
 */

import type {
    AllergenId,
    AnimalSourceId,
    FoodGroupId,
    FoodId,
    FoodKindId,
    FoodTraitId,
    PlantFamilyId,
} from "@diatia/shared"
import {
    ALLERGEN_IDS,
    ANIMAL_SOURCE_IDS,
    FOOD_GROUP_IDS,
    FOOD_KIND_IDS,
    FOOD_TRAIT_IDS,
    PLANT_FAMILY_IDS,
} from "@diatia/shared"

/** The kinds of item that can be a favourite, in display order. */
const FAVOURITE_KINDS = [
    "group",
    "food-kind",
    "plant-family",
    "animal-source",
    "allergen",
    "trait",
    "supplement",
    "food",
] as const

/** The kind of a favourite item. */
type FavouriteKind = ( typeof FAVOURITE_KINDS )[ number ]

/** The key of a favourite item: its kind and its ID. */
type FavouriteKey = `${FavouriteKind}:${string}`

/** A favourite key, read into its kind and a known ID. */
type ParsedFavourite =
    | { kind: "group"; id: FoodGroupId }
    | { kind: "food-kind"; id: FoodKindId }
    | { kind: "plant-family"; id: PlantFamilyId }
    | { kind: "animal-source"; id: AnimalSourceId }
    | { kind: "allergen"; id: AllergenId }
    | { kind: "trait"; id: FoodTraitId }
    | { kind: "supplement"; id: FoodId }
    | { kind: "food"; id: FoodId }

/**
 * Make the key of a favourite item.
 *
 * @param kind - the kind of item
 * @param id - the ID of the item
 * @returns the key
 */
const favouriteKey = ( kind: FavouriteKind, id: string ): FavouriteKey =>
    `${kind}:${id}`

/**
 * Find a known ID in an ID list.
 *
 * @param list - the known IDs
 * @param id - the ID to find
 * @returns the typed ID, or `undefined` when it is not known
 */
const known = <T extends string>(
    list: readonly T[],
    id: string,
): T | undefined => list.find( ( entry ) => entry === id )

/**
 * Read a favourite key. The IDs of closed sets must be known IDs.
 *
 * @param value - the key, or any loaded value
 * @returns the kind and the ID, or `null` when the key is not valid
 */
const parseFavouriteKey = ( value: unknown ): ParsedFavourite | null => {
    if ( typeof value !== "string" ) return null
    const split = value.indexOf( ":" )
    if ( split < 0 ) return null
    const kind = known( FAVOURITE_KINDS, value.slice( 0, split ) )
    const id = value.slice( split + 1 )
    if ( kind === undefined || id === "" ) return null
    switch ( kind ) {
        case "group": {
            const groupId = known( FOOD_GROUP_IDS, id )
            return groupId === undefined ? null : { kind, id: groupId }
        }
        case "food-kind": {
            const kindId = known( FOOD_KIND_IDS, id )
            return kindId === undefined ? null : { kind, id: kindId }
        }
        case "plant-family": {
            const familyId = known( PLANT_FAMILY_IDS, id )
            return familyId === undefined ? null : { kind, id: familyId }
        }
        case "animal-source": {
            const sourceId = known( ANIMAL_SOURCE_IDS, id )
            return sourceId === undefined ? null : { kind, id: sourceId }
        }
        case "allergen": {
            const allergenId = known( ALLERGEN_IDS, id )
            return allergenId === undefined ? null : { kind, id: allergenId }
        }
        case "trait": {
            const traitId = known( FOOD_TRAIT_IDS, id )
            return traitId === undefined ? null : { kind, id: traitId }
        }
        case "supplement":
        case "food":
            return { kind, id }
    }
}

/**
 * Tell if a value is a valid favourite key.
 *
 * @param value - the value
 * @returns true for a key that {@link parseFavouriteKey} reads
 */
const isFavouriteKey = ( value: unknown ): value is FavouriteKey =>
    parseFavouriteKey( value ) !== null

export { FAVOURITE_KINDS, favouriteKey, isFavouriteKey, parseFavouriteKey }
export type { FavouriteKey, FavouriteKind, ParsedFavourite }
