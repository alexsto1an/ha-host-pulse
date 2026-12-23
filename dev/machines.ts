// Made-up machines for the harness. Each one is a different way for the card to look.
import type {
  Container,
  Details,
  Disk,
  HostInfo,
  Level,
  Point,
  Process,
  Snapshot,
} from "../src/data/types";

const GB = 1024 ** 3;
const TB = 1024 ** 4;
const LIMITS = { warning: 75, critical: 90 };

const level = (v: number, careful: number, warning: number, critical: number): Level =>
  v >= critical ? "critical" : v >= warning ? "warning" : v >= careful ? "careful" : "ok";

export interface Profile {
  id: string;
  note: string;
  name: string;
  os: string;
  cores: number;
  /** Typical load, how much it wanders, and how often something spikes (per sample). */
  load: [base: number, wander: number, spikes: number];
  memory: [percent: number, total: number] | null;
  disks: [path: string, percent: number, size: number][];
  temperature: [label: string, idle: number, perLoad: number] | null;
  gpu?: string;
  /** Typical bytes per second down and up. */
  traffic: [rx: number, tx: number] | null;
  uptime: number;
  containers: string[] | null;
  processes: string[];
  /** Bytes per second read and written. */
  activity?: [read: number, write: number];
  /** Goes quiet this many samples in; `new` has no past and no rates yet. */
  behaviour?: "offline" | "flaky" | "new";
}

export const PROFILES: Profile[] = [
  {
    id: "atlas",
    note: "Home server, a normal day",
    name: "Atlas",
    os: "Debian 13",
    cores: 8,
    load: [18, 8, 0.05],
    memory: [58, 32 * GB],
    disks: [
      ["/", 41, 0.5 * TB],
      ["/srv/media", 67, 8 * TB],
    ],
    temperature: ["Package id 0", 41, 0.35],
    traffic: [2.4e6, 6e5],
    activity: [3e6, 9e5],
    uptime: 41.4 * 86400,
    containers: ["jellyfin", "postgres", "paperless", "caddy", "grafana", "backup"],
    processes: ["jellyfin", "postgres", "python3", "dockerd", "caddy", "sshd"],
  },
  {
    id: "ember",
    note: "Render box, flat out and hot",
    name: "Ember",
    os: "Ubuntu 26.04",
    cores: 32,
    load: [93, 5, 0],
    memory: [81, 128 * GB],
    disks: [["/", 52, 2 * TB]],
    temperature: ["Tctl", 62, 0.35],
    gpu: "RTX 5090",
    traffic: [9e4, 4e4],
    activity: [4e5, 6e7],
    uptime: 3.2 * 86400,
    containers: null,
    processes: ["blender", "Xorg", "python3", "systemd", "pipewire"],
  },
  {
    id: "juniper",
    note: "NAS with a disk filling up",
    name: "Juniper",
    os: "TrueNAS 25.10",
    cores: 4,
    load: [9, 4, 0.02],
    memory: [72, 16 * GB],
    disks: [
      ["/", 22, 0.12 * TB],
      ["/mnt/photos", 63, 12 * TB],
      ["/mnt/backup", 81, 4 * TB],
      ["/mnt/projects-archive-2019-2024", 96, 4 * TB],
    ],
    temperature: ["Core 0", 38, 0.3],
    traffic: [4e7, 1.1e8],
    activity: [1.2e8, 4e7],
    uptime: 212 * 86400,
    containers: [
      ...["syncthing", "minio", "photos", "photos-ml", "postgres", "redis", "caddy", "mealie"],
      ...[
        "vaultwarden",
        "gitea",
        "gitea-runner",
        "grafana",
        "prometheus",
        "loki",
        "restic-nightly",
      ],
      ...["homepage", "a-container-with-quite-a-long-name"],
    ],
    processes: ["smbd", "zfs", "syncthing", "minio", "nfsd"],
  },
  {
    id: "wren",
    note: "Small rented server: one core, no sensors",
    name: "Wren",
    os: "Alpine 3.24",
    cores: 1,
    load: [4, 3, 0.08],
    memory: [39, 1 * GB],
    disks: [["/", 71, 0.025 * TB]],
    temperature: null,
    traffic: [4200, 2600],
    uptime: 9 * 3600,
    containers: null,
    processes: ["nginx", "sshd", "crond"],
  },
  {
    id: "moss",
    note: "Stops answering",
    name: "Moss",
    os: "Raspberry Pi OS 13",
    cores: 4,
    load: [27, 9, 0.05],
    memory: [46, 8 * GB],
    disks: [["/", 58, 0.064 * TB]],
    temperature: ["cpu_thermal 0", 48, 0.3],
    traffic: [3e4, 2e4],
    uptime: 12 * 86400,
    containers: [],
    processes: ["python3", "mosquitto", "sshd"],
    behaviour: "offline",
  },
  {
    id: "fern",
    note: "Just added: first readings, no rates yet",
    name: "Fern, the old laptop under the stairs",
    os: "Fedora Linux 44",
    cores: 6,
    load: [33, 12, 0.1],
    memory: [64, 12 * GB],
    disks: [["/", 35, 0.25 * TB]],
    temperature: ["CPU", 50, 0.3],
    traffic: [5e5, 9e4],
    uptime: 300,
    containers: [],
    processes: ["gnome-shell", "firefox", "Xwayland"],
    behaviour: "new",
  },
];

/** A repeatable random sequence, so a screenshot today matches one tomorrow. */
function randomness(seed: string): () => number {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5;
    const x = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  };
}

export class Machine {
  readonly info: HostInfo;
  readonly history: Point[] = [];
  snapshot: Snapshot | null = null;
  private random: () => number;
  private load: number;
  private spike = 0;
  private coreLoads: number[];
  private heat: number;
  private flow = 1;
  private samples = 0;

  constructor(
    readonly profile: Profile,
    private interval: number,
  ) {
    const { id, name, os } = profile;
    this.info = { id, name, os, cpu_name: null };
    this.random = randomness(id);
    this.load = profile.load[0];
    this.coreLoads = Array.from({ length: profile.cores }, () => this.load);
    this.heat = this.warmth();
    if (profile.behaviour === "new") return;
    const now = Date.now() / 1000;
    for (let t = now - 150; t <= now; t += interval) this.sample(t);
  }

  private warmth(): number {
    const t = this.profile.temperature;
    return t ? t[1] + this.load * t[2] : 0;
  }

  private clamp = (v: number): number => Math.min(100, Math.max(0.4, v));

  sample(at = Date.now() / 1000): Snapshot {
    const { profile: p, random: r } = this;
    const [base, wander, spikes] = p.load;
    if (r() < spikes) this.spike = 35 + r() * 40;
    this.spike *= 0.72;
    this.load = this.clamp(this.load + (base - this.load) * 0.35 + (r() - 0.5) * wander * 2);
    const cpu = this.clamp(this.load + this.spike);
    this.coreLoads = this.coreLoads.map((c) => {
      const aim = p.cores === 1 ? cpu : this.clamp(cpu + (r() - 0.5) * Math.min(60, cpu * 2.2 + 8));
      return c + (aim - c) * 0.7;
    });
    this.heat += (this.warmth() + this.spike * 0.1 - this.heat) * 0.2;
    this.flow = Math.max(0.05, this.flow + (1 - this.flow) * 0.2 + (r() - 0.5) * 0.9);
    const burst = r() < 0.06 ? 4 : 1;
    const known = p.behaviour !== "new" || this.samples > 0;
    const heat = Math.round(this.heat);
    const activity = p.activity && {
      read: p.activity[0] * Math.max(0, this.flow * 1.4 - 0.6) * burst,
      write: p.activity[1] * (0.2 + r()) * this.flow,
    };
    const snapshot: Omit<Snapshot, "point"> = {
      at,
      interval: this.interval,
      uptime: p.uptime + this.samples * this.interval,
      cpu: {
        percent: cpu,
        level: level(cpu, 65, LIMITS.warning, LIMITS.critical),
        limits: LIMITS,
        cores: this.coreLoads,
      },
      memory: p.memory && {
        percent: p.memory[0] + this.spike * 0.04,
        used: ((p.memory[0] + this.spike * 0.04) / 100) * p.memory[1],
        total: p.memory[1],
        level: level(p.memory[0], 50, 70, 90),
      },
      swap: p.memory && { percent: 3, used: 3e8, total: 1e10, level: "ok" },
      load: [0.9, 1, 1.1].map((f) => (f * cpu * p.cores) / 100) as [number, number, number],
      disks: p.disks.map(([path, percent, size]): Disk => ({
        path,
        percent,
        size,
        used: (size * percent) / 100,
        free: size * (1 - percent / 100),
        level: level(percent, 50, 70, 90),
      })),
      temperatures: p.temperature
        ? [{ label: p.temperature[0], value: heat, level: level(heat, 60, 80, 92) }]
        : [],
      gpus: p.gpu
        ? [
            {
              id: "0",
              name: p.gpu,
              percent: this.clamp(96 + (r() - 0.5) * 6),
              memory_percent: 61,
              temperature: 74,
              level: "careful",
            },
          ]
        : [],
      network: p.traffic && {
        rx: known ? p.traffic[0] * this.flow * burst : null,
        tx: known ? p.traffic[1] * (0.4 + r()) * this.flow : null,
      },
      activity: activity ?? null,
      drives: activity
        ? [
            { name: "nvme0n1", read: activity.read * 0.1, write: activity.write * 0.7 },
            { name: "sda", read: activity.read * 0.9, write: activity.write * 0.3 },
          ]
        : [],
    };
    const v: Record<string, number | null | undefined> = {
      processor: cpu,
      memory: snapshot.memory?.percent,
      swap: snapshot.swap?.percent,
      load: snapshot.load?.[0],
      rx: snapshot.network?.rx,
      tx: snapshot.network?.tx,
      read: activity?.read,
      write: activity?.write,
    };
    for (const t of snapshot.temperatures) v[`temperature:${t.label}`] = t.value;
    for (const g of snapshot.gpus) {
      v[`graphics:${g.id}`] = g.percent;
      v[`graphics_memory:${g.id}`] = g.memory_percent;
      v[`graphics_temperature:${g.id}`] = g.temperature;
    }
    const point = {
      t: at,
      v: Object.fromEntries(Object.entries(v).filter((e): e is [string, number] => e[1] != null)),
    };
    this.samples++;
    this.snapshot = { ...snapshot, point };
    this.history.push(point);
    if (this.history.length > 200) this.history.shift();
    return this.snapshot;
  }

  details(): Details {
    const { profile: p, random: r } = this;
    const cpu = this.snapshot?.cpu?.percent ?? 0;
    const processes = p.processes
      .map((name, i): Process => ({
        name,
        count: i % 3 === 2 ? 3 : 1,
        cpu: (cpu * (0.7 + r() * 0.3)) / 2 ** (i + 0.5),
        memory_percent: 22 / (i + 1.4),
      }))
      .sort((a, b) => b.cpu - a.cpu);
    return { containers: this.containers(), processes };
  }

  /** Containers that are stopped, by name, with when that was. */
  readonly stopped = new Map<string, number | null>([
    ["backup", null],
    ["restic-nightly", Date.now() / 1000 - 4 * 3600],
    ["gitea-runner", Date.now() / 1000 - 620],
  ]);

  containers(): Container[] | null {
    const { profile: p, random: r } = this;
    const cpu = this.snapshot?.cpu?.percent ?? 5;
    const found = p.containers?.map((name, i): Container => {
      const running = !this.stopped.has(name);
      const own = name === "mealie";
      const memory = own ? 0.49 * GB : (1.8 * GB) / (i + 1);
      const measured = running && i % 4 !== 1;
      const traffic = (p.traffic?.[0] ?? 0) / (i + 2) ** 2;
      return {
        name,
        status: running ? (name === "loki" ? "unhealthy" : "running") : "stopped",
        running,
        cpu: running ? (cpu * (0.6 + r() * 0.4)) / (i + 1.5) : null,
        memory: running ? memory : null,
        memory_limit: running ? (own ? 0.5 * GB : (p.memory?.[1] ?? null)) : null,
        limited: running && own,
        rx: measured ? traffic * r() : null,
        tx: measured ? traffic * r() * 0.4 : null,
        read: running ? 4e5 * r() * (i % 3) : null,
        write: running ? 9e5 * r() * (i % 2) : null,
        image: `ghcr.io/example/${name}:latest`,
        ports: i % 3 ? null : `${8000 + i}->80/tcp,${8400 + i}->443/tcp`,
        started: running ? Math.round(Date.now() / 1000 - 86400 * (i + 0.3)) : null,
        up: null,
        stopped: this.stopped.get(name) ?? null,
      };
    });
    return found?.sort((a, b) => a.name.localeCompare(b.name)) ?? null;
  }
}
