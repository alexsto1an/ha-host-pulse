import type { HomeAssistant } from "../ha/types";

const RETRY_MS = 10_000;

/** Subscribes, and tries again while Home Assistant or the integration is still starting. */
export function listen<T>(
  connection: HomeAssistant["connection"],
  message: { type: string; [key: string]: unknown },
  receive: (m: T) => void,
  failed?: () => void,
): () => void {
  let stopped = false;
  let unsubscribe: (() => void | Promise<void>) | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // the connection may be gone by the time a card leaves; there is nothing left to undo then
  const end = (u: () => void | Promise<void>): void =>
    void Promise.resolve()
      .then(u)
      .catch(() => undefined);
  const start = (): void => {
    connection
      .subscribeMessage<T>((m) => !stopped && receive(m), message)
      .then(
        (u) => (stopped ? end(u) : (unsubscribe = u)),
        () => {
          if (stopped) return;
          failed?.();
          timer = setTimeout(start, RETRY_MS);
        },
      );
  };
  start();
  return () => {
    stopped = true;
    clearTimeout(timer);
    if (unsubscribe) end(unsubscribe);
  };
}
