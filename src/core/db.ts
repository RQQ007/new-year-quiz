const NAME = 'new-year-quiz';
let p: Promise<IDBDatabase> | null = null;
function open() {
  return (p ??= new Promise((res, rej) => {
    const r = indexedDB.open(NAME, 1);
    r.onupgradeneeded = () => {
      for (const s of ['state', 'blobs', 'saves']) r.result.createObjectStore(s);
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
}
type Store = 'state' | 'blobs' | 'saves';
async function tx<T>(store: Store, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await open();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode);
    const r = f(t.objectStore(store));
    t.oncomplete = () => res(r.result);
    t.onerror = t.onabort = () => rej(t.error ?? r.error);
  });
}
export const db = {
  get: <T,>(s: Store, k: string) => tx<T | undefined>(s, 'readonly', (o) => o.get(k)),
  set: (s: Store, k: string, v: unknown) => tx(s, 'readwrite', (o) => o.put(v, k)),
  del: (s: Store, k: string) => tx(s, 'readwrite', (o) => o.delete(k)),
  keys: (s: Store) => tx(s, 'readonly', (o) => o.getAllKeys()) as Promise<string[]>,
  all: <T,>(s: Store) => tx(s, 'readonly', (o) => o.getAll()) as Promise<T[]>,
};
