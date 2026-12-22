import { useSyncExternalStore } from "react";
import { z } from "zod";
import { browserStorage } from "@/lib/browser-storage";

const storage = browserStorage();

const ROW_PREFIX = "s:";

const storedRowsSchema = z.record(z.string(), z.unknown()).catch({});

export interface LocalCollection<TRow extends { id: string }> {
  get: (id: string) => TRow | undefined;
  has: (id: string) => boolean;
  toArray: () => TRow[];
  insert: (row: TRow) => void;
  update: (id: string, change: (draft: TRow) => void) => void;
  delete: (id: string) => void;
  subscribe: (listener: () => void) => () => void;
  snapshot: () => ReadonlyMap<string, TRow>;
}

function readStored(storageKey: string) {
  const raw = storage.getItem(storageKey);
  if (raw === null) {
    return {};
  }
  try {
    return storedRowsSchema.parse(JSON.parse(raw));
  } catch {
    storage.removeItem(storageKey);
    return {};
  }
}

export function localCollection<TRow extends { id: string }>(
  storageKey: string,
  schema: z.ZodType<TRow>,
): LocalCollection<TRow> {
  const storedRowSchema = z.object({ data: schema });
  const listeners = new Set<() => void>();
  let rows = load();

  function load(): ReadonlyMap<string, TRow> {
    const loaded = new Map<string, TRow>();
    for (const [key, stored] of Object.entries(readStored(storageKey))) {
      const row = storedRowSchema.safeParse(stored);
      if (key.startsWith(ROW_PREFIX) && row.success) {
        loaded.set(row.data.data.id, row.data.data);
      }
    }
    return loaded;
  }

  function notify() {
    for (const listener of listeners) {
      listener();
    }
  }

  function commit(next: Map<string, TRow>) {
    const stored = Object.fromEntries(
      [...next].map(([id, data]) => [
        `${ROW_PREFIX}${id}`,
        { versionKey: crypto.randomUUID(), data },
      ]),
    );
    try {
      storage.setItem(storageKey, JSON.stringify(stored));
    } catch {
      console.warn(`${storageKey} could not be saved in this browser`);
    }
    rows = next;
    notify();
  }

  function put(row: TRow) {
    const valid = schema.parse(row);
    commit(new Map(rows).set(valid.id, valid));
  }

  function reloadFromOtherTab(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) {
      rows = load();
      notify();
    }
  }

  if ("addEventListener" in globalThis) {
    globalThis.addEventListener("storage", reloadFromOtherTab);
  }

  return {
    get: (id) => rows.get(id),
    has: (id) => rows.has(id),
    toArray: () => [...rows.values()],
    insert: put,
    update(id, change) {
      const current = rows.get(id);
      if (!current) {
        return;
      }
      const draft = structuredClone(current);
      change(draft);
      put(draft);
    },
    delete(id) {
      if (rows.has(id)) {
        const next = new Map(rows);
        next.delete(id);
        commit(next);
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    snapshot: () => rows,
  };
}

export function useLocalRows<TRow extends { id: string }>(collection: LocalCollection<TRow>) {
  return useSyncExternalStore(collection.subscribe, collection.snapshot);
}
