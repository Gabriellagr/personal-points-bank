// Application updates only touch the scoped worker and its cache.
export const localEdition = location.protocol === 'file:'
export const standaloneMode = () =>
  navigator.standalone === true ||
  matchMedia('(display-mode: standalone)').matches ||
  matchMedia('(display-mode: fullscreen)').matches
let registration,
  refreshUI = () => {},
  checking,
  applied = false
export const installState = {
  ready: false,
  waiting: false,
  message: localEdition ? '电脑单文件版' : '正在检查离线资源…',
  version: '',
  busy: false,
}
function setInstallStatus(patch) {
  Object.assign(installState, patch)
  refreshUI()
}
function communicate(worker, op) {
  return new Promise((resolve) => {
    if (!worker) return resolve(null)
    const pair = new MessageChannel()
    const done = (value) => {
      clearTimeout(t)
      pair.port1.close()
      resolve(value)
    }
    const t = setTimeout(() => done(null), op === 'REPAIR' ? 25000 : 3000)
    pair.port1.onmessage = (e) => done(e.data)
    try {
      worker.postMessage(op, [pair.port2])
    } catch {
      done(null)
    }
  })
}
export async function checkAssets() {
  if (!registration) return
  const active = registration.active
  const info = await communicate(active, 'STATUS')
  if (active !== registration.active) return
  const ready = !!info?.ready
  const waiting = !!registration.waiting
  const message = waiting
    ? '新版本已就绪'
    : ready
      ? '可离线使用'
      : registration.installing
        ? '正在准备离线资源…'
        : '尚未确认可离线，请联网检查'
  setInstallStatus({ ready, waiting, message, version: info?.version || '' })
}
function watch(worker) {
  if (!worker) return
  worker.addEventListener('statechange', () => {
    if (worker.state === 'redundant') setInstallStatus({ message: '更新未完成，保留当前版本' })
    else if (['activated', 'installed'].includes(worker.state)) setTimeout(checkAssets, 80)
  })
}
async function registerWorker() {
  if (localEdition) return
  if (!window.isSecureContext || !('serviceWorker' in navigator)) {
    setInstallStatus({ message: '需通过 HTTPS 打开并允许本地存储' })
    return
  }
  try {
    registration = await navigator.serviceWorker.register('./sw.js', {
      scope: './',
      updateViaCache: 'none',
    })
    registration.onupdatefound = () => watch(registration.installing)
    watch(registration.installing)
    await checkAssets()
    navigator.serviceWorker.ready.then(checkAssets)
  } catch {
    setInstallStatus({ message: '离线资源未就绪，请联网重试' })
  }
}
export function initPwa(callback) {
  refreshUI = callback
  if (localEdition || !('serviceWorker' in navigator)) return registerWorker()
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (applied) {
      applied = false
      location.reload()
      return
    }
    checkAssets()
  })
  window.addEventListener('pageshow', () => checkAssets())
  window.addEventListener('online', () => (registration ? checkAssets() : registerWorker()))
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkAssets()
  })
  return registerWorker()
}
export async function checkUpgrade() {
  if (checking || localEdition) return
  checking = true
  setInstallStatus({ busy: true, message: '正在检查更新…' })
  try {
    if (!registration) await registerWorker()
    if (!registration) return
    if (!navigator.onLine) throw Error()
    await registration.update()
    const worker = registration.installing
    if (worker) {
      await new Promise((resolve, reject) => {
        const limit = setTimeout(reject, 30000)
        const observe = () => {
          if (worker.state === 'redundant') {
            clearTimeout(limit)
            reject()
          } else if (['activated', 'installed'].includes(worker.state)) {
            clearTimeout(limit)
            resolve()
          }
        }
        worker.addEventListener('statechange', observe)
        observe()
      })
      await new Promise((r) => setTimeout(r, 100))
    }
    await checkAssets()
    if (!installState.ready && !installState.waiting && registration.active) {
      await communicate(registration.active, 'REPAIR')
      await checkAssets()
    }
    if (installState.ready && !installState.waiting)
      setInstallStatus({ message: '可离线使用，暂未发现新版本' })
  } catch {
    setInstallStatus({
      message: installState.ready ? '检查失败，当前版本仍可离线使用' : '暂时无法完成检查，请联网重试',
    })
  } finally {
    checking = false
    setInstallStatus({ busy: false })
  }
}
export function activateUpgrade() {
  const worker = registration?.waiting
  if (!worker) {
    location.reload()
    return
  }
  applied = true
  worker.postMessage('ACTIVATE')
  setTimeout(() => {
    if (applied) {
      applied = false
      location.reload()
    }
  }, 5000)
}
