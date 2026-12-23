// A card's settings as the YAML somebody would paste into a dashboard.

const plain = /^[A-Za-z_][\w ./-]*$/;

function scalar(value: unknown): string {
  if (typeof value !== "string") return String(value);
  return plain.test(value) && !/^(true|false|null|yes|no|on|off)$/i.test(value)
    ? value
    : JSON.stringify(value);
}

const short = (list: unknown[]): boolean =>
  list.every((v) => typeof v !== "object") && list.join(", ").length < 60;

export function yaml(value: Record<string, unknown>, indent = ""): string {
  const lines: string[] = [];
  for (const [key, item] of Object.entries(value)) {
    const name = `${indent}${scalar(key)}:`;
    if (Array.isArray(item)) {
      if (short(item)) lines.push(`${name} [${item.map(scalar).join(", ")}]`);
      else lines.push(name, ...item.map((v) => `${indent}  - ${scalar(v)}`));
    } else if (item && typeof item === "object") {
      lines.push(name, yaml(item as Record<string, unknown>, `${indent}  `));
    } else {
      lines.push(`${name} ${scalar(item)}`);
    }
  }
  return lines.join("\n");
}
