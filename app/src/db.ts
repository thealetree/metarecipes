/** The browser's own database. Saved recipes and the pantry belong to the whole site, so each part keeps its things under its own name. */
type Store = 'recipes' | 'settings';
let opened: Promise<IDBDatabase> | null = null;
const db = () => (opened ??= new Promise<IDBDatabase>((yes, no) => {
  const q = indexedDB.open('metarecipes', 1);
  q.onupgradeneeded = () => { q.result.createObjectStore('recipes', { keyPath: 'id' }); q.result.createObjectStore('settings', { keyPath: 'id' }); };
  q.onsuccess = () => yes(q.result); q.onerror = () => no(q.error); q.onblocked = () => no(new Error('blocked'));
}).catch(e => { opened = null; throw e; }));
const run = async <T>(store: Store, mode: IDBTransactionMode, go: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const t = (await db()).transaction(store, mode), q = go(t.objectStore(store));
  // Only done once it is really on the disk.
  return new Promise((yes, no) => { t.oncomplete = () => yes(q.result); t.onerror = t.onabort = () => no(t.error ?? q.error); });
};
export const all = <T>(store: Store) => run<T[]>(store, 'readonly', s => s.getAll() as IDBRequest<T[]>);
export const put = (store: Store, x: { id: string }) => run(store, 'readwrite', s => s.put(x));
export const drop = (store: Store, id: string) => run(store, 'readwrite', s => s.delete(id));
