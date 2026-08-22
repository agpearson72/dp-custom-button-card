# DP Custom Button Card

A high-fidelity, neumorphic Lovelace card for [Home Assistant](https://www.home-assistant.io/) with dynamic color-reactive glow, Twinkly effect/palette blending, animated weather effects, climate-aware tinting, an animated fireplace flame, and speed-based fan spin.

Unlike the original `custom:button-card` template project this was converted from, DP Custom Button Card is a **standalone custom card** (`custom:dp-custom-button-card`) — no `custom:button-card` dependency, no YAML templates, no build step. Just one JS file.

> **Current release: v2.2.0.** All five card variants — `standard`, `weather`, `climate`, `fireplace` (animated flame), and `fan` (speed spin) — are fully implemented, along with the lock mode described below.

## Card Types

| `card_type` | Description | Status in v2.2.0 |
|---|---|---|
| `standard` (default) | Neumorphic button with dynamic glow, icon/picture, badge, state dot, and Twinkly-aware color matching | ✅ Implemented |
| `weather` | Adds animated rain drops, puddle/ripple effects, and automatic day/night icon switching | ✅ Implemented |
| `climate` | Large temperature readout, setpoint/humidity/mode footer, and HVAC-action color tinting | ✅ Implemented |
| `fireplace` | Animated CSS flame (drift + flicker), flat bottom tint, and High/Low/No-Heat level detection from any attribute or plain switch state | ✅ Implemented |
| `fan` | Icon spin whose duration scales with fan speed, plus a percentage/label readout in the state row | ✅ Implemented |

## Prerequisites

- [Home Assistant](https://www.home-assistant.io/) with the Lovelace UI
- [HACS](https://hacs.xyz/) (optional — manual installation is also supported)

## Installation

### Via HACS

1. Open HACS in your Home Assistant instance
2. Click the **⋮** menu (top right) → **Custom repositories**
3. Add this repository URL:
   ```
   https://github.com/agpearson72/dp-custom-button-card
   ```
4. Find **DP Custom Button Card** in the HACS store and click **Download**
5. Go to **Settings → Dashboards → ⋮ → Resources** and confirm `dp-custom-button-card.js` was added automatically as a **JavaScript Module**. If it wasn't, add it manually:
   - URL: `/hacsfiles/dp-custom-button-card/dp-custom-button-card.js`
   - Type: **JavaScript Module**
6. Refresh your browser (hard refresh, e.g. Ctrl+Shift+R)

### Manual Installation

1. Download `dist/dp-custom-button-card.js` from the latest release
2. Copy it to `config/www/dp-custom-button-card.js`
3. Add it as a resource in **Settings → Dashboards → ⋮ → Resources**:
   - URL: `/local/dp-custom-button-card.js`
   - Type: **JavaScript Module**
4. Refresh your browser

## Quick Start

```yaml
type: custom:dp-custom-button-card
entity: light.living_room
name: Living Room
```

### Weather Card

```yaml
type: custom:dp-custom-button-card
card_type: weather
entity: weather.home
name: Weather
variables:
  weather_condition_entity: weather.home
  weather_rain_entity: sensor.rain_gauge
```

### Climate / Thermostat Card

```yaml
type: custom:dp-custom-button-card
card_type: climate
entity: climate.living_room
name: Thermostat
variables:
  show_setpoint: true
  show_humidity: true
```

> **Why `card_type` and not `type`?** Home Assistant reserves the top-level `type: custom:dp-custom-button-card` key to select the custom element itself, and passes your whole config — including that literal string — into the card. So the card can't reuse `type` internally for its own variant; it uses `card_type` instead.

### Fireplace Card

The flame glow and label ("High"/"Low"/"No Heat") are driven by matching the entity's state (or a `fireplace_attr`/`preset_mode`/`flame`/`level` attribute) against `fireplace_high_states`/`fireplace_low_states`/`fireplace_noheat_states`. Plain switches work out of the box — state `on` renders as "No Heat" with an orange flame. The icon defaults to `mdi:fire` and takes on the active level's color; all flame motion is pure CSS (no JS timers) and fully tunable via variables.

```yaml
type: custom:dp-custom-button-card
card_type: fireplace
entity: switch.fireplace
name: Fireplace
```

For a multi-level fireplace, point it at an entity whose attribute carries the level (e.g. an `input_select`, or any entity exposing a `preset_mode`):

```yaml
type: custom:dp-custom-button-card
card_type: fireplace
entity: input_select.fireplace_mode
name: Fireplace
variables:
  flame_speed: '3.2s'          # slower drift
  fireplace_high_states: ['high', 'hi']
```

### Fan Card

Fan cards hide the entity picture by default (set `show_entity_picture: true` to bring it back) and show a speed readout in the state row — the raw percentage, or a friendly label from `fan_speed_labels`. The icon spins while the fan is on, with duration scaling by speed tier (`fan_spin_low`/`med`/`high`). Speed is resolved automatically from the modern `percentage`, legacy `speed`, or `preset_mode` attribute (force one with `fan_value_attr`). Tapping toggles `fan_control_entity` when set — handy for fans driven through a switch — otherwise it toggles the fan entity itself, unless you supply your own `tap_action`.

```yaml
type: custom:dp-custom-button-card
card_type: fan
entity: fan.bedroom
name: Bedroom Fan
variables:
  fan_control_entity: switch.bedroom_fan   # tap toggles the controlling switch
```

## Configuration Reference

### Top-Level Options

| Option | Default | Description |
|---|---|---|
| `entity` | *(required)* ¹ | Entity ID to render. ¹ Not enforced on `standard` cards (a placeholder button renders if omitted); a `weather` card may instead rely solely on `variables.weather_condition_entity`. |
| `card_type` | `standard` | Card variant: `standard`, `weather`, `climate`, `fireplace`, or `fan` (not to be confused with Lovelace's own `type: custom:dp-custom-button-card`) |
| `name` | entity's `friendly_name` | Title text |
| `label` | `''` | Small caption text under the main content |
| `show_label` | `true` | Show/hide the `label` |
| `show_state` | `true` | Show/hide the state/subtitle row (`standard` and `weather` types) |
| `show_entity_picture` | `true` | Whether to resolve and show an entity picture |
| `entity_picture` | *(from entity)* | Force a specific picture URL |
| `icon` | *(auto)* | Force a specific icon |
| `aspect_ratio` | `1/1` | Card aspect ratio |
| `size` | `28px` | Icon/picture size (all types except `climate`, which uses `variables.icon_size_css`) |
| `tap_action` | `{ action: 'toggle' }` | Action on tap — executed by the card; see [Actions](#actions) |
| `hold_action` | `{ action: 'more-info' }` | Action on hold (right-click / long-press); see [Actions](#actions) |
| `lock` | *(disabled)* | Lock mode settings (`enabled`, `duration`); see [Lock Mode](#lock-mode) |
| `variables` | *(see below)* | Card-specific variables |
| `twinkly_effect_map` | *(see below)* | Map of Twinkly effect name → solid glow color |
| `twinkly_effect_palettes` | *(see below)* | Map of Twinkly effect name → multi-color palette array |
| `styles` | `{}` | Per-element CSS overrides (see [Style Overrides](#style-overrides)) |
| `extra_styles` | `''` | Raw CSS injected into the card's `<style>` block |

> **Note:** v1 template options such as `hold_time` do not exist in the standalone card. Hold is triggered by right-click/long-press rather than a timed press (see [Actions](#actions)).

Any string value anywhere in the config (including inside `variables`) may be a `[[[ ]]]` JS template, evaluated with `entity`, `states`, `hass`, `variables`, `user`, and `config` in scope — the same convention used by `custom:button-card`:

```yaml
variables:
  badge: "[[[ return states['sensor.open_windows'].state > 0 ? states['sensor.open_windows'].state : '' ]]]"
```

### `variables` — Base (all types)

| Variable | Default | Description |
|---|---|---|
| `accent` | `var(--accent-color)` | Accent color for glow and active states |
| `picture` | `null` | Entity picture URL |
| `subtitle` | `''` | Static state-row text (overrides auto-generated text) |
| `badge` | `''` | Badge text shown in the top-right corner |
| `show_state_dot` | `false` | Show a colored status indicator dot |
| `icon_name` | `null` | Force a specific icon (overrides entity icon) |
| `icon_on` / `icon_off` | `null` | Icons for active/inactive states |
| `icon_align` | `center` | Icon horizontal alignment: `center`, `left`, or `right` |
| `icon_color_matches_light` | `true` | Match icon color to a light's RGB/HS/color-temp |
| `show_gloss` | `false` | Show a top gloss highlight layer |
| `gloss_top_opacity` | `0.18` | Opacity of the gloss gradient at the top edge |
| `gloss_mid_opacity` | `0.06` | Opacity of the gloss gradient at its mid stop |
| `gloss_mid_stop` | `25` | Position (%) of the gloss gradient's mid stop |
| `gloss_break_stop` | `46` | Position (%) where the gloss fades to transparent |
| `glow_for_non_lights` | `true` | Show glow for non-light entities when active |
| `glow_non_light_color` | `var(--accent-color)` | Glow color for non-light entities |
| `glow_non_light_opacity` | `0.35` | Glow opacity for non-light entities |
| `glow_active_states` | `on,open,opening,closing,playing,heating,cooling` | Comma-separated states that activate the glow |
| `glow_origin_x` / `glow_origin_y` | `50` / `88` | Glow radial gradient origin (%) |
| `glow_radius_x` / `glow_radius_y` | `120` / `90` | Glow radial gradient radius (%) |
| `glow_falloff` | `65` | Glow fade-out distance (%) |
| `twinkly_members` | `[]` | Entity IDs to check for Twinkly group color/effect detection |
| `twinkly_multi_mode` | `blend` | How to render multi-color palettes (`blend`) |
| `icon_size_css` | `clamp(18px, 5.5vw, 26px)` | Icon size (climate type) |
| `name_font_css` | `14px` | Name font size |
| `state_font_css` | `12px` | State/subtitle font size |
| `label_font_css` | `11px` | Label font size |
| `temp_font_css` | `clamp(20px, 7.0vw, 38px)` | Temperature readout font size (climate) |
| `set_font_css` | `clamp(10px, 2.8vw, 14px)` | Setpoint/footer font size (climate) |
| `sub_font_css` | `clamp(10px, 2.4vw, 13px)` | Sub-footer font size (climate) |

### `variables` — `weather` Type

| Variable | Default | Description |
|---|---|---|
| `weather_icon` | `''` | Force a specific weather icon |
| `weather_condition_entity` | `''` | Entity ID to read the weather condition from |
| `weather_precip_entity` | `''` | Precipitation sensor entity ID (used as icon fallback) |
| `weather_fallback_icon` | `mdi:weather-partly-cloudy` | Fallback icon when condition can't be resolved |
| `weather_use_daynight` | `true` | Switch icons for day/night based on `sun.sun` |
| `weather_rain_enabled` | `false` | Force the rain animation on |
| `weather_rain_entity` | `''` | Entity that triggers rain when active/numeric > 0 |
| `weather_rain_color` | `#4fc3f7` | Rain drop and puddle color |
| `weather_puddle_height` | `6` | Puddle height (%) |
| `weather_rain_drops` | `16` | Number of rain drops (clamped to 4–40) |
| `weather_rain_speed` | `1.2` | Rain animation time scale — each drop's fall duration is this value × (0.6–1.5 s), so **higher values make the rain slower** |
| `weather_disable_base_glow` | `true` | Hide the base glow layer for weather cards |

### `variables` — `climate` Type

| Variable | Default | Description |
|---|---|---|
| `ambient_sensor` | `null` | Separate temperature sensor entity ID (overrides `current_temperature`) |
| `show_setpoint` | `true` | Show target temperature in the footer |
| `show_humidity` | `false` | Show humidity in the footer |
| `show_mode` | `false` | Show the HVAC state in the footer (only if `show_humidity` is off) |
| `heat_color` | `#ff7a3d` | Tint/icon color while heating |
| `cool_color` | `#3b82f6` | Tint/icon color while cooling |
| `auto_color` | `#a855f7` | Tint/icon color in auto mode |
| `fan_color` | `#22c55e` | Tint/icon color in fan mode |
| `dry_color` | `#f59e0b` | Tint/icon color in dry mode |
| `idle_color` | `rgba(255,255,255,0.06)` | Background tint when idle |
| `off_color` | `rgba(255,255,255,0.04)` | Background tint when off |
| `unavailable_color` | `#777` | Background tint when unavailable |
| `bg_tint_alpha` | `0.18` | Background tint opacity |

### `variables` — `fireplace` Type

| Variable | Default | Description |
|---|---|---|
| `fireplace_attr` | `null` | Attribute to read the flame level from (falls back to `preset_mode`, `flame`, `level`, then entity state) |
| `fireplace_high_states` | `[high, hi, max, on_high, on hi, 3]` | Values considered "High" |
| `fireplace_low_states` | `[low, lo, min, on_low, on low, 2]` | Values considered "Low" |
| `fireplace_noheat_states` | `[on, 1]` | Values considered "No Heat" (flame visible, no heat output) |
| `fireplace_high_color` | `#ff3b3b` | Icon/glow color for "High" |
| `fireplace_low_color` | `#ff3b3b` | Icon/glow color for "Low" |
| `fireplace_noheat_color` | `#ff9900` | Icon/glow color for "No Heat" |
| `fireplace_full_glow` | `true` | Layer a flat background tint under the moving flame glow |
| `fireplace_glow_alpha` | `0.26` | Opacity of the flat background tint (when `fireplace_full_glow` is on) |
| `flame_enabled` | `true` | Enable the flame move/flicker animation |
| `flame_speed` | `2.8s` | Flame movement animation duration |
| `flame_flicker_speed` | `1.3s` | Flame flicker animation duration |
| `flame_move_y_min` / `flame_move_y_max` | `0%` / `-4%` | Vertical translation range of the flame animation |
| `flame_scale_min` / `flame_scale_max` | `1` / `0.95` | Vertical scale range of the flame animation |
| `flame_flicker_min` / `flame_flicker_max` | `0.92` / `1.08` | Brightness range of the flicker animation |

### `variables` — `fan` Type

| Variable | Default | Description |
|---|---|---|
| `fan_control_entity` | `false` | Override entity ID used for the tap-to-toggle action (defaults to `entity`) |
| `fan_on_color` | `rgb(34,197,94)` | Icon color when on |
| `fan_off_color` | `var(--secondary-text-color)` | Icon color when off |
| `fan_unavailable_color` | `rgb(255,0,0)` | Icon color when unavailable |
| `fan_speed_labels` | `{33: Low, 66: Medium, 100: High}` | Map of percentage → label shown in place of the raw `%` |
| `fan_spin_low` / `fan_spin_med` / `fan_spin_high` | `2.3s` / `1.2s` / `.5s` | Icon spin duration at low/medium/high speed |
| `fan_low_threshold` / `fan_med_threshold` | `33` / `66` | Percentage thresholds for low/medium speed tiers |
| `fan_value_attr` | `auto` | Attribute to read speed from: `auto`, `percentage`, `speed`, or `preset_mode` |
| `fan_glow_color` | `#22c55e` | Glow color while on |
| `fan_glow_alpha` | `0.3` | Glow opacity while on |

### Twinkly Effect Color Maps

`twinkly_effect_map` and `twinkly_effect_palettes` are **top-level config keys** (not under `variables`). Supplying either merges your entries on top of the built-in defaults (`carnival`, `rainbowvortex`, `rainbowpetri`, `plasma`, `3d flag`, `us bounce`, `usa flag`, `vertical flag`, `unicorn sun`, `glow`, `bright twinkle`):

```yaml
type: custom:dp-custom-button-card
entity: light.twinkly_tree
variables:
  twinkly_members:
    - light.twinkly_tree
twinkly_effect_map:
  my_custom_effect: "#ff0000"
twinkly_effect_palettes:
  my_custom_effect: ["#ff0000", "#00ff00", "#0000ff"]
```

The active entity's (or any `twinkly_members` entity's) `effect`/`movie`/`playlist` attribute is matched against these maps (case-insensitive substring match) to color the glow. `twinkly_effect_map` drives the solid under-glow; `twinkly_effect_palettes` drives the multi-color blended glow when `twinkly_multi_mode: blend`.

### Style Overrides

`styles` follows the same shape as `custom:button-card`'s `styles:` block — each key is an array of single-property objects applied as inline CSS to that element:

```yaml
styles:
  card:
    - border-radius: 12px
  name:
    - font-weight: bold
    - color: white
```

Supported keys: `card`, `icon`, `img_cell`, `entity_picture`, `name`, `state`, `label`, `badge`.

## Actions

Tap and hold actions are **executed by the card itself** — they are not forwarded to Lovelace as `hass-action` events. Supported action types:

| Action | Config keys | Behavior |
|---|---|---|
| `none` | — | Do nothing (no haptic) |
| `toggle` | optional `entity` override | Calls `<domain>.toggle` on the card's entity (or the action's own `entity`) |
| `more-info` | optional `entity` override | Opens the more-info popup for the entity |
| `call-service` / `perform-action` | `service` or `perform_action` (`domain.service`), `data`/`service_data`, `target` | Calls an arbitrary Home Assistant service |
| `navigate` | `navigation_path`, `navigation_replace` | Navigates to another dashboard view |
| `url` | `url_path`, `new_tab` (default `true`) | Opens a URL in a new tab, or the same tab with `new_tab: false` |

Any other action type is silently ignored.

- **Tap** — click/tap, or press `Enter`/`Space` while the card has keyboard focus.
- **Hold** — right-click on desktop, long-press on touch devices. There is no configurable hold delay (the v1 template's `hold_time` option does not exist in the standalone card).
- **Haptics** — every real action dispatches a bubbling `haptic` event: `light` for taps and `medium` for holds by default; override per-action with `tap_action.haptic` / `hold_action.haptic`.

## Lock Mode

Protect a button so it only fires after an explicit double-tap (useful on touch dashboards to prevent accidental toggles):

```yaml
type: custom:dp-custom-button-card
entity: light.kitchen
name: Kitchen
lock:
  enabled: true
  duration: 5   # seconds the card stays unlocked after a double-tap (default 5; 0 = stay unlocked)
```

- While **locked**, taps play a shake animation and do nothing. The card is dimmed and shows a lock badge in the top-left corner.
- A **double-tap** (two taps within 350 ms) unlocks the card for `duration` seconds, after which it automatically re-locks. With `duration: 0` the card stays unlocked until the dashboard reloads.
- While **unlocked**, a single tap fires the real action and immediately re-locks; an amber pulse around the card indicates the armed (unlocked) state.
- Lock state lives on the element, so it survives config edits within a session.

## Layout Tips

These cards look best in a grid layout:

```yaml
type: grid
columns: 3
square: true
cards:
  - type: custom:dp-custom-button-card
    entity: light.kitchen
    name: Kitchen
  - type: custom:dp-custom-button-card
    entity: light.bedroom
    name: Bedroom
  - type: custom:dp-custom-button-card
    entity: switch.tv
    name: TV
    icon: mdi:television
```

## Development

`dist/dp-custom-button-card.js` is the entire card — there is no build step or template source file. Edit it directly and bump the version comment at the top of the file (currently **v2.2.0**).

### Project Structure

```
├── dist/
│   └── dp-custom-button-card.js   ← the card (hand-edited, no build step)
├── hacs.json                      ← HACS manifest
├── info.md                        ← HACS store description
└── README.md
```

## Troubleshooting

**"Custom element doesn't exist: dp-custom-button-card"**

1. Confirm the resource is registered under **Settings → Dashboards → ⋮ → Resources** with type **JavaScript Module**
2. Hard-refresh your browser (Ctrl+Shift+R) to bypass cached JS
3. Check the browser console (F12) for template compile/eval errors logged as `DP Custom Button Card: ...`

**Weather rain not animating?**

Make sure `weather_rain_entity` points to an entity whose state is a positive number, or one of `on`/`wet`/`raining`/`rain`/`true`/`detected` — or set `weather_rain_enabled: true` to force it on.

**Hold action never fires?**

Hold is right-click on desktop or long-press on touch — it is not a timed left-click press-and-hold.

**Some values look stale until the main entity changes.**

The card re-renders only when its primary `entity`'s state object changes. Values derived from *other* entities — climate's `ambient_sensor`, the weather rain sensor, day/night icon switching (`sun.sun`), Twinkly group members, or `[[[ ]]]` templates that read other entities — refresh on the next change of the primary entity (or after a dashboard reload).
