# Changelog

## 1.2.1 - 2027-01-01

### Fixes
- **`animations: false`** stops everything that moves in the card: its transitions too, and what still moved outside the illustrated header. Its states and its buttons stay.

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 1.2.0 - 2026-12-28

### Features
- **Your own cars in the garage**: each vehicle can be one of the 456 cars of the catalogue, in a factory paint or any other colour, picked in the visual editor (search, brands, paints) or in YAML (`model` and `paint` of its line in `vehicles`). The drawings are served by jsDelivr and loaded only when a car is chosen; without a choice nothing changes.

## 1.1.4 - 2026-12-27

### Fixes
- With the classic header (`illustration: false`), a page scrolled to its end no longer moves up when the card is drawn again.
- When a value changes, the card is updated in place instead of being written again: hover, focus, scroll and animations are kept.

## 1.1.3 - 2026-12-27

### Performance
- The card is no longer written again when an update changes nothing it shows, such as a sensor's last decimals.

## 1.1.2 - 2026-12-26

### Fixes
- The dashboard no longer jumps back up when the card is drawn again.

## 1.1.1 - 2026-12-20

### Fixes
- The title no longer shrinks to a few letters beside the status pill in Safari (WebKit): its whole width is measured before the pill is placed, and measured again once the web fonts have loaded.

## 1.1.0 - 2026-12-20

### Features
- **Several doors, lights and motion sensors** (#5): `door`, `light` and `motion` take a list (entity ids or `{ entity, name }`), a tile each with its own name; the first door is drawn in the scene and makes the card's state, the other doors show as chips on the mini card while they are not closed. Found in an `area`: every light and every motion sensor. The *Light* button turns all the lights off when one is on, else all on.
- **Other entities** (#5): `entities` lists plugs, switches, sensors…, a tile each with its state; a tap turns a switch, light, fan or input boolean on or off, and opens any other entity's details.
- **When the door was last closed** (#5): a closed door's tile shows since when, as the motion tile does.
- The visual editor picks several doors, lights and motion sensors, and the other entities.

## 1.0.0 - 2026-12-20

### Features
- **Garage Card** (`custom:garage-card`): an illustrated garage — the house with its tiled roof, the sectional door raised to its position (sliding while it opens or closes), the workbench inside, the cars parked seen from the front and the ceiling light's cone while it is on; by night the scene dims and the lamps glow. Under it, a tile for the door (open for how long, closed, opening, closing), the vehicle, the light (a tap turns it on or off), the motion, the carbon monoxide and the temperature, the **parking bays** with two vehicles or more, and the *Open / Close door* and *Light* buttons.
- **CO alert** from `co_threshold` (35 ppm by default): the card turns red.
- **Auto-discovery** in an `area`, every role settable by hand; a door is a garage door cover or a contact sensor, a vehicle a device tracker, a person or a binary sensor.
- **Garage Mini Card** (`custom:garage-mini-card`): the illustrated header with the door, the vehicles and the light as chips, and a zoom to the full card.
- Visual editor for both cards, light and dark themes, 22 languages.
