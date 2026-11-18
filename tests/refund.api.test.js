// POST /sale/:saleId/refund and GET /sale/:saleId/refunds, against the test
// database: the discounted amount is given back and the stock goes back.
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createRequire } from "node:module";
import request from "supertest";
import bcrypt from "bcrypt";

// App modules are CommonJS: load them with require so the tests share the
// exact instances the app uses (an ESM import would load separate copies).
const require = createRequire(import.meta.url);
const app = require("../app");
const db = require("../server/models");

const { Users, Order, Sale, Products, Refund } = db;
const PASSWORD = "Start#12345";
const USERNAMES = ["test_refund_sm", "test_refund_cashier", "test_refund_inv"];
const tokens = {};
let order;
const created = { sales: [], products: [] };

async function login(username) {
  return (await request(app).post("/api/v1/auth").send({ username, password: PASSWORD })).text;
}

// A product with 20 on hand, of which `sold` were taken out of stock by a sale
// (what PUT /products/updateproductcount does), and the matching sale line.
async function soldLine({ sold, price, discount = 0 }) {
  const product = await Products.create({
    productname: "Refund test product",
    productnumber: `RT-${Date.now()}-${Math.random()}`,
    startinginventory: 20,
    inventoryshipped: sold,
    inventoryonhand: 20 - sold,
    minimumurequired: 1,
    buyingPrice: 1,
    sellingPrice: price,
    categoryId: 1,
  });
  const sale = await Sale.create({
    productId: product.id,
    sales: sold,
    price,
    discount,
    orderId: order.id,
  });
  created.products.push(product);
  created.sales.push(sale);
  return { product, sale };
}

const refund = (saleId, body, who = "cashier") =>
  request(app)
    .post(`/api/v1/sale/${saleId}/refund`)
    .set("x-auth-token", tokens[who])
    .send(body);

beforeAll(async () => {
  if (!process.env.jwtPrivateKey) process.env.jwtPrivateKey = "api_test_key";
  await Users.destroy({ where: { username: USERNAMES } });
  const password = await bcrypt.hash(PASSWORD, 10);
  const base = { password, status: true, first_login_flag: false };
  await Users.create({ ...base, name: "Refund SM", username: "test_refund_sm", profileid: 1 });
  await Users.create({ ...base, name: "Refund Cashier", username: "test_refund_cashier", profileid: 3 });
  await Users.create({ ...base, name: "Refund Inv", username: "test_refund_inv", profileid: 2 });
  tokens.sm = await login("test_refund_sm");
  tokens.cashier = await login("test_refund_cashier");
  tokens.inv = await login("test_refund_inv");
  order = await Order.create({
    customerId: 1,
    sellerId: 1,
    tax: 0,
    netPrice: 100,
    totalPrice: 100,
    paymentMethod: "cash",
    externalId: "refund-test",
    orderStatus: true,
  });
});

afterAll(async () => {
  const saleIds = created.sales.map((s) => s.id);
  await Refund.destroy({ where: { saleId: saleIds } });
  await Sale.destroy({ where: { id: saleIds }, force: true });
  await Products.destroy({ where: { id: created.products.map((p) => p.id) } });
  await order.destroy({ force: true });
  await Users.destroy({ where: { username: USERNAMES } });
  await db.sequelize.close();
});

describe("refunding a discounted item", () => {
  it("gives back the discounted amount and puts the item back in stock", async () => {
    // 2 x 5.00 with 3.00 off the line: the customer paid 7.00
    const { product, sale } = await soldLine({ sold: 2, price: 5, discount: 3 });

    const res = await refund(sale.id, { quantity: 1, reason: "damaged" });

    expect(res.status).toBe(200);
    expect(res.body.data.refund).toMatchObject({
      saleId: sale.id,
      orderId: order.id,
      productId: product.id,
      quantity: 1,
      amount: 3.5,
      reason: "damaged",
    });
    expect(res.body.data.sale).toMatchObject({ refundedQuantity: 1, remainingQuantity: 1 });
    await product.reload();
    expect(product.inventoryonhand).toBe(19);
    expect(product.inventoryshipped).toBe(1);
  });

  it("records who made the refund", async () => {
    const { sale } = await soldLine({ sold: 1, price: 4 });
    const res = await refund(sale.id, { quantity: 1 });
    const cashier = await Users.findOne({ where: { username: "test_refund_cashier" } });
    expect(res.body.data.refund.refundedBy).toBe(cashier.id);
  });

  it("partial refunds add up exactly to what was paid, and all stock comes back", async () => {
    // 3 x 3.99 with 1.97 off: paid 10.00
    const { product, sale } = await soldLine({ sold: 3, price: 3.99, discount: 1.97 });
    const first = await refund(sale.id, { quantity: 2 });
    const second = await refund(sale.id, { quantity: 1 });
    expect(first.body.data.refund.amount + second.body.data.refund.amount).toBeCloseTo(10, 10);
    expect(second.body.data.sale.remainingQuantity).toBe(0);

    const list = await request(app)
      .get(`/api/v1/sale/${sale.id}/refunds`)
      .set("x-auth-token", tokens.cashier);
    expect(list.status).toBe(200);
    expect(list.body.data.map((r) => r.quantity)).toEqual([2, 1]);

    await product.reload();
    expect(product.inventoryonhand).toBe(20);
    expect(product.inventoryshipped).toBe(0);
  });
});

describe("refund limits", () => {
  it("cannot refund more items than were sold", async () => {
    const { product, sale } = await soldLine({ sold: 2, price: 5 });
    expect((await refund(sale.id, { quantity: 3 })).status).toBe(409);
    expect((await refund(sale.id, { quantity: 2 })).status).toBe(200);
    expect((await refund(sale.id, { quantity: 1 })).status).toBe(409);
    await product.reload();
    expect(product.inventoryonhand).toBe(20);
  });

  it("simultaneous refunds cannot refund the same item twice", async () => {
    const { product, sale } = await soldLine({ sold: 2, price: 5 });
    const results = await Promise.all(
      Array.from({ length: 5 }, () => refund(sale.id, { quantity: 1 })),
    );
    expect(results.filter((r) => r.status === 200)).toHaveLength(2);
    expect(results.filter((r) => r.status === 409)).toHaveLength(3);
    expect(await Refund.sum("amount", { where: { saleId: sale.id } })).toBe(10);
    await product.reload();
    expect(product.inventoryonhand).toBe(20);
  });

  it.each([{}, { quantity: 0 }, { quantity: -1 }, { quantity: 1.5 }, { quantity: "x" }])(
    "rejects body %j with 400",
    async (body) => {
      const { sale } = await soldLine({ sold: 2, price: 5 });
      expect((await refund(sale.id, body)).status).toBe(400);
    },
  );

  it("returns 404 for an unknown sale", async () => {
    expect((await refund(999999999, { quantity: 1 })).status).toBe(404);
  });

  it("returns 409 when the order was deleted", async () => {
    const { sale } = await soldLine({ sold: 1, price: 5 });
    const otherOrder = await Order.create({
      customerId: 1, sellerId: 1, tax: 0, netPrice: 5, totalPrice: 5,
      paymentMethod: "cash", externalId: "refund-deleted", orderStatus: true,
    });
    await sale.update({ orderId: otherOrder.id });
    await otherOrder.destroy(); // soft delete
    expect((await refund(sale.id, { quantity: 1 })).status).toBe(409);
    await otherOrder.destroy({ force: true });
  });

  it("returns 409 and changes nothing when the product was deleted", async () => {
    const { product, sale } = await soldLine({ sold: 1, price: 5 });
    await product.destroy();
    expect((await refund(sale.id, { quantity: 1 })).status).toBe(409);
    await sale.reload();
    expect(sale.refundedQuantity).toBe(0);
    expect(await Refund.count({ where: { saleId: sale.id } })).toBe(0);
  });
});

describe("who can refund", () => {
  it("store manager can refund", async () => {
    const { sale } = await soldLine({ sold: 1, price: 5 });
    expect((await refund(sale.id, { quantity: 1 }, "sm")).status).toBe(200);
  });

  it("inventory manager cannot refund", async () => {
    const { sale } = await soldLine({ sold: 1, price: 5 });
    expect((await refund(sale.id, { quantity: 1 }, "inv")).status).toBe(403);
  });

  it("requires a login", async () => {
    const { sale } = await soldLine({ sold: 1, price: 5 });
    const res = await request(app).post(`/api/v1/sale/${sale.id}/refund`).send({ quantity: 1 });
    expect(res.status).toBe(401);
  });
});

describe("sales with a discount", () => {
  const line = () => ({ productId: 1, sales: 2, price: 5, orderId: order.id });

  it("POST /sale stores the discount (default 0)", async () => {
    const withDiscount = await request(app)
      .post("/api/v1/sale")
      .set("x-auth-token", tokens.cashier)
      .send({ ...line(), discount: 2.5 });
    const without = await request(app)
      .post("/api/v1/sale")
      .set("x-auth-token", tokens.cashier)
      .send(line());
    created.sales.push(withDiscount.body.data, without.body.data);
    expect(withDiscount.body.data.discount).toBe(2.5);
    expect(without.body.data.discount).toBe(0);
  });

  it("rejects a discount larger than the line", async () => {
    const res = await request(app)
      .post("/api/v1/sale")
      .set("x-auth-token", tokens.cashier)
      .send({ ...line(), discount: 10.01 });
    expect(res.status).toBe(400);
  });

  it("PUT /sale keeps the discount when none is sent", async () => {
    const { sale } = await soldLine({ sold: 2, price: 5, discount: 3 });
    const res = await request(app)
      .put(`/api/v1/sale/${sale.id}`)
      .set("x-auth-token", tokens.sm)
      .send({ productId: sale.productId, sales: 2, price: 6, orderId: order.id });
    expect(res.status).toBe(200);
    await sale.reload();
    expect(sale.price).toBe(6);
    expect(sale.discount).toBe(3);
  });

  it("PUT /sale is refused once the sale has refunds", async () => {
    const { sale } = await soldLine({ sold: 2, price: 5, discount: 3 });
    await refund(sale.id, { quantity: 1 });
    const res = await request(app)
      .put(`/api/v1/sale/${sale.id}`)
      .set("x-auth-token", tokens.sm)
      .send({ productId: sale.productId, sales: 2, price: 6, orderId: order.id });
    expect(res.status).toBe(409);
  });
});
