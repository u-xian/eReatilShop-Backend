// Money to give back when refunding `quantity` items of a sale line.
//
// The customer paid (price × sold) − discount for the line, so each item is
// refunded at its share of the discounted amount, not at its list price.
// Work is done in cents. The amount owed is computed for everything refunded
// so far (previous + this refund) minus what was already paid back, so that
// partial refunds never drift: once every item is refunded the refunds add up
// exactly to what was paid for the line.
const toCents = (amount) => Math.round(Number(amount) * 100);

function refundAmount({
  price, // price of one item, before discount
  sold, // quantity on the sale line
  discount = 0, // off the whole line
  alreadyRefundedQuantity = 0,
  alreadyRefundedAmount = 0,
  quantity, // items being refunded now
}) {
  const paidCents = toCents(price) * sold - toCents(discount);
  const owedCents = Math.round(
    (paidCents * (alreadyRefundedQuantity + quantity)) / sold,
  );
  const cents = Math.max(0, owedCents - toCents(alreadyRefundedAmount));
  return cents / 100;
}

module.exports = refundAmount;
