// 使用本地日历日期对应的整数，跨时区夏令时边界仍只差一天。
export const DAY = 86400000
export const ymd = (d) => new Date(d * DAY).toISOString().split('T')[0]
export const asDay = (s) => Date.parse(s + 'T00:00:00Z') / DAY
export const today = (t = new Date()) => Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / DAY
export const stamp = () => new Date().toTimeString().slice(0, 8)
export const uid = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(3)), (x) => x.toString(36)).join('')
export const prefs = () => ({ theme: 'cream', color: '#d8b477', size: 16, radius: 50 })
export function initial() {
  return {
    version: 1,
    goals: [],
    categories: [],
    plans: [],
    logs: [],
    wishes: [],
    purchases: [],
    pinned: '',
    long: 0,
    style: prefs(),
  }
}
export const total = (arr) => arr.reduce((a, x) => a + x.points, 0)
export function balance(data) {
  return total(data.logs) - total(data.purchases)
}
export const between = (arr, from, to) => arr.filter((x) => x.day >= from && x.day <= to)
export const byId = (arr, id) => arr.find((x) => x.id === id)
export const ruleAt = (goal, d) => goal.rules.findLast((r) => r.day <= d) || goal.rules[0]
export const logFor = (data, id, d) => data.logs.filter((x) => x.goal === id && x.day === d)
export function check(ok, m = '数据格式或内容不正确') {
  if (!ok) throw new Error(m)
}
export function enough(data, amount) {
  if (balance(data) < amount) throw new Error('撤销后余额会变成负数。请先撤销相关兑换，再更正打卡。')
}
export function addLog(data, id, d, count = 1) {
  const g = byId(data.goals, id)
  check(
    g && d <= today() && Number.isInteger(d) && positive(count),
    '请检查目标、日期和次数，不能提前打卡。',
  )
  const r = ruleAt(g, d)
  check(r.repeat || (count === 1 && !logFor(data, id, d).length), '这一天已经打过卡了，每天只计一次。')
  const entries = Array.from({ length: count }, () => ({
    id: uid(),
    goal: id,
    day: d,
    time: stamp(),
    points: r.points,
    category: r.category,
    created: today(),
    rule: r.id,
  }))
  for (const entry of entries) data.logs.push(entry)
  return entries
}
export function removeLogs(data, ids) {
  const keys = new Set(ids)
  const removed = data.logs.filter((x) => keys.has(x.id))
  check(removed.length === keys.size, '记录已更新，请重试。')
  enough(data, total(removed))
  data.logs = data.logs.filter((x) => !keys.has(x.id))
  return removed
}
export function redeem(data, id) {
  const w = byId(data.wishes, id)
  check(w && !data.purchases.some((x) => x.wish === id), '该愿望已兑现。')
  check(balance(data) >= w.points, '余额不足，暂时不能兑换。')
  data.purchases.push({
    id: uid(),
    wish: id,
    day: today(),
    time: stamp(),
    points: w.points,
    name: w.name,
  })
  if (data.pinned === id) data.pinned = ''
}

// 每项只描述从某一轮开始的规则。跨多轮时用整除定位，不为每天建立记录。
export function schedule(plans, d = today()) {
  const groups = []
  let no = 1
  for (let i = 0; i < plans.length; i++) {
    const p = plans[i]
    if (p.start > d) break
    const last = Math.min(d, (plans[i + 1]?.start ?? Infinity) - 1)
    const count = p.auto ? 1 + Math.floor((last - p.start) / p.days) : 1
    groups.push({ ...p, no, count })
    no += count
  }
  return {
    length: no - 1,
    at(n) {
      if (n < 1 || n >= no) return null
      const g = groups.findLast((x) => x.no <= n)
      const start = g.start + (n - g.no) * g.days
      return { no: n, start, end: start + g.days - 1, days: g.days, target: g.target }
    },
  }
}
export function calendar(plans, d = today()) {
  const s = schedule(plans, d),
    last = s.at(s.length)
  const current = last && last.end >= d ? last : null
  const queued = plans.find((p) => p.start > d)
  const next = current ? schedule(plans, current.end + 1) : null
  return { current, last, queued, next: next?.at(current.no + 1) ?? null }
}
export function setPlan(data, p, d = today()) {
  const { current, last } = calendar(data.plans, d)
  if (current) {
    data.plans = data.plans.filter((a) => a.start < current.start)
    data.plans.push({ start: current.start, days: current.days, target: current.target, auto: false })
    if (p.auto) data.plans.push({ ...p, start: current.end + 1 })
  } else {
    check(!last || p.start > last.end, '开始日不能与旧周期重叠。')
    data.plans = data.plans.filter((a) => a.start <= d)
    data.plans.push(p)
  }
}
export const positive = (x) => Number.isSafeInteger(x) && x > 0
const validDay = (x) => Number.isInteger(x) && x >= -719162 && x <= 2932896
const word = (v, len) => typeof v === 'string' && v.length <= len
const titleOk = (v) => word(v, 120) && !!v.trim()
const idOk = (v) => typeof v === 'string' && /^[a-z0-9]{1,36}$/.test(v)
const timeOk = (t) => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(t)
export function verify(data) {
  check(data?.version === 1, '备份版本无法识别。')
  const ids = new Set()
  const register = (x) => {
    check(idOk(x.id) && !ids.has(x.id))
    ids.add(x.id)
  }
  for (const key of ['goals', 'logs', 'purchases', 'categories', 'wishes', 'plans']) {
    check(Array.isArray(data[key]))
    if (key !== 'plans') data[key].forEach(register)
  }
  const theme = data.style
  check(
    ['cream', 'mist', 'blush', 'sky', 'dark'].includes(theme.theme) &&
      typeof theme.color === 'string' &&
      /^#[0-9a-f]{6}$/i.test(theme.color),
  )
  check(
    [theme.size, theme.radius].every(Number.isInteger) &&
      theme.size >= 6 &&
      theme.size <= 32 &&
      theme.radius >= 0 &&
      theme.radius <= 50,
  )
  check(data.long === 0 || positive(data.long))
  for (const c of data.categories) check(titleOk(c.name))
  const cats = new Set(['', ...data.categories.map((c) => c.id)])
  const rules = new Map()
  for (const g of data.goals) {
    check(
      titleOk(g.name) &&
        word(g.note, 500) &&
        ['active', 'paused', 'archived'].includes(g.status) &&
        Array.isArray(g.rules) &&
        g.rules.length,
    )
    let prev = -Infinity
    for (const r of g.rules) {
      register(r)
      check(
        validDay(r.day) &&
          r.day >= prev &&
          timeOk(r.time) &&
          positive(r.points) &&
          typeof r.repeat === 'boolean' &&
          typeof r.avoid === 'boolean' &&
          cats.has(r.category) &&
          (r.expect === 0 || positive(r.expect)),
      )
      rules.set(r.id, { g: g.id, r })
      prev = r.day
    }
  }
  const seen = new Set()
  for (const x of data.logs) {
    const rule = rules.get(x.rule)
    check(
      rule?.g === x.goal &&
        rule.r.points === x.points &&
        rule.r.category === x.category &&
        validDay(x.day) &&
        validDay(x.created) &&
        x.created >= x.day &&
        timeOk(x.time),
    )
    const key = x.goal + '/' + x.day
    check(rule.r.repeat || !seen.has(key))
    seen.add(key)
  }
  let prev = null
  for (const p of data.plans) {
    check(
      validDay(p.start) &&
        positive(p.days) &&
        validDay(p.start + p.days - 1) &&
        positive(p.target) &&
        typeof p.auto === 'boolean',
      '请检查周期日期、天数和目标分数。',
    )
    if (prev)
      check(
        p.start >= prev.start + prev.days && (!prev.auto || (p.start - prev.start) % prev.days === 0),
      )
    prev = p
  }
  const wishes = new Set()
  for (const w of data.wishes) {
    check(titleOk(w.name) && word(w.note, 500) && positive(w.points))
    check(
      typeof w.image === 'string' &&
        (!w.image || /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(w.image)),
    )
    wishes.add(w.id)
  }
  for (const p of data.purchases) {
    check(
      wishes.has(p.wish) && positive(p.points) && titleOk(p.name) && validDay(p.day) && timeOk(p.time),
    )
    wishes.delete(p.wish)
  }
  check(data.pinned === '' || wishes.has(data.pinned))
  check(
    Number.isSafeInteger(total(data.logs)) &&
      Number.isSafeInteger(total(data.purchases)) &&
      balance(data) >= 0,
    '积分总额超出范围或余额为负。',
  )
  return data
}

// 文件校验值用于发现截断和意外改写，恢复时还要校验内容和记录之间的关系。
export function checksum(s) {
  let n = 2166136261
  for (let i = 0; i < s.length; i++) n = Math.imul(n ^ s.charCodeAt(i), 16777619)
  return (n >>> 0).toString(16)
}
export function pack(data) {
  verify(data)
  return JSON.stringify({
    app: '个人积分银行',
    date: ymd(today()),
    exportedAt: new Date().toISOString(),
    format: 1,
    check: checksum(JSON.stringify(data)),
    data,
  })
}
export function unpack(s) {
  const file = JSON.parse(s, (key, value) => {
    check(!['__proto__', 'prototype', 'constructor'].includes(key))
    return value
  })
  check(
    (file?.format === undefined || file.format === 1) &&
      file?.app === '个人积分银行' &&
      file.check === checksum(JSON.stringify(file.data)),
  )
  return verify(file.data)
}
