## DP Custom Button Card

A high-fidelity, neumorphic Lovelace card for Home Assistant with dynamic color-reactive glow effects. A standalone custom element (`custom:dp-custom-button-card`) — no `custom:button-card` dependency, no YAML templates, no build step. Just one JS file.

### What's Included (v2.2.0)

- **standard** — Neumorphic button with color-matched glow, icon/picture, badge, state dot, and Twinkly effect/palette blending
- **weather** — Animated rain drops, puddle ripples, and automatic day/night weather icons
- **climate** — Large temperature display, setpoint/humidity/mode footer, HVAC-action color tinting, optional ambient sensor
- **fireplace** — Animated CSS flame with drift/flicker, flat bottom tint, and High/Low/No-Heat level detection from any attribute or plain switch state
- **fan** — Icon spin scaled to fan speed (percentage/speed/preset_mode aware) with a percentage or friendly-label readout
- **Lock mode** — Double-tap-to-unlock with timed auto re-lock on any card type


### Requirements

- [Home Assistant](https://www.home-assistant.io/) with the Lovelace UI
- HACS optional — manual installation is supported

### Quick Start

After installation, add to your dashboard:

```yaml
type: custom:dp-custom-button-card
entity: light.living_room
name: Living Room
```

See the repository README for the full configuration reference.
