// Generates ~400 demo orders for 2026 so the owner dashboard has data for
// day / week / month / year views.
//
// Usage:  node scripts/seed-demo.mjs
// Safe to run again: previous demo orders (id >= DEMO_START_ID) are replaced,
// hand-made orders (id < DEMO_START_ID) are kept untouched.

import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const DB_PATH = fileURLToPath(new URL('../db.json', import.meta.url))
const DEMO_START_ID = 1000
const START = new Date('2026-01-01T00:00:00+05:00') // Tashkent midnight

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

// Small deterministic PRNG so the same data is produced every run.
let seed = 20261214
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

const branches = db.branches
const cashiers = db.workers.filter((w) => w.role === 'cashier')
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

function statusFor(date) {
  const hoursAgo = (now - date) / (60 * 60 * 1000)
  // Orders from the last hour are still in progress.
  if (hoursAgo < 1) return pick(['pending', 'preparing', 'ready'])
  return random() < 0.05 ? 'cancelled' : 'completed'
}

const orders = []
let nextId = DEMO_START_ID

for (let day = new Date(START); day <= now; day = new Date(day.getTime() + dayMs)) {
  const isToday = now.getTime() - day.getTime() < dayMs
  // ~1.2 orders/day -> ~400 a year; today gets a few more so "Kun" is not empty.
  const perDay = isToday ? 5 : randInt(1, 2)
  for (let i = 0; i < perDay; i += 1) {
    if (!isToday && i === 1 && random() < 0.5) continue

    const openBranches = branches.filter((b) => new Date(b.createdAt) <= day)
    if (openBranches.length === 0) continue // no branch was open yet
    const branch = pick(openBranches)
    let orderedAt = orderTime(day)
    if (orderedAt > now) {
      // Today: move the order between 09:00 and now instead of dropping it.
      const opening = day.getTime() + 9 * 60 * 60 * 1000
      if (now.getTime() <= opening) continue
      orderedAt = new Date(opening + random() * (now.getTime() - opening))
    }

    const type = random() < 0.55 ? 'dine-in' : 'takeaway'
    const items = itemsFor(orderedAt)
    const status = statusFor(orderedAt)
    const updatedAt = new Date(
      orderedAt.getTime() + (status === 'pending' ? 0 : randInt(10, 40) * 60000),
    )

    orders.push({
      id: nextId,
      customerName: pick(CUSTOMERS),
      type,
      table: type === 'dine-in' ? randInt(1, 12) : null,
      note: '',
      items,
      totalAmount: items.reduce((sum, item) => sum + item.price * item.qty, 0),
      status,
      branchId: branch.id,
      cashierId: cashierFor(branch.id).id,
      orderedAt: orderedAt.toISOString(),
      updatedAt: (updatedAt > now ? now : updatedAt).toISOString(),
    })
    nextId += 1
  }
}

const handMade = db.orders.filter((o) => o.id < DEMO_START_ID)
db.orders = [...handMade, ...orders]

// Discount fields used by the owner dashboard.
db.products = db.products.map((p) => ({
  ...p,
  discount: p.discount ?? 0,
  discountUntil: p.discountUntil ?? null,
}))

writeFileSync(DB_PATH, `${JSON.stringify(db, null, 2)}\n`)

const cancelled = orders.filter((o) => o.status === 'cancelled').length
console.log(
  `Demo orders: ${orders.length} (cancelled ${cancelled}), total orders: ${db.orders.length}`,
)
