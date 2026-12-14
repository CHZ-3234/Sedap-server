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

## Demo tarix

```bash
node scripts/seed-demo.mjs
```

2026 yil uchun ~420 ta demo buyurtma yozadi (`id >= 1000`, ~5% bekor; bugun ham bir nechta).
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
