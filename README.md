# OpenFront.io - Control Panel Enhancement (Userscript)

Two badges show troop counts as percentages of capacity.

- **Current troops %** appears on the troop bar.
- **→ Remaining %** estimates what you’d keep after one attack at the selected
  ratio. It uses the unrounded troop count and rounds the number sent down to
  the nearest tenth of a troop. Look beside the slider or ratio label, or on
  the ratio button.

Badge tooltips abbreviate large troop counts and show percentages to one
decimal place. The current badge also lists capacity, and the remaining badge
lists the attack ratio.

The badges update with the panel, including slider and hotkey changes. In the
replay viewer, only the current percentage appears beside the player stats.

Ticks on the troop bar’s color band mark the thresholds below. The ★ at 42%
marks the approximate peak of troop growth.

**OpenFront.io - Troop Metrics Display** includes the same badges. Its current
badge toggles capacity on map labels when clicked. If both scripts run, the
first to load controls the badges. Calling its `destroy()` method lets the
other take over. For this script, use `window.openfront.controlPanelEnhancement.destroy()`.

## Screenshots

![At 38% of capacity, a 20% attack leaves 31%.](assets/screenshots/control-panel-after-1.png)

![At 82% of capacity, a 68% attack leaves 26%.](assets/screenshots/control-panel-after-2.png)

## Thresholds & colors

Badge colors use the displayed percentage, rounded to the nearest whole number.
The current badge and the band indicate relative troop growth.

|   Current troops | Remaining troops | Color                                                                                |
| ---------------: | ---------------: | :----------------------------------------------------------------------------------- |
|    < 9% or > 82% |             < 9% | ![Critical (red)](https://img.shields.io/badge/Critical-f87171?style=flat-square)    |
|  9–17% or 71–82% |            9–17% | ![Warning (orange)](https://img.shields.io/badge/Warning-fb923c?style=flat-square)   |
| 18–22% or 65–70% |           18–22% | ![Caution (yellow)](https://img.shields.io/badge/Caution-eab308?style=flat-square)   |
| 23–30% or 55–64% |  23–30% or ≥ 55% | ![Good (green)](https://img.shields.io/badge/Good-22c55e?style=flat-square)          |
|           31–54% |           31–54% | ![Excellent (cyan)](https://img.shields.io/badge/Excellent-22d3ee?style=flat-square) |

## Install

This guide covers v0.1.0. Install a userscript manager such as Tampermonkey
or Violentmonkey, then choose one source.

- **Published release** — Install from [Greasy Fork](https://greasyfork.org/en/scripts/563121-openfront-io-control-panel-enhancement)
  and keep auto-updates enabled.
- **Local checkout** — Use this option if Greasy Fork lists an older version.
  Create a script in your manager, replace the template with the contents of
  [`openfront-control-panel-enhancement.user.js`](openfront-control-panel-enhancement.user.js)
  and save it.

## Supported sites

- `https://*.openfront.io/*`
- `https://*.openfront.dev/*`

## License

MIT
