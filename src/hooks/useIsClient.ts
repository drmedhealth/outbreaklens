import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** True after hydration. Avoids rendering browser-only state (theme, storage) on the server. */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
