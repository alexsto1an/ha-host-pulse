// Takes the README's pictures and the demo's share image from demo/shots.html, with a Chrome that
// is already on the machine. Start the demo's development server first:
//
//   npm run demo:dev -- --port 5187
//   node docs/images/render.mjs
//   node docs/images/render.mjs ups     (only these)
//
// The pictures show the made-up machines of dev/machines.ts, never a real one. They need cwebp
// (brew install webp) and, for the share image, sips (macOS). CHROME names another browser.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../..");
const chrome = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const site = process.env.SITE ?? "http://localhost:5187";
const ALL = ["hero", "machine", "fleet", "containers", "events", "ups", "themes", "share"];
// Only the ones named, when some are: node docs/images/render.mjs ups
const SHOTS = process.argv.length > 2 ? process.argv.slice(2) : ALL;

const page = (shot) => `${site}/shots.html?shot=${shot}`;
const run = (args, options) =>
  execFileSync(
    chrome,
    [
      "--headless=new",
      "--hide-scrollbars",
      "--force-prefers-reduced-motion",
      "--virtual-time-budget=9000",
      ...args,
    ],
    {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      ...options,
    },
  );

const work = mkdtempSync(join(tmpdir(), "host-pulse-shots-"));
try {
  for (const shot of SHOTS) {
    const size = /<title>(\d+)x(\d+)<\/title>/.exec(
      run(["--window-size=2400,1800", "--dump-dom", page(shot)]),
    );
    if (!size) throw new Error(`${shot}: the page gave no size. Is the demo's server running?`);
    const [, width, height] = size;
    const png = join(work, `${shot}.png`);
    const scale = shot === "share" ? 1 : 2;
    run([
      `--force-device-scale-factor=${scale}`,
      `--window-size=${width},${height}`,
      `--screenshot=${png}`,
      page(shot),
    ]);
    if (shot === "share") {
      const out = join(root, "demo/public/share.jpg");
      execFileSync(
        "sips",
        ["-s", "format", "jpeg", "-s", "formatOptions", "88", png, "--out", out],
        { stdio: "ignore" },
      );
      console.log(`demo/public/share.jpg (${width}×${height})`);
    } else {
      execFileSync("cwebp", ["-quiet", "-q", "88", png, "-o", join(here, `${shot}.webp`)]);
      console.log(`docs/images/${shot}.webp (${width}×${height})`);
    }
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
