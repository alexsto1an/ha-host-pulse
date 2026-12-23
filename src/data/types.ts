// What the integration sends. It reads Glances 4 and 5, whose answers differ a good deal, and turns
// both into these shapes; the card never sees Glances' own JSON. Sizes are bytes, rates bytes per
// second, times Unix seconds, temperatures Celsius. null means Glances didn't say.

/** Glances' own levels, from the limits set on the machine. */
export type Level = "ok" | "careful" | "warning" | "critical";

export interface Limits {
  warning: number;
  critical: number;
}

/** `<domain>/subscribe_hosts`: the machines there are, again whenever that changes. */
export interface HostEntry {
  id: string;
  name: string;
}

export interface HostInfo {
  id: string;
  name: string;
  os: string | null;
  cpu_name: string | null;
}

export interface Disk {
  /** Where it is mounted. */
  path: string;
  used: number;
  free: number;
  size: number;
  percent: number;
  level: Level;
}

export interface Temperature {
  label: string;
  value: number;
  level: Level;
}

export interface Gpu {
  id: string;
  name: string;
  percent: number | null;
  memory_percent: number | null;
  temperature: number | null;
  level: Level;
}

export interface Usage {
  percent: number;
  used: number;
  total: number;
  level: Level;
}

/** A whole drive. Its name is the system's, which on Windows has nothing to do with C: or D:. */
export interface Drive {
  name: string;
  read: number | null;
  write: number | null;
}

export interface Snapshot {
  at: number;
  /** Seconds until the next one. */
  interval: number;
  uptime: number | null;
  cpu: { percent: number; level: Level; limits: Limits; cores: number[] } | null;
  memory: Usage | null;
  swap: Usage | null;
  /** The average load over 1, 5 and 15 minutes. */
  load: [number, number, number] | null;
  disks: Disk[];
  temperatures: Temperature[];
  gpus: Gpu[];
  /** The interfaces that carry the machine's traffic, added up. Rates need two samples. */
  network: { rx: number | null; tx: number | null } | null;
  /** All drives added up. */
  activity: { read: number | null; write: number | null } | null;
  drives: Drive[];
  /** The same moment for the graphs. */
  point: Point;
}

/** One sample of what the graphs draw. */
export interface Point {
  t: number;
  /** By series, such as `processor`, `rx` or `temperature:Core 0`; missing when not known. */
  v: Record<string, number>;
  /** The machine failed to answer between the point before and this one. */
  gap?: boolean;
}

/**
 * `<domain>/subscribe`: the first message carries the host and its recent past; then a snapshot per
 * sample, `offline` when the machine stops answering (`since` is its last answer), and `gone` when
 * its setup was changed or removed: subscribe again.
 */
export type HostMessage =
  | { type: "init"; host: HostInfo; history: Point[]; snapshot: Snapshot | null }
  | { type: "snapshot"; snapshot: Snapshot }
  | { type: "offline"; since: number | null }
  | { type: "gone" };

export interface Container {
  name: string;
  status: string;
  running: boolean;
  cpu: number | null;
  memory: number | null;
  /** Its own limit when `limited`, or all the machine has. */
  memory_limit: number | null;
  limited: boolean;
  /** Bytes per second; null when not measured. */
  rx: number | null;
  tx: number | null;
  read: number | null;
  write: number | null;
  image: string | null;
  ports: string | null;
  started: number | null;
  /** How long it has been up, in words, when `started` isn't known. */
  up: string | null;
  /** When it was last seen running, for one that was and isn't. */
  stopped: number | null;
}

/** `<domain>/subscribe_containers`: every few seconds, with the ones that stopped. */
export type ContainersMessage =
  | {
      type: "containers";
      online: boolean;
      since: number | null;
      /** Whether there is a container engine; null until the machine has told. */
      engine: boolean | null;
      containers: Container[];
    }
  | { type: "gone" };

export interface HostEvent {
  kind:
    | "offline"
    | "restart"
    | "stopped"
    | "unhealthy"
    | "restarting"
    | "disk"
    | "memory"
    | "processor"
    | "temperature"
    | "battery"
    | "battery_low"
    | "battery_old";
  start: number;
  /** null while it goes on. */
  end: number | null;
  /** The container, the disk's path, or the UPS. */
  name: string | null;
  /** The highest percentage or temperature; on battery, the lowest charge. */
  value: number | null;
  /** It was already so when the machine was first looked at. */
  before: boolean;
  /** When the machine started again, for one that was offline meanwhile. */
  booted: number | null;
  /** A container that was taken off the list without coming back. */
  gone: boolean;
}

/** `<domain>/subscribe_events`: what happened to a machine, and all of it again when it changes. */
export type EventsMessage =
  { type: "events"; since: number | null; events: HostEvent[] } | { type: "gone" };

/** A UPS, as Home Assistant's NUT integration has it. null is what it doesn't tell. */
export interface PowerUnit {
  /** Its device in Home Assistant. */
  id: string;
  name: string;
  model: string | null;
  /** NUT's own words, such as OL, OB, LB, RB and CHRG; null while NUT has no word from it. */
  status: string[] | null;
  /** When that last changed. */
  since: number | null;
  /** Percent. */
  charge: number | null;
  /** The charge is reckoned from the battery's volts, as the unit tells none. */
  estimated?: boolean;
  /** Seconds the battery lasts, as the unit reckons. */
  runtime: number | null;
  /** The time left is reckoned from how fast the charge falls, as the unit tells none. */
  runtime_estimated?: boolean;
  /** Percent of what it can carry. */
  load: number | null;
  /** Volts coming in. */
  voltage: number | null;
  /** Watts going out. */
  watts: number | null;
  /** Volts going out. */
  output: number | null;
  /** Volts of the battery. */
  battery_voltage: number | null;
  /** The mains' hertz. */
  frequency: number | null;
  /** What it warns of, in its own words. */
  alarm: string | null;
  /** `enabled`, `disabled` or `muted`. */
  beeper: string | null;
  /** Config entries of the machines it feeds. */
  feeds: string[];
}

/** `<domain>/subscribe_power`: the units there are, again whenever one changes. */
export interface PowerMessage {
  units: PowerUnit[];
}

export interface Process {
  name: string;
  /** How many processes share the name. */
  count: number;
  cpu: number;
  memory_percent: number;
}

/** `<domain>/subscribe_details`: only while a card has its details open. */
export interface Details {
  /** null when the machine has no container engine. */
  containers: Container[] | null;
  /** `null` until they are read, which can take half a minute on Windows. */
  processes: Process[] | null;
}
