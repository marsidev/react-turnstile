import { useCallback, useSyncExternalStore } from "react";

const STORAGE_PREFIX = "docs-tab:";
const listeners = new Set<() => void>();
const memoryStore = new Map<string, string>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (!event.key) {
      memoryStore.clear();
      callback();
    } else if (event.key.startsWith(STORAGE_PREFIX)) {
      const syncKey = event.key.slice(STORAGE_PREFIX.length);
      if (event.newValue === null) memoryStore.delete(syncKey);
      else memoryStore.set(syncKey, event.newValue);
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function readPreference(syncKey: string): string | undefined {
  if (memoryStore.has(syncKey)) {
    return memoryStore.get(syncKey);
  }
  try {
    return localStorage.getItem(`${STORAGE_PREFIX}${syncKey}`) ?? undefined;
  } catch {
    return undefined;
  }
}

function writePreference(syncKey: string, value: string, persist: boolean) {
  memoryStore.set(syncKey, value);
  if (persist) {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${syncKey}`, value);
    } catch {
      // Storage blocked: preference still syncs in memory for the current session.
    }
  }
  for (const listener of listeners) {
    listener();
  }
}

export function useSyncedTab(
  syncKey: string | null,
  defaultValue: string,
  validValues: readonly string[]
): [string, (value: string) => void] {
  const key = syncKey ?? `local:${defaultValue}:${validValues.join(",")}`;

  const value = useSyncExternalStore(
    subscribe,
    () => {
      const stored = readPreference(key);
      return stored && validValues.includes(stored) ? stored : defaultValue;
    },
    () => defaultValue
  );

  const setValue = useCallback(
    (next: string) => {
      writePreference(key, next, Boolean(syncKey));
    },
    [key, syncKey]
  );

  return [value, setValue];
}
