# How Host Pulse works

For anyone who changes the integration or the cards.

## Sources

The integration reads a machine through a source (`sources/base.py`): `find()` when a machine is
added, `read(ask)` for a reading, and `history()`, `containers()` and `processes()` for what only
some cards need. A reading says what is fresh in it and whether it is rough, so the coordinator,
the events and the sensors know nothing about where it came from. Glances is the one source
(`sources/glances/`), and an entry without a `source` is read by it.

## Messages

| Command                           | Sends                                                                         |
| --------------------------------- | ----------------------------------------------------------------------------- |
| `host_pulse/subscribe_hosts`      | `hosts`, the machines there are, and again when that changes                  |
| `host_pulse/subscribe`            | `init` with the host and 2 minutes of past, then `snapshot` or `offline`      |
| `host_pulse/subscribe_details`    | containers and the busiest processes, only while a card shows them            |
| `host_pulse/subscribe_containers` | `containers`, also the ones that stopped, every 5 seconds; `online`, `engine` |
| `host_pulse/forget_container`     | Leaves out one that stopped, by `name`; for administrators                    |
| `host_pulse/subscribe_events`     | `events`, what happened in 30 days, and all of it again when it changes       |
| `host_pulse/subscribe_power`      | `units`, the UPS units and the machines each feeds, again when one changes    |

The others take `entry_id`, the machine's config entry; without it, the only machine there is.
`subscribe` also takes `calm`: while only calm cards look at a machine, it is read every 5 seconds.
The fleet card is calm, and the machine opened from it isn't.

## UPS units

`power.py` reads no UPS itself: the units are the devices of Home Assistant's NUT integration, and
their readings its sensors, found by device and by how their unique ids end.

- A machine is linked to the unit that feeds it in its options (`ups`, the device's id). Several
  machines can share one, and a unit needs no machine to be on the UPS card.
- The cards get the units over `subscribe_power`, apart from the machines' readings: a unit says
  the most when its machines no longer answer.
- NUT reads once a minute, so a power cut shows up to a minute late.
- A unit without a word from NUT is neither on mains nor on battery: nothing begins or ends.
- On battery, an almost empty battery and one that needs replacing are events of each machine the
  unit feeds, with the lowest charge. The events card tells them once.

## What happened

`events.py` turns readings into events with a start and an end, and keeps the last 500 of a machine.

- Everything goes by the clock, not by the number of readings: those come every 2 to 60 seconds.
- An event begins once it has lasted, and ends once it has been over for a while, so one that comes
  and goes around a limit stays one. Both times are then set back to when it really began or ended.
- Being busy, hot or short of memory ends when nobody looked for three minutes. A stopped container,
  a full disk or a machine that is off goes on.
- A restart is a start time, the reading's time less the uptime, after the last one was told. When
  the machine was offline meanwhile, it belongs to that event.

## Where Glances 4 and 5 differ

| Data       | Glances 4                                     | Glances 5                               |
| ---------- | --------------------------------------------- | --------------------------------------- |
| Lists      | bare lists                                    | `{_key, _levels, data}`                 |
| Network    | `bytes_recv_rate_per_sec`                     | `bytes_recv` is already per second      |
| Uptime     | text, "7 days, 2:43:38"                       | `seconds`                               |
| Levels     | worked out from `/all/limits`                 | given in `_levels`                      |
| Containers | `status`, `uptime` as text                    | flat fields, `started_at`               |
| History    | `/cpu/history`: `system` and `user`, no total | `series` with `total`, and `timestamps` |
| Processes  | `/processlist/top/{n}`                        | same path                               |
| Listens on | all addresses                                 | `127.0.0.1` unless told otherwise       |

Two things to mind when reading:

- `/all` carries the whole process list, thousands of lines: every 2 seconds, ask only for what the
  card shows, and for processes only while its details are open.
- Without a card open there is a reading a minute. `init` brings those, and what Glances' own
  `/history` has in between. The graphs join them; only a point with `gap` starts a new line, the
  first after the machine didn't answer.

A reading carries a `point`, its numbers by series (`processor`, `rx`, `temperature:Core 0`), and the
past is a list of the same points, so any of them can be in a graph. Glances keeps a past only for
the processor, memory, network and disk activity; the others' lines start when the card opens.

## Sensors

The card needs none. Adding a machine asks which of its readings become sensors, and the same form
is under Configure later; sensors that are taken away are removed.

- Preselected: processor, memory, download, upload, each real disk's use and free space, the
  processor's temperature, graphics cards. Single network interfaces and containers are offered.
- Left out of the lists, until "List everything" is on: the same disk under several paths, files
  lent to containers, container layers, virtual file systems, small boot partitions, virtual
  networks.
- Sensors change once a minute at most, also while a card makes the readings fast.
- Glances on Windows can need half a minute to list the processes. It is asked for them only for the
  process count sensor or an open popup, and no other reading waits for it.
