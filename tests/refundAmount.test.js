// How much money a refund gives back (services/refundAmount). No database.
import { describe, it, expect } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const refundAmount = require("../server/services/refundAmount");

// Refunds the line one request at a time and returns each amount.
function refundInSteps({ price, sold, discount }, steps) {
  let alreadyRefundedQuantity = 0;
  let alreadyRefundedAmount = 0;
  return steps.map((quantity) => {
    const amount = refundAmount({
      price,
      sold,
      discount,
      alreadyRefundedQuantity,
      alreadyRefundedAmount,
      quantity,
    });
    alreadyRefundedQuantity += quantity;
    alreadyRefundedAmount = Math.round((alreadyRefundedAmount + amount) * 100) / 100;
    return amount;
  });
}

const total = (amounts) => Math.round(amounts.reduce((a, b) => a + b, 0) * 100) / 100;

describe("refundAmount", () => {
  it("without a discount refunds the full price", () => {
    expect(refundAmount({ price: 5, sold: 2, quantity: 1 })).toBe(5);
  });

  it("refunds the discounted amount, not the list price", () => {
    // 2 x 5.00 with 3.00 off the line: the customer paid 7.00
    expect(refundAmount({ price: 5, sold: 2, discount: 3, quantity: 1 })).toBe(3.5);
    expect(refundAmount({ price: 5, sold: 2, discount: 3, quantity: 2 })).toBe(7);
  });

  it("a fully discounted (free) item refunds 0", () => {
    expect(refundAmount({ price: 5, sold: 1, discount: 5, quantity: 1 })).toBe(0);
  });

  it.each([
    [[1, 1, 1]],
    [[2, 1]],
    [[1, 2]],
    [[3]],
  ])("partial refunds %j add up exactly to what was paid", (steps) => {
    // 3 x 3.99 with 1.97 off: paid 10.00, which does not split evenly
    const amounts = refundInSteps({ price: 3.99, sold: 3, discount: 1.97 }, steps);
    expect(total(amounts)).toBe(10);
    amounts.forEach((a) => expect(a).toBeGreaterThanOrEqual(0));
  });

  it("never goes negative with tiny amounts", () => {
    const amounts = refundInSteps({ price: 0.01, sold: 5, discount: 0.02 }, [1, 1, 1, 1, 1]);
    expect(total(amounts)).toBe(0.03);
    amounts.forEach((a) => expect(a).toBeGreaterThanOrEqual(0));
  });
});
