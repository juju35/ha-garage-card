# ha-garage-card

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-garage-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-garage-card/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-garage-card/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-garage-card/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-garage-card/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-garage-card/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-garage-card)](https://github.com/juju35/ha-garage-card/releases/latest)
[![jsDelivr](https://data.jsdelivr.com/v1/package/gh/juju35/vehicle-images/badge)](https://www.jsdelivr.com/package/gh/juju35/vehicle-images)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-garage-card/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/images/icon.svg" alt="Garage Card" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-garage-card">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

An illustrated Lovelace card for your **garage**: the door (open for how long, opening, closing), the vehicles parked inside, the light, the motion, the carbon monoxide and the temperature, in one scene that follows them.

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-garage-card&category=plugin)

| Card | Type | What it shows |
|---|---|---|
| [Garage](#screenshots) | `custom:garage-card` | The garage drawn in its header, then a tile per entity (door, vehicle, light, motion, CO, temperature), the parking bays with two vehicles or more, and the door and light buttons. |
| [Garage mini](#garage-mini) | `custom:garage-mini-card` | The illustrated header alone with the door and the vehicles as chips, and a zoom to the full card. |

| Door open | Closed |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-open.png" alt="Door open" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-closed.png" alt="Closed" width="400"> |

## Features

- **The doors**: open (and for how long), closed (and since when), opening or closing, from a garage door cover (its position raises the door in the scene) or from a door contact sensor; several doors get a tile each, the first one is drawn in the scene
- **The vehicles inside**: one tile for a single vehicle; with two vehicles or more, a **Parking bays** section with one bay each, parked (since when) or free; a vehicle is any device tracker, person or binary sensor (`home` / `on` = parked inside)
- **Lights, motion, CO, temperature**: one tile each, only for what the garage has, several lights and motion sensors included; a tap on a light's tile turns it on or off, the other tiles open their details
- **Other entities**: plugs, switches, sensors… listed in `entities`, a tile each with its state; a tap turns a switch, light, fan or input boolean on or off, and opens any other entity's details
- **Carbon monoxide alert**: from `co_threshold` (35 ppm by default) the card turns red, its badge and status pill too
- **Buttons**: *Open door* / *Close door* for a garage door cover, *Light* (tinted while on); outlined, never filled
- **Illustrated header**: the house with its tiled roof and gutter, the sectional door raised to its position, the workbench and the tool board inside, the cars parked seen from the front, the ceiling light's cone while the light is on; the door slides while it opens or closes; by night (the dark theme) the scene dims and the lamps glow
- **Auto-discovery**: give an `area` and the card finds the garage door, every light and motion sensor, the CO and temperature entities of that area (an entity's own area or its device's); every role can also be set by hand
- **Mini card**: the illustrated header with the door's state, the vehicles and the light as chips; its zoom button opens the full card in place
- Visual editor for both cards, light and dark themes, 22 languages, no external dependency

## Supported integrations

The card reads standard Home Assistant entities, whatever the integration behind them:

| Integration | What the card reads |
|---|---|
| [ESPHome](https://www.home-assistant.io/integrations/esphome/) (built in, e.g. ratgdo) | The garage door as a cover with its position, its light, motion and obstruction sensors |
| [Shelly](https://www.home-assistant.io/integrations/shelly/) (built in) | A garage door driven by a relay (cover) and its contact sensor |
| [Meross](https://github.com/krahabb/meross_lan) (Marketplace) | Meross smart garage door openers |
| [ZHA](https://www.home-assistant.io/integrations/zha/) / [Zigbee2MQTT](https://www.zigbee2mqtt.io/) | Door contact, motion, CO and temperature sensors |
| [Z-Wave](https://www.home-assistant.io/integrations/zwave_js/) (built in) | Garage door controllers and sensors |
| [Mobile App](https://www.home-assistant.io/integrations/mobile_app/) (built in) and car integrations | Vehicles as device trackers (`home` = parked inside) |

## Prerequisites

- Home Assistant 2024.8 or later
- At least a garage door (`cover` of class `garage`, or a door contact `binary_sensor`), or an `area` holding the garage's entities

<!-- ha-marketplace:exclude-start -->
## Installation

### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-garage-card&category=plugin)

Then click **Install** and restart Home Assistant.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-garage-card` — Type: **Dashboard**
3. Open **Garage Card** and click **Install**
4. Clear your browser cache and refresh

The Marketplace registers the dashboard resource for you: `/local/community/ha-garage-card/ha-garage-card.js`.

### Manual

1. Download `ha-garage-card.js` and the `ha-garage-card.i18n.*.js` translation files from the [latest release](https://github.com/juju35/ha-garage-card/releases/latest)
2. Copy them all to `/config/www/` (without the translation files, the cards show in English)
3. Go to **Settings → Dashboards → Resources** → Add resource:
   - URL: `/local/ha-garage-card.js`
   - Type: **JavaScript Module**
4. Clear your browser cache and refresh
<!-- ha-marketplace:exclude-end -->

## Configuration

Every option but `vehicles` is in the visual editor. In YAML:

```yaml
# Everything found in the garage area, one car
type: custom:garage-card
area: garage
vehicles:
  - entity: device_tracker.family_car
    name: Family car

# Every entity set by hand, two vehicles: the parking bays
type: custom:garage-card
title: Double garage
door:
  - cover.garage_door
  - entity: binary_sensor.side_door
    name: Side door
light:
  - light.garage
  - light.workbench
motion:
  - binary_sensor.garage_motion
  - binary_sensor.garage_back_presence
entities:
  - switch.compressor
  - entity: sensor.compressor_power
    name: Compressor power
co: sensor.garage_carbon_monoxide
temperature: sensor.garage_temperature
co_threshold: 50
vehicles:
  - device_tracker.family_car
  - entity: binary_sensor.van_in_garage
    name: Van

# Two lines on a phone dashboard
type: custom:garage-mini-card
area: garage
```

| Option | Type | Default | Description |
|---|---|---|---|
| `area` | string | | Both: the area whose garage door, lights, motion sensors, CO and temperature entities are used when not set below |
| `title` | string | `Garage` | Card title |
| `show_title` | boolean | `true` | Both: show the title |
| `show_subtitle` | boolean | `true` | Both: how long the door has been open, or what is inside, under the title |
| `navigation_path` | string | | Both: a tap on the header opens this dashboard path |
| `door` | string or list | found in `area` | Both: a garage door `cover` (class `garage`, `gate` or `door`), or a door contact `binary_sensor` (`on` = open); a list for several doors, each an entity id or `{ entity, name }` — the first one is drawn and makes the card's state |
| `light` | string or list | every light in `area` | Both: a `light` or a `switch`, or a list of them (entity ids or `{ entity, name }`); the *Light* button turns them all off when one is on, else all on |
| `motion` | string or list | every motion sensor in `area` | A motion, occupancy or presence `binary_sensor`, or a list of them (entity ids or `{ entity, name }`) |
| `co` | string | found in `area` | A carbon monoxide `sensor` (ppm) |
| `temperature` | string | found in `area` | A temperature `sensor` |
| `entities` | list | | Other entities (plugs, switches, sensors…), each an entity id or `{ entity, name, icon }`: a tile each; the editor picks the ids, `name` and `icon` are YAML only |
| `vehicles` | list | | YAML only. Both: the vehicles, each an entity id or `{ entity, name, model, paint }` (`model`, `paint`: a [car of the catalogue](#a-car-of-the-catalogue), in the visual editor once the vehicle is listed): a device tracker or a person (`home` = parked inside) or a binary sensor (`on`); two or more show the parking bays |
| `co_threshold` | number | `35` | Both: the CO level (ppm) from which the card turns red |
| `show_actions` | boolean | `true` | The *Open / Close door* and *Light* buttons |
| `illustration` | boolean | `true` | Both: the illustrated header (`false`: the classic header) |
| `illustration_theme` | string | `auto` | Both: `auto` (follows the Home Assistant theme: night with a dark theme, day with a light theme), `day` or `night` |
| `animations` | boolean | `true` | Both: the door slides while it opens or closes. `false` stops everything that moves in this card, its transitions too |
| `zoom` | boolean | `true` | Mini card: the zoom button |
| `language` | string | Home Assistant's | Advanced: one of the [languages](#translations) |

### A car of the catalogue

Each vehicle can be drawn as the real one: one of the 456 cars of [juju35/vehicle-images](https://github.com/juju35/vehicle-images), in a factory paint or any other colour. It is parked sideways, in the place of the car seen from the front.

[Browse the catalogue](https://juju35.github.io/vehicle-images/) for its id and its paints, or [ask for a missing model](https://github.com/juju35/vehicle-images/issues/new?template=model_request.yml). The visual editor has it too, under the options: one picker per vehicle of the YAML.

```yaml
type: custom:garage-card
area: garage
vehicles:
  - entity: device_tracker.family_car
    name: Family car
    model: renault-espace
  - entity: device_tracker.van
    name: Van
    model: renault-captur
    paint: "#335688"          # optional: the drawing's own paint by default
```

The drawings are served by [jsDelivr](https://www.jsdelivr.com): the card loads the one it shows, the browser then keeps it. Without internet access the card draws its own car instead. A card without a chosen car never contacts jsDelivr.

## Screenshots

| Door open | Closed |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-open.png" alt="Door open" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-closed.png" alt="Closed" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-open-dark.png" alt="Door open, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-closed-dark.png" alt="Closed, dark" width="400"> |

| Two vehicles: the parking bays | CO alert | Narrow |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-two.png" alt="Two vehicles: the parking bays" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-co.png" alt="CO alert" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-narrow.png" alt="Narrow" width="300"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-two-dark.png" alt="Two vehicles: the parking bays, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-co-dark.png" alt="CO alert, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-narrow-dark.png" alt="Narrow, dark" width="300"> |

| Several doors, lights and motion sensors, other entities |
|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-more.png" alt="Several doors, lights, motion sensors and other entities" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-more-dark.png" alt="Several doors, lights, motion sensors and other entities, dark" width="400"> |

**Door animation**: the door slides up while it opens and down while it closes (still with `animations: false`, or when the system asks for reduced motion).

| Door opening |
|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-opening.gif" alt="Door opening" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-opening-dark.gif" alt="Door opening, dark" width="400"> |

**A car of the catalogue** (`model`):

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-catalogue.png" alt="A car of the catalogue in the garage" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-catalogue-dark.png" alt="A car of the catalogue in the garage, dark" width="400"> |

### Garage mini

| Mini, door open | Mini, closed | Mini, zoomed in |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-mini-open.png" alt="Mini, door open" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-mini-closed.png" alt="Mini, closed" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-mini-zoom.png" alt="Mini, zoomed in" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-mini-open-dark.png" alt="Mini, door open, dark" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-mini-closed-dark.png" alt="Mini, closed, dark" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-garage-card/main/screenshots/garage-mini-zoom-dark.png" alt="Mini, zoomed in, dark" width="400"> |

## How it works

- **Entities**: each role's option, else the entity of the right domain and device class in `area` (the first door, every light — else the first switch — and every motion sensor) (an entity's own area or its device's), hidden and diagnostic entities left out; without an area, an entity whose id or name says *garage*
- **Door**: a cover's state (`open`, `opening`, `closing`, `closed`) and its `current_position`; a contact sensor is open when `on`; the time since its last change shows while it is open and once it is closed (when it was last closed), and goes on every minute
- **Vehicles**: parked inside when their entity reads `home`, `on`, `parked` or `present`; a bay shows the time it was parked
- **Status**: CO alert (red) above `co_threshold`, else opening / closing (amber), open (blue), closed (green), unavailable (grey)
- **Actions**: the door buttons call `cover.open_cover` / `cover.close_cover`, a light's tile and the button for one light `homeassistant.toggle` (several lights: `homeassistant.turn_off` / `turn_on` on all of them), a switch, fan or input boolean of `entities` `homeassistant.toggle`; every other tile opens the entity's details

## Development

```bash
npm install
npm run build        # stamps the version of package.json into dist/ha-garage-card.js
npm run check        # builds and checks the bundle (run in CI)
npm test             # unit tests
npm run screenshots  # renders the cards with a mock garage into screenshots/ (and the GIFs, needs ffmpeg)
```

The source is split into ES modules under `src/shared/` (entry `src/shared/index.js`) and the cards in `src/garage-card.js`; `npm run build` assembles them (`scripts/bundle.mjs`) into the single file the Marketplace serves. The **Screenshots** workflow renders the captures on every pull request touching the sources and commits them on its branch.

`dist/` is not committed: `npm run build` creates it locally, CI builds it on every push, and the release workflow attaches the built files to the release, which is where the Marketplace installs them from.

### Releasing

1. Bump `version` in `package.json` and run `npm install` (`package-lock.json`)
2. Add a `## <version> - <date>` section at the top of [CHANGELOG.md](https://github.com/juju35/ha-garage-card/blob/main/CHANGELOG.md)
3. Merge to `main`, then run the **Release** workflow by hand (`gh workflow run release.yml`): it builds the card, creates the tag and the GitHub release with the changelog sections as notes, and attaches `ha-garage-card.js` and its translation files

## Translations

The cards follow the language of Home Assistant. Currently supported:

| Language | Code |
|---|---|
| Français | `fr` |
| English | `en` |
| Deutsch | `de` |
| Español | `es` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Српски | `sr` |
| Srpski (latinica) | `sr-Latn` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Contributions for additional languages are welcome!

## License

[MIT](https://github.com/juju35/ha-garage-card/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
