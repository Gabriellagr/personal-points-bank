import { uid, initial, verify, checksum, today } from './model.js'
// Keep v1 database, object store and record key. Application version is independent.
const DB = 'personal-points-bank-v1'
let db,
  opening,
  useFile = false
const slots = ['beforeRestore', 'previous', 'day0', 'day1', 'day2']
const conflict = () => new Error('另一个窗口刚更新了数据，请重新打开页面后再试。')
export const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(DB) : null

export async function connect() {
  if (location.protocol === 'file:') {
    try {
      localStorage.getItem(DB)
      useFile = true
      return
    } catch {}
  }
  if (db) return
  if (!opening)
    opening = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1)
      req.onupgradeneeded = () => req.result.createObjectStore('bank')
      req.onsuccess = () => {
        const opened = req.result
        db = opened
        opened.onclose = opened.onversionchange = () => {
          opened.close()
          if (db === opened) db = null
        }
        resolve()
      }
      req.onerror = () => reject(req.error)
    }).finally(() => {
      opening = null
    })
  return opening
}
function transaction(write) {
  if (!write) return db.transaction('bank', 'readonly')
  try {
    return db.transaction('bank', 'readwrite', { durability: 'strict' })
  } catch (e) {
    if (e.name !== 'TypeError') throw e
    return db.transaction('bank', 'readwrite')
  }
}
async function transact(write, run) {
  await connect()
  let tx
  try {
    tx = transaction(write)
  } catch (err) {
    if (err.name !== 'InvalidStateError') throw err
    db = null
    await connect()
    tx = transaction(write)
  }
  return new Promise((resolve, reject) => {
    let result, problem
    tx.oncomplete = () => resolve(result)
    tx.onabort = () => reject(problem || tx.error || new Error('保存已中断，原记录保留。'))
    const store = tx.objectStore('bank')
    function guard(fn) {
      return () => {
        try {
          result = fn()
        } catch (e) {
          problem = e
          tx.abort()
        }
      }
    }
    guard(() => run(store, guard))()
  })
}
function validRecord(record) {
  if (!record || typeof record.rev !== 'string' || !record.rev) return false
  try {
    verify(record.data)
    return record.check === undefined || record.check === checksum(JSON.stringify(record.data))
  } catch {
    return false
  }
}
const fileKey = (key) => (key === 'current' ? DB : DB + ':' + key)
async function getRecord(key) {
  if (useFile) {
    const raw = localStorage.getItem(fileKey(key))
    if (raw === null) return null
    try {
      return JSON.parse(raw) || { damaged: true }
    } catch {
      // A damaged local file edition must still offer recovery from a backup.
      return { damaged: true }
    }
  }
  return transact(false, (store, guard) => {
    const req = store.get(key)
    req.onsuccess = guard(() => req.result)
  })
}
export async function snapshots() {
  const points = []
  for (const slot of useFile ? ['beforeRestore'] : slots) {
    const item = await getRecord(slot)
    if (validRecord(item) && !points.some((x) => x.rev === item.rev)) points.push({ ...item, slot })
  }
  return points.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))
}
export async function read() {
  const current = await getRecord('current')
  if (!current && !(await snapshots()).length) return { rev: '', data: initial() }
  if (validRecord(current)) return current
  const e = new Error('本机主记录未通过校验，已暂停写入。请从恢复点或备份文件恢复。')
  e.repairable = true
  e.revision = current?.rev ?? ''
  throw e
}
export async function save(data, base, { restore = false, repair = false } = {}) {
  const rev = uid(),
    record = {
      rev,
      data: verify(data),
      check: checksum(JSON.stringify(data)),
      savedAt: Date.now(),
      day: today(),
    }
  function checkBase(old) {
    if ((old?.rev ?? '') !== base) throw conflict()
    if (old && !validRecord(old) && !(repair && restore))
      throw new Error('原记录未通过校验，请刷新后恢复。')
    if (repair && (!restore || validRecord(old))) throw conflict()
  }
  if (useFile) {
    const old = await getRecord('current')
    checkBase(old)
    if (restore && old && !repair) localStorage.setItem(fileKey('beforeRestore'), JSON.stringify(old))
    localStorage.setItem(DB, JSON.stringify(record))
  } else
    await transact(true, (store, guard) => {
      const req = store.get('current')
      req.onsuccess = guard(() => {
        const old = req.result
        checkBase(old)
        // All copies and the new current value commit or roll back together.
        if (old && !repair) {
          store.put(old, 'previous')
          if (restore) store.put(old, 'beforeRestore')
          if (old.day !== undefined && old.day !== record.day) {
            const cursor = store.get('dayCursor')
            cursor.onsuccess = guard(() => {
              const index = ((cursor.result ?? -1) + 1) % 3
              store.put(old, 'day' + index)
              store.put(index, 'dayCursor')
            })
          }
        }
        store.put(record, 'current')
      })
    })
  try {
    channel?.postMessage(rev)
  } catch {}
  return rev
}
export async function storageStatus(request = false) {
  const api = navigator.storage
  if (!api || useFile) return { available: false }
  const available = typeof api.persist === 'function'
  let persistent = null,
    estimate
  try {
    if (request && available) persistent = await api.persist()
    else if (api.persisted) persistent = await api.persisted()
  } catch {}
  try {
    estimate = await api.estimate?.()
  } catch {}
  return { available, persistent, estimate }
}
