/**
 * IndexedDB storage for storing and retrieving recorded video Blobs across
 * different extension pages (e.g. from popup to editor.html tab).
 */

const DB_NAME = 'RecordKarDB';
const LEGACY_DB_NAME = 'OpenRecordDB';
const DB_VERSION = 1;
const STORE_NAME = 'recordings';
const LATEST_KEY = 'latest_recording';

export interface StoredRecording {
  id: string;
  blob: Blob;
  durationSeconds: number;
  mode: string;
  timestamp: number;
  title: string;
}

function openDB(dbName: string = DB_NAME): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this environment.'));
      return;
    }

    const request = indexedDB.open(dbName, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => {
      console.warn(`IndexedDB open blocked for database ${dbName}`);
    };
  });
}

/**
 * Saves a recording into IndexedDB under the 'latest_recording' key and a unique ID.
 */
export async function saveLatestRecording(
  blob: Blob,
  meta: {
    durationSeconds: number;
    mode: string;
    timestamp: number;
    title: string;
  }
): Promise<string> {
  const db = await openDB();
  const id = `rec_${Date.now()}`;
  const record: StoredRecording = {
    id,
    blob,
    durationSeconds: meta.durationSeconds,
    mode: meta.mode,
    timestamp: meta.timestamp,
    title: meta.title,
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);

    // Save as latest_recording
    store.put({ ...record, id: LATEST_KEY });
    // Also save by unique id
    store.put(record);

    tx.oncomplete = () => resolve(id);
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Retrieves the latest recorded video from IndexedDB.
 */
export async function getLatestRecording(): Promise<StoredRecording | null> {
  const fetchFrom = async (dbName: string): Promise<StoredRecording | null> => {
    try {
      const db = await openDB(dbName);
      return await new Promise<StoredRecording | null>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const request = store.get(LATEST_KEY);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
      });
    } catch {
      return null;
    }
  };

  const current = await fetchFrom(DB_NAME);
  if (current) return current;
  return await fetchFrom(LEGACY_DB_NAME);
}

/**
 * Retrieves a specific recording by ID.
 */
export async function getRecordingById(id: string): Promise<StoredRecording | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(id);

    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}
