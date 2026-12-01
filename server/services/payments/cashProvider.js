const crypto = require("crypto");

// Cash is paid at the counter, so the payment is known at once.
// There is nothing to call and nothing to check later.
module.exports = {
  name: "cash",
  currency() {
    return "CAD";
  },

  async createPayment() {
    return { reference: "cash_" + crypto.randomUUID(), status: "paid" };
  },

  async getStatus() {
    return { status: "paid" };
  },

  parseWebhook() {
    return null;
  },
};
