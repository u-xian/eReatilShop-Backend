# eRetailShop Backend

REST API for a retail shop: products and stock, suppliers and purchase orders, clients, orders and sales, cashier shifts, users with roles, and payments by card (Stripe), mobile money (MoMo sandbox) or cash.

## Features

- **Inventory**
  - Products with categories, buying and selling price, stock on hand and minimum stock
  - Stock history: every change of stock (sale, refund, purchase, adjustment, count) is saved with the quantity before and after
  - Adjustments for damaged, lost or found items. A big one must be approved by the store manager
  - Stock counts: count the shelves, then the store manager approves the differences
  - Reports: stock value, low stock, movements by type
- **Suppliers and purchase orders**
  - Suppliers: create, list, update, deactivate
  - Purchase orders: draft, place, receive (all or part of it), cancel
  - Receiving a purchase order puts the items in stock
  - Suggestions of what to buy when stock is low
- **Sales**
  - Checkout: order, taxes (GST and QST), sale lines, stock and payment in one call
  - Orders with an invoice number, tax, net and total price
  - Sale lines that link a product to an order, with an optional discount
  - Refunds: give back the discounted amount paid and put the items back in stock
- **Cashier shifts**
  - Open a shift with the cash in the drawer, sell, close it with the cash counted
  - Cash put in and taken out, with a reason
  - Expected cash, difference, and a daily report for the store manager
- **Clients**
  - Create, list, update, delete
- **Users and roles**
  - Login with a token that lasts one hour
  - First-login password change
  - Three profiles: store manager (1), inventory manager (2), cashier (3)
- **Payments**
  - Pay an order by card, MoMo or cash; every attempt is saved in the Payments table
  - Check the status of a payment (pending, paid, failed)

## Tech stack

- Node.js
- Express
- Sequelize and sequelize-cli
- PostgreSQL
- JSON Web Tokens and bcrypt
- Joi, for request validation
- Stripe and axios, for the payment provider calls
- Vitest, for tests

## Requirements

- Node.js 20 or newer
- PostgreSQL, running on your machine, with a user that can create databases

## Setup

```
npm install
cp .env.example .env        # then edit .env with your own values
npm run db:setup            # creates the database, the tables and the sample data
npm start
```

`jwtPrivateKey` must be set in `.env`: the server will not start without it.

## Tests

The API tests use a separate database (`DB_NAME_TEST` in `.env`). Create it once:

```
NODE_ENV=test npm run db:create
NODE_ENV=test npm run migrate
npm test
```

## Payments

`POST /api/v1/checkout` makes the order and starts the payment. Send `paymentMethod`:
`card`, `momo` or `cash`.

- **card**: Stripe when `PAYMENT_PROVIDER=stripe`, otherwise a fake provider (no keys needed)
- **momo**: MoMo sandbox when `MOMO_PROVIDER=momo`, otherwise a fake provider. The phone number is needed
- **cash**: paid at once. The cashier needs an open shift

A MoMo payment stays pending until the customer approves it on the phone.
`GET /api/v1/payments/status/:orderId` checks it.

## Cashier shifts

1. `POST /api/v1/shifts/open` with `{ "openingAmount": 100 }`
2. Sell. Orders made while the shift is open belong to it
3. `POST /api/v1/shifts/current/cash` to put cash in or take it out
4. `POST /api/v1/shifts/current/close` with `{ "countedAmount": 250 }`

The cash the drawer should hold is: opening amount + cash sales + cash put in - cash taken out - cash refunds.
The difference with the counted amount is saved.

Set `REQUIRE_OPEN_SHIFT=true` in `.env` to refuse sales when the seller has no open shift.

## Stock

Stock goes down at checkout and up with refunds and purchase orders. Do not also call
`PUT /api/v1/products/updateproductcount` after a checkout: the stock would go down twice.

An adjustment above `ADJUSTMENT_LIMIT` (100 by default, in dollars of buying price)
waits for the store manager: `POST /api/v1/inventory/adjustments/:id/approve`.

## Discounts and refunds

A sale line has `price` (one item, before discount), `quantity` and an optional
`discount`: the money taken off the whole line. The customer paid
`price × quantity − discount`.

`POST /api/v1/sale/:saleId/refund` with `{ "quantity": 1, "reason": "damaged" }`
(store manager or cashier):

- gives back the refunded items' share of what was paid, so a discounted item
  refunds its discounted amount, not its list price;
- puts the items back in stock;
- records who made the refund.

Partial refunds are allowed until every item of the line is refunded; together
they add up exactly to what was paid. A sale with refunds can no longer be
edited. `GET /api/v1/sale/:saleId/refunds` lists the refunds of a sale line.
