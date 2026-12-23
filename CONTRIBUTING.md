# Contributing to Host Pulse

Thanks for helping. Bug reports, ideas and pull requests are all welcome, and none of them have to be big.

## Ways to help

**Report a bug.** Open an issue with:

- your Home Assistant version and Host Pulse version
- the Glances version, and how it runs (Docker, a service, which system)
- what you expected, and what happened instead
- the lines in **Settings → System → Logs** that mention `host_pulse`
- for something a card shows: its YAML, a screenshot, and the browser and device

The README's [troubleshooting](README.md#troubleshooting) section covers the common problems.

**Suggest an idea.** Open an issue that describes what you'd like Host Pulse to read, show or do, and why.

**Fix or build something.** Read on.

## Set up

```bash
git clone https://github.com/alexsto1an/ha-host-pulse.git
cd ha-host-pulse
npm install
python3.14 -m venv .venv && .venv/bin/pip install --group dev
```

| Command                                        | What it does                                                         |
| ---------------------------------------------- | -------------------------------------------------------------------- |
| `npm run dev`                                  | Serves the cards on sample machines, at `/dev/index.html`            |
| `npm run build`                                | Type-checks, and builds the cards into the integration's folder      |
| `npm test`                                     | Runs the cards' tests (Vitest)                                       |
| `npm run lint`, `npm run format`               | ESLint and Prettier                                                  |
| `npm run demo`                                 | Builds the live demo and the setup guide into `_site/`               |
| `npm run demo:dev`                             | Serves the demo while you work on it                                 |
| `.venv/bin/pytest`                             | Runs the integration's tests                                         |
| `.venv/bin/ruff check custom_components tests` | Lints the integration; `ruff format` formats it                      |
| `docker compose -f dev/ha/compose.yml up -d`   | A Home Assistant on `http://localhost:18124`, beside Glances 4 and 5 |

## Try a change on sample machines

`npm run dev` shows the cards on made-up machines, without Home Assistant. Its options live in the address: `?theme=dark|light|custom`, `width=280`, `motion=reduced`, `only=atlas|fleet|containers|events`, `many=20`, `past=sparse|outage`, and any of a card's settings as `config={"main":"memory"}`.

The [live demo](https://alexsto1an.github.io/ha-host-pulse/) is the same cards on the same machines: `npm run demo:dev`.

## Try a change in Home Assistant

`dev/ha/compose.yml` starts Home Assistant with the integration mounted from this folder, and Glances 4 and 5 beside it as `glances4` and `glances5`, port 61208. Restart the Home Assistant container after a change to the integration, and run `npm run build` and reload the browser after a change to the cards.

## How the code is organised

```
custom_components/host_pulse/
├── __init__.py, config_flow.py   # Setting up a machine, and the sensor picker
├── coordinator.py                # Reads a machine, fast while a card looks
├── sources/base.py               # What reading a machine means: find, read, history, containers, processes
├── sources/glances/              # Glances 4 and 5: the client, and the reader that makes one shape of both
├── model.py                      # A reading, as the rest of the integration sees it
├── containers.py, events.py      # The containers that stopped, and what happened
├── websocket.py                  # What the cards subscribe to
├── sensor.py, catalog.py         # The sensors, and what a machine offers
├── brand/                        # The icon
└── frontend/host-pulse.js        # The built cards, served by the integration

src/
├── card/                         # The cards, their editors and styles
├── data/                         # The feed from Home Assistant, and what the cards make of it
├── ha/                           # The little the cards need of Home Assistant
└── motion/                       # Graphs and rolling numbers

dev/                              # The sample machines and the harness
demo/                             # The live demo, the setup guide and the README's pictures
test/, tests/                     # Vitest for the cards, pytest for the integration
```

[How Host Pulse works](docs/how-it-works.md) has the messages between the cards and the integration, where Glances 4 and 5 differ, and how events are made.

## Make a change

1. Branch from `main`.
2. Make your change, and add or update tests: `test/` for the cards, `tests/` for the integration.
3. Run `npm run lint`, `npm test`, `.venv/bin/ruff check custom_components tests` and `.venv/bin/pytest`.
4. After a change in `src/`, run `npm run build` and commit the rebuilt `custom_components/host_pulse/frontend/host-pulse.js` with it. An install takes the committed file, so CI rejects a pull request whose bundle doesn't match a fresh build.
5. Words in the setup forms are written in `strings.json` and copied to `translations/en.json`. The two have to be the same.
6. Add a line under **Unreleased** in [CHANGELOG.md](CHANGELOG.md) for anything a user would notice.
7. If you change an option, a default or a behaviour, update the README's tables to match.

Pictures in the README come from the sample machines, never from a real one: `node docs/images/render.mjs`, with `npm run demo:dev -- --port 5187` running. The icon is `docs/brand/icon.svg`, rendered by `node docs/brand/render.mjs`.

## Open a pull request

- **Target:** open it against `main`.
- **Description:** say what changed and why.
- **Visual changes:** add a before-and-after screenshot and the card's YAML.
- **CI:** it lints, tests and builds the cards and the integration, and checks that the committed bundle is fresh. A second workflow, **Validate**, runs HACS's validation and hassfest. Both have to keep passing for Host Pulse to stay in the catalog the Marketplace and HACS share.

## Guidelines

- **Light on the machines.** Ask a machine only for what a card shows, and fast only while one is on screen.
- **The cards never see Glances.** They get the shapes in `src/data/types.ts`. What differs between Glances 4 and 5 stays in `sources/glances/`.
- **Motion and accessibility.** Respect reduced motion, keep text readable in light and dark themes, and keep every control reachable by keyboard.
- **Dependencies.** Add no new runtime dependencies. Lit, bundled into the cards, is the only one, and the integration has none.
- **Safety.** Text that comes from a machine (names of containers, processes, disks) is only ever shown as text.
- **Writing.** In comments, the CHANGELOG and the docs, say plainly what the code does.

## Releasing

This section is for maintainers. A release starts from a pushed `vX.Y.Z` tag, and `.github/workflows/release.yml` does the rest.

1. Set the new version in three places. `npm version X.Y.Z --no-git-tag-version` sets `package.json` and `package-lock.json`; `custom_components/host_pulse/manifest.json` and `pyproject.toml` are set by hand. `tests/test_package.py` checks that they agree.
2. Move the CHANGELOG's **Unreleased** entries under `## [X.Y.Z] - <date>`, and update the links at its foot.
3. Run `npm run build`, then commit the rebuilt cards together with the version changes.
4. Tag that commit and push the tag:

   ```bash
   git tag vX.Y.Z
   git push origin vX.Y.Z
   ```

The workflow checks that the tag and the three versions agree and that the committed cards match a fresh build, then publishes a GitHub release with the version's CHANGELOG section as its notes and `host_pulse.zip` attached. The Marketplace (Home Assistant 2026.11 and later) and HACS (before it) install `custom_components/host_pulse/` as it is at the tag and show the tag as the version.

## License

By contributing, you agree that your contributions are licensed under the project's [MIT License](LICENSE).
