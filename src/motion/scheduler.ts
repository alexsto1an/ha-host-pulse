// One requestAnimationFrame loop for every tile on the page. Callbacks return false to stop.

type Tick = (dtSeconds: number) => boolean;

const ticks = new Set<Tick>();
let raf = 0;
let last = 0;

function loop(now: number): void {
  const dt = last ? (now - last) / 1000 : 1 / 60;
  last = now;
  for (const t of [...ticks]) if (!t(dt)) ticks.delete(t);
  raf = ticks.size ? requestAnimationFrame(loop) : 0;
  if (!raf) last = 0;
}

/** Runs `tick` every frame until it returns false or the returned stop function is called. */
export function frame(tick: Tick): () => void {
  ticks.add(tick);
  if (!raf && typeof requestAnimationFrame === "function") raf = requestAnimationFrame(loop);
  return () => ticks.delete(tick);
}
