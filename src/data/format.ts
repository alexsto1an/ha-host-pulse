// Numbers as people read them, in the language Home Assistant is set to.

const cache = new Map<string, Intl.NumberFormat>();

function number(value: number, digits: number, language: string): string {
  const key = `${language}|${digits}`;
  let format = cache.get(key);
  if (!format) {
    format = new Intl.NumberFormat(language, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
    cache.set(key, format);
  }
  return format.format(value);
}

function scaled(value: number, base: number, units: string[], language: string): [string, string] {
  let i = 0;
  // 999.5 would print as 1,000: step up before rounding does
  while (value >= base - 0.5 && i < units.length - 1) {
    value /= base;
    i++;
  }
  return [number(value, i > 0 && value < 9.95 ? 1 : 0, language), units[i]!];
}

export const percent = (value: number, language: string): string =>
  number(Math.min(100, Math.max(0, value)), 0, language);

/** A temperature, given in Celsius. */
export const degrees = (value: number, language: string, fahrenheit = false): string =>
  number(fahrenheit ? value * 1.8 + 32 : value, 0, language);

export const load = (value: number, language: string): string =>
  number(value, value < 9.95 ? 2 : 1, language);

const SIZES = ["B", "KB", "MB", "GB", "TB"];

/** Memory, in the binary gigabytes it is sold in. */
export const memory = (bytes: number, language: string): string =>
  scaled(bytes, 1024, SIZES, language).join(" ");

/** Memory in use out of all of it, the unit said once when both share it: "19 of 32 GB". */
export function memoryOf(used: number, total: number, language: string): string {
  const [n, unit] = memory(used, language).split(" ");
  const all = memory(total, language);
  return all.endsWith(` ${unit}`) ? `${n} of ${all}` : `${n} ${unit} of ${all}`;
}

/** The same where space is short, always in one unit: "0.4/1.0 GB". */
export function memoryBrief(used: number, total: number, language: string): string {
  const [all, unit] = memory(total, language).split(" ");
  const n = used / 1024 ** SIZES.indexOf(unit!);
  return `${number(n, n < 9.95 ? 1 : 0, language)}/${all} ${unit}`;
}

/** A process's part of the machine: small ones keep a decimal, or most would read 0. */
export const share = (value: number, language: string): string =>
  number(value, value < 9.95 ? 1 : 0, language);

/** Storage, in steps of 1024, as the machines themselves count. */
export const storage = (bytes: number, language: string): string =>
  scaled(bytes, 1024, ["B", "KB", "MB", "GB", "TB", "PB"], language).join(" ");

/** A rate as number and unit. Under a kilobyte there is nothing worth counting. */
export const rate = (bytesPerSecond: number, language: string): [string, string] =>
  bytesPerSecond < 50
    ? [number(0, 0, language), "KB/s"]
    : scaled(bytesPerSecond / 1000, 1000, ["KB/s", "MB/s", "GB/s"], language);

/**
 * A length of time in its largest whole unit: "41 days", "3 hours", "1 minute". In English, as the
 * sentences around it are, until those are translated too.
 */
export function duration(seconds: number, _language: string): string {
  const [value, unit] =
    seconds >= 86400
      ? [seconds / 86400, "day"]
      : seconds >= 3600
        ? [seconds / 3600, "hour"]
        : [Math.max(1, seconds / 60), "minute"];
  return new Intl.NumberFormat("en", {
    style: "unit",
    unit,
    unitDisplay: "long",
    maximumFractionDigits: 0,
  }).format(Math.floor(value));
}
