const crypto = require("crypto");
const payments = new Map(); // reference -> status, in memory

module.exports = {
  async createPayment(order) {
    const reference = "fake_" + crypto.randomUUID();
    // rule for tests: totals ending in .99 are refused, all others are paid
    const status = Number(order.totalPrice).toFixed(2).endsWith(".99")
      ? "failed"
      : "paid";
    payments.set(reference, status);
    return { reference, clientSecret: "fake_secret_" + reference, status };
  },
  async getStatus(reference) {
    return { status: payments.get(reference) || "failed" };
  },
  parseWebhook() {
    return null;
  }, // the fake provider has no webhooks
};
