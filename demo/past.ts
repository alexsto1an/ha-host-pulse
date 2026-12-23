// What the made-up machines have read: since the page opened, and for a while before it, so a line
// can be as long as the page is wide.
import { Machine, PROFILES } from "../dev/machines";
import { INTERVAL } from "../dev/mock-hass";
import { DOMAIN } from "../src/const";
import type { HostMessage, Point } from "../src/data/types";
import type { HomeAssistant } from "../src/ha/types";
import { runs, slopes, type Sample } from "../src/motion/curve";

const BEFORE = 900; // seconds made up before the machine's own past
const KEEP = 1200;

export interface Line {
  run: Sample[];
  m: number[];
}

export class Past {
  points: Point[] = [];
  offline = false;
  private lines = new Map<string, Line[]>();

  constructor(hass: HomeAssistant, id: string) {
    const profile = PROFILES.find((p) => p.id === id)!;
    const before = new Machine({ ...profile, id: `${id}, before`, behaviour: "new" }, INTERVAL);
    void hass.connection.subscribeMessage<HostMessage>(
      (m) => {
        if (m.type === "init") {
          const first = m.history[0]?.t ?? Date.now() / 1000;
          const earlier: Point[] = [];
          for (let t = first - BEFORE; t < first - INTERVAL / 2; t += INTERVAL)
            earlier.push(before.sample(t).point);
          this.points = [...earlier, ...m.history];
        } else if (m.type === "snapshot") {
          const { point } = m.snapshot;
          this.points.push(this.offline ? { ...point, gap: true } : point);
          this.offline = false;
          if (this.points[0]!.t < point.t - KEEP) this.points.shift();
        } else this.offline = true;
        this.lines.clear();
      },
      { type: `${DOMAIN}/subscribe`, entry_id: id },
    );
  }

  get latest(): number {
    return this.points.at(-1)?.t ?? 0;
  }

  line(series: string): Line[] {
    let found = this.lines.get(series);
    if (!found) {
      const samples = this.points.map((p) => ({ t: p.t, v: p.v[series] ?? null, gap: p.gap }));
      found = runs(samples).map((run) => ({ run, m: slopes(run) }));
      this.lines.set(series, found);
    }
    return found;
  }
}

/** Runs a little behind the readings, so there is always a next one to head for. */
export class Clock {
  now = 0;

  step(latest: number, dt: number): void {
    const behind = latest - this.now;
    if (Math.abs(behind - INTERVAL) > INTERVAL * 2) this.now = latest - INTERVAL;
    const pace = 1 + Math.max(-0.5, Math.min(0.5, (behind - INTERVAL * 0.9) / INTERVAL / 3));
    this.now = Math.min(latest, this.now + dt * pace);
  }
}
