const GST_RATE = 0.05;
const QST_RATE = 0.09975;

// lines: [{ quantity, price, taxable }]
function calculateTotals(lines) {
  let netCents = 0;
  let taxableCents = 0;

  for (const line of lines) {
    const lineCents = line.quantity * Math.round(line.price * 100);
    netCents += lineCents;
    if (line.taxable) taxableCents += lineCents;
  }

  const gstCents = Math.round(taxableCents * GST_RATE, 2);
  const qstCents = Math.round(taxableCents * QST_RATE, 2);

  return {
    netPrice: netCents / 100,
    gst: gstCents / 100,
    qst: qstCents / 100,
    tax: (gstCents + qstCents) / 100,
    totalPrice: (netCents + gstCents + qstCents) / 100,
  };
}

module.exports = { calculateTotals };
