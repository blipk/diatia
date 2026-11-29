/**
 * The descriptions and icons of the food groups, food kinds, plant
 * families, animal sources, allergens, processing traits and diet styles.
 *
 * @packageDocumentation
 */

import type {
    AllergenId,
    AnimalSourceId,
    DietStyleDefinition,
    DietStyleId,
    FoodGroupId,
    FoodKindDefinition,
    FoodKindId,
    FoodTraitId,
    PlantFamilyDefinition,
    PlantFamilyId,
    TaxonDefinition,
} from "@diatia/shared"
import { FOOD_KIND_IDS } from "@diatia/shared"

/** The culinary food groups, keyed by ID. */
const FOOD_GROUPS: Readonly<Record<FoodGroupId, TaxonDefinition<FoodGroupId>>> =
    {
        "grains": {
            id          : "grains",
            name        : "Grains",
            icon        : "🌾",
            description : "Flours, rice, pasta, breads and breakfast cereals.",
        },
        "vegetables": {
            id   : "vegetables",
            name : "Vegetables",
            icon : "🥦",
            description:
                "Fresh, frozen and canned vegetables, potatoes and mushrooms.",
        },
        "fruits": {
            id          : "fruits",
            name        : "Fruits",
            icon        : "🍎",
            description : "Fresh and dried fruits, avocado and fruit juice.",
        },
        "legumes": {
            id   : "legumes",
            name : "Legumes",
            icon : "🫘",
            description:
                "Beans, lentils, chickpeas, peanuts, tofu and soy milk.",
        },
        "nuts-seeds": {
            id          : "nuts-seeds",
            name        : "Nuts & seeds",
            icon        : "🌰",
            description : "Tree nuts and seeds.",
        },
        "dairy": {
            id          : "dairy",
            name        : "Dairy",
            icon        : "🥛",
            description : "Milk, yogurt and cheese.",
        },
        "eggs": {
            id          : "eggs",
            name        : "Eggs",
            icon        : "🥚",
            description : "Hen eggs.",
        },
        "meat": {
            id          : "meat",
            name        : "Meat",
            icon        : "🥩",
            description : "Beef, pork, lamb, ham, bacon and liver.",
        },
        "poultry": {
            id          : "poultry",
            name        : "Poultry",
            icon        : "🍗",
            description : "Chicken.",
        },
        "seafood": {
            id          : "seafood",
            name        : "Seafood",
            icon        : "🐟",
            description : "Fish and shellfish, fresh and canned.",
        },
        "fats-oils": {
            id          : "fats-oils",
            name        : "Fats & oils",
            icon        : "🫒",
            description : "Oils, butter and margarine.",
        },
        "sweets-snacks": {
            id          : "sweets-snacks",
            name        : "Sweets & snacks",
            icon        : "🍫",
            description : "Sugar, chocolate, cookies, chips and ice cream.",
        },
        "supplements": {
            id   : "supplements",
            name : "Supplements",
            icon : "💊",
            description:
                "Vitamin and mineral supplements. The diet uses only the ones that you add, at the dose that you set.",
        },
    }

/**
 * Make the definition of one food kind.
 *
 * @param id - the kind ID
 * @param name - the display name
 * @param icon - the emoji icon
 * @param group - the food group
 * @param animalSource - the animal source, or `null` for a plant kind
 * @param description - the members of the kind
 * @returns the kind definition
 */
const kind = (
    id: FoodKindId,
    name: string,
    icon: string,
    group: FoodGroupId,
    animalSource: AnimalSourceId | null,
    description: string,
): FoodKindDefinition => ( {
    id,
    name,
    icon,
    group,
    animalSource,
    description,
} )

/** The food kinds (sub-types of the groups and animal sources), keyed by ID. */
const FOOD_KINDS: Readonly<Record<FoodKindId, FoodKindDefinition>> = {
    "wheat": kind(
        "wheat",
        "Wheat",
        "🌾",
        "grains",
        null,
        "Flour, pasta and wheat breads.",
    ),
    "rice": kind(
        "rice",
        "Rice",
        "🍚",
        "grains",
        null,
        "White and brown rice.",
    ),
    "oats"  : kind( "oats", "Oats", "🥣", "grains", null, "Rolled oats." ),
    "maize" : kind(
        "maize",
        "Maize (corn)",
        "🌽",
        "grains",
        null,
        "Corn flakes and cornmeal.",
    ),
    "beans": kind(
        "beans",
        "Beans",
        "🫘",
        "legumes",
        null,
        "Dried and canned beans.",
    ),
    "lentils": kind(
        "lentils",
        "Lentils",
        "🫘",
        "legumes",
        null,
        "Dried lentils.",
    ),
    "chickpeas": kind(
        "chickpeas",
        "Chickpeas",
        "🧆",
        "legumes",
        null,
        "Dried and canned chickpeas.",
    ),
    "peanuts": kind(
        "peanuts",
        "Peanuts",
        "🥜",
        "legumes",
        null,
        "Peanuts and peanut butter.",
    ),
    "soy"   : kind( "soy", "Soy", "🧊", "legumes", null, "Tofu and soy milk." ),
    "roots" : kind(
        "roots",
        "Roots & tubers",
        "🥔",
        "vegetables",
        null,
        "Potatoes, sweet potatoes and carrots.",
    ),
    "onions": kind(
        "onions",
        "Onions & garlic",
        "🧅",
        "vegetables",
        null,
        "Onions, garlic and leeks.",
    ),
    "leafy-greens": kind(
        "leafy-greens",
        "Leafy greens",
        "🥬",
        "vegetables",
        null,
        "Cabbage, kale, lettuce, endive and spinach.",
    ),
    "florets-stalks": kind(
        "florets-stalks",
        "Florets & stalks",
        "🥦",
        "vegetables",
        null,
        "Broccoli, cauliflower and celery.",
    ),
    "fruiting-vegetables": kind(
        "fruiting-vegetables",
        "Fruiting vegetables",
        "🍅",
        "vegetables",
        null,
        "Tomatoes, peppers, cucumbers, zucchini and pumpkin.",
    ),
    "pods-corn": kind(
        "pods-corn",
        "Pods, peas & corn",
        "🫛",
        "vegetables",
        null,
        "Green beans, peas and sweet corn.",
    ),
    "mushrooms": kind(
        "mushrooms",
        "Mushrooms",
        "🍄",
        "vegetables",
        null,
        "Mushrooms.",
    ),
    "citrus": kind(
        "citrus",
        "Citrus",
        "🍊",
        "fruits",
        null,
        "Oranges, mandarins, lemons, grapefruit and orange juice.",
    ),
    "apples-pears": kind(
        "apples-pears",
        "Apples & pears",
        "🍎",
        "fruits",
        null,
        "Apples and pears.",
    ),
    "berries-grapes": kind(
        "berries-grapes",
        "Berries & grapes",
        "🍇",
        "fruits",
        null,
        "Strawberries, grapes and raisins.",
    ),
    "tropical-fruit": kind(
        "tropical-fruit",
        "Tropical fruit",
        "🍌",
        "fruits",
        null,
        "Bananas, kiwifruit and avocados.",
    ),
    "dried-fruit": kind(
        "dried-fruit",
        "Dried fruit",
        "🍇",
        "fruits",
        null,
        "Raisins.",
    ),
    "fruit-juice": kind(
        "fruit-juice",
        "Fruit juice",
        "🧃",
        "fruits",
        null,
        "Orange juice.",
    ),
    "almonds": kind(
        "almonds",
        "Almonds",
        "🌰",
        "nuts-seeds",
        null,
        "Almonds.",
    ),
    "walnuts": kind(
        "walnuts",
        "Walnuts",
        "🌰",
        "nuts-seeds",
        null,
        "Walnuts.",
    ),
    "seeds": kind(
        "seeds",
        "Seeds",
        "🌻",
        "nuts-seeds",
        null,
        "Sunflower seeds.",
    ),
    "milk": kind(
        "milk",
        "Milk",
        "🥛",
        "dairy",
        "dairy",
        "Whole and low-fat milk.",
    ),
    "yogurt": kind(
        "yogurt",
        "Yogurt",
        "🥣",
        "dairy",
        "dairy",
        "Plain yogurt.",
    ),
    "cheese": kind(
        "cheese",
        "Cheese",
        "🧀",
        "dairy",
        "dairy",
        "Cheddar and Emmental.",
    ),
    "butter"    : kind( "butter", "Butter", "🧈", "fats-oils", "dairy", "Butter." ),
    "ice-cream" : kind(
        "ice-cream",
        "Ice cream",
        "🍨",
        "sweets-snacks",
        "dairy",
        "Ice cream.",
    ),
    "beef": kind(
        "beef",
        "Beef",
        "🐄",
        "meat",
        "meat",
        "Mince, stewing beef and steak.",
    ),
    "pork": kind(
        "pork",
        "Pork",
        "🐖",
        "meat",
        "meat",
        "Pork chops, ham and bacon.",
    ),
    "lamb"   : kind( "lamb", "Lamb", "🐑", "meat", "meat", "Lamb." ),
    "offal"  : kind( "offal", "Liver & offal", "🫀", "meat", "meat", "Liver." ),
    "salmon" : kind(
        "salmon",
        "Salmon",
        "🍣",
        "seafood",
        "fish",
        "Canned salmon.",
    ),
    "tuna"     : kind( "tuna", "Tuna", "🐟", "seafood", "fish", "Canned tuna." ),
    "sardines" : kind(
        "sardines",
        "Sardines",
        "🐟",
        "seafood",
        "fish",
        "Canned sardines.",
    ),
    "white-fish": kind(
        "white-fish",
        "White fish",
        "🐟",
        "seafood",
        "fish",
        "Cod, hake and similar fillets.",
    ),
    "canned-fish": kind(
        "canned-fish",
        "Canned fish",
        "🥫",
        "seafood",
        "fish",
        "Canned tuna, salmon and sardines.",
    ),
    "prawns": kind(
        "prawns",
        "Prawns",
        "🦐",
        "seafood",
        "shellfish",
        "Prawns (shrimp).",
    ),
    "mussels": kind(
        "mussels",
        "Mussels",
        "🦪",
        "seafood",
        "shellfish",
        "Mussels.",
    ),
    "olive-oil": kind(
        "olive-oil",
        "Olive oil",
        "🫒",
        "fats-oils",
        null,
        "Olive oil.",
    ),
    "canola-oil": kind(
        "canola-oil",
        "Canola oil",
        "🫗",
        "fats-oils",
        null,
        "Canola (rapeseed) oil.",
    ),
    "margarine": kind(
        "margarine",
        "Margarine",
        "🧈",
        "fats-oils",
        null,
        "Margarine spreads.",
    ),
    "sugar": kind(
        "sugar",
        "Sugar",
        "🍬",
        "sweets-snacks",
        null,
        "White sugar.",
    ),
    "chocolate": kind(
        "chocolate",
        "Chocolate",
        "🍫",
        "sweets-snacks",
        null,
        "Dark chocolate.",
    ),
    "biscuits": kind(
        "biscuits",
        "Cookies",
        "🍪",
        "sweets-snacks",
        null,
        "Cookies (biscuits).",
    ),
    "chips": kind(
        "chips",
        "Chips",
        "🥔",
        "sweets-snacks",
        null,
        "Potato chips (crisps).",
    ),
}

/**
 * List the food kinds of a food group, in display order.
 *
 * @param group - the food group
 * @returns the kinds whose group is `group`
 */
const kindsOfGroup = ( group: FoodGroupId ): FoodKindDefinition[] =>
    FOOD_KIND_IDS.map( ( id ) => FOOD_KINDS[ id ] ).filter( ( entry ) =>
        entry.group === group
    )

/**
 * List the food kinds of an animal source, in display order.
 *
 * @param source - the animal source
 * @returns the kinds whose animal source is `source`
 */
const kindsOfAnimalSource = ( source: AnimalSourceId ): FoodKindDefinition[] =>
    FOOD_KIND_IDS.map( ( id ) => FOOD_KINDS[ id ] ).filter( ( entry ) =>
        entry.animalSource === source
    )

/** The processing traits, keyed by ID. */
const FOOD_TRAITS: Readonly<Record<FoodTraitId, TaxonDefinition<FoodTraitId>>> =
    {
        "canned": {
            id          : "canned",
            name        : "Canned",
            icon        : "🥫",
            description : "Canned beans, vegetables and fish.",
        },
        "processed": {
            id   : "processed",
            name : "Processed",
            icon : "🏭",
            description:
                "Industrially processed foods: breads, breakfast cereals, processed meats, spreads, fortified drinks and snacks.",
        },
        "refined-sugar": {
            id          : "refined-sugar",
            name        : "Refined sugar",
            icon        : "🍬",
            description : "Sugar and foods with a lot of added refined sugar.",
        },
    }

/** The botanical plant families, keyed by ID. */
const PLANT_FAMILIES: Readonly<Record<PlantFamilyId, PlantFamilyDefinition>> = {
    "grasses": {
        id            : "grasses",
        name          : "Grasses (cereals)",
        icon          : "🌾",
        botanicalName : "Poaceae",
        description   : "Wheat, rye, oats, rice and maize (corn).",
    },
    "legumes": {
        id            : "legumes",
        name          : "Legumes",
        icon          : "🫘",
        botanicalName : "Fabaceae",
        description   : "Beans, peas, lentils, chickpeas, peanuts and soy.",
    },
    "alliums": {
        id            : "alliums",
        name          : "Alliums",
        icon          : "🧅",
        botanicalName : "Amaryllidaceae (Allium)",
        description   : "Onions, garlic and leeks.",
    },
    "brassicas": {
        id            : "brassicas",
        name          : "Brassicas",
        icon          : "🥦",
        botanicalName : "Brassicaceae",
        description   : "Cabbage, broccoli, cauliflower, kale and canola.",
    },
    "nightshades": {
        id            : "nightshades",
        name          : "Nightshades",
        icon          : "🍅",
        botanicalName : "Solanaceae",
        description   : "Potatoes, tomatoes and peppers.",
    },
    "umbellifers": {
        id            : "umbellifers",
        name          : "Umbellifers",
        icon          : "🥕",
        botanicalName : "Apiaceae",
        description   : "Carrots and celery.",
    },
    "amaranths": {
        id            : "amaranths",
        name          : "Amaranths",
        icon          : "🥬",
        botanicalName : "Amaranthaceae",
        description   : "Spinach, beets and chard.",
    },
    "asters": {
        id            : "asters",
        name          : "Asters",
        icon          : "🌻",
        botanicalName : "Asteraceae",
        description   : "Lettuce, endive and sunflower.",
    },
    "morning-glories": {
        id            : "morning-glories",
        name          : "Morning glories",
        icon          : "🍠",
        botanicalName : "Convolvulaceae",
        description   : "Sweet potatoes.",
    },
    "gourds": {
        id            : "gourds",
        name          : "Gourds",
        icon          : "🎃",
        botanicalName : "Cucurbitaceae",
        description   : "Cucumbers, zucchini, pumpkins and melons.",
    },
    "rose-family": {
        id            : "rose-family",
        name          : "Rose family",
        icon          : "🍓",
        botanicalName : "Rosaceae",
        description   : "Apples, pears, strawberries and almonds.",
    },
    "citrus": {
        id            : "citrus",
        name          : "Citrus",
        icon          : "🍊",
        botanicalName : "Rutaceae",
        description   : "Oranges, mandarins, lemons and grapefruit.",
    },
    "bananas": {
        id            : "bananas",
        name          : "Bananas",
        icon          : "🍌",
        botanicalName : "Musaceae",
        description   : "Bananas and plantains.",
    },
    "grapes": {
        id            : "grapes",
        name          : "Grapes",
        icon          : "🍇",
        botanicalName : "Vitaceae",
        description   : "Grapes and raisins.",
    },
    "kiwifruit": {
        id            : "kiwifruit",
        name          : "Kiwifruit",
        icon          : "🥝",
        botanicalName : "Actinidiaceae",
        description   : "Green and gold kiwifruit.",
    },
    "laurels": {
        id            : "laurels",
        name          : "Laurels",
        icon          : "🥑",
        botanicalName : "Lauraceae",
        description   : "Avocado.",
    },
    "olives": {
        id            : "olives",
        name          : "Olives",
        icon          : "🫒",
        botanicalName : "Oleaceae",
        description   : "Olives and olive oil.",
    },
    "walnuts": {
        id            : "walnuts",
        name          : "Walnut family",
        icon          : "🌰",
        botanicalName : "Juglandaceae",
        description   : "Walnuts and pecans.",
    },
    "mallows": {
        id            : "mallows",
        name          : "Mallows",
        icon          : "🍫",
        botanicalName : "Malvaceae",
        description   : "Cocoa (chocolate) and okra.",
    },
    "fungi": {
        id            : "fungi",
        name          : "Fungi",
        icon          : "🍄",
        botanicalName : "Agaricaceae (not a plant)",
        description   : "Mushrooms.",
    },
}

/** The animal sources, keyed by ID. */
const ANIMAL_SOURCES: Readonly<
    Record<AnimalSourceId, TaxonDefinition<AnimalSourceId>>
> = {
    meat: {
        id          : "meat",
        name        : "Meat",
        icon        : "🥩",
        description : "Red meat, offal and cured pork.",
    },
    poultry: {
        id          : "poultry",
        name        : "Poultry",
        icon        : "🍗",
        description : "Chicken.",
    },
    fish: {
        id          : "fish",
        name        : "Fish",
        icon        : "🐟",
        description : "Fresh and canned fish.",
    },
    shellfish: {
        id          : "shellfish",
        name        : "Shellfish",
        icon        : "🦐",
        description : "Prawns and mussels.",
    },
    dairy: {
        id          : "dairy",
        name        : "Dairy",
        icon        : "🥛",
        description : "Milk and foods made with milk, butter or cream.",
    },
    eggs: {
        id          : "eggs",
        name        : "Eggs",
        icon        : "🥚",
        description : "Eggs and foods made with eggs.",
    },
}

/** The allergens, keyed by ID. */
const ALLERGENS: Readonly<Record<AllergenId, TaxonDefinition<AllergenId>>> = {
    "gluten": {
        id          : "gluten",
        name        : "Gluten",
        icon        : "🌾",
        description : "Wheat, rye, barley malt and (usually contaminated) oats.",
    },
    "peanut": {
        id          : "peanut",
        name        : "Peanut",
        icon        : "🥜",
        description : "Peanuts and peanut butter.",
    },
    "tree-nut": {
        id          : "tree-nut",
        name        : "Tree nuts",
        icon        : "🌰",
        description : "Almonds, walnuts and other tree nuts.",
    },
    "soy": {
        id          : "soy",
        name        : "Soy",
        icon        : "🫘",
        description : "Tofu, soy milk and other soy foods.",
    },
}

/** The diet styles, keyed by ID. */
const DIET_STYLES: Readonly<Record<DietStyleId, DietStyleDefinition>> = {
    omnivore: {
        id                    : "omnivore",
        name                  : "Omnivore",
        icon                  : "🍽️",
        description           : "All animal sources are allowed.",
        excludedAnimalSources : [],
    },
    pescatarian: {
        id   : "pescatarian",
        name : "Pescatarian",
        icon : "🐟",
        description:
            "No meat or poultry. Fish, shellfish, dairy and eggs are allowed.",
        excludedAnimalSources: [ "meat", "poultry" ],
    },
    vegetarian: {
        id   : "vegetarian",
        name : "Vegetarian",
        icon : "🥚",
        description:
            "No meat, poultry, fish or shellfish. Dairy and eggs are allowed.",
        excludedAnimalSources: [ "meat", "poultry", "fish", "shellfish" ],
    },
    vegan: {
        id                    : "vegan",
        name                  : "Vegan",
        icon                  : "🌱",
        description           : "No animal sources.",
        excludedAnimalSources : [
            "meat",
            "poultry",
            "fish",
            "shellfish",
            "dairy",
            "eggs",
        ],
    },
}

export {
    ALLERGENS,
    ANIMAL_SOURCES,
    DIET_STYLES,
    FOOD_GROUPS,
    FOOD_KINDS,
    FOOD_TRAITS,
    kindsOfAnimalSource,
    kindsOfGroup,
    PLANT_FAMILIES,
}
