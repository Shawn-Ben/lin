import { useSyncExternalStore } from 'react'

// "My picture" as a background. It is too big for the synced data, so it stays on this device (in IndexedDB, where files belong).
export type Fit = { whole: boolean; zoom: number; x: number; y: number; dim: number } // x and y in %, dim 0 to 0.7
export type Picture = Fit & { url: string }
type Kept = Fit & { file: Blob }
export const START: Fit = { whole: false, zoom: 1, x: 50, y: 50, dim: 0.3 }

let picture: Picture | null = null
let asked = false
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((heard) => heard())

const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const ask = indexedDB.open('lin', 1)
    ask.onupgradeneeded = () => ask.result.createObjectStore('files')
    ask.onsuccess = () => resolve(ask.result)
    ask.onerror = () => reject(ask.error)
  })
async function files<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const job = db.transaction('files', mode)
      const ask = work(job.objectStore('files'))
      job.oncomplete = () => resolve(ask.result)
      job.onerror = job.onabort = () => reject(job.error)
    })
  } finally {
    db.close()
  }
}

function show(kept: Kept | undefined) {
  const old = picture?.url
  picture = kept ? { whole: kept.whole, zoom: kept.zoom, x: kept.x, y: kept.y, dim: kept.dim, url: URL.createObjectURL(kept.file) } : null
  tell()
  if (old) setTimeout(() => URL.revokeObjectURL(old), 2000) // the old one may still be fading out
}
async function load() {
  asked = true
  try {
    show(await files<Kept | undefined>('readonly', (s) => s.get('picture')))
  } catch {
    // no storage here (a private window, for example): there is just no picture
  }
}

const listen = (heard: () => void) => {
  listeners.add(heard)
  if (!asked) void load()
  return () => void listeners.delete(heard)
}
export const usePicture = () => useSyncExternalStore(listen, () => picture)

// Both give back how to undo it
const putBack = (kept: Kept | undefined) => async () => {
  if (!kept) return void (await removePicture())
  await files('readwrite', (s) => s.put(kept, 'picture')).catch(() => {})
  show(kept)
}
const now = () => files<Kept | undefined>('readonly', (s) => s.get('picture')).catch(() => undefined)

export async function savePicture(photo: HTMLCanvasElement | null, fit: Fit) {
  const before = await now()
  const file = photo ? await new Promise<Blob | null>((done) => photo.toBlob(done, 'image/jpeg', 0.86)) : (before?.file ?? null)
  if (!file) throw new Error('This picture couldn’t be saved. Try another one.')
  const kept: Kept = { ...fit, file }
  try {
    await files('readwrite', (s) => s.put(kept, 'picture'))
  } catch {
    throw new Error('There is no room to save this picture on this device.')
  }
  show(kept)
  return putBack(before)
}
export async function removePicture() {
  const before = await now()
  await files('readwrite', (s) => s.delete('picture')).catch(() => {})
  show(undefined)
  return putBack(before)
}
