import {
  ymd,
  asDay,
  today,
  stamp,
  uid,
  initial,
  prefs,
  total,
  balance,
  between,
  byId,
  ruleAt,
  logFor,
  check,
  addLog,
  removeLogs,
  redeem,
  schedule,
  calendar,
  setPlan,
  positive,
  pack,
  unpack,
} from './model.js'
import { connect, channel, read, save, snapshots, storageStatus } from './storage.js'
import {
  localEdition,
  standaloneMode,
  initPwa,
  installState,
  checkUpgrade,
  activateUpgrade,
  checkAssets,
} from './pwa.js'
import { icon, goalIcon, coast, seaside } from './art.js'

const $ = (s) => document.querySelector(s)
const $$ = (s) => Array.from(document.querySelectorAll(s))
const page = $('#page'),
  modal = $('#sheet'),
  toast = $('#toast')
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const n = (v) => v.toLocaleString('zh-CN')
const md = (d, y = false) => {
  const [year, m, day] = ymd(d).split('-')
  return (y ? year + ' 年 ' : '') + Number(m) + ' 月 ' + Number(day) + ' 日'
}
const period = (a, b) =>
  a === b
    ? md(a, true)
    : md(a, ymd(a).slice(0, 4) !== ymd(now).slice(0, 4)) +
      ' – ' +
      md(b, ymd(a).slice(0, 4) !== ymd(b).slice(0, 4))
const weekday = (d) => '星期' + '日一二三四五六'[new Date(ymd(d)).getUTCDay()]
const pct = (a, b) => (a >= b ? Math.floor((a * 100) / b) : Math.min(99, Math.floor((a * 100) / b)))
const readablePct = (a, b) =>
  a > 0 && a * 100 < b ? '&lt;1' : a > b && pct(a, b) === 100 ? '&gt;100' : n(pct(a, b))
const findGoal = (id) => byId(data.goals, id)
const findWish = (id) => byId(data.wishes, id)
const catName = (id) => byId(data.categories, id)?.name || '未分类'
const price = (w) =>
  balance(data) >= w.points ? '可兑换' : '还差 ' + n(w.points - balance(data)) + ' 分'
const rules = (g) => g.rules.at(-1)
const action = (op, body, value = '', cl = '', label = '', disabled = false) =>
  `<button type="button" class="${cl}" data-do="${op}" data-v="${esc(value)}" ${label ? `aria-label="${esc(label)}"` : ''} ${disabled ? 'disabled' : ''}>${body}</button>`
const arrow = icon('right', 16)
const jump = (op, text, value = '') => action(op, text + arrow, value, 'link')
const btn = (op, text, val = '', cl = '') => action(op, text, val, 'btn ' + cl)
const ico = (op, key, label, val = '', cl = '', disabled = false) =>
  action(op, icon(key, 22), val, 'ico ' + cl, label, disabled)
const group = (heading, body) =>
  `<section><h3 class="sub">${heading}</h3><div class="box list">${body}</div></section>`
const option = (op, key, label, text = '', value = '') =>
  action(
    op,
    `<span class="inline">${icon(key)}${label}</span><span class="trail">${text}${arrow}</span>`,
    value,
    'option',
  )
const head = (title, tools = '') =>
  `<header><h1>${title}</h1><div class="inline">${tools}</div></header>`
const sub = (title, tool = '') => `<div class="between subhead"><h2>${title}</h2>${tool}</div>`
const tabs = (labels, index, op) =>
  `<div class="tabs">${labels.map((s, i) => action(op, s, i, i === index ? 'selected' : '')).join('')}</div>`
const note = (s) => `<p class="hint">${s}</p>`
const mark = (g) => `<span class="stamp ${goalIcon(g)}">${icon(goalIcon(g), 22)}</span>`
const empty = (key, h, p, cta = '') =>
  `<div class="empty"><span class="stamp">${icon(key, 27)}</span><h2>${h}</h2>${note(p)}${cta}</div>`
const progress = (a, b, id, cl = '') =>
  `<div class="progress ${cl}" role="progressbar" aria-label="进度" aria-valuenow="${Math.min(100, pct(a, b))}" aria-valuetext="${a} / ${b}"><span data-bar="${id}" style="width:${Math.min((a / b) * 100, 100)}%"></span></div>`
const ring = (a, b) =>
  `<span class="ring"><svg aria-hidden="true" viewBox="0 0 80 80"><circle cx="40" cy="40" r="35"/><circle data-ring cx="40" cy="40" r="35" transform="rotate(-90 40 40)" stroke-linecap="round" pathLength="100" style="stroke-dasharray:${Math.min(100, (100 * a) / b)} 100;opacity:${a ? 1 : 0}"/></svg><b>${a >= b ? 100 : readablePct(a, b)}%</b></span>`
const art = (w) => (w.image ? `<img alt="" src="${esc(w.image)}">` : seaside)
const names = ['首页', '目标', '愿望', '统计', '设置']
const routes = ['home', 'goals', 'wishes', 'stats', 'settings']
const themes = {
  cream: ['暖白与香槟金', '#d8b477'],
  mist: ['薄荷与松绿', '#659880'],
  blush: ['柔粉与玫瑰', '#c68683'],
  sky: ['浅蓝与靛青', '#7897c1'],
  dark: ['夜色与暖金', '#ebbe7d'],
}
const statuses = ['active', 'paused', 'archived']
const stateNames = ['进行中', '已暂停', '已归档']
let repairMode = false,
  persistenceAsked = false
let data,
  rev,
  now = today(),
  route = 0,
  goalTab = 0,
  wishTab = 0,
  busy = false,
  undoFn,
  timer,
  submitFn
let stats = { mode: 'cycle', day: now, from: now, to: now, no: null }
let detail = null,
  editor = null,
  pending = null,
  selectedDate = now
function appearance(style) {
  const r = document.documentElement
  r.dataset.theme = style.theme
  r.style.setProperty('--fill', style.color)
  r.style.setProperty('--bar', style.size + 'px')
  r.style.setProperty('--round', style.radius + 'px')
  $('meta[name=theme-color]').content = getComputedStyle(r).getPropertyValue('--bg').trim()
}
function nav() {
  $('#sidebar').innerHTML =
    `<div class="brand">${icon('logo', 32)}个人积分银行</div><nav aria-label="主导航">${names.map((name, j) => `<a href="#${routes[j]}" ${route === j ? 'aria-current="page"' : ''}>${icon(['home', 'goal', 'wish', 'stats', 'set'][j], 23)}${name}</a>`).join('')}</nav><div class="device">${icon('shield', 17)}仅保存在本机</div>`
}
function cyclePanel(c) {
  const { last, queued } = calendar(data.plans)
  if (!c)
    return action(
      'cycle',
      `<span class="stamp">${icon('cal', 23)}</span><span class="grow"><b>${queued ? '周期将在 ' + md(queued.start) + ' 开始' : last ? '第 ' + last.no + ' 周期已结束' : '设置周期'}</b><small>${queued ? '查看或调整计划' : last ? '手动开启新一轮' : '自定天数和目标分数'}</small></span>${arrow}`,
      '',
      'setup',
    )
  const day = now - c.start + 1,
    score = total(between(data.logs, c.start, c.end))
  const days =
    c.days <= 16
      ? `<div class="segments">${Array.from({ length: c.days }, (_, i) => `<span class="${i + 1 < day ? 'past' : i + 1 === day ? 'current' : ''}"></span>`).join('')}</div>`
      : progress(day, c.days, 'days', 'time')
  return action(
    'cycle',
    `<div class="between"><h2>第 ${c.no} 周期 ${arrow}</h2><span class="minor">${period(c.start, c.end)
      .split(' – ')
      .map((part) => '<span class="part">' + part + '</span>')
      .join(' – ')}</span></div>
 <div class="between days"><b>第 ${day} / ${c.days} 天</b><span class="minor">${day === c.days ? '今天是最后一天' : '今天过后还剩 ' + (c.days - day) + ' 天'}</span></div>${days}
 <div class="between score"><span><strong>${n(score)}</strong> / ${n(c.target)} 分</span><b class="gold">${readablePct(score, c.target)}%</b></div>${progress(score, c.target, 'score')}`,
    '',
    'cycle',
    '周期设置，当前第 ' + c.no + ' 周期',
  )
}
function pinned() {
  const w = findWish(data.pinned)
  if (!w)
    return action(
      data.wishes.length ? 'goto' : 'wishNew',
      `<span class="stamp">${icon('wish', 23)}</span><span class="grow"><b>${data.wishes.length ? '选择置顶愿望' : '添加愿望'}</b><small>用攒下的积分奖励自己</small></span>${arrow}`,
      2,
      'setup',
    )
  const money = balance(data)
  return action(
    'wish',
    `${ring(money, w.points)}<span class="grow"><b>${esc(w.name)} ${icon('pin', 15)}</b><small>${n(money)} / ${n(w.points)} 分</small><b class="gold small">${price(w)}</b></span><span class="miniart">${art(w)}</span>`,
    w.id,
    'box pin',
  )
}
function checkRow(g, d) {
  const r = ruleAt(g, d),
    entries = logFor(data, g.id, d),
    num = entries.length
  const help = r.repeat
    ? '每次 +' + n(r.points) + ' 分'
    : num
      ? '已完成 · +' + n(total(entries)) + ' 分'
      : (r.avoid ? '坚持没做' : '每天一次') + ' · +' + n(r.points) + ' 分'
  const punch = r.repeat
    ? `<div class="counter">${ico('minus', 'minus', '减少一次' + g.name, g.id, 'outline', !num)}<b>${num}</b>${ico('plus', 'plus', '增加一次' + g.name, g.id, 'solid')}</div>`
    : action(
        num ? 'minus' : 'plus',
        num ? icon('tick', 20) : '',
        g.id,
        'ico check ' + (num ? 'solid' : 'outline'),
        (num ? '撤销' : '完成') + g.name,
      )
  return `<div class="checkrow">${action('count', mark(g) + `<span class="grow"><b>${esc(g.name)}</b><small>${help}</small></span>`, g.id, 'rowname')}${punch}</div>`
}
function home() {
  const c = calendar(data.plans).current
  const active = data.goals.filter((g) => g.status === 'active')
  const amount = total(between(data.logs, now, now))
  const date = action('date', md(now) + `<span>${weekday(now)} ${icon('cal', 22)}</span>`, '', 'date')
  const accounts = `<div class="accounts">${[
    ['今日获得', '+' + n(amount), 'today'],
    ['可用余额', n(balance(data)), 'wallet'],
  ]
    .map(([name, num, key]) =>
      action(key, `<span>${name} ${arrow}</span><strong>${num}<small>分</small></strong>`),
    )
    .join('')}</div>`
  const first = !data.goals.length
  const tasks = first
    ? `<section class="welcome"><div class="hero">${coast()}</div><div><h2>今天，想奖励自己做什么？</h2>${note('给一件小事定个分值，完成后轻点一下，就能攒下第一笔积分。')}${btn('goalNew', icon('plus') + '创建第一个目标')}</div></section>`
    : `<div class="tasks">${sub('今日打卡', jump('goto', '全部目标', 1))}${active.length ? active.map((g) => checkRow(g, now)).join('') : empty('goal', '暂时没有进行中的目标', '可以新建一个，或到目标页恢复。', btn('goalNew', '新建目标'))}</div>`
  return `<div class="home-top">${date}${accounts}</div><div class="home-grid ${first ? 'fresh' : ''}">${tasks}<div class="round">${cyclePanel(c)}</div><div class="focus">${pinned()}</div></div>`
}
function goalsPage() {
  const c = calendar(data.plans).current
  const list = data.goals.filter((g) => g.status === statuses[goalTab])
  const tools =
    (list.length > 1 && goalTab === 0
      ? action('sort', icon('order', 17) + '排序', '', 'inline compact')
      : '') + ico('goalNew', 'plus', '新建目标', '', 'solid')
  return (
    head('目标', tools) +
    tabs(stateNames, goalTab, 'goalTab') +
    sub(c ? '本轮进度' : stateNames[goalTab] + '的目标', jump('records', '打卡记录')) +
    (list.length
      ? `<div class="tiles">${list
          .map((g) => {
            const r = rules(g)
            const entries = data.logs.filter((x) => x.goal === g.id)
            const count = c ? between(entries, c.start, c.end).length : entries.length
            return action(
              'goal',
              `<div class="inline">${mark(g)}<span class="grow"><b>${esc(g.name)}</b><small>${esc(catName(r.category))} · ${r.repeat ? '按次累计' : '每天一次'} · ${n(r.points)} 分</small></span>${icon('dots')}</div>
  <div class="between meta"><span>${r.avoid ? '坚持没做某件事' : '做了某件事'}</span><b>${c ? '' : '累计 '}${count}${c && r.expect ? ' / ' + r.expect : ''} 次</b></div>${r.expect && c ? progress(count, r.expect, g.id, 'thin') : ''}`,
              g.id,
              'box goal',
            )
          })
          .join('')}</div>` + (c ? note('达到期望次数后，仍然可以继续打卡。') : '')
      : empty(
          'goal',
          goalTab === 0 ? '从一件小事开始' : '暂无' + stateNames[goalTab] + '的目标',
          goalTab ? '目标状态可以随时调整，原有积分不会改变。' : '填好名称和分值，就能在首页打卡。',
          goalTab ? '' : btn('goalNew', icon('plus') + '新建目标'),
        ))
  )
}
function wishesPage() {
  const cash = balance(data),
    all = total(data.logs)
  const list = data.wishes.filter((w) => !data.purchases.some((p) => p.wish === w.id))
  const pinnedWish = findWish(data.pinned)
  let out =
    head('愿望', ico('wishNew', 'plus', '添加愿望', '', 'solid')) +
    tabs(['心愿单 ' + list.length, '已兑现'], wishTab, 'wishTab')
  if (wishTab)
    return (
      out +
      (data.purchases.length
        ? `<div class="list">${purchases(data.purchases)}</div>`
        : empty('wish', '还没有兑现的愿望', '每次兑换的时间和当时的价格都会保留。'))
    )
  out += action(
    'wallet',
    `<span>可用余额</span><strong>${n(cash)} 分 ${arrow}</strong>`,
    '',
    'cash between',
  )
  if (!list.length)
    out += empty(
      'wish',
      '给自己准备一份奖励',
      '添加一张喜欢的照片，设置兑换所需的积分。',
      btn('wishNew', icon('plus') + '添加愿望'),
    )
  else {
    const w = pinnedWish
    if (w)
      out += `<div class="banner box"><button class="hero" data-do="wish" data-v="${w.id}" aria-label="查看置顶愿望">${art(w)}<span class="pill">${icon('pin', 15)}已置顶</span></button><div class="bannerbottom">${action('wish', `<span class="grow"><h2>${esc(w.name)}</h2>${w.note ? `<small>${esc(w.note)}</small>` : ''}</span>${ring(cash, w.points)}`, w.id, 'between')}<div class="between"><span>${n(cash)} / ${n(w.points)} 分</span>${cash >= w.points ? btn('redeem', '可兑换', w.id, 'sm') : `<b class="gold">${price(w)}</b>`}</div></div></div>`
    out += `<div class="list">${list
      .filter((x) => x !== w)
      .map(
        (x) =>
          `<div class="wishline">${action('wish', `<span class="thumb">${art(x)}</span><span><b>${esc(x.name)}</b><small>${n(x.points)} 分</small></span>`, x.id, 'rowname')}${cash >= x.points ? btn('redeem', '可兑换', x.id, 'sm') : jump('wish', price(x), x.id)}</div>`,
      )
      .join('')}</div>`
  }
  return (
    out +
    action(
      'long',
      `<div class="between"><b>长期累计目标</b><span class="trail">${data.long ? n(all) + ' / ' + n(data.long) + ' 分' : '去设置'} ${arrow}</span></div>${data.long ? progress(all, data.long, 'long', 'thin') : ''}`,
      '',
      'long',
    )
  )
}
function settingsPage() {
  const c = calendar(data.plans)
  const a = c.current || c.queued
  return (
    head('设置') +
    group(
      '积分规则',
      option('cycle', 'cal', '周期设置', a ? a.days + ' 天 · ' + n(a.target) + ' 分' : '未设置') +
        option('cats', 'tag', '管理分类', data.categories.length + ' 个分类') +
        option('long', 'flag', '长期累计目标', data.long ? n(data.long) + ' 分' : '未设置'),
    ) +
    group(
      '外观',
      option('theme', 'palette', '主题配色', themes[data.style.theme][0]) +
        option('theme', 'set', '进度条样式', data.style.size + ' 像素'),
    ) +
    group(
      '数据与备份',
      option('export', 'export', '导出完整备份') +
        (navigator.share && navigator.canShare
          ? option('shareBackup', 'export', '分享或存储到文件')
          : '') +
        option('import', 'import', '从备份恢复') +
        option('copies', 'archive', '本机恢复点'),
    ) +
    reminder() +
    group(
      '应用与帮助',
      option('appInfo', 'phone', '应用与存储', '<span id="offlineState"></span>') +
        option('help', 'info', '安装与使用说明'),
    )
  )
}

const periods = {
  day: '日',
  week: '周',
  month: '月',
  quarter: '季度',
  cycle: '自定义周期',
  range: '日期范围',
}
const chartColors = [
  'var(--fill)',
  '#819581',
  '#9693bc',
  '#b97863',
  '#629eaf',
  '#bd7c94',
  '#89865a',
  '#8391b3',
]
function range() {
  const { mode, day } = stats
  if (mode === 'range') return [stats.from, stats.to]
  if (mode === 'cycle') {
    const s = schedule(data.plans, now)
    const c = s.at(stats.no ?? s.length)
    return c ? [c.start, c.end] : null
  }
  if (mode === 'day') return [day, day]
  if (mode === 'week') {
    const start = day - ((((day + 3) % 7) + 7) % 7)
    return [start, start + 6]
  }
  const t = new Date(day * 86400000)
  const len = mode === 'month' ? 1 : 3,
    month = Math.floor(t.getUTCMonth() / len) * len
  t.setUTCDate(1)
  t.setUTCMonth(month)
  const first = t.getTime() / 86400000
  t.setUTCMonth(month + len)
  return [first, t.getTime() / 86400000 - 1]
}
function trend(arr, a, b) {
  const step = Math.ceil((b - a + 1) / 31)
  const width = Math.ceil((b - a + 1) / step)
  const values = Array(width).fill(0)
  for (const x of arr) values[Math.floor((x.day - a) / step)] += x.points
  const max = Math.max(1, ...values)
  return `<div class="chart" style="--columns:${width}">${values
    .map((v, i) => {
      const d = a + i * step,
        last = Math.min(d + step - 1, b)
      const label =
        step > 1 || ymd(a).slice(0, 7) !== ymd(b).slice(0, 7)
          ? ymd(d).slice(5).replace('-', '/')
          : +ymd(d).slice(-2) + ' 日'
      const top = d <= now ? `<b>${n(v)}</b>` : ''
      return action(
        'bar',
        `<span class="barhead">${top}<i style="height:${(v / max) * 88}px"></i></span><span class="axis">${label}</span>`,
        d + ',' + last,
        d === now ? 'istoday' : '',
        period(d, last) + ' ' + v + ' 分',
        d > now,
      )
    })
    .join(
      '',
    )}</div>${step > 1 ? note('每柱从标注日期起最多 ' + step + ' 天，点柱子看明细。') : width > 6 ? note('左右滑动查看，点日期查明细。') : ''}`
}
function breakdown(arr) {
  const map = new Map(),
    den = total(arr)
  for (const x of arr) map.set(x.category, (map.get(x.category) || 0) + x.points)
  let degrees = 0,
    stops = []
  const rows = [...map]
    .sort((a, b) => b[1] - a[1])
    .map(([id, amount], j) => {
      const color = chartColors[j % chartColors.length],
        p = (amount / den) * 100
      stops.push(color + ' ' + degrees + '% ' + (degrees += p) + '%')
      return action(
        'catLog',
        `<span class="inline"><i class="dot" style="background:${color}"></i>${esc(catName(id))}</span><b>${n(amount)} 分</b><span>${parseFloat(p.toFixed(1))}%</span>`,
        id,
        'share',
      )
    })
    .join('')
  return `<div class="breakdown"><div class="donut" style="background:conic-gradient(${stops.join(',')})"><span>${n(den)}</span></div><div class="grow">${rows}</div></div>`
}
function dropdown(key, options, v, label) {
  return `<select aria-label="${label}" name="${key}">${Object.entries(options)
    .map(([a, b]) => `<option value="${esc(a)}" ${a === v ? 'selected' : ''}>${esc(b)}</option>`)
    .join('')}</select>`
}
function statsPage() {
  const s = schedule(data.plans, now)
  if (!s.length && stats.mode === 'cycle') stats.mode = 'month'
  const [a, b] = range() || [now, now]
  const arr = between(data.logs, a, b)
  const ctl =
    stats.mode === 'range'
      ? action('range', period(a, b) + icon('edit', 15), '', 'inline compact')
      : `${ico('prev', 'left', '上一段时间', '', '', stats.mode === 'cycle' && (stats.no ?? s.length) <= 1)}<b>${period(a, b)}</b>${ico('next', 'right', '下一段时间', '', '', stats.mode === 'cycle' ? (stats.no ?? s.length) >= s.length : b >= now)}`
  let out =
    head('统计', jump('all', '全部明细')) +
    `<div class="range">${dropdown('mode', periods, stats.mode, '统计范围')}<div class="between">${ctl}</div></div>`
  if (arr.length) {
    const goalMap = new Map()
    for (const x of arr) {
      if (!goalMap.has(x.goal)) goalMap.set(x.goal, [])
      goalMap.get(x.goal).push(x)
    }
    out +=
      `<div class="charts"><div class="box">${sub('获得积分', '<strong>' + n(total(arr)) + ' 分</strong>')}${trend(arr, a, b)}</div><div class="box">${sub('分类占比')}${breakdown(arr)}</div></div>` +
      sub('目标完成次数', jump('entries', '打卡明细')) +
      `<div class="list">${[...goalMap].map(([id, items]) => action('goalLog', `<b class="grow">${esc(findGoal(id).name)}</b><span class="muted">${items.length} 次</span><b>${n(total(items))} 分</b>${arrow}`, id, 'option')).join('')}</div>`
  } else
    out += empty(
      'stats',
      '这段时间还没有打卡',
      '试试其他日期，或补记已经完成的事。',
      btn('date', '按日期补记'),
    )
  return (
    out +
    `<div class="list">${option('periods', 'cal', '历次周期结果', s.length ? '共 ' + s.length + ' 轮' : '未设置') + option('spent', 'wish', '这段时间的兑换', n(total(between(data.purchases, a, b))) + ' 分')}</div>`
  )
}
function render() {
  if (repairMode) return repairPage()
  const old = new Map($$('[data-bar]').map((x) => [x.dataset.bar, x.style.width]))
  const oldRing = $('[data-ring]')?.style.strokeDasharray
  appearance(data.style)
  nav()
  page.className = routes[route]
  page.innerHTML = [home, goalsPage, wishesPage, statsPage, settingsPage][route]()
  document.title = names[route] + ' · 个人积分银行'
  updateStatus()
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && window.Element.prototype.animate) {
    for (const el of $$('[data-bar]')) {
      const start = old.get(el.dataset.bar)
      if (start !== undefined && start !== el.style.width)
        el.animate([{ width: start }, { width: el.style.width }], { duration: 300, easing: 'ease-out' })
    }
    const r = $('[data-ring]')
    if (r && oldRing && oldRing !== r.style.strokeDasharray)
      r.animate([{ strokeDasharray: oldRing }, { strokeDasharray: r.style.strokeDasharray }], {
        duration: 300,
      })
  }
}
function hideToast() {
  clearTimeout(timer)
  toast.hidden = true
  undoFn = null
}
function notify(message, undo = null) {
  hideToast()
  toast.innerHTML = `<span>${icon('tick', 17)}${esc(message)}</span>${undo ? action('undo', '撤销') : ''}`
  toast.hidden = false
  toast.classList.toggle('above', !!undo && window.innerHeight < 735)
  undoFn = undo
  timer = setTimeout(hideToast, undo ? 4600 : 2600)
}
function close() {
  if (modal.open) modal.close()
  modal.innerHTML = ''
  document.body.classList.remove('lock')
  submitFn = null
  editor = null
  pending = null
  appearance(data.style)
}
function sheet(title, body, onSubmit = null, saveLabel = '保存') {
  hideToast()
  if (modal.open) close()
  submitFn = onSubmit
  modal.innerHTML = `<form novalidate><div class="sheethead"><h2 id="sheet-title">${title}</h2>${ico('close', 'x', '关闭')}</div>
 <div class="body">${body}<div role="alert" class="error" hidden></div></div>${onSubmit ? `<div class="foot">${btn('close', '取消', '', 'light')}<button class="btn" type="submit">${saveLabel}</button></div>` : ''}</form>`
  document.body.classList.add('lock')
  modal.showModal()
  modal.scrollTop = 0
  modal.querySelector('.body').scrollTop = 0
}
function error(err) {
  const msg =
    err instanceof DOMException
      ? '无法保存，请检查本机可用空间及浏览器存储权限。'
      : err.message || '未能完成操作，请重试。'
  if (msg.includes('负数')) {
    sheet('余额不足', note(esc(msg)) + btn('refunds', '查看兑换记录'))
  } else if (modal.open) {
    const line = $('.error')
    line.hidden = false
    line.textContent = msg
    line.scrollIntoView({ block: 'nearest' })
  } else sheet('未能完成操作', note(esc(msg)) + btn('close', '知道了'))
}
async function commit(update, message = '', after = null, undo = null, restore = false) {
  if (repairMode && !restore) return
  if (busy) return
  if (today() !== now && modal.open) {
    close()
    now = today()
    stats.day = now
    stats.no = null
    render()
    sheet(
      '日期已变化',
      note('已切换到新的一天，请核对日期后重新操作。原数据已保留。') + btn('close', '知道了'),
    )
    return
  }
  busy = true
  try {
    const draft = structuredClone(data)
    update(draft)
    if (!persistenceAsked && standaloneMode() && !localEdition) {
      persistenceAsked = true
      storageStatus(true)
    }
    rev = await save(draft, rev, { restore, repair: repairMode })
    repairMode = false
    data = draft
    close()
    hideToast()
    render()
    if (after) after()
    if (message && !modal.open) notify(message, undo)
  } finally {
    busy = false
  }
}
const input = (name, label, v = '', ph = '', type = 'text', options = '') =>
  `<label class="field">${label}<input type="${type}" name="${name}" value="${esc(v)}" placeholder="${esc(ph)}" ${options} ${type === 'text' ? 'maxlength="120"' : ''}></label>`
const numberField = (name, label, v = '', ph = '请输入正整数') =>
  input(name, label, v, ph, 'text', 'inputmode="numeric" autocomplete="off"')
const fieldSelect = (name, title, obj, value) =>
  `<label class="field">${title}${dropdown(name, obj, value, title)}</label>`
const toggle = (name, label, value) =>
  `<label class="toggle">${label}<input type="checkbox" name="${name}" ${value ? 'checked' : ''}></label>`
const fieldNote = (v = '') =>
  `<label class="field">备注或简介（可选）<textarea name="note" maxlength="500" rows="2">${esc(v)}</textarea></label>`
const which = (key) => $('#sheet [name="' + key + '"]')
const val = (k) => which(k).value.trim()
function num(k, label, allowEmpty = false) {
  const s = val(k)
  if (allowEmpty && !s) return 0
  check(/^\d+$/.test(s) && positive(Number(s)), label + '请填写正整数。')
  return Number(s)
}
function labelText() {
  const name = val('name')
  check(name, '请填写名称。')
  return name
}
function dateVal(key) {
  const d = asDay(val(key))
  check(Number.isInteger(d) && d >= -719162 && d < 2932897, '请选择有效日期。')
  return d
}
function confirm(title, text, ok, label = '确认') {
  sheet(title, `<p class="copy">${esc(text)}</p>`, ok, label)
}
function cycleEdit() {
  const { current: c, last, queued, next } = calendar(data.plans, now)
  const p = queued || c || last
  const start = c ? c.end + 1 : (queued?.start ?? now)
  const min = last ? `min="${ymd(last.end + 1)}"` : ''
  const form = c
    ? `<div class="tint cycle-now"><b>第 ${c.no} 周期 · 进行中</b>${note(period(c.start, c.end) + '，本轮 ' + c.days + ' 天。')}${numberField('currentTarget', '本轮目标分数', c.target)}</div>`
    : input('start', '开始日期', ymd(start), '', 'date', min)
  sheet(
    '周期设置',
    form +
      toggle('auto', '自动续期', c ? !!next : (queued?.auto ?? true)) +
      `<div id="scheduleFields">${numberField('days', c ? '下轮天数' : '周期天数', p?.days ?? '')}${numberField('target', c ? '下轮目标分数' : '目标分数', p?.target ?? '')}</div>
 <div id="preview" class="tint"></div>${note('所有目标共用周期，换轮保留余额和历史。' + (c ? '本轮分数目标保存后立即生效。' : ''))}
 ${!c && queued ? btn('cancelPlan', '取消未开始的计划', '', 'light') : ''}`,
    () => {
      const auto = which('auto').checked
      const cfg = {
        start: c ? start : dateVal('start'),
        auto,
        days: c && !auto ? c.days : num('days', '天数'),
        target: c && !auto ? c.target : num('target', '目标分数'),
      }
      check(cfg.start + cfg.days - 1 <= 2932896, '日期超出日历可表示的范围。')
      const currentTarget = c ? num('currentTarget', '本轮目标分数') : 0
      return commit(
        (s) => {
          setPlan(s, cfg, now)
          if (c) s.plans.find((x) => x.start === c.start).target = currentTarget
        },
        c && currentTarget !== c.target
          ? '本轮目标已更新'
          : c && !auto
            ? '本轮结束后停止续期'
            : md(cfg.start, true) + ' 起生效',
        () => {
          stats.no = null
          stats.mode = 'cycle'
        },
      )
    },
    c ? '保存变更' : last ? '开启新一轮' : '保存周期',
  )
  function preview() {
    const stop = c && !which('auto').checked
    $('#scheduleFields').hidden = !!stop
    const from = c ? start : asDay(val('start')),
      len = Number(val('days'))
    const valid = Number.isInteger(from) && positive(len) && from + len - 1 <= 2932896
    $('#preview').innerHTML = stop
      ? '本轮仍在 ' + md(c.end) + ' 结束，之后可手动开启新一轮。'
      : valid
        ? `<b>${c ? '下轮预览' : '周期预览'}</b><p>${md(from, true)} 至 ${md(from + len - 1)}，共 ${n(len)} 天。</p>${c ? note('本轮日期不变，下轮设置从 ' + md(from) + ' 起生效。') : ''}${miniCalendar(c, from, len)}`
        : '填写日期和天数后，可预览周期起止日期。'
  }
  modal.querySelector('form').oninput = preview
  preview()
}
function goalEdit(id) {
  const g = findGoal(id),
    r = g ? rules(g) : {}
  const cats = Object.fromEntries([
    ['', '未分类'],
    ...data.categories.map((x) => [x.id, x.name]),
    ['new', '＋ 新建分类'],
  ])
  sheet(
    g ? '编辑目标' : '新建目标',
    input('name', '目标名称', g?.name, '例如，专注学习') +
      numberField('points', '每次分值', r.points) +
      fieldSelect(
        'repeat',
        '计分方式',
        { one: '每天一次', many: '按次累计' },
        r.repeat ? 'many' : 'one',
      ) +
      `<details ${g ? 'open' : ''}><summary>更多选项 <span>类型、分类、备注、期望次数</span>${icon('down', 16)}</summary>
 ${fieldSelect('avoid', '目标类型', { do: '做了某件事', avoid: '坚持没做某件事' }, r.avoid ? 'avoid' : 'do')}
 ${fieldSelect('category', '分类', cats, r.category || '')}
 <div id="newcat" hidden>${input('catname', '新分类名称')}</div>
 ${numberField('expect', '每周期期望次数（可选）', r.expect || '', '达到后仍可继续记录')}${fieldNote(g?.note)}</details>
 ${note(g ? '保存后立即生效，已记分数不变。补记按所选日期最后生效的规则。' : '默认做了某件事、每天一次、未分类。两种类型都由你主动打卡。')}`,
    () => {
      const name = labelText(),
        points = num('points', '每次分值'),
        expect = num('expect', '期望次数', true)
      const repeat = val('repeat') === 'many',
        avoid = val('avoid') === 'avoid',
        note = val('note')
      let category = val('category')
      return commit(
        (s) => {
          if (category === 'new') {
            const cat = val('catname')
            check(cat, '请填写新分类的名称。')
            category = addCategory(s, cat)
          }
          const rule = { id: uid(), day: now, time: stamp(), points, repeat, avoid, category, expect }
          if (!g) s.goals.push({ id: uid(), name, note, status: 'active', rules: [rule] })
          else {
            const found = byId(s.goals, id)
            found.name = name
            found.note = note
            found.rules.push(rule)
          }
        },
        g ? '已生效，历史分数已保留' : '已创建，今天就能打卡',
        () => {
          if (!g) {
            goalTab = 0
            render()
          }
        },
      )
    },
    '保存目标',
  )
  which('category').onchange = () => ($('#newcat').hidden = val('category') !== 'new')
}
function goalMenu(id) {
  const g = findGoal(id),
    r = rules(g),
    count = data.logs.filter((x) => x.goal === id).length
  sheet(
    esc(g.name),
    `<div class="tint"><b>${n(r.points)} 分 · ${r.repeat ? '按次累计' : '每天一次'}</b>${note(esc(g.note) || esc(catName(r.category)))}</div>` +
      `<div class="list">${
        option('goalEdit', 'edit', '编辑目标', '', id) +
        option('count', 'cal', '补记或更改次数', '', id) +
        option('goalAll', 'list', '打卡明细', count + ' 笔', id) +
        option('rules', 'time', '历史规则', '', id) +
        (g.status === 'active'
          ? option('pause', 'pause', '暂停目标', '', id)
          : option('restore', 'play', '恢复目标', '', id)) +
        (g.status !== 'archived' ? option('archive', 'archive', '归档目标', '保留积分', id) : '') +
        (!count ? option('deleteGoal', 'trash', '删除无记录的目标', '', id) : '')
      }</div>`,
  )
}
function sortGoals() {
  const active = data.goals.filter((x) => x.status === 'active')
  sheet(
    '调整打卡顺序',
    `<div class="list">${active.map((g, i) => `<div class="option"><b class="grow">${esc(g.name)}</b>${ico('up', 'up', '上移' + g.name, g.id, '', !i)}${ico('down', 'down', '下移' + g.name, g.id, '', i === active.length - 1)}</div>`).join('')}</div>` +
      note('改动会立即保存，并同步到首页。') +
      btn('close', '完成'),
  )
}
function addCategory(s, name) {
  check(name !== '未分类' && !s.categories.some((x) => x.name === name), '分类名称已存在。')
  const id = uid()
  s.categories.push({ id, name })
  return id
}
function cats() {
  sheet(
    '管理分类',
    `<div class="list">${data.categories.map((x) => option('catEdit', 'tag', esc(x.name), '', x.id)).join('')}</div>` +
      note('默认使用「未分类」。已使用的分类可以改名，历史归属会一同保留。') +
      btn('catEdit', icon('plus') + '新建分类'),
  )
}
function catEdit(id) {
  const c = byId(data.categories, id)
  const used = c && data.goals.some((g) => g.rules.some((r) => r.category === id))
  sheet(
    c ? '编辑分类' : '新建分类',
    input('name', '分类名称', c?.name) + (c && !used ? btn('catDelete', '删除分类', id, 'light') : ''),
    () => {
      const name = labelText()
      return commit(
        (s) => {
          if (c) {
            check(
              name !== '未分类' && !s.categories.some((x) => x.id !== id && x.name === name),
              '分类名称已存在。',
            )
            byId(s.categories, id).name = name
          } else addCategory(s, name)
        },
        '',
        cats,
      )
    },
  )
}

function onDate(d = now) {
  selectedDate = d
  sheet(
    '按日期打卡',
    input('date', '选择日期', ymd(d), '', 'date', `max="${ymd(now)}"`) +
      note('点目标名称可以改次数。补记归入当天，按那天生效的分值记分。') +
      (data.goals.length
        ? data.goals.map((g) => checkRow(g, d)).join('')
        : btn('goalNew', '创建第一个目标')),
  )
  which('date').onchange = () => {
    const next = asDay(val('date'))
    if (Number.isInteger(next) && next <= now) onDate(next)
    else which('date').value = ymd(d)
  }
}
function adjust(id, d) {
  const g = findGoal(id),
    r = ruleAt(g, d),
    items = logFor(data, id, d)
  sheet(
    '更改打卡次数',
    `<h3>${esc(g.name)}</h3>` +
      input('date', '打卡日期', ymd(d), '', 'date', `max="${ymd(now)}"`) +
      note(
        `${r.repeat ? '按次累计' : '每天一次'} · 每次 ${n(r.points)} 分。减少次数时，从最后一笔开始撤回。`,
      ) +
      numberField('count', '当天总次数', items.length) +
      (items.length ? sub('当天记录') + entries(items) : '') +
      note('早于建目标的日期按初始规则补记。'),
    () => {
      check(dateVal('date') === d, '请重新选择日期。')
      const count = Number(val('count'))
      check(
        /^\d+$/.test(val('count')) && Number.isSafeInteger(count) && count >= 0,
        '次数需要填写零或正整数。',
      )
      const change = count - items.length
      check(change <= 10000, '单次补记超过 10,000 笔，请分批操作。')
      if (!change) return close()
      return commit(
        (s) => {
          if (change > 0) addLog(s, id, d, change)
          else
            removeLogs(
              s,
              items.slice(count).map((x) => x.id),
            )
        },
        '已更新 ' + md(d) + ' 的打卡记录',
      )
    },
    '保存次数',
  )
  which('date').onchange = () => {
    const next = asDay(val('date'))
    if (Number.isInteger(next) && next <= now) adjust(id, next)
    else which('date').value = ymd(d)
  }
}
function punch(id, plus) {
  const inSheet = modal.open
  const d = inSheet ? selectedDate : now
  const scroll = inSheet ? $('.body').scrollTop : 0
  const entries = logFor(data, id, d)
  const r = ruleAt(findGoal(id), d)
  if (!plus && !entries.length) return
  const amount = plus ? r.points : entries.at(-1).points
  let changed, index
  return commit(
    (s) => {
      if (plus) changed = addLog(s, id, d)[0]
      else {
        index = s.logs.findIndex((x) => x.id === entries.at(-1).id)
        changed = removeLogs(s, [entries.at(-1).id])[0]
      }
    },
    (plus ? '+' : '−') + n(amount) + ' 分',
    inSheet
      ? () => {
          onDate(d)
          $('.body').scrollTop = scroll
        }
      : null,
    () =>
      commit((s) => {
        if (plus) removeLogs(s, [changed.id])
        else s.logs.splice(index, 0, changed)
      }, '已撤销'),
  )
}
function newest(arr) {
  return arr
    .slice()
    .reverse()
    .sort((a, b) => b.day - a.day)
}
function entries(items) {
  return newest(items)
    .map((x) =>
      action(
        'entry',
        `<span class="grow"><b>${esc(findGoal(x.goal).name)}</b><small>${ymd(x.day)} · ${x.created === x.day ? x.time.slice(0, 5) : '补记'} · ${esc(catName(x.category))}</small></span><b class="gold">+${n(x.points)} 分</b>${arrow}`,
        x.id,
        'option',
      ),
    )
    .join('')
}
function purchases(items) {
  return newest(items)
    .map((x) =>
      action(
        'purchase',
        `<span class="thumb">${art(findWish(x.wish))}</span><span class="grow"><b>${esc(x.name)}</b><small>${ymd(x.day)}　${x.time.slice(0, 5)}</small></span><b>−${n(x.points)} 分</b>${arrow}`,
        x.id,
        'option',
      ),
    )
    .join('')
}
function ledger({ kind = 0, range: dates, goal, category, wallet = false, limit = 60 } = {}) {
  detail = { kind, range: dates, goal, category, wallet, limit }
  let items = kind ? data.purchases : data.logs
  if (dates) items = between(items, ...dates)
  if (!kind && goal) items = items.filter((x) => x.goal === goal)
  if (!kind && category !== undefined) items = items.filter((x) => x.category === category)
  const label = goal ? findGoal(goal).name : category !== undefined ? catName(category) : ''
  const list = newest(items).slice(0, limit).reverse()
  const summary = wallet
    ? `<div class="tint"><div class="between"><b>可用余额</b><strong>${n(balance(data))} 分</strong></div>${note('累计获得 ' + n(total(data.logs)) + ' 分，已兑换 ' + n(total(data.purchases)) + ' 分。')}</div>`
    : ''
  sheet(
    wallet ? '余额明细' : '积分明细',
    summary +
      (label ? '' : tabs(['打卡', '兑换'], kind, 'ledgerTab')) +
      sub(esc(label) || (dates ? period(...dates) : '全部日期'), !kind ? jump('date', '补记') : '') +
      note(`共 ${items.length} 笔，${kind ? '花费' : '获得'} ${n(total(items))} 分`) +
      `<div class="list">${kind ? purchases(list) : entries(list)}</div>` +
      (items.length > limit ? btn('more', '查看更多', '', 'light') : '') +
      (items.length ? '' : note('这段时间还没有相关记录。')),
  )
}
function historyCycles(limit = 24) {
  const s = schedule(data.plans, now)
  const rows = []
  for (let j = s.length; j > Math.max(0, s.length - limit); j--) {
    const c = s.at(j)
    rows.push(
      action(
        'historyDay',
        `<span class="grow"><b>第 ${j} 周期 · ${c.end >= now ? '进行中' : '已结束'}</b><small>${period(c.start, c.end)}</small></span><span>${n(total(between(data.logs, c.start, c.end)))} / ${n(c.target)} 分</span>${arrow}`,
        j,
        'option',
      ),
    )
  }
  sheet(
    '历次周期结果',
    rows.length
      ? `<div class="list">${rows.join('')}</div>` +
          (s.length > limit ? btn('periods', '查看更多', limit + 24, 'light') : '')
      : note('还没有已开始的周期。') + btn('cycle', '周期设置'),
  )
}
function chooseRange() {
  sheet(
    '选择日期范围',
    input('from', '开始日期', ymd(stats.from), '', 'date') +
      input('to', '结束日期', ymd(stats.to), '', 'date'),
    () => {
      const from = dateVal('from'),
        to = dateVal('to')
      check(from <= to, '结束日期不能早于开始日期。')
      Object.assign(stats, { from, to, mode: 'range' })
      close()
      render()
    },
    '查看统计',
  )
}
function wishInfo(id) {
  const w = findWish(id),
    money = balance(data),
    pin = data.pinned === id
  sheet(
    '愿望详情',
    `<div class="hero rounded">${art(w)}</div>${sub(esc(w.name), ring(money, w.points))}${w.note ? note(esc(w.note)) : ''}
 <div class="between"><span>${n(money)} / ${n(w.points)} 分</span><b class="gold">${price(w)}</b></div>
 <div class="list">${option('wishEdit', 'edit', '编辑愿望', '', id) + option('pin', 'pin', pin ? '取消置顶' : '在首页置顶', '', id) + option('deleteWish', 'trash', '删除愿望', '', id)}</div>${money >= w.points ? btn('redeem', '兑换愿望', id) : ''}`,
  )
}
function wishEdit(id) {
  const w = findWish(id)
  const form = { image: w?.image || '', loading: false }
  sheet(
    w ? '编辑愿望' : '添加愿望',
    input('name', '愿望名称', w?.name, '想送给自己的奖励') +
      numberField('points', '所需积分', w?.points) +
      `<div class="field">愿望图片（可选）<div id="picture"></div><input hidden type="file" name="file" accept="image/*"><div class="inline">${btn('pick', '选择图片', '', 'light sm')}<button type="button" class="link" data-do="removePic">移除图片</button></div></div>` +
      fieldNote(w?.note) +
      toggle('pinned', '在首页置顶', w ? data.pinned === id : !data.wishes.length) +
      note('所有愿望共享同一笔余额，确认兑换前不扣分。'),
    () => {
      check(!form.loading, '请等待图片处理完成。')
      const wish = {
        name: labelText(),
        points: num('points', '所需积分'),
        image: form.image,
        note: val('note'),
        id: w?.id || uid(),
      }
      const pin = which('pinned').checked
      return commit(
        (s) => {
          if (w) Object.assign(byId(s.wishes, id), wish)
          else s.wishes.push(wish)
          if (pin) s.pinned = wish.id
          else if (s.pinned === wish.id) s.pinned = ''
        },
        '愿望已保存',
        () => {
          wishTab = 0
          render()
        },
      )
    },
    '保存愿望',
  )
  editor = form
  updatePicture()
  which('file').onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    form.loading = true
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      const canvas = document.createElement('canvas')
      const ratio = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight))
      canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio))
      canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio))
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#f5efdf'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      form.image = canvas.toDataURL('image/jpeg', 0.86)
      if (editor === form) {
        updatePicture()
        $('.error').hidden = true
      }
    } catch {
      if (editor === form) error(Error('图片读取失败，请改用 JPG 或 PNG 图片。'))
    } finally {
      form.loading = false
      URL.revokeObjectURL(url)
    }
  }
}
function updatePicture() {
  $('#picture').innerHTML = editor.image
    ? `<img class="picked" alt="愿望图片预览" src="${editor.image}">`
    : ''
  $('[data-do="removePic"]').hidden = !editor.image
}
function pay(id) {
  const w = findWish(id),
    cash = balance(data)
  check(cash >= w.points, '余额不足。')
  sheet(
    '确认兑换',
    `<h3>${esc(w.name)}</h3><div class="list">${[
      ['当前余额', cash],
      ['本次花费', w.points],
      ['兑换后余额', cash - w.points],
    ]
      .map(([t, v]) => `<div class="option">${t}<b>${n(v)} 分</b></div>`)
      .join('')}</div>` + note('仅记录给自己的奖励，不涉及付款。兑换后可在「已兑现」查看和撤销。'),
    () => commit((s) => redeem(s, id), '已兑换，余额 ' + n(cash - w.points) + ' 分'),
    '确认兑换',
  )
}
function themeEdit() {
  const s = data.style
  sheet(
    '外观设置',
    fieldSelect(
      'theme',
      '主题配色',
      Object.fromEntries(Object.entries(themes).map(([k, [v]]) => [k, v])),
      s.theme,
    ) +
      `<label class="toggle">进度条颜色<input type="color" name="color" value="${s.color}"></label>
 <label class="field">粗细 <output id="thick"></output><input type="range" name="size" min="6" max="32" value="${s.size}"></label>
 <label class="field">圆角 <output id="curve"></output><input type="range" name="radius" min="0" max="50" value="${s.radius}"></label>
 <div class="tint"><div class="between"><b>效果预览</b><span>60%</span></div>${progress(60, 100, 'example')}</div>
 ${btn('resetStyle', '恢复默认', '', 'light')}${note('保存后立即应用。动态效果跟随系统的「减少动态效果」设置。')}`,
    () =>
      commit((d) => {
        d.style = value()
      }, '外观已更新'),
  )
  function value() {
    return { theme: val('theme'), color: val('color'), size: +val('size'), radius: +val('radius') }
  }
  function preview() {
    const a = value()
    appearance(a)
    $('#thick').textContent = a.size + ' 像素'
    $('#curve').textContent = a.radius >= a.size / 2 ? '圆头' : a.radius + ' 像素'
  }
  modal.querySelector('form').oninput = (e) => {
    if (e.target.name === 'theme') which('color').value = themes[val('theme')][1]
    preview()
  }
  preview()
}
const markerKey = 'personal-points-bank-v1:generated'
function markFile() {
  try {
    localStorage.setItem(markerKey, JSON.stringify({ at: Date.now(), rev }))
  } catch {}
  if (route === 4) render()
}
function dateTime(t) {
  const d = new Date(t)
  return Number.isFinite(d.getTime()) ? ymd(today(d)) + ' ' + d.toTimeString().slice(0, 5) : '旧版记录'
}
function reminder() {
  let file = null
  try {
    file = JSON.parse(localStorage.getItem(markerKey))
  } catch {}
  const text = Number.isFinite(file?.at) ? '最近生成于 ' + dateTime(file.at) : '本机暂无导出记录'
  const due = !!rev && file?.rev !== rev && (!file?.at || Date.now() - file.at >= 7 * 86400000)
  return `<div class="backup-note ${due ? 'due' : ''}">${icon('shield', 19)}<div>${due ? '<b>建议现在导出一份备份</b>' : ''}${esc(text)}<br>请在「文件」中确认已保存。清理本机数据会同时移除本机恢复点。</div></div>`
}
function backupFile() {
  const name = '个人积分银行-' + ymd(today()) + '-' + stamp().replaceAll(':', '') + '.json'
  return new File([pack(data)], name, { type: 'application/json' })
}
function exportFeedback(text) {
  if (modal.open && $('#exportFeedback')) $('#exportFeedback').textContent = text
  else notify(text)
}
function backup() {
  const file = backupFile()
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.download = file.name
  a.href = url
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
  markFile()
  exportFeedback('已生成备份，请在「文件」中确认保存')
}
async function shareBackup() {
  const file = backupFile()
  try {
    if (!navigator.canShare?.({ files: [file] })) return backup()
    await navigator.share({ files: [file], title: '个人积分银行备份' })
    markFile()
    exportFeedback('请确认备份文件已保存')
  } catch (e) {
    if (e.name !== 'AbortError') backup()
  }
}
async function checkImages(d) {
  let count = 0
  for (const w of d.wishes)
    if (w.image) {
      const img = new Image()
      img.src = w.image
      await img.decode()
      count++
    }
  return count
}
function reviewMarkup(d, images, origin) {
  const warning = repairMode
    ? '确认后将用这份数据替换无法读取的主记录。'
    : rev
      ? '恢复将替换当前的 ' +
        data.logs.length +
        ' 笔打卡和 ' +
        data.purchases.length +
        ' 笔兑换。原记录会保存在「本机恢复点」。'
      : '恢复将替换本机当前数据，不会合并。'
  return `<div class="tint"><b>检查通过，请核对</b><p class="minor">${esc(origin)}</p>
 <p>${d.goals.length} 个目标 · ${d.logs.length} 笔打卡 · ${schedule(d.plans).length} 个周期</p>
 <p>${d.wishes.length} 个愿望 · ${images} 张图片 · ${d.purchases.length} 笔兑换</p>
 <p>累计获得 ${n(total(d.logs))} 分</p><b>可用余额 ${n(balance(d))} 分</b></div>
 ${note(warning)}${btn('confirmRestore', '确认恢复')}`
}
function restoreFile() {
  sheet(
    '从备份恢复',
    note('请选取你自己的 JSON 备份。先核对内容，确认后才会写入。') +
      (repairMode
        ? ''
        : btn('export', '先导出本机备份', '', 'light') + '<p role="status" id="exportFeedback"></p>') +
      `<input hidden type="file" name="backup" accept=".json,application/json">${btn('pickBackup', icon('import') + '选择备份文件')}<div id="review" role="status"></div>`,
  )
  which('backup').onchange = async (e) => {
    const el = e.target,
      file = el.files[0],
      box = $('#review'),
      token = {}
    pending = token
    if (!file) {
      box.textContent = ''
      return
    }
    box.textContent = '正在检查文件和图片…'
    try {
      const text = await file.text(),
        d = unpack(text),
        images = await checkImages(d)
      if (pending !== token) return
      const fileInfo = JSON.parse(text)
      const source = fileInfo.exportedAt ? dateTime(fileInfo.exportedAt) : file.name
      pending = { data: d }
      box.innerHTML = reviewMarkup(d, images, source)
      box.scrollIntoView({ block: 'nearest' })
    } catch {
      if (pending === token) {
        pending = null
        box.textContent = '文件损坏或格式不正确，未更改本机数据。请重新选择备份。'
        el.value = ''
      }
    }
  }
}
async function historyPoints() {
  sheet('本机恢复点', '<div id="copies">正在读取…</div>')
  const list = $('#copies')
  const points = await snapshots()
  if (!list.isConnected) return
  const desc = localEdition
    ? '电脑单文件版会在覆盖已有数据前留下一个副本。'
    : '每次保存都保留上一步，另外保留最近三次跨日修改前的记录和最近一次覆盖恢复前的副本。相同版本只列一次。'
  list.innerHTML =
    note(desc + '恢复点也保存在本机，不能代替导出的文件。') +
    (points.length
      ? `<div class="list">${points.map((p) => action('viewCopy', `<span class="grow"><b>${p.slot === 'beforeRestore' ? '恢复之前' : p.slot === 'previous' ? '上一步' : '跨日存档'}</b><small>${dateTime(p.savedAt)} · ${p.data.logs.length} 笔打卡</small></span><b>${n(balance(p.data))} 分</b>${arrow}`, p.rev, 'option')).join('')}</div>`
      : note('暂无可用恢复点。')) +
    btn('import', '从备份文件恢复', '', 'light')
}
async function viewCopy(id) {
  const list = $('#copies'),
    p = (await snapshots()).find((x) => x.rev === id)
  check(p, '恢复点已更新，请重新选择。')
  const count = await checkImages(p.data)
  if (!list?.isConnected) return
  sheet(
    '恢复点详情',
    `<div id="review">${reviewMarkup(p.data, count, dateTime(p.savedAt))}</div>` +
      btn('copies', '返回恢复点', '', 'light'),
  )
  pending = { data: p.data }
}
function updateStatus() {
  const status = $('#offlineState')
  if (status)
    status.textContent = localEdition
      ? '单文件版'
      : installState.waiting
        ? '有更新'
        : installState.ready
          ? '可离线使用'
          : '查看状态'
  const box = $('#pwaInfo')
  if (!box) return
  const mode = localEdition ? '电脑单文件版' : standaloneMode() ? '已在独立窗口中打开' : '浏览器窗口'
  const state = installState
  box.innerHTML =
    `<div class="tint"><b>${mode}${state.version ? ' · v' + esc(state.version) : ''}</b><p>${esc(state.message)}</p></div>` +
    (localEdition
      ? note('本地 HTML 文件可直接打开。iPhone 安装请使用部署后的 HTTPS 网址。')
      : (state.waiting
          ? btn('applyUpgrade', '重新打开并更新')
          : btn('checkUpgrade', state.busy ? '正在检查…' : '检查更新与离线资源', '', 'light')) +
        note('新版本准备好后，关闭所有窗口再打开即可更新。应用更新不会删除积分。'))
  if (state.busy && box.querySelector('button')) box.querySelector('button').disabled = true
}
async function storageInfo(request = false) {
  const box = $('#storageInfo')
  if (!box) return
  const { available, persistent, estimate } = await storageStatus(request)
  if (!box.isConnected) return
  const state = persistent
    ? '已获持久存储权限'
    : !available
      ? '当前浏览器自行管理存储'
      : '持久存储权限尚未获批'
  const used = estimate?.usage ? '此网址约占用 ' + (estimate.usage / 1048576).toFixed(1) + ' MB。' : ''
  const words = request && !persistent ? '设备暂未批准，建议从主屏幕打开后重试。' : ''
  box.innerHTML =
    `<h3>本机存储</h3><p>${state}</p>` +
    note(used + words + '清理网站数据、删除应用或换机仍可能移除记录。请另存备份到「文件」。') +
    (available && !persistent ? btn('persist', '申请持久存储', '', 'light') : '')
}
function installInfo() {
  sheet(
    '应用与存储',
    '<div id="pwaInfo"></div><div id="storageInfo"></div>' + btn('help', '安装与迁移说明', '', 'light'),
  )
  updateStatus()
  checkAssets()
  return storageInfo()
}
function showHelp() {
  sheet(
    '安装与使用说明',
    '<div class="copy"><h3>在 iPhone 安装</h3><p>用 Safari 打开固定的 HTTPS 网址，点「分享」→「添加到主屏幕」。若有「作为网页 App 打开」，请开启。添加后，从新图标联网打开一次。在「设置」→「应用与存储」确认可离线使用。</p><h3>迁移旧记录</h3><p>先从原入口导出完整备份，保存到「文件」。再从主屏幕图标进入「设置」→「从备份恢复」，核对余额和笔数后确认。不同入口不会自动同步。</p><h3>日常打卡</h3><p>先建目标。每天一次点圆圈，按次累计点「＋」。点日期补记，点名称改次数。换周期保留余额，兑换可在「已兑现」中撤销。</p><h3>保护记录</h3><p>每次修改都在本机保存。请定期备份，换机、清理浏览器或移除图标前尤其要先导出。备份包含个人记录和图片，请妥善保管。</p></div>' +
      btn('close', '知道了'),
  )
}
function repairPage() {
  $('#sidebar').innerHTML = ''
  page.innerHTML = empty(
    'shield',
    '本机记录需要恢复',
    '记录未通过检查。为防止误写，已暂停打卡。可以核对恢复点或使用自己的备份。',
    btn('copies', '查看本机恢复点') + btn('import', '从备份文件恢复', '', 'light'),
  )
}

const handlers = {
  close,
  help: showHelp,
  undo: () => undoFn?.(),
  goto: (v) => (location.hash = routes[+v]),
  today: () => ledger({ range: [now, now] }),
  wallet: () => ledger({ wallet: true }),
  records: () => ledger(),
  all: () => ledger(),
  date: () => onDate(),
  ledgerTab: (k) => ledger({ ...detail, kind: +k, limit: 60 }),
  more: () => ledger({ ...detail, limit: detail.limit + 60 }),
  entries: () => ledger({ range: range() }),
  spent: () => ledger({ range: range(), kind: 1 }),
  goalAll: (goal) => ledger({ goal }),
  goalLog: (goal) => ledger({ range: range(), goal }),
  catLog: (category) => ledger({ range: range(), category }),
  bar: (v) => ledger({ range: v.split(',').map(Number) }),
  entry: (id) => {
    const x = byId(data.logs, id)
    sheet(
      '打卡详情',
      `<h3>${esc(findGoal(x.goal).name)}　+${n(x.points)} 分</h3>` +
        note(
          `归属日期　${md(x.day, true)}<br>记录时间　${ymd(x.created)} ${x.time}<br>当时分类　${esc(catName(x.category))}`,
        ) +
        btn('adjust', '修改当天次数', id, 'light') +
        btn('removeEntry', '撤销这笔打卡', id),
    )
  },
  removeEntry: (id) =>
    confirm(
      '撤销打卡',
      '将按原分值退回 ' + n(byId(data.logs, id).points) + ' 分。',
      () => commit((s) => removeLogs(s, [id]), '打卡已撤销'),
      '撤销打卡',
    ),
  adjust: (id) => {
    const x = byId(data.logs, id)
    adjust(x.goal, x.day)
  },
  count: (id) => adjust(id, modal.open && which('date') ? selectedDate : now),
  plus: (id) => punch(id, true),
  minus: (id) => punch(id, false),
  cycle: cycleEdit,
  cancelPlan: () =>
    confirm('取消计划', '只取消尚未开始的周期，不影响过去的成绩。', () =>
      commit((s) => {
        s.plans = s.plans.filter((x) => x.start <= now)
      }, '已取消计划'),
    ),
  goalTab: (v) => {
    goalTab = +v
    render()
  },
  goal: goalMenu,
  goalNew: () => goalEdit(''),
  goalEdit,
  pause: (id) => goalStatus(id, 'paused'),
  restore: (id) => goalStatus(id, 'active'),
  archive: (id) => goalStatus(id, 'archived'),
  deleteGoal: (id) =>
    confirm(
      '删除目标',
      '确认删除这个没有记录的目标？',
      () =>
        commit((s) => {
          check(!s.logs.some((x) => x.goal === id), '已有记录，请改为归档。')
          s.goals = s.goals.filter((x) => x.id !== id)
        }, '目标已删除'),
      '删除',
    ),
  rules: (id) =>
    sheet(
      '历史规则',
      `<div class="list">${findGoal(id)
        .rules.slice()
        .reverse()
        .map(
          (x) =>
            `<div class="ruleitem"><b>${ymd(x.day)} ${x.time} 起 · ${n(x.points)} 分</b>${note([x.avoid ? '坚持没做' : '做了某件事', x.repeat ? '按次累计' : '每天一次', esc(catName(x.category)), x.expect ? '期望 ' + x.expect + ' 次' : '不限次数'].join(' · '))}</div>`,
        )
        .join('')}</div>`,
    ),
  sort: sortGoals,
  up: (id) => moveGoal(id, -1),
  down: (id) => moveGoal(id, 1),
  cats,
  catEdit,
  catDelete: (id) =>
    confirm(
      '删除分类',
      '确认删除未使用的分类？',
      () =>
        commit(
          (s) => {
            s.categories = s.categories.filter((x) => x.id !== id)
          },
          '',
          cats,
        ),
      '删除',
    ),
  wishTab: (v) => {
    wishTab = +v
    render()
  },
  wishNew: () => wishEdit(''),
  wishEdit,
  wish: wishInfo,
  pin: (id) =>
    commit(
      (s) => {
        s.pinned = s.pinned === id ? '' : id
      },
      data.pinned === id ? '已取消置顶' : '已在首页置顶',
    ),
  deleteWish: (id) =>
    confirm(
      '删除愿望',
      '愿望及其图片将被删除。积分不会改变。',
      () =>
        commit((s) => {
          s.wishes = s.wishes.filter((x) => x.id !== id)
          if (s.pinned === id) s.pinned = ''
        }, '愿望已删除'),
      '删除',
    ),
  redeem: pay,
  refunds: () => ledger({ kind: 1 }),
  purchase: (id) => {
    const p = byId(data.purchases, id),
      w = findWish(p.wish)
    sheet(
      '兑换详情',
      `<div class="hero rounded">${art(w)}</div>${sub(esc(p.name))}${note(ymd(p.day) + ' ' + p.time + ' · 花费 ' + n(p.points) + ' 分')}${note('撤销后退回 ' + n(p.points) + ' 分，愿望回到心愿单。')}` +
        btn('refund', '撤销这笔兑换', id),
    )
  },
  refund: (id) =>
    confirm(
      '撤销兑换',
      '将按兑换时的价格退回 ' + n(byId(data.purchases, id).points) + ' 分。',
      () =>
        commit((s) => {
          s.purchases = s.purchases.filter((x) => x.id !== id)
        }, '已撤销兑换，积分已退回'),
      '确认撤销',
    ),
  pick: () => which('file').click(),
  pickBackup: () => which('backup').click(),
  removePic: () => {
    editor.image = ''
    which('file').value = ''
    updatePicture()
  },
  long: () =>
    sheet(
      '长期累计目标',
      numberField('long', '目标积分', data.long || '', '留空可取消目标') +
        note('当前累计获得 ' + n(total(data.logs)) + ' 分。兑换不影响这项成绩，修改后立即生效。'),
      () =>
        commit((s) => {
          s.long = num('long', '目标积分', true)
        }, '长期目标已更新'),
    ),
  theme: themeEdit,
  resetStyle: () => {
    for (const [k, v] of Object.entries(prefs())) which(k).value = v
    which('size').dispatchEvent(new Event('input', { bubbles: true }))
  },
  export: backup,
  shareBackup,
  copies: historyPoints,
  viewCopy,
  appInfo: installInfo,
  checkUpgrade,
  persist: () => storageInfo(true),
  applyUpgrade: () =>
    confirm(
      '应用更新',
      '将使用已下载的新版本重新打开此窗口。本机积分和备份会保留。',
      () => {
        close()
        activateUpgrade()
      },
      '立即更新',
    ),
  import: restoreFile,
  confirmRestore: () => {
    check(pending?.data, '请重新选择备份。')
    const restored = pending.data
    return commit(
      (s) => Object.assign(s, restored),
      '已恢复本机数据',
      () => {
        stats.no = null
        goalTab = wishTab = 0
        render()
      },
      null,
      true,
    )
  },
  range: chooseRange,
  prev: () => shift(-1),
  next: () => shift(1),
  periods: (v) => historyCycles(+v || 24),
  historyDay: (v) => {
    stats.mode = 'cycle'
    stats.no = +v
    close()
    render()
    scrollTo(0, 0)
  },
}
function shift(sign) {
  const [a, b] = range()
  if (stats.mode === 'cycle') stats.no = (stats.no ?? schedule(data.plans).length) + sign
  else stats.day = sign === 1 ? b + 1 : a - 1
  render()
}
function moveGoal(id, step) {
  return commit(
    (s) => {
      const active = s.goals.filter((x) => x.status === 'active')
      const index = active.findIndex((x) => x.id === id)
      const from = s.goals.indexOf(active[index]),
        to = s.goals.indexOf(active[index + step])
      if (to >= 0) [s.goals[from], s.goals[to]] = [s.goals[to], s.goals[from]]
    },
    '',
    sortGoals,
  )
}
function goalStatus(id, status) {
  return commit(
    (s) => {
      byId(s.goals, id).status = status
    },
    status === 'active'
      ? '已恢复到首页'
      : status === 'paused'
        ? '已暂停，记录已保留'
        : '已归档，积分已保留',
  )
}
let lastHit = { at: -Infinity }
document.addEventListener('click', async (e) => {
  if (busy || !data) return
  if (e.target === modal) {
    const { left, right, top, bottom } = modal.getBoundingClientRect()
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) close()
    return
  }
  const b = e.target.closest('[data-do]')
  if (!b || b.disabled) return
  const { do: op, v } = b.dataset
  if (!modal.open && today() !== now) {
    now = today()
    stats.day = now
    stats.no = null
    render()
    if (op === 'undo') {
      hideToast()
      return
    }
  }
  if (op === 'plus' || op === 'minus') {
    const elapsed = performance.now() - lastHit.at
    if (v === lastHit.id && elapsed < 320 && (lastHit.op !== op || !rules(findGoal(v)).repeat)) return
    lastHit = { op, id: v, at: performance.now() }
  }
  try {
    await handlers[op](v)
  } catch (err) {
    error(err)
  }
})
modal.addEventListener('submit', async (e) => {
  e.preventDefault()
  if (busy || !submitFn) return
  try {
    await submitFn()
  } catch (err) {
    error(err)
  }
})
modal.addEventListener('cancel', (e) => {
  e.preventDefault()
  if (!busy) close()
})
page.addEventListener('change', (e) => {
  if (e.target.name !== 'mode') return
  const v = e.target.value
  if (v === 'range') {
    e.target.value = stats.mode
    chooseRange()
    return
  }
  if (v === 'cycle' && !schedule(data.plans).length) {
    e.target.value = stats.mode
    cycleEdit()
    return
  }
  Object.assign(stats, { mode: v, day: now, no: null })
  render()
})
function navigate() {
  if (!data || repairMode) return
  close()
  hideToast()
  route = Math.max(0, routes.indexOf(location.hash.slice(1)))
  render()
  window.scrollTo(0, 0)
}
window.addEventListener('hashchange', navigate)
async function sync() {
  if (!data || busy || modal.open || repairMode) return
  const before = rev
  const current = await read()
  if (busy || modal.open || rev !== before) return
  if (current.rev !== rev || now !== today()) {
    now = today()
    data = current.data
    rev = current.rev
    stats.no = null
    stats.day = now
    hideToast()
    render()
  }
}
async function start() {
  initPwa(updateStatus)
  try {
    await connect()
    ;({ data, rev } = await read())
    navigate()
  } catch (e) {
    if (e.repairable) {
      data = initial()
      rev = e.revision
      repairMode = true
      repairPage()
    } else {
      console.error(e)
      page.innerHTML =
        '<h1>无法读取本机记录</h1><p>请确认浏览器允许存储数据，并通过正常窗口重新打开应用。原数据不会被覆盖。</p>'
      return
    }
  }
  // A repaired window must keep receiving day changes and writes from other tabs.
  window.addEventListener('focus', () => sync().catch(error))
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) sync().catch(error)
  })
  if (channel) channel.onmessage = () => sync().catch(error)
  setInterval(() => {
    if (today() !== now) sync().catch(error)
  }, 10000)
  window.addEventListener('pageshow', () => sync().catch(error))
}
start()

// Only draw a small calendar when both boundaries fit. Long periods keep exact text.
function miniCalendar(current, from, len) {
  const start = current?.start ?? from,
    last = from + len - 1
  if (last - start >= 21) return ''
  const offset = (new Date(ymd(start)).getUTCDay() + 6) % 7
  const days = Array.from({ length: last - start + 1 }, (_, j) => {
    const d = start + j,
      dd = +ymd(d).slice(-2)
    const part = d < from ? 'past' : 'next'
    return `<span class="${part} ${d === now ? 'today' : ''}">${dd === 1 ? +ymd(d).slice(5, 7) + '/1' : dd}</span>`
  }).join('')
  return `<div class="calendar" aria-hidden="true">${Array.from('一二三四五六日', (s) => '<small>' + s + '</small>').join('')}${'<i></i>'.repeat(offset)}${days}</div>`
}
