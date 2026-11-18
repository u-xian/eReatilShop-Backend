# eRetailShop Backend

REST API for a retail shop: products and stock, clients, orders and sales, users with roles, and mobile money payments (MTN MoMo sandbox).

## Features

- **Inventory**
  - Products with categories, buying and selling price, stock on hand and minimum stock
  - Update the stock count when items are sold
- **Sales**
  - Orders with an invoice number, tax, net and total price, and payment method
  - Sale lines that link a product to an order, with an optional discount
  - Refunds: give back the discounted amount paid and put the items back in stock
- **Clients**
  - Create, list, update, delete
- **Users and roles**
  - Login with a token that lasts one hour
  - First-login password change
  - Three profiles: store manager (1), inventory manager (2), cashier (3)
- **Payments**
  - Request a mobile money payment and check its status (sandbox)

## Tech stack

- Node.js
- Express
- Sequelize and sequelize-cli
- PostgreSQL
- JSON Web Tokens and bcrypt
- Joi, for request validation
- axios, for the payment provider calls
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

## Discounts and refunds

A sale line (`POST /api/v1/sale`) has `price` (one item, before discount), `sales`
(quantity) and an optional `discount`: the money taken off the whole line. The
customer paid `price × sales − discount`.

`POST /api/v1/sale/:saleId/refund` with `{ "quantity": 1, "reason": "damaged" }`
(store manager or cashier):

- gives back the refunded items' share of what was paid, so a discounted item
  refunds its discounted amount, not its list price;
- puts the items back in stock (`inventoryonhand` up, `inventoryshipped` down);
- records who made the refund.

Partial refunds are allowed until every item of the line is refunded; together
they add up exactly to what was paid. A sale with refunds can no longer be
edited. `GET /api/v1/sale/:saleId/refunds` lists the refunds of a sale line.
