// Generates demo data for the owner panel:
//   - staff of both branches (managers, 4 cooks per branch on a 2/2 rotation, waiters, cleaners)
//   - ~600 orders for 2026 with kitchen timing (cookerId, startedAt, readyAt, dueAt, rating)
//   - attendance since 2026-11-01
//   - kitchen/payroll settings and a few payroll records
//
// Usage:  node scripts/seed-demo.mjs
// Safe to run again: previous demo orders (id >= DEMO_START_ID) and all attendance are
// replaced; hand-made orders (id < DEMO_START_ID) and payroll records are kept.

import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const DB_PATH = fileURLToPath(new URL('../db.json', import.meta.url))
const DEMO_START_ID = 1000
const START = new Date('2026-01-01T00:00:00+05:00') // Tashkent midnight
const ATTENDANCE_START = '2026-11-01'
const TZ_OFFSET = 5 * 60 * 60 * 1000
const MINUTE = 60 * 1000

// Products that must look "unsold" on the dashboard:
// productId -> days before today when it was sold for the last time.
const STOP_SELLING = {
  402: 45, // Tiramisu - dead (30+ days)
  103: 35, // Manti - dead (30+ days)
  303: 20, // Limon choy - slow (14+ days)
}

// Relative popularity of each product.
const POPULARITY = {
  101: 10, 102: 7, 103: 4, 104: 6, 105: 8,
  201: 9, 202: 8, 203: 7,
  301: 9, 302: 8, 303: 3,
  401: 3, 402: 2, 403: 4,
}

const CUSTOMERS = [
  'Sardor', 'Aziza', 'Bekzod', 'Dilshod', 'Gulnora', 'Javohir', 'Kamola',
  'Laziz', 'Madina', 'Nodir', 'Otabek', 'Rustam', 'Shahnoza', 'Timur',
  'Umida', 'Zarina', 'Mehmon',
]

const SETTINGS = {
  baseDeadlineMin: 15,
  extraPerOrderMin: 2,
  penaltyPercent: 1,
  shiftStartTime: '09:00',
  lateGraceMin: 15,
  fixedSharePercent: 50,
  cookDailyNorm: 1,
  cashierDailyNorm: 1,
  branchDailyNorm: 2,
}

const EXTRA_ROLES = [
  { id: 'waiter', label: 'Ofitsiant', system: false },
  { id: 'cleaner', label: 'Farrosh', system: false },
]

// Workers 2-5 already exist in db.json; their schedule/salary is merged in.
// Cooks are split in two groups per branch: group A works while group B rests (2/2).
const BRANCH_1 = '2026-01-10T09:00:00.000Z'
const BRANCH_2 = '2026-03-01T09:00:00.000Z'
const STAFF = [
  { id: 2, salary: 3500000, schedule: 'daily' },
  { id: 3, salary: 3500000, schedule: 'daily' },
  { id: 4, salary: 3500000, schedule: 'daily' },
  { id: 5, salary: 4500000, schedule: '2/2', shiftStartDate: '2026-01-10', createdAt: BRANCH_1 },
  { id: 6, fullName: 'Rustam Ergashev', email: 'manager1@sedap.uz', phone: '+998 90 555 66 77', role: 'manager', branchId: 1, salary: 6000000, schedule: 'daily', createdAt: BRANCH_1 },
  { id: 7, fullName: 'Sherzod Qodirov', email: 'cooker2@sedap.uz', phone: '+998 90 555 66 78', role: 'cooker', branchId: 1, salary: 4500000, schedule: '2/2', shiftStartDate: '2026-01-10', createdAt: BRANCH_1 },
  { id: 8, fullName: 'Anvar Saidov', email: 'cooker3@sedap.uz', phone: '+998 90 555 66 79', role: 'cooker', branchId: 1, salary: 4500000, schedule: '2/2', shiftStartDate: '2026-01-12', createdAt: BRANCH_1 },
  { id: 9, fullName: 'Ulug\'bek Nazarov', email: 'cooker4@sedap.uz', phone: '+998 90 555 66 80', role: 'cooker', branchId: 1, salary: 4500000, schedule: '2/2', shiftStartDate: '2026-01-12', createdAt: BRANCH_1 },
  { id: 10, fullName: 'Nigora Ismoilova', email: 'waiter1@sedap.uz', phone: '+998 90 555 66 81', role: 'waiter', branchId: 1, salary: 3000000, schedule: 'daily', createdAt: BRANCH_1 },
  { id: 11, fullName: 'Zebo Karimova', email: 'cleaner1@sedap.uz', phone: '+998 90 555 66 82', role: 'cleaner', branchId: 1, salary: 2500000, schedule: 'daily', createdAt: BRANCH_1 },
  { id: 12, fullName: 'Farhod Abdullayev', email: 'manager2@sedap.uz', phone: '+998 90 666 77 88', role: 'manager', branchId: 2, salary: 6000000, schedule: 'daily', createdAt: BRANCH_2 },
  { id: 13, fullName: 'Kamol Ortiqov', email: 'cooker5@sedap.uz', phone: '+998 90 666 77 89', role: 'cooker', branchId: 2, salary: 4500000, schedule: '2/2', shiftStartDate: '2026-03-01', createdAt: BRANCH_2 },
  { id: 14, fullName: 'Doniyor Rahmonov', email: 'cooker6@sedap.uz', phone: '+998 90 666 77 90', role: 'cooker', branchId: 2, salary: 4500000, schedule: '2/2', shiftStartDate: '2026-03-01', createdAt: BRANCH_2 },
  { id: 15, fullName: 'Ravshan Tursunov', email: 'cooker7@sedap.uz', phone: '+998 90 666 77 91', role: 'cooker', branchId: 2, salary: 4500000, schedule: '2/2', shiftStartDate: '2026-03-03', createdAt: BRANCH_2 },
  { id: 16, fullName: 'Islom Yo\'ldoshev', email: 'cooker8@sedap.uz', phone: '+998 90 666 77 92', role: 'cooker', branchId: 2, salary: 4500000, schedule: '2/2', shiftStartDate: '2026-03-03', createdAt: BRANCH_2 },
  { id: 17, fullName: 'Madina Hakimova', email: 'waiter2@sedap.uz', phone: '+998 90 666 77 93', role: 'waiter', branchId: 2, salary: 3000000, schedule: 'daily', createdAt: BRANCH_2 },
  { id: 18, fullName: 'Gulchehra Aliyeva', email: 'cleaner2@sedap.uz', phone: '+998 90 666 77 94', role: 'cleaner', branchId: 2, salary: 2500000, schedule: 'daily', createdAt: BRANCH_2 },
]

// Small deterministic PRNG so the same data is produced every run.
let seed = 20261221
function random() {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}
const randInt = (min, max) => min + Math.floor(random() * (max - min + 1))
const pick = (list) => list[Math.floor(random() * list.length)]

function weightedPick(items, weightOf) {
  const total = items.reduce((sum, item) => sum + weightOf(item), 0)
  let roll = random() * total
  for (const item of items) {
    roll -= weightOf(item)
    if (roll <= 0) return item
  }
  return items[items.length - 1]
}

// Tashkent calendar key ("YYYY-MM-DD") of a moment.
const tashkentKey = (date) => new Date(date.getTime() + TZ_OFFSET).toISOString().slice(0, 10)
const keyToDayNumber = (key) => {
  const [year, month, day] = key.split('-').map(Number)
  return Math.round(Date.UTC(year, month - 1, day) / 86400000)
}

// Same rule as Sedap-Owner/src/utils/schedule.js.
function isScheduledOn(worker, key) {
  if (worker.schedule === '2/2' && worker.shiftStartDate) {
    const offset = keyToDayNumber(key) - keyToDayNumber(worker.shiftStartDate)
    return ((offset % 4) + 4) % 4 < 2
  }
  return new Date(`${key}T00:00:00Z`).getUTCDay() !== 0
}

// Opening hours 09:00-22:00, busier at lunch and dinner.
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]
const HOUR_WEIGHT = { 12: 3, 13: 3, 18: 3, 19: 3, 20: 2 }

// `day` is local (Tashkent) midnight, so the local time is just an offset from it.
function orderTime(day) {
  const hour = weightedPick(HOURS, (h) => HOUR_WEIGHT[h] || 1)
  const seconds = (hour * 60 + randInt(0, 59)) * 60 + randInt(0, 59)
  return new Date(day.getTime() + seconds * 1000)
}

const db = JSON.parse(readFileSync(DB_PATH, 'utf8'))
const now = new Date()
const dayMs = 24 * 60 * 60 * 1000

// ---------- roles, settings, staff ----------

for (const role of EXTRA_ROLES) {
  if (!db.roles.some((r) => r.id === role.id)) db.roles.push(role)
}
db.settings = { ...SETTINGS, ...(db.settings || {}) }

const defaultPeople = {
  status: 'active',
  password: 'worker123',
  faceDescriptor: null,
}
for (const entry of STAFF) {
  const index = db.workers.findIndex((w) => w.id === entry.id)
  if (index >= 0) {
    db.workers[index] = {
      faceDescriptor: null,
      ...db.workers[index],
      ...entry,
    }
  } else {
    db.workers.push({ ...defaultPeople, ...entry })
  }
}
db.workers.sort((a, b) => a.id - b.id)

const branches = db.branches
const cashiers = db.workers.filter((w) => w.role === 'cashier')
const cooks = db.workers.filter((w) => w.role === 'cooker' && w.status === 'active')
const products = db.products

function cashierFor(branchId) {
  const options = cashiers.filter((c) => c.branchId === branchId)
  // Active cashiers take most orders; inactive ones only have older history.
  return weightedPick(options, (c) => (c.status === 'active' ? 4 : 1))
}

function itemsFor(date) {
  const daysAgo = (now - date) / dayMs
  const available = products.filter((p) => {
    const lastSold = STOP_SELLING[p.id]
    return lastSold === undefined || daysAgo > lastSold
  })

  const count = randInt(1, 4)
  const items = new Map()
  for (let i = 0; i < count; i += 1) {
    const product = weightedPick(available, (p) => POPULARITY[p.id] || 1)
    const current = items.get(product.id)
    if (current) {
      current.qty += 1
    } else {
      items.set(product.id, {
        productId: product.id,
        name: product.name,
        qty: randInt(1, 2),
        price: product.price,
      })
    }
  }
  return [...items.values()]
}

// ---------- raw orders (no kitchen data yet) ----------

const raw = []

function addRaw(branch, orderedAt, { cancellable = true } = {}) {
  const type = random() < 0.55 ? 'dine-in' : 'takeaway'
  const hoursAgo = (now - orderedAt) / (60 * MINUTE)
  raw.push({
    customerName: pick(CUSTOMERS),
    type,
    table: type === 'dine-in' ? randInt(1, 12) : null,
    note: '',
    items: itemsFor(orderedAt),
    branchId: branch.id,
    cashierId: cashierFor(branch.id).id,
    orderedAt,
    cancelled: cancellable && hoursAgo >= 1 && random() < 0.05,
  })
}

for (let day = new Date(START); day <= now; day = new Date(day.getTime() + dayMs)) {
  const isToday = now.getTime() - day.getTime() < dayMs
  // ~1.2 orders/day -> ~400 a year; today gets a few more so "Kun" is not empty.
  const perDay = isToday ? 5 : randInt(1, 2)
  const openBranches = branches.filter((b) => new Date(b.createdAt) <= day)
  if (openBranches.length === 0) continue // no branch was open yet

  for (let i = 0; i < perDay; i += 1) {
    if (!isToday && i === 1 && random() < 0.5) continue

    const branch = pick(openBranches)
    let orderedAt = orderTime(day)
    if (orderedAt > now) {
      // Today: move the order between 09:00 and now instead of dropping it.
      const opening = day.getTime() + 9 * 60 * 60 * 1000
      if (now.getTime() <= opening) continue
      orderedAt = new Date(opening + random() * (now.getTime() - opening))
    }
    addRaw(branch, orderedAt)
  }

  // Rush: a burst of orders in 25 minutes at lunch or dinner (~1 day in 20).
  if (!isToday && random() < 0.05) {
    const branch = pick(openBranches)
    const startMinute = (random() < 0.5 ? 12 * 60 : 18 * 60 + 30) + randInt(0, 20)
    const burst = randInt(5, 8)
    for (let i = 0; i < burst; i += 1) {
      const orderedAt = new Date(day.getTime() + (startMinute + randInt(0, 25)) * MINUTE)
      addRaw(branch, orderedAt, { cancellable: false })
    }
  }
}

// A live rush in the last 30 minutes so the owner sees waiting and overdue orders now.
{
  const branch = branches[0]
  const day = new Date(`${tashkentKey(now)}T00:00:00+05:00`)
  const opening = day.getTime() + 9 * 60 * 60 * 1000
  if (now.getTime() - 40 * MINUTE > opening) {
    for (let i = 0; i < 7; i += 1) {
      const orderedAt = new Date(now.getTime() - randInt(2, 30) * MINUTE)
      addRaw(branch, orderedAt, { cancellable: false })
    }
  }
}

raw.sort((a, b) => a.orderedAt - b.orderedAt)

// ---------- kitchen simulation ----------
// Each order goes to the on-shift cook of its branch with the shortest queue.

const kitchen = new Map(cooks.map((c) => [c.id, { freeAt: 0, active: [] }]))
const orders = []
let nextId = DEMO_START_ID

for (const entry of raw) {
  const orderedMs = entry.orderedAt.getTime()
  const key = tashkentKey(entry.orderedAt)
  const onShift = cooks.filter(
    (c) =>
      c.branchId === entry.branchId &&
      new Date(c.createdAt) <= entry.orderedAt &&
      isScheduledOn(c, key),
  )

  const order = {
    id: nextId,
    customerName: entry.customerName,
    type: entry.type,
    table: entry.table,
    note: entry.note,
    items: entry.items,
    totalAmount: entry.items.reduce((sum, item) => sum + item.price * item.qty, 0),
    status: 'completed',
    branchId: entry.branchId,
    cashierId: entry.cashierId,
    orderedAt: entry.orderedAt.toISOString(),
    updatedAt: entry.orderedAt.toISOString(),
  }
  nextId += 1

  if (onShift.length > 0) {
    const queueOf = (cook) => kitchen.get(cook.id).active.filter((ready) => ready > orderedMs).length
    const cook = onShift.reduce((best, current) => {
      const bestQueue = queueOf(best)
      const currentQueue = queueOf(current)
      if (currentQueue !== bestQueue) return currentQueue < bestQueue ? current : best
      return kitchen.get(current.id).freeAt < kitchen.get(best.id).freeAt ? current : best
    })
    const state = kitchen.get(cook.id)
    const queueAhead = queueOf(cook)

    order.cookerId = cook.id
    order.dueAt = new Date(
      orderedMs + (SETTINGS.baseDeadlineMin + SETTINGS.extraPerOrderMin * queueAhead) * MINUTE,
    ).toISOString()

    if (entry.cancelled) {
      order.status = 'cancelled'
      order.updatedAt = new Date(orderedMs + randInt(1, 6) * MINUTE).toISOString()
    } else {
      const totalQty = entry.items.reduce((sum, item) => sum + item.qty, 0)
      const startMs = Math.max(orderedMs + randInt(0, 2) * MINUTE, state.freeAt)
      let service = (4 + totalQty + randInt(0, 5)) * MINUTE
      if (random() < 0.08) service += randInt(8, 18) * MINUTE // a slow order
      const readyMs = startMs + service
      state.freeAt = readyMs
      state.active.push(readyMs)

      const nowMs = now.getTime()
      if (nowMs < startMs) {
        order.status = 'pending'
      } else if (nowMs < readyMs) {
        order.status = 'preparing'
        order.startedAt = new Date(startMs).toISOString()
        order.updatedAt = order.startedAt
      } else {
        order.startedAt = new Date(startMs).toISOString()
        order.readyAt = new Date(readyMs).toISOString()
        if (nowMs < readyMs + 6 * MINUTE) {
          order.status = 'ready'
          order.updatedAt = order.readyAt
        } else {
          order.status = 'completed'
          order.updatedAt = new Date(
            Math.min(nowMs, readyMs + randInt(2, 8) * MINUTE),
          ).toISOString()
          // Like the Cooker panel: taste rating (1-10) and completion time.
          order.rating = random() < 0.15 ? randInt(5, 7) : randInt(8, 10)
          order.completedAt = order.updatedAt
        }
      }
    }
  } else if (entry.cancelled) {
    order.status = 'cancelled'
    order.updatedAt = new Date(orderedMs + randInt(1, 6) * MINUTE).toISOString()
  } else {
    order.updatedAt = new Date(
      Math.min(now.getTime(), orderedMs + randInt(10, 40) * MINUTE),
    ).toISOString()
  }

  orders.push(order)
}

const handMade = db.orders.filter((o) => o.id < DEMO_START_ID)
db.orders = [...handMade, ...orders]

// Discount fields used by the owner dashboard.
db.products = db.products.map((p) => ({
  ...p,
  discount: p.discount ?? 0,
  discountUntil: p.discountUntil ?? null,
}))

// ---------- attendance ----------

const attendance = []
let attendanceId = 1
const todayKey = tashkentKey(now)
const attendees = db.workers.filter((w) => w.role !== 'owner' && w.status === 'active')

for (
  let dayNumber = keyToDayNumber(ATTENDANCE_START);
  dayNumber <= keyToDayNumber(todayKey);
  dayNumber += 1
) {
  const key = new Date(dayNumber * 86400000).toISOString().slice(0, 10)
  const dayStart = new Date(`${key}T00:00:00+05:00`)

  for (const worker of attendees) {
    if (new Date(worker.createdAt) > new Date(dayStart.getTime() + dayMs)) continue
    if (!isScheduledOn(worker, key)) continue
    if (random() < 0.04) continue // absent

    const lateArrival = random() < 0.15
    const delta = lateArrival ? randInt(16, 40) : randInt(-15, 10)
    const arrived = new Date(dayStart.getTime() + (9 * 60 + delta) * MINUTE)
    if (arrived > now) continue

    const left = new Date(dayStart.getTime() + (21 * 60 + randInt(-10, 60)) * MINUTE)
    attendance.push({
      id: attendanceId,
      workerId: worker.id,
      branchId: worker.branchId,
      date: key,
      arrivedAt: arrived.toISOString(),
      leftAt: left > now ? null : left.toISOString(),
      method: random() < 0.03 ? 'manual' : 'face',
    })
    attendanceId += 1
  }
}
db.attendance = attendance

// ---------- payroll records (adjustments + "paid" flag), kept if they exist ----------

if (!Array.isArray(db.payrolls) || db.payrolls.length === 0) {
  db.payrolls = attendees
    .filter((w) => new Date(w.createdAt) < new Date('2026-11-01'))
    .map((w, index) => ({
      id: index + 1,
      workerId: w.id,
      month: '2026-11',
      bonus: w.id % 3 === 0 ? 200000 : 0,
      advance: w.id % 4 === 0 ? 500000 : 0,
      paid: true,
      paidAt: '2026-12-05T10:00:00.000Z',
    }))
}

writeFileSync(DB_PATH, `${JSON.stringify(db, null, 2)}\n`)

const cancelled = orders.filter((o) => o.status === 'cancelled').length
const withCook = orders.filter((o) => o.cookerId).length
console.log(
  `Demo orders: ${orders.length} (cancelled ${cancelled}, with cook ${withCook}), ` +
    `total orders: ${db.orders.length}, workers: ${db.workers.length}, attendance: ${attendance.length}`,
)
