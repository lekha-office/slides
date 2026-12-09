/**
 * Offline-first IndexedDB persistence using `idb`.
 * Stores slide deck state, extracted Page 1 book cover blobs, and cropped book infographics
 * without ever hitting localStorage size quotas.
 */

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { AssetRecord, DeckState, ProjectBackupBundle } from '../types/slide';

interface KhmerSlideStudioDB extends DBSchema {
  decks: {
    key: string;
    value: DeckState;
  };
  assets: {
    key: string;
    value: AssetRecord;
  };
}

const DB_NAME = 'khmer-ai-slide-studio-db';
const DB_VERSION = 1;
const MAIN_DECK_KEY = 'primary-deck';

let dbPromise: Promise<IDBPDatabase<KhmerSlideStudioDB>> | null = null;

function getDb(): Promise<IDBPDatabase<KhmerSlideStudioDB>> {
  if (!dbPromise) {
    dbPromise = openDB<KhmerSlideStudioDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('decks')) {
          db.createObjectStore('decks');
        }
        if (!db.objectStoreNames.contains('assets')) {
          db.createObjectStore('assets', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export async function loadDeckFromDb(): Promise<DeckState | null> {
  try {
    const db = await getDb();
    const saved = await db.get('decks', MAIN_DECK_KEY);
    return saved ?? null;
  } catch (err) {
    console.warn('IndexedDB deck load failed:', err);
    return null;
  }
}

export async function saveDeckToDb(deck: DeckState): Promise<void> {
  try {
    const db = await getDb();
    await db.put('decks', deck, MAIN_DECK_KEY);
  } catch (err) {
    console.warn('IndexedDB deck save failed:', err);
  }
}

export async function saveAssetToDb(asset: AssetRecord): Promise<void> {
  const db = await getDb();
  await db.put('assets', asset);
}

export async function getAssetFromDb(id: string): Promise<AssetRecord | undefined> {
  if (!id) return undefined;
  const db = await getDb();
  return db.get('assets', id);
}

export async function loadAllAssetsFromDb(): Promise<Record<string, AssetRecord>> {
  try {
    const db = await getDb();
    const list = await db.getAll('assets');
    const map: Record<string, AssetRecord> = {};
    for (const item of list) {
      map[item.id] = item;
    }
    return map;
  } catch (err) {
    console.warn('IndexedDB assets load failed:', err);
    return {};
  }
}

export async function deleteAssetFromDb(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('assets', id);
}

export async function exportProjectBundle(deck: DeckState): Promise<ProjectBackupBundle> {
  const assetsMap = await loadAllAssetsFromDb();
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    deck,
    assets: Object.values(assetsMap),
  };
}

export async function importProjectBundle(
  bundle: ProjectBackupBundle
): Promise<{ deck: DeckState; assets: Record<string, AssetRecord> }> {
  const db = await getDb();
  const tx = db.transaction(['decks', 'assets'], 'readwrite');
  await tx.objectStore('decks').put(bundle.deck, MAIN_DECK_KEY);
  const assetsMap: Record<string, AssetRecord> = {};
  for (const asset of bundle.assets || []) {
    await tx.objectStore('assets').put(asset);
    assetsMap[asset.id] = asset;
  }
  await tx.done;
  return { deck: bundle.deck, assets: assetsMap };
}
