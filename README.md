# Sedap Server

Sedap Cashier paneli uchun API: oddiy json-server 0.17 + `db.json`. Qo'shimcha JS kod yo'q.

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

## Eslatma

- Cashier paneli faqat **bugungi** buyurtmalarni ko'rsatadi. `db.json`dagi demo buyurtmalar 2026-12-09 sanali —
  boshqa kuni ko'rinishi uchun `orderedAt`ni bugungi sanaga o'zgartiring.
- Parollar `db.json`da ochiq turadi va `/workers` ularni qaytaradi — bu faqat o'quv demosi. Real loyihada auth backend orqali (hash + JWT) bo'ladi.
