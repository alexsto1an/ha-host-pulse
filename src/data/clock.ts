// Times of the day and days, as Home Assistant is set to show them.
import type { HomeAssistant } from "../ha/types";

const formats = new Map<string, Intl.DateTimeFormat>();

export class Clock {
  private language: string;
  private zone: string | undefined;
  private half: boolean;

  constructor(hass: HomeAssistant | undefined) {
    const { language = "en", time_format, time_zone } = hass?.locale ?? {};
    this.language = language;
    this.zone = time_zone === "server" ? hass?.config?.time_zone : undefined;
    const own = time_format === "system" ? undefined : language;
    this.half =
      time_format === "12" ||
      (time_format !== "24" &&
        !!new Intl.DateTimeFormat(own, { hour: "numeric" }).resolvedOptions().hour12);
  }

  private say(time: number, language: string, options: Intl.DateTimeFormatOptions): string {
    const key = JSON.stringify([language, this.zone, options]);
    let format = formats.get(key);
    if (!format) {
      format = new Intl.DateTimeFormat(language, { timeZone: this.zone, ...options });
      formats.set(key, format);
    }
    return format.format(time * 1000);
  }

  /** "03:12" or "3:12 AM". */
  time(time: number): string {
    return this.say(time, this.language, {
      hour: this.half ? "numeric" : "2-digit",
      minute: "2-digit",
      hourCycle: this.half ? "h12" : "h23",
    });
  }

  /** The day a time belongs to, as 2026-12-17. */
  day(time: number): string {
    return this.say(time, "en-CA", { year: "numeric", month: "2-digit", day: "2-digit" });
  }

  /** "Today", "Yesterday", "Monday", and further back with the date. */
  dayName(time: number, now: number): string {
    const day = this.day(time);
    if (day === this.day(now)) return "Today";
    if (day === this.day(now - 86400)) return "Yesterday";
    if (now - time < 6 * 86400) return this.say(time, this.language, { weekday: "long" });
    return this.say(time, this.language, { weekday: "long", day: "numeric", month: "long" });
  }

  /** When the day a time belongs to began. */
  dayStart(time: number): number {
    const at = (t: number): number => {
      const [h, m, s] = this.say(t, "en-GB", {
        ...{ hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" },
      })
        .split(":")
        .map(Number) as [number, number, number];
      return h * 3600 + m * 60 + s;
    };
    const start = Math.floor(time) - at(time);
    // the clocks changed that day: an hour off, one way or the other
    const off = at(start);
    return off > 43200 ? start + 86400 - off : start - off;
  }

  /** "Mon". */
  weekday(time: number): string {
    return this.say(time, this.language, { weekday: "short" });
  }

  /** "17 Dec". */
  date(time: number): string {
    return this.say(time, this.language, { day: "numeric", month: "short" });
  }

  /** The hour alone where the clock has two halves: "6 PM", otherwise "18:00". */
  hour(time: number): string {
    return this.half
      ? this.say(time, this.language, { hour: "numeric", hourCycle: "h12" })
      : this.time(time);
  }

  /** Where space is short: the time today, and the date on other days. */
  brief(time: number, now: number): string {
    if (this.day(time) === this.day(now)) return this.time(time);
    return this.date(time);
  }

  /** The time with its day: "Yesterday, 03:12". */
  full(time: number, now: number): string {
    return `${this.dayName(time, now)}, ${this.time(time)}`;
  }
}
