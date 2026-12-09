/**
 * Imported jars are kept in IndexedDB instead of localStorage, which has a
 * small quota. The library only stores the metadata.
 */

const DB_NAME = 'lapis-client';
const DB_VERSION = 1;
const STORE = 'jars';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('This browser cannot store jars.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE)) database.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open local jar storage.'));
    request.onblocked = () => reject(new Error('Local jar storage is blocked in this tab.'));
  });
}

function done<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Jar storage request failed.'));
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error('Jar storage transaction failed.'));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error('Jar storage transaction was aborted.'));
  });
}

export async function putJarFile(id: string, blob: Blob): Promise<void> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(STORE, 'readwrite');
    const finished = transactionDone(transaction);
    transaction.objectStore(STORE).put(blob, id);
    await finished;
  } finally {
    database.close();
  }
}

export async function getJarFile(id: string): Promise<Blob | null> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(STORE, 'readonly');
    const value = await done<unknown>(transaction.objectStore(STORE).get(id));
    return value instanceof Blob ? value : null;
  } finally {
    database.close();
  }
}

export async function deleteJarFile(id: string): Promise<void> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(STORE, 'readwrite');
    const finished = transactionDone(transaction);
    transaction.objectStore(STORE).delete(id);
    await finished;
  } finally {
    database.close();
  }
}
