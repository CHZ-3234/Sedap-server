# Sedap Server

Sedap Cashier va Owner panellari uchun API: oddiy json-server 0.17 + `db.json`. Qo'shimcha JS kod yo'q.

## Ishga tushirish

```bash
npm install
npm start        # http://localhost:3001
```

## Demo kirish

| Email             | Parol      | Rol     | Filial     | Holat    |
| ----------------- | ---------- | ------- | ---------- | -------- |
| cashier1@sedap.uz | cashier123 | cashier | Chilonzor  | active   |
| cashier2@sedap.uz | cashier123 | cashier | Yunusobod  | active   |
| cashier3@sedap.uz | cashier123 | cashier | Chilonzor  | inactive |
| cooker1@sedap.uz  | cooker123  | cooker  | Chilonzor  | active   |
| owner@sedap.uz    | owner123   | owner   | —          | active   |

## db.json jadvallari

| Jadval       | Nima                                   |
| ------------ | -------------------------------------- |
| `branches`   | filiallar (Chilonzor, Yunusobod)        |
| `workers`    | xodimlar (email, parol, rol, filial)    |
| `roles`      | lavozimlar (`system: true` — tizim roli, o'chmaydi) |
| `categories` | menyu kategoriyalari                    |
| `products`   | menyu (Cashier'dagi `data/products.js` bilan bir xil) |
| `orders`     | buyurtmalar                             |
| `attendance` | davomat: kim qaysi kuni kelgan/ketgan   |
| `payrolls`   | oylik tuzatishlari (bonus, avans) va "to'landi" belgisi |
| `settings`   | oshxona va jarima sozlamalari (bitta obyekt) |

## Cashier qanday so'rov yuboradi

| Amal              | So'rov |
| ----------------- | ------ |
| Login             | `GET /workers?email=...&password=...` (bo'sh massiv — xato) |
| Filial            | `GET /branches/:id` |
| Buyurtmalar       | `GET /orders?branchId=1&_sort=orderedAt&_order=desc` |
| Buyurtma yaratish | `POST /orders` — `totalAmount`, `status`, `branchId`, `cashierId`, `orderedAt`ni Cashier o'zi qo'shadi, `id`ni json-server beradi |
| Holatni o'zgartirish | `PATCH /orders/:id` `{ status, updatedAt }` |

Buyurtma holatlari: `pending → preparing → ready → completed`, yoki `cancelled`.

## Owner qanday so'rov yuboradi

| Amal | So'rov |
| ---- | ------ |
| Login | `GET /workers?email=...&password=...` (faqat `owner`) |
| Dashboard | `GET /orders`, `GET /workers`, `GET /branches`, `GET /products` |
| Chegirma | `PATCH /products/:id` `{ discount: 20, discountUntil: "2026-12-21" }` (olib tashlash: `{ discount: 0, discountUntil: null }`) |
| Menyudan olish | `PATCH /products/:id` `{ available: false }` |
| Rollar | `GET /roles`, `POST /roles` `{ id, label, system: false }`, `DELETE /roles/:id` |
| Xodimni tahrirlash | `PATCH /workers/:id` |
| Filial qo'shish / tahrirlash | `POST /branches`, `PATCH /branches/:id` |
| Filialni o'chirish | `PATCH /branches/:id` `{ status: "deleted", deletedAt }` (yumshoq o'chirish) |

Mahsulotda chegirma `discount` (foiz) va `discountUntil` (shu kun ham kiradi) maydonlarida turadi.
Muddati o'tgan chegirma hisobga olinmaydi.

## Oshxona, davomat va oylik (Owner + Cooker uchun shartnoma)

**Buyurtmaga qo'shimcha maydonlar** (Cashier yaratganda `cookerId` va `dueAt` ni qo'yadi, Cooker qolganini):

| Maydon | Kim yozadi | Ma'nosi |
| ------ | ---------- | ------- |
| `cookerId` | Cashier | buyurtma tushgan oshpaz (`workers.id`) |
| `dueAt` | Cashier | tayyor bo'lishi kerak vaqt (ISO) |
| `startedAt` | Cooker | "Tayyorlashni boshladim" bosilgan vaqt, `status: preparing` bilan birga |
| `readyAt` | Cooker | "Tayyor" bosilgan vaqt, `status: ready` bilan birga |

**Oshpaz tanlash (Cashier buyurtma yaratganda):** shu filialdagi, bugun smenada turgan (`isScheduledOn`), faol oshpazlardan
`pending` + `preparing` buyurtmasi eng kami olinadi; teng bo'lsa — birinchisi. Kassir tanlamaydi.

**`dueAt`:** `orderedAt + baseDeadlineMin + extraPerOrderMin * (oshpazning tayyor bo'lmagan buyurtmalari soni)`.
Kechikdi = `readyAt > dueAt`, yoki hali tayyor emas va hozir `dueAt` dan keyin.

**Rasmlar:** `products[].image` va `categories[].image` — tashqi rasm URL'i (Unsplash), fayl papkada saqlanmaydi.
Panellar `image` ni to'g'ridan-to'g'ri `<img src>` ga qo'yadi. Owner'da rasm yuklanmasa emoji/ikonka chiqadi.

**Ingredientlar:** `products[].ingredients` — matnlar ro'yxati (`["Guruch", "Sabzi"]`). Cashier savatda mijoz
istamagan ingredientni olib tashlaydi (`removedIngredients`). Owner'da taom detalida ro'yxat tahrirlanadi (`PATCH /products/:id`).

**Smena:** `workers.schedule` — `"2/2"` (2 kun ish, 2 kun dam, `shiftStartDate` dan boshlab; ikki guruh almashadi)
yoki `"daily"` (yakshanbadan tashqari har kuni). `workers.salary` — oylik (so'm). `workers.faceDescriptor` — yuz raqamlari (yoki `null`).

**Davomat:** `{ id, workerId, branchId, date: "YYYY-MM-DD", arrivedAt, leftAt, method: "face" | "manual" }`.
Yuz orqali kirganda `POST /attendance` (bir kunga bitta yozuv), chiqishda `PATCH /attendance/:id` `{ leftAt }`.

**Sozlamalar `GET /settings`:** `baseDeadlineMin` 15, `extraPerOrderMin` 2, `penaltyPercent` 1 (oylikdan, har kechikkan buyurtmaga),
`shiftStartTime` "09:00", `lateGraceMin` 15 (shundan keyin "kech keldi"),
`fixedSharePercent` 50 (oylikning doimiy qismi), `cookDailyNorm` 1, `cashierDailyNorm` 1, `branchDailyNorm` 2 (buyurtma/kun normalari).

**Oylik:** `oylik * davomat * (doimiy qism + (1 - doimiy qism) * natija) - jarima + bonus - avans`; davomat = ishlangan kunlar / rejadagi kunlar;
natija = bajarilgan ish / norma (ko'pi bilan 1). Ish: oshpaz — tayyorlagan buyurtmalari (norma = ishlagan kun * `cookDailyNorm`), kassir — qabul qilganlari
(`cashierDailyNorm`), qolganlar — filial buyurtmalari (norma = rejadagi kun * `branchDailyNorm`). Jarima = kechikkan buyurtmalar soni
* `penaltyPercent`% * oylik (faqat oshpazlarda, ishlab topilgandan oshmaydi). `payrolls`: `{ workerId, month: "YYYY-MM", bonus, advance, paid, paidAt }`.

## Demo tarix

```bash
node scripts/seed-demo.mjs
```

2026 yil uchun ~600 ta demo buyurtma yozadi (`id >= 1000`, ~5% bekor; bugun ham bir nechta, oxirgi 30 daqiqada
navbat ham bor). Har buyurtmada oshpaz va vaqtlar bor, ~20% kechikkan. Oshpazlar, menejer, ofitsiant, farrosh
(har filialda 4 oshpaz, 2/2 smena), 1-noyabrdan davomat va noyabr oyligi ham yoziladi. Boshqa xodimlar paroli: `worker123`.
Tiramisu, Manti va Limon choy ataylab uzoq sotilmagan qilingan — Owner'dagi "Sotilmayotganlar" bloki uchun.
Qayta ishga tushirsa eski demo buyurtmalar almashtiriladi, `id < 1000` dagilar tegilmaydi.

## Eslatma

- Cashier paneli faqat **bugungi** buyurtmalarni ko'rsatadi. `db.json`dagi demo buyurtmalar 2026-12-09 sanali —
  boshqa kuni ko'rinishi uchun `orderedAt`ni bugungi sanaga o'zgartiring.
- Filialni `DELETE /branches/:id` bilan o'chirmang: json-server 0.17 shu `branchId` li hamma buyurtmani ham o'chiradi.
  Shuning uchun Owner filialni `status: "deleted"` qiladi.
- json-server'da `DELETE` dan keyin hamma `...Id` maydonlar tekshiriladi; `branchId: null` kabi bo'sh qiymat bo'lsa
  500 xato beradi. Owner yozuvida `branchId` maydoni yo'q — shu sababdan.
- Parollar `db.json`da ochiq turadi va `/workers` ularni qaytaradi — bu faqat o'quv demosi. Real loyihada auth backend orqali (hash + JWT) bo'ladi.

## Render'da

`render.yaml` Blueprint: Render'da **New -> Blueprint** tanlab shu reponi ulang. Bepul tarif, `npm run start:render`
(`PORT` ni Render beradi). Ma'lumot `db.json` da turadi va server qayta ishga tushganda (uxlab uyg'onganda yoki yangi
deploydan keyin) repodagi holatga qaytadi. Yuz vektorlari repoda yo'q: yuz bilan ish boshlash uchun Owner'da
yuzni qayta ro'yxatga oling. Server autentifikatsiyasiz ochiq API: faqat demo ma'lumot qo'ying.
