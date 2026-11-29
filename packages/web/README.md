# @diatia/web

The React workbench of Diatia (Vite, React 19). It edits a diet variation,
solves it on each change, and shows the result.

API reference: [docs/api/web](../../docs/api/web/index.html). The model is
in [@diatia/diet](../diet/README.md).

## Contents

- [Commands](#commands)
- [Layout](#layout)
- [Structure](#structure)
- [State](#state)
- [Number fields](#number-fields)
- [Favourites](#favourites)
- [Food card](#food-card)
- [Regional defaults](#regional-defaults)
- [Colour scheme](#colour-scheme)
- [Live data](#live-data)
- [Styles](#styles)
- [Accessibility](#accessibility)
- [Tests and verification](#tests-and-verification)

## Commands

Run these from the repository root:

```sh
pnpm dev      # Vite development server
pnpm build    # type-check and build to packages/web/dist
pnpm preview  # serve the build
```

## Layout

```text
┌ header: title · data set · currency · ☀/🌙 · ↺ reset · i about ──────┐
├ filter bar: diet style menu · tabs (groups, plants, animals,         │
│   allergens, processing, supplements, foods) · chips of the tab      │
├ main ────────────────────────────────────────────────────────────────┤
│  toolbar: preset picker · Man/Woman ....... saved variation · Save   │
│  stat tiles                                                          │
│  diet table (limits inline, i notes, 🚫)   │  nearly chosen          │
│  nutrients per day: macros │ vitamins │ minerals (targets inline)    │
├ footer: two sentences (usage, algorithm, last solve) · licence ──────┘
```

The diet and the candidates are side by side from a main-area width of
62 rem, and the nutrient categories are columns when each can have 21 rem
(container queries and `auto-fit` grids). Below that they stack.

## Structure

| Path                                                    | Contents                                                                 |
| ------------------------------------------------------- | ------------------------------------------------------------------------ |
| [`src/App.tsx`](src/App.tsx)                            | The shell: header, filter bar, main area, footer, pointer tip, food card |
| [`src/state/`](src/state)                               | Types, reducer, favourite keys, `localStorage` persistence, context and provider |
| [`src/components/header/`](src/components/header)       | Reset button and dialog, about dialog (method, sources, licences)        |
| [`src/components/filters/`](src/components/filters)     | Filter bar with tabs, one item component per filter kind, chip families with kinds, favourites panel and confirm control, food list, diet style menu, supplement panel |
| [`src/components/toolbar/`](src/components/toolbar)     | Preset picker, sex toggle, saved-variation picker, split Save button     |
| [`src/components/nutrients/`](src/components/nutrients) | Nutrient panel: switch, meter, min/max fields and error icon per row     |
| [`src/components/results/`](src/components/results)     | Stat tiles, diet table, candidates, infeasibility report, price tags     |
| [`src/components/common/`](src/components/common)       | `NumberField`, `InfoTip`, `PointerTip`, `FoodCard`, limit and dose fields |
| [`src/hooks/`](src/hooks)                               | Popover, dialog, pointer-lock scrub and favourite gesture hooks, fallback placement |
| [`src/numbers.ts`](src/numbers.ts)                      | Step snapping and step sizes of the number fields                        |
| [`src/solve.ts`](src/solve.ts)                          | The timed solve for the footer                                           |
| [`src/locale.ts`](src/locale.ts)                        | Regional defaults from the browser time zone                             |
| [`src/theme.ts`](src/theme.ts)                          | The light and dark colour scheme toggle                                  |
| [`src/live.ts`](src/live.ts)                            | Browser clients of the live exchange rates and INSEE prices              |
| [`src/format.ts`](src/format.ts)                        | Number, money, percent, mass and food-unit formats                       |
| [`src/index.css`](src/index.css)                        | All styles                                                               |
| [`public/`](public)                                     | Files that Vite copies as they are: the favicon, the colour scheme script, and `_headers` (the Cloudflare response headers, see the [deploy guide](../../docs/deploy-cloudflare.md)) |

## State

- [`workbench.ts`](src/state/workbench.ts) has a pure reducer. Actions that
  need a new ID or a timestamp carry it, so the event handler makes the ID.
- The **draft** is the variation that the user edits: data set, preset, sex,
  targets, filters, food limit changes and supplement settings (`amount`:
  the daily dose in the dose unit of the supplement, else the label dose;
  `unitPrice`: the price of one dose unit, in the currency that was on the
  screen). The Supplements tab shows the price of the whole daily dose, so
  a larger dose costs more. The state also has the
  saved variations and the display currency (`null` means the data set
  currency). A new draft uses `defaultFilters()`: no grains, legumes,
  canned, processed or refined-sugar foods.
- The draft is **linked** when its ID is in the saved list.
  - `save` updates the linked variation, or saves a new one with a generic
    name ("Variation N"). `save-as` always saves a new one.
  - `apply-preset` and `set-sex` set new targets and **keep** the link, so
    Save updates the open variation. `new-variation` unlinks the draft.
- Chips with kinds are three-state: `toggle-group` and
  `toggle-animal-source` allow a removed or partly removed chip, and remove
  a fully allowed one. A diet style clears the animal kinds.
- [`WorkbenchProvider`](src/state/WorkbenchProvider.tsx) adds the
  supplements (priced in the data set currency, with the user prices
  converted) to the foods, makes the effective food limits and the fixed
  doses of the added supplements (one model gram is one dose unit, see
  [@diatia/diet](../diet/README.md#supplements)), turns off conflicting
  nutrients, and solves
  the draft in a `useMemo` with [`timedSolve`](src/solve.ts). A solve takes a
  few milliseconds; the footer shows the time. It also solves once with no
  exclusions, for the "cost of the food filters" tile.
- [`storage.ts`](src/state/storage.ts) saves the state to `localStorage`
  (key `diatia.workbench.v2`) and checks each field when it loads. Fields of
  older versions get defaults; data with a wrong shape is replaced. Older
  versions saved a supplement dose in tablets (`dose`) and a price per
  tablet (`price`); the reader converts them with the label dose.
  `clearStoredData` deletes every `diatia.` key for the reset button.
- Every number field is a [`NumberField`](src/components/common/NumberField.tsx):
  it shows the state value, but keeps the typed text while it has focus, so
  a partial number ("1.") stays and a value that shows in two places (a
  food limit) stays in step. A `revision` counter in the state is part of
  the key of the bound fields, so a preset, a reset or a load renews them.

## Number fields

[`NumberField`](src/components/common/NumberField.tsx) is a port of the
cosmic-weather `NumberField`:

- **Type** a value; an empty field gives `null`.
- **Scroll** the mouse wheel over it: one step a notch, ten with Shift. The
  native `wheel` listener is not passive, so the page does not scroll too.
  A wheel event within 400 ms of a page scroll keeps scrolling the page, so
  a field that passes under the pointer does not change.
- **Drag** it: [`usePointerLockScrub`](src/hooks/usePointerLockScrub.tsx)
  locks the pointer after a 4 px dead zone (pointer capture as the
  fallback), moves one step per 6 px on the axis of the first movement, and
  shows a stand-in cursor. Only a mouse starts a drag.
- Every nudged value is snapped to the step and clamped
  ([`numbers.ts`](src/numbers.ts)). The step suits the size of the value:
  one tenth of its order of magnitude (100 kcal for energy, 0.1 µg for
  vitamin B12), half a unit for counted foods, the step of the supplement
  for a dose (for example 5 µg of vitamin D3), and 0.01 for prices. A price
  field shows up to four decimals, because a small dose can cost less
  than 0.01.

## Favourites

- A favourite is a key `kind:id`, for example `group:grains`,
  `food-kind:beef` or `food:eggs` ([`favourites.ts`](src/state/favourites.ts)).
  `parseFavouriteKey` accepts only known IDs for the closed sets (groups,
  kinds, families, sources, allergens, traits). Food and supplement IDs can
  be missing from the open data set; the Favourites tab then shows the food
  as blocked ("Not in this data set").
- The favourites are global (not part of a variation). The reducer action
  `toggle-favourite` adds a key at the end or removes it. `storage.ts` saves
  them and drops keys that are not valid when it loads. The reset button
  clears them.
- [`filterItems.tsx`](src/components/filters/filterItems.tsx) has one
  component per filter kind (`GroupItem`, `KindItem`, `FoodChipItem`, …).
  The tabs and the Favourites tab use the same components, so an item works
  the same in both places.
- [`useFavouriteGesture`](src/hooks/useFavouriteGesture.ts) is the gesture
  of an item:
  - A single mouse click calls `preventDefault` (the checkbox does not
    toggle) and toggles after 260 ms. A second click in that time cancels
    the toggle and starts the confirm. A second click up to 650 ms after a
    toggle undoes the toggle and starts the confirm.
  - React sends the `change` event of a checkbox from its `click` event. So
    the checkbox uses the `onChange` of the hook, which ignores the change
    of a delayed mouse click. For one click, React calls the `onClick` of
    the label before the `onChange` of the checkbox.
  - A keyboard activation (Space, click count 0) toggles at once. F starts
    the confirm.
  - [`FavouriteConfirm`](src/components/filters/FavouriteConfirm.tsx)
    replaces the item: a confirm button (with the focus) and a cancel
    button. Escape or a focus move out of the control cancels. After a
    confirm or a cancel, the checkbox takes the focus back.

## Food card

[`FoodCard`](src/components/common/FoodCard.tsx) shows the nutrients of a
food. Any element with a `data-food` attribute opens it: the food chips, the
rows of the Foods tab, and the food names in the diet table, the candidates
and the supplement table.

- One set of document listeners serves all foods (`pointerover`,
  `focusin`, `focusout`, `pointerdown`, `keydown`, `scroll`, `resize`).
- The card opens 350 ms after the mouse comes onto a food. When a card is
  open, the next food replaces it at once. The pointer can go onto the card;
  the card closes 150 ms after the pointer leaves the food and the card. A
  press, Escape, a scroll or a resize closes it. Keyboard focus
  (`:focus-visible`) on a food opens it at once.
- A layout effect measures the card and places it: on the right of the
  food, else on the left (so a list stays visible above and below), else
  below or above. It stays in the viewport.
- The values are per 100 g edible portion, or per daily dose for a
  supplement.
  The percentage uses the minimum of the target, else its maximum; a bar for
  a maximum is neutral grey, and a nutrient that is off is dim.

## Regional defaults

[`locale.ts`](src/locale.ts) reads the IANA time zone of the browser and
maps it with a short rule list (exact zones first, then prefixes such as
`Europe/`) to a data set, a currency, a preset region and a default preset
family. For example `Europe/London` gives the France data set, GBP and the
UK RNI. The defaults apply only to a new state; a stored state always wins.
The preset picker shows the preset region first.

## Colour scheme

[`theme.ts`](src/theme.ts) follows the
[dark-mode-toggle pattern](https://github.com/GoogleChrome/modern-web-guidance):
the toggle stores `light` or `dark` only when it differs from the system
scheme, and removes the override when the user toggles back. The value goes
into `<meta name="color-scheme">`; the stylesheet maps that element to the
CSS `color-scheme` property, and all colours are `light-dark()` tokens. The
blocking script [`public/color-scheme.js`](public/color-scheme.js), loaded in
the `<head>` of [`index.html`](index.html), applies the stored override
before the first paint. It is a file and not an inline script, so the
Content-Security-Policy of the deploy can allow only `'self'` scripts.

## Live data

The app works with the stored data sets only. When the network is available:

- **Exchange rates**: on start, the provider gets the latest ECB rates from
  the Frankfurter API and keeps them in `localStorage` for 6 hours. If the
  request fails, the stored snapshot stays.
- **INSEE prices** (France only): the **Load live prices** button gets the
  latest observation of each INSEE series from DBnomics and replaces the
  stored INSEE prices.

The BLS public API allows only 25 requests a day without a key, which is
too few for each visitor's browser. So US prices are build-time snapshots.

## Styles

- Cascade layers: `reset`, `tokens`, `base`, `layout`, `components`,
  `motion`, `utilities`.
- **Linear and natural**: square shapes, 2 px ink borders, flat surfaces,
  paper and charcoal tones, mustard for primary actions, and uppercase
  monospace labels and numbers. Only the floating layers (popovers,
  toggletips, the food card, dialogs) have a soft shadow (`--shadow-float`).
  A hover or a press on a control adds a tint (`--tint`, an inset shadow
  that colours any background).
- The tabs of the filter bar share the width of the tab row, so the row
  has no empty end.
- A dense layout: compact controls (2.25 rem, or 1.75 rem in rows), small
  paddings, and notes behind "i" toggletips instead of text in the rows.
- The chart marks follow one palette: one moss-green hue for bars and meter
  fills, a light step of the same hue for tracks, and text inks for all
  text. Each part of a meter and each share bar has a pointer tooltip
  ([`PointerTip`](src/components/common/PointerTip.tsx), one document
  listener for all `data-tip` elements).
- **Motion** (the `motion` layer, only with `prefers-reduced-motion:
  no-preference`): colour and tint transitions on all controls, the theme
  blends over, a new tab panel and a new value rise in, the kinds of a chip
  slide in one after the other (`--i` stagger) and fade out, meters and bars
  grow, new table rows and tags enter, the error icon pulses twice, the
  favourite confirm and the star stamp in, the food card fades in and its
  bars grow, and popovers, toggletips and dialogs open and close with
  `@starting-style` and `allow-discrete` transitions.
- Chips and food rows have `user-select: none` (a double click selects no
  text) and `touch-action: manipulation` (a double tap does not zoom).
- Popovers (`popover="auto"`, and `popover="hint"` for toggletips where the
  browser has it) use CSS anchor positioning inside `@supports`. Where it is
  missing, a script places the panel below its trigger.
- Wide tables, the tab row and the food list scroll in their own containers.
  These containers are `position: relative`, so they also clip the hidden
  labels in them and the page never scrolls sideways.
- The Vite build puts the data sets and React in their own chunks.

## Accessibility

- The filters are in a `<search>` landmark. The filter groups are an ARIA
  tab list with roving focus (arrow keys, Home, End).
- A chip with kinds is a native checkbox (with `indeterminate` for a mixed
  state) and a separate expand button with `aria-expanded` and
  `aria-controls`.
- The diet style menu is a `menu` with `menuitemradio` items. The pickers are
  non-modal `dialog` popovers. Arrow keys move between items.
- The sex toggle is a radio group in a `fieldset`.
- The Save-as, reset and about dialogs are native modal `<dialog>` elements
  with `closedby="any"` and a backdrop-click fallback.
- `InfoTip` is a toggletip: a button with an accessible name and
  `aria-expanded`, and a `role="tooltip"` popover that opens on hover, focus
  and click, stays open while the pointer is on it, and closes on Escape.
- Each nutrient switch is a native checkbox with `role="switch"`. Fields
  with a min/max conflict have `aria-invalid` and `aria-describedby`, which
  points to the toggletip of the error icon.
- Each value that a bar or meter shows is also in the text beside it, so
  the bars and their pointer tooltips are `aria-hidden`. The food card is
  `aria-hidden` for the same reason: the foods have notes in their "i"
  toggletips, and the nutrients are in the nutrient panel.
- The star-only Favourites tab has the accessible name "Favourites". A
  favourite chip has the hidden text ", favourite". The favourite confirm
  is a `role="group"` with a name such as "Add Meat to the favourites?".
- Status uses an icon and a label, not colour only. In forced-colours mode,
  the bars use `CanvasText`.

## Tests and verification

The pure parts of the app have unit tests in
[`testing/unit/web`](../../testing/unit/web): the reducer (default
filters, three-state chips, diet styles, sex switch, the saved-variation
link, food limits, supplement dose and price, the label dose as the
default dose, supplements kept on "Allow all", favourites), the stored
state reader (old tablet doses and prices change to dose units, with a
stubbed `window.localStorage`), the favourite keys and the time-zone
defaults. The test project has the `DOM` library types for the web
modules. The model
is tested in
[@diatia/diet](../diet/README.md#tests).

To check the app:

1. `pnpm typecheck`, `pnpm lint` and `pnpm test`.
2. `pnpm build`, then `pnpm preview`.
3. Open the app with a US time zone. With the US DRI (man) preset and the
   default filters and limits, the diet costs about $5.89 a day.
4. Check the three data sets, the currency select, the colour toggle, a
   diet style, the kinds of a chip, the Processing and Supplements tabs
   (a dose in µg or mg, and a price a day), a food limit, a min/max
   conflict, the toggletips and
   the bar tooltips, the wheel and drag on a number field, the two pickers,
   the Save button and dialogs, at desktop and phone width (400 px).
5. Click a chip once: it toggles after a short wait. Double-click it: it
   does not toggle, and the confirm shows. Confirm, open the ★ tab, reload
   the page: the ★ tab opens first. Point at a food name: the food card
   opens on its side and changes at once to the next food.
