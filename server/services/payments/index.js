function byName(name) {
  if (name === "stripe") return require("./stripeProvider");
  if (name === "momo") return require("./momoProvider");
  if (name === "cash") return require("./cashProvider");
  return require("./fakeProvider");
}

function getProvider(method) {
  if (method === "cash") return byName("cash");
  if (method === "momo")
    return byName(process.env.MOMO_PROVIDER === "momo" ? "momo" : "fake");
  return byName(process.env.PAYMENT_PROVIDER === "stripe" ? "stripe" : "fake");
}

module.exports = { getProvider, byName };
