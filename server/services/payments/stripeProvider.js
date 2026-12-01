const Stripe = require("stripe");
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const toStatus = (s) =>
  s === "succeeded"
    ? "paid"
    : s === "canceled" || s === "requires_payment_method"
      ? "failed"
      : "pending";

module.exports = {
  async createPayment(order) {
    const intent = await stripe.paymentIntents.create(
      {
        amount: Math.round(Number(order.totalPrice) * 100), // smallest unit, from the DATABASE
        currency: process.env.PAYMENT_CURRENCY || "usd",
        payment_method: "pm_card_visa", // test card, works in test mode only
        confirm: true, // pay right now
        automatic_payment_methods: { enabled: true, allow_redirects: "never" },
        metadata: { orderId: String(order.id) },
      },
      { idempotencyKey: `order-${order.id}-${order.updatedAt.getTime()}` }, // the same call cannot charge twice
    );
    return {
      reference: intent.id,
      clientSecret: intent.client_secret,
      status: "pending",
    };
  },

  async getStatus(reference) {
    const intent = await stripe.paymentIntents.retrieve(reference);
    return { status: toStatus(intent.status) };
  },

  parseWebhook(rawBody, headers) {
    const event = stripe.webhooks.constructEvent(
      // throws if the signature is wrong
      rawBody,
      headers["stripe-signature"],
      process.env.STRIPE_WEBHOOK_SECRET,
    );
    const intent = event.data.object;
    if (event.type === "payment_intent.succeeded")
      return { reference: intent.id, status: "paid" };
    if (event.type === "payment_intent.payment_failed")
      return { reference: intent.id, status: "failed" };
    return null; // other events are ignored
  },
};
