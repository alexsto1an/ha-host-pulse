# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.2] - 2026-12-30

### Added

- The README says when to use Host Pulse and when Home Assistant's own Glances integration is enough.

## [1.0.1] - 2026-12-23

### Added

- The README says how AI helped build Host Pulse.

## [1.0.0] - 2026-12-23

The first release.

### Added

- **The integration.** Add a machine that runs Glances 4 or 5 by its address. It is read every two seconds while a card is on screen, and once a minute otherwise.
- **Sensors you choose.** The machine's processor, memory, swap, load, network and disk activity; disks; temperatures, fans and batteries; graphics cards; network interfaces; containers. The same form is under Configure later.
- **The Host Pulse card.** One machine in detail: a live graph with a bar per core, the numbers you choose, disks, network and disk activity, and a popup with containers and the busiest processes. Point at the graph, drag along it or use the arrow keys, and the card shows the readings of that moment.
- **The Fleet card.** A row per machine, the ones that need attention first, as a list or one line.
- **The Containers card.** What runs in Docker, Podman or LXD, and what stopped, as a list, tiles or one line.
- **The Events card.** What was off, restarted, stopped, full, busy or hot in the last 30 days, and for how long.
- **The UPS card.** One unit from Home Assistant's NUT integration: its charge, the time left, the load, its voltages, the mains frequency, any alarm, the beeper and the machines it feeds.
- **UPS units on the other cards.** Link a machine to the UPS that feeds it. The Host Pulse card shows its battery or load and any alarm, the Fleet card says which machines run from one, and the Events card keeps power cuts.
- **An estimated charge and time left.** For a UPS that tells NUT no charge, the cards show one estimated from the battery's voltage. During a power cut they also estimate the time left, from how fast the charge falls. Both are marked as estimates.
- **A visual editor for every card.**

[Unreleased]: https://github.com/alexsto1an/ha-host-pulse/compare/v1.0.2...HEAD
[1.0.2]: https://github.com/alexsto1an/ha-host-pulse/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/alexsto1an/ha-host-pulse/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/alexsto1an/ha-host-pulse/releases/tag/v1.0.0
