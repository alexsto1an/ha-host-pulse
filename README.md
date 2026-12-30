![The Host Pulse icon: two hosts, the top one with a live pulse ending in its status light](docs/images/icon.png)

# Host Pulse

**Your machines, live on your dashboard. Calm in your sensors.**

[![GitHub Release](https://img.shields.io/github/v/release/alexsto1an/ha-host-pulse?style=flat-square)](https://github.com/alexsto1an/ha-host-pulse/releases)
[![In the Marketplace](https://img.shields.io/badge/Marketplace-Host_Pulse-41BDF5.svg?style=flat-square)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=alexsto1an&repository=ha-host-pulse&category=integration)
[![License](https://img.shields.io/github/license/alexsto1an/ha-host-pulse?style=flat-square)](https://github.com/alexsto1an/ha-host-pulse/blob/main/LICENSE)

![A dark dashboard with three Host Pulse cards: the machine Atlas with its processor graph, memory, temperature and disks; a fleet of six machines with two that need attention; and a list of what happened, with a stopped container and a disk that is almost full](docs/images/hero.webp)

Host Pulse shows the servers, NAS boxes and computers you run in Home Assistant, as they are right now: processor, memory, disks, temperatures, network, graphics cards and containers. It is an integration that reads [Glances](https://github.com/nicolargo/glances) on each machine, and five dashboard cards that come with it.

The cards don't show sensors. They get a live feed that the integration reads straight from the machine's API, every two seconds while you look. The sensors are a separate, calmer thing: the ones you pick, once a minute, so your history and automations aren't filled with noise.

It's free, open source and made for Home Assistant. You can [try it live](https://alexsto1an.github.io/ha-host-pulse/) in your browser first, on sample machines.

[Live demo](https://alexsto1an.github.io/ha-host-pulse/) · [Install](#install) · [Set up](#set-up) · [Options](#options) · [Sensors](#sensors) · [Troubleshooting](#troubleshooting) · [Coming soon](#coming-soon)

---

## Live where you look, calm where you record.

A dashboard and a history want different things. A card should move like the machine does. A sensor that changes every two seconds fills the recorder, redraws every graph and wakes every automation that watches it.

Host Pulse keeps the two apart:

|               | The cards                                                             | The sensors                                   |
| ------------- | --------------------------------------------------------------------- | --------------------------------------------- |
| **Fed by**    | A live feed, read straight from the machine's API                     | The same readings, as Home Assistant entities |
| **How often** | Every 2 seconds while a card is on screen, every 5 for the Fleet card | Once a minute at most                         |
| **What**      | Everything: cores, disks, probes, containers, processes               | Only what you pick                            |
| **Recorded**  | No. The last two minutes are kept for the graphs                      | Yes, like any sensor                          |
| **Good for**  | Watching                                                              | History, automations, notifications           |

The fast readings stop when the last card leaves the screen, so a dashboard nobody looks at costs your machines one question a minute. The cards work with no sensors at all.

## One machine, in detail.

The Host Pulse card has the processor in a live graph, with a bar per core, and the numbers you choose below it. Tap a number and it moves up to the graph. Point at the graph, or drag along it, and the card goes back to that moment. Tap a disk for every disk and drive, and "What's running" for containers and the busiest processes. A machine that is hot, full or offline says so at the top.

![Two Host Pulse cards: Atlas, a quiet Debian server with its UPS on mains in a row of its own, and Ember, a workstation close to 90% with its graphics card busy and a temperature of 93 °C](docs/images/machine.webp)

## All of them, trouble first.

The Fleet card has a row per machine, with up to four numbers and a small graph. A machine that is offline, hot, or out of memory or disk space goes to the top at once, and back half a minute after it ended. Being busy isn't trouble. Tap a machine for its full card. As one line, the card names the ones that need attention, with a light per machine for up to 12 machines.

![The Fleet card as a list of six machines, as one line, and with two machines and their temperatures](docs/images/fleet.webp)

## Containers, also the ones that stopped.

The Containers card shows what runs in Docker, Podman or LXD on your machines. Glances lists only running containers, so Host Pulse remembers the others: one that stopped stays in the list, at the top, with how long ago. So does one that is unhealthy, keeps restarting or is almost out of its memory. A bar per container above the list shows how busy each one is.

![The Containers card as a list with an unhealthy, a stopped and a nearly full container at the top, as tiles, as one line, and as the three that use the most memory](docs/images/containers.webp)

## What happened while you weren't looking.

The Events card lists what happened to your machines, day by day, and first what still goes on: a machine that was off or restarted, a container that stopped, a disk that filled up, an hour of running hot. Each thing is there once, with how long it lasted. Above the list, the same days are drawn from left to right, with now at the end. Host Pulse keeps 30 days.

![The Events card with what still goes on, today and yesterday; as one line; and with only disks and temperatures](docs/images/events.webp)

## The UPS behind them.

If your UPS is in Home Assistant through the [NUT integration](https://www.home-assistant.io/integrations/nut/), tell each machine which unit feeds it. Its card then shows the battery and any alarm, the Fleet card says which machines run from one, and the Events card keeps every power cut with how long it lasted and how far the battery went down. The UPS card shows one unit by itself: its charge, the time left, the load, its voltages and the machines it feeds. For a unit that tells no charge, Host Pulse estimates one from the battery's voltage.

![Five UPS cards: one on mains that feeds Atlas and Juniper, one on battery and almost empty, one with an alarm that needs a new battery, and two whose charge is estimated, one of them on battery with an estimated time left; among them Atlas's card with its UPS in a row of its own](docs/images/ups.webp)

## At home in any theme.

The cards take your dashboard's colours, light or dark, its card shape and its reduced motion. Each can have a colour of its own.

![The Host Pulse and Fleet cards in Home Assistant's light theme and in a custom dark theme with pink as its colour](docs/images/themes.webp)

## The details.

- **Live, not polled sensors.** The cards are fed straight from the machine's API through Home Assistant, not from entities.
- **One install.** The integration serves its cards. There is no dashboard resource to add.
- **Glances 4 and 5.** Both are read, on Linux, Windows and macOS, in Docker or installed.
- **Only when you look.** Fast readings stop when the last card leaves the screen.
- **Sensors you choose, once a minute.** The cards need none. Pick the readings you want as entities, and change it later.
- **Local.** Home Assistant asks your machines directly and passes the readings to the cards. Nothing leaves your network.
- **A visual editor for every card,** which offers what your machines have.

## Host Pulse or the built-in Glances integration?

Home Assistant has its own [Glances integration](https://www.home-assistant.io/integrations/glances/). Both read Glances on your machines, and you can use them side by side.

- **The built-in one** is enough if you want sensors and no cards. It creates all its sensors for you, RAID included, and works with Glances 3 and 4.
- **Host Pulse** brings the live cards, lets you pick which readings become sensors, and works with Glances 4 and 5.

If you use both, clear the sensors in the form when you add a machine to Host Pulse, so you don't get the same ones twice. The cards don't need them.

## Built with AI.

AI helped build Host Pulse. Its code, tests and documentation were developed with an AI assistant, under my direction, and every release has to pass the test suite first. If you'd rather not use software made with AI, you know before you install.

## Install

The [setup guide](https://alexsto1an.github.io/ha-host-pulse/setup/) walks through every step, from running Glances to the cards, with troubleshooting.

### What you need

- **Home Assistant 2026.10 or later.**
- **[Glances](https://github.com/nicolargo/glances) 4 or 5 on each machine,** running as a server that Home Assistant can reach, on port 61208 unless you change it. See [Set up](#set-up).

<!-- ha-marketplace:exclude-start -->

### Marketplace

[![Open your Home Assistant instance and open Host Pulse in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=alexsto1an&repository=ha-host-pulse&category=integration)

1. Select the button above, or go to **Settings → Marketplace** and search for **Host Pulse**. If it isn't in the list yet, select **Add from link** (top right), enter `alexsto1an/ha-host-pulse` and select **Add**. Adding from a link needs a GitHub connection, which the Marketplace asks for.
2. Select **Install**, check the version, and select **Install** again.
3. Restart Home Assistant.

New versions show up under **Settings → Updates**.

### HACS, before Home Assistant 2026.11

On older versions, search for **Host Pulse** in HACS, select **Download**, and restart Home Assistant. If it isn't in the list yet, first add `https://github.com/alexsto1an/ha-host-pulse` under ⋮ → **Custom repositories**, as an **Integration**.

### Manual

1. Download [`host_pulse.zip`](https://github.com/alexsto1an/ha-host-pulse/releases/latest/download/host_pulse.zip) from the latest release.
2. Unpack it into `config/custom_components/host_pulse/`, so that `manifest.json` sits right in that folder.
3. Restart Home Assistant.

<!-- ha-marketplace:exclude-end -->

## Set up

**1. Run Glances on each machine.** In Docker:

```yaml
services:
  glances:
    image: nicolargo/glances:latest-full
    restart: unless-stopped
    pid: host
    network_mode: host
    environment:
      GLANCES_OPT: "-w -B 0.0.0.0"
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
```

The Docker socket lets Glances list your containers. For Podman or LXD, the [setup guide](https://alexsto1an.github.io/ha-host-pulse/setup/#glances) has the line to add.

Installed on the machine, start it with `glances -w` (version 4) or `glances -s -B 0.0.0.0` (version 5). Version 5 answers only on the machine itself unless `-B` tells it otherwise. To check, open `http://<the machine's address>:61208` from another computer.

**2. Add the machine.** Go to **Settings → Devices & services → Add integration** and search for **Host Pulse**, or use this button:

[![Open your Home Assistant instance and start setting up Host Pulse.](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=host_pulse)

Give the machine's name or IP address, and a username and password only if you gave Glances one. Then pick the [sensors](#sensors) you want. Do this once per machine.

With the NUT integration set up, the same form asks for the machine's UPS. It is under **Configure** later too.

**3. Add the cards.** Edit a dashboard, select **Add card** and search for **Host Pulse**. With one machine, this is a whole card:

```yaml
type: custom:host-pulse-card
```

## Options

Every card can be set up in the dashboard editor. In YAML, a machine is named by the id of its entry, which the editor fills in.

Disk space and memory are counted in steps of 1024, as most machines and NAS systems show them. The cards say GB and TB; Home Assistant names the same units GiB and TiB on the sensors.

### Host Pulse card

Tap a number and it moves to the graph, and the one that was there takes its place; an
hour later it goes back by itself. Point at the graph, drag along it or use the arrow keys to see the
readings of an earlier moment; what isn't kept for that moment is dimmed. Tap a disk or the list of disks for every disk and drive,
and "What's running" for containers and processes. For administrators, both link to the
machine's sensors and their history.

Only `host` is needed, and not even that with a single machine.

| Setting     | What it does                                                                                                     | Without it                                                                                          |
| ----------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `host`      | The machine                                                                                                      | The only one there is                                                                               |
| `name`      | The title                                                                                                        | The machine's name                                                                                  |
| `sections`  | The parts to show, in order: `header`, `graph`, `stats`, `disks`, `power`, `network`, `disk_activity`, `running` | All; `disks` only with several disks, `power` only with a UPS                                       |
| `main`      | The number in the graph                                                                                          | `processor`                                                                                         |
| `stats`     | The numbers below it, in order                                                                                   | Memory, disk (when not listed), temperature, graphics; the processor too when it isn't in the graph |
| `disks`     | Paths of the disks to show, in order; the others don't count for the machine's state either                      | All                                                                                                 |
| `names`     | Own names for disks, by path                                                                                     | The last part of the path                                                                           |
| `cores`     | Whether to show a bar per processor core                                                                         | `true`                                                                                              |
| `often_off` | Being off is nothing to worry about, so the dot is grey then instead of red                                      | `false`                                                                                             |
| `color`     | A Home Assistant colour name or any CSS colour                                                                   | The theme's                                                                                         |

The numbers are `processor`, `memory`, `swap`, `load`, `disk`, `temperature`, `graphics`,
`graphics_memory` and `graphics_temperature`. `disk` is the system disk, or a fuller one that needs
attention. Name one to always have that one: `disk:/srv/media`, `temperature:Core 0`. Disks can't be
in the graph.

```yaml
type: custom:host-pulse-card
host: 01J0000000000000000000000
sections: [header, graph, stats, disks]
main: memory
stats: [processor, load, temperature]
disks: [/, /srv/media]
names:
  /srv/media: Films
color: purple
```

### Host Pulse Fleet

Tap a machine for its Host Pulse card in a popup. A machine with trouble goes to the top at once, and
back half a minute after it ended. Trouble is being offline, hot, or out of memory or disk space;
being busy isn't. The card never changes its height by itself.

| Setting         | What it does                                                      | Without it                    |
| --------------- | ----------------------------------------------------------------- | ----------------------------- |
| `title`         | The title                                                         | "Machines"                    |
| `view`          | `list`, or `line` for one line that opens the list in a popup     | `list`                        |
| `hosts`         | The machines to show, in order                                    | All by name, also new ones    |
| `stats`         | Up to four numbers per row, named as for Host Pulse               | `processor`, `memory`, `disk` |
| `graph`         | Whether rows have a small graph, of the first number that has one | `true`                        |
| `trouble_first` | Whether machines with trouble go to the top                       | `true`                        |
| `machines`      | Settings for single machines, by id: `name`, `often_off`, `disks` |                               |
| `color`         | A Home Assistant colour name or any CSS colour                    | The theme's                   |

`disk` is the fullest disk here. `disks` lists the ones that count for a machine, and `often_off` says
that being switched off is nothing to worry about.

```yaml
type: custom:host-pulse-fleet-card
title: Homelab
stats: [processor, memory, temperature]
machines:
  01J0000000000000000000000:
    name: Workstation
    often_off: true
    disks: [/]
```

### Host Pulse Containers

Tap a container for its details in a popup. One that stopped, is unhealthy, keeps restarting or is
almost out of the memory it is limited to goes to the top.

The bars above the list compare the containers by their use of the processor. They are there with 4 to
120 containers, except on one line.

Glances lists only running containers, so Host Pulse remembers the others. One that ran for at least
ten minutes and has been gone for more than 20 seconds shows as stopped, until it runs again, you remove it
from the list, or a week has passed. While no Containers card is open, it looks once a minute.

| Setting         | What it does                                                                 | Without it            |
| --------------- | ---------------------------------------------------------------------------- | --------------------- |
| `title`         | The title                                                                    | "Containers"          |
| `view`          | `list`, `tiles`, or `line` for one line that opens the list in a popup       | `list`                |
| `hosts`         | The machines whose containers to show, in order                              | All by name           |
| `stats`         | Up to three of `processor`, `memory`, `network` and `disk`                   | `processor`, `memory` |
| `sort`          | `name` or one of the numbers, the highest first                              | `processor`           |
| `limit`         | How many to show, per machine with `group`; the popup has all. 0 is no limit | 8                     |
| `trouble_first` | Whether the ones with trouble go to the top                                  | `true`                |
| `group`         | Whether each machine has its own heading                                     | `false`               |
| `machines`      | Settings for single machines, by id: `name`, `hide`, `may_stop`, `names`     |                       |
| `color`         | A Home Assistant colour name or any CSS colour                               | The theme's           |

`may_stop` lists containers that are fine when they don't run, such as backups.

```yaml
type: custom:host-pulse-containers-card
view: tiles
machines:
  01J0000000000000000000000:
    hide: [watchtower]
    may_stop: [nightly-backup]
    names:
      jellyfin: Films
```

### Host Pulse Events

What happened to your machines, day by day, and first what still goes on. Each thing is there once,
with how long it lasted; tap it for its details. Three or more containers of a machine that stopped
within a minute are one entry. The picture above the list covers the days you set.

Host Pulse looks once a minute, also while no card is open, and keeps what it found for 30 days, also
when Home Assistant restarts. What happens while Home Assistant is off isn't seen.

| What          | When it counts                                                                   |
| ------------- | -------------------------------------------------------------------------------- |
| `offline`     | The machine didn't answer for about a minute                                     |
| `restart`     | The machine started again, and was back within 15 minutes                        |
| `container`   | A container stopped, as in the Containers card, is unhealthy or keeps restarting |
| `disk`        | A disk is critically full, until it wasn't for half an hour                      |
| `memory`      | Memory was critically full for 5 minutes                                         |
| `processor`   | The processor was critically busy for 10 minutes                                 |
| `temperature` | A temperature was critical for 3 minutes                                         |
| `power`       | The machine's UPS ran from its battery, was almost empty or needs a new battery  |

"Critical" follows the limits set in Glances. Containers get five minutes to come back after their
machine restarted. What a UPS did is one entry, however many machines it feeds.

| Setting         | What it does                                                              | Without it      |
| --------------- | ------------------------------------------------------------------------- | --------------- |
| `title`         | The title                                                                 | "What happened" |
| `view`          | `list`, or `line` for one line that opens the list in a popup             | `list`          |
| `hosts`         | The machines                                                              | All             |
| `events`        | Which of the above to show                                                | All             |
| `days`          | How many days back, up to 30                                              | 7               |
| `limit`         | How many to show; the popup has all. 0 is no limit                        | 8               |
| `ongoing_first` | Whether what still goes on is at the top                                  | `true`          |
| `machines`      | Settings for single machines, by id: `name`, `often_off`, `hide`, `names` |                 |

`often_off` is for machines that may be off. `hide` and `names` take containers by name and disks by
path.

```yaml
type: custom:host-pulse-events-card
days: 14
machines:
  01J0000000000000000000000:
    often_off: true
    hide: [nightly-backup, /mnt/archive]
```

### Host Pulse UPS

One UPS from the NUT integration, as the way the power takes: from the mains through the battery to
the load. During a power cut, the first part is dark. It needs no machine to be linked to it.

The card shows what the unit tells NUT, and leaves out what it doesn't:

| Reading         | NUT's variable      |
| --------------- | ------------------- |
| State           | `ups.status`        |
| Battery charge  | `battery.charge`    |
| Time left       | `battery.runtime`   |
| Load            | `ups.load`          |
| Power           | `ups.realpower`     |
| Input voltage   | `input.voltage`     |
| Output voltage  | `output.voltage`    |
| Battery voltage | `battery.voltage`   |
| Mains frequency | `input.frequency`   |
| Alarm           | `ups.alarm`         |
| Beeper          | `ups.beeper.status` |

NUT has some of these sensors turned off until you turn them on, the time left and the power among
them. The row on a machine's card has the state, the charge or the load, and the alarm.

Some units tell NUT no charge, only the battery's voltage. Host Pulse then estimates the charge from
that voltage, counting a 12 V lead-acid block as empty at 10.4 V and full at 13 V. The cards mark it:
"Battery, estimated" on the UPS card and "~" on a machine's card. It is rough: on mains it reads
100% as soon as the charger holds the voltage up, and under a heavy load it reads low. With neither
a charge nor a battery voltage, the load is the main number.

A unit that tells no time left gets an estimate too, but only while it runs from its battery: after
two minutes of a power cut, Host Pulse works it out from how fast the charge has fallen so far. The
cards mark it with "~" or "about". On mains there is nothing to go by, so no time is shown.

NUT reads a unit once a minute, so a power cut shows up to a minute late.

| Setting | What it does                                   | Without it            |
| ------- | ---------------------------------------------- | --------------------- |
| `ups`   | The unit, by the id of its device              | The only one there is |
| `name`  | The title                                      | The unit's name       |
| `feeds` | Whether it says which machines it feeds        | `true`                |
| `color` | A Home Assistant colour name or any CSS colour | The theme's           |

```yaml
type: custom:host-pulse-ups-card
name: Rack
```

## Sensors

The cards need no sensors. Adding a machine asks which of its readings become entities, and the same form is under **Configure** later. Sensors you take away are removed.

| Group                            | What you can pick                                                                                                                                              |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The machine                      | Processor, memory and swap use, memory used, load, download and upload, disk reads and writes, when it started, the number of processes and running containers |
| Disks                            | How full, free space, used space and size, for the disks you choose                                                                                            |
| Temperatures, fans and batteries | Any probe the machine reports                                                                                                                                  |
| Graphics cards                   | Load, memory and temperature for each                                                                                                                          |
| Network interfaces               | Download and upload for each                                                                                                                                   |
| Containers                       | Processor and memory for each                                                                                                                                  |

Sensors change once a minute at most, also while a card makes the readings fast. The same disk under several paths, container layers and virtual networks are left out of the lists until you turn on **List everything Glances reports**.

## Troubleshooting

**"Nothing answers there"**
Open `http://<address>:61208` from another computer. If that fails too, Glances isn't running as a server, a firewall blocks the port, or Glances 5 was started without `-B 0.0.0.0`. In Docker without `network_mode: host`, publish the port with `ports: ["61208:61208"]`.

**"Something answers there, but it isn't Glances 4 or 5"**
Another service uses that port, or Glances is version 3 or older.

**"Glances refused the username or password"**
Glances' username is `glances` unless you set another one.

**The cards aren't in the card picker**
Restart Home Assistant after installing, then reload the browser tab. In the Companion app, reset the frontend cache from the app's settings.

**No containers**
Glances needs the Docker socket, as in the compose file above, and an image with container support such as `latest-full`.

**No temperatures**
Glances reports what the machine's sensors give it. In Docker and in virtual machines there are often none.

**The card shows the container, not the machine**
Without `pid: host` Glances sees only its own processes, and without `network_mode: host` only its own network.

**No UPS to choose**
Host Pulse lists the units of Home Assistant's NUT integration. Set that up first, then open **Configure** on the machine.

**The UPS shows no time left**
Turn on the unit's "Battery runtime" sensor in the NUT integration. Some units don't tell it; the card then shows what they do tell.

**A machine that is often off shows as trouble**
Set `often_off: true` for it in its Host Pulse card, and under `machines` in the Fleet and Events cards.

## Coming soon

**An agent of its own.** Host Pulse reads Glances today. A small agent made for it is on the way, for the machines where you want more than Glances gives. Glances stays supported, and a machine you add now keeps working.

## Contributing

Bug reports, ideas and pull requests are all welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md), and see the [changelog](CHANGELOG.md) for what's new.

```bash
npm install
npm run dev     # the cards on sample machines, at /dev/index.html
npm test
npm run build   # custom_components/host_pulse/frontend/host-pulse.js
```

## Credits

- [Glances](https://github.com/nicolargo/glances) by Nicolas Hennion reads the machines.
- [Lit](https://lit.dev) draws the cards. It's bundled into them under its [BSD 3-Clause license](https://github.com/lit/lit/blob/main/LICENSE).

Host Pulse isn't affiliated with Home Assistant or Glances.

## License

[MIT](LICENSE)

## Support

If Host Pulse earns its place on your dashboard, you can buy me a coffee.

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/Y8Y1124U41)
