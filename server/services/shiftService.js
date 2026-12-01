const { Op } = require("sequelize");
const {
  sequelize,
  CashShift,
  CashMovement,
  Order,
  Payment,
  Refund,
} = require("../models");
const AppError = require("../AppError");

const MANAGER = 1;

// money is added in cents, so there is no rounding problem
const cents = (amount) => Math.round(Number(amount || 0) * 100);
const dollars = (c) => c / 100;

function isManager(user) {
  return Number(user.profileid) === MANAGER;
}

// A cashier sees his own shifts. The store manager sees all of them.
function checkAccess(user, shift) {
  if (isManager(user) || shift.userId === Number(user.userid)) return;
  throw new AppError(403, "This shift belongs to another cashier");
}

// The numbers of a shift. Works for an open shift (up to now) and a closed one.
async function summarize(shift) {
  const end = shift.closedAt || new Date();

  // sales: the orders made in the shift, and how they were paid
  const orders = await Order.findAll({
    where: { shiftId: shift.id },
    attributes: ["id"],
    include: [
      {
        model: Payment,
        as: "payments",
        attributes: ["method", "status", "amount"],
      },
    ],
  });
  const paid = { cash: 0, card: 0, momo: 0 };
  let pending = 0;
  for (const order of orders) {
    for (const payment of order.payments) {
      if (payment.status === "paid")
        paid[payment.method] += cents(payment.amount);
      if (payment.status === "pending") pending += 1;
    }
  }

  // cash put in and taken out
  const movements = await CashMovement.findAll({
    where: { shiftId: shift.id },
  });
  let cashIn = 0;
  let cashOut = 0;
  for (const m of movements) {
    if (m.type === "in") cashIn += cents(m.amount);
    else cashOut += cents(m.amount);
  }

  // refunds made by the cashier during the shift, on orders paid in cash
  const refunds = await Refund.findAll({
    where: {
      refundedBy: shift.userId,
      createdAt: { [Op.between]: [shift.openedAt, end] },
    },
  });
  let cashRefunds = 0;
  if (refunds.length > 0) {
    const cashPayments = await Payment.findAll({
      where: {
        orderId: refunds.map((r) => r.orderId),
        method: "cash",
        status: "paid",
      },
      attributes: ["orderId"],
    });
    const cashOrders = new Set(cashPayments.map((p) => p.orderId));
    for (const refund of refunds)
      if (cashOrders.has(refund.orderId)) cashRefunds += cents(refund.amount);
  }

  const expected =
    cents(shift.openingAmount) + paid.cash + cashIn - cashOut - cashRefunds;

  return {
    orders: orders.length,
    pendingPayments: pending,
    cashSales: dollars(paid.cash),
    cardSales: dollars(paid.card),
    momoSales: dollars(paid.momo),
    totalSales: dollars(paid.cash + paid.card + paid.momo),
    cashIn: dollars(cashIn),
    cashOut: dollars(cashOut),
    cashRefunds: dollars(cashRefunds),
    expectedCash: dollars(expected),
  };
}

// The shift, its summary and its cash movements
async function withDetails(shift) {
  const movements = await CashMovement.findAll({
    where: { shiftId: shift.id },
    order: [["id", "ASC"]],
  });
  return { ...shift.toJSON(), summary: await summarize(shift), movements };
}

// "current" means the open shift of the logged-in user
async function findShift(user, shiftId) {
  let shift;
  if (shiftId === "current") {
    shift = await CashShift.findOne({
      where: { userId: user.userid, status: "open" },
    });
    if (!shift) throw new AppError(404, "You have no open shift");
  } else {
    shift = await CashShift.findByPk(shiftId);
    if (!shift) throw new AppError(404, "shift not found");
    checkAccess(user, shift);
  }
  return shift;
}

const shiftService = {
  open: async (user, value) => {
    const old = await CashShift.findOne({
      where: { userId: user.userid, status: "open" },
    });
    if (old) throw new AppError(409, "You already have an open shift");

    const shift = await CashShift.create({
      userId: user.userid,
      status: "open",
      openingAmount: value.openingAmount,
      openedAt: new Date(),
      notes: value.notes || null,
    });
    return withDetails(shift);
  },

  get: async (user, shiftId) => {
    const shift = await findShift(user, shiftId);
    return withDetails(shift);
  },

  // cash put in the drawer or taken out of it
  addMovement: async (user, shiftId, value) => {
    const shift = await findShift(user, shiftId);
    if (shift.status !== "open")
      throw new AppError(409, "This shift is closed");

    if (value.type === "out") {
      const { expectedCash } = await summarize(shift);
      if (cents(value.amount) > cents(expectedCash))
        throw new AppError(
          409,
          `Only ${expectedCash.toFixed(2)} should be in the drawer`,
        );
    }

    await CashMovement.create({
      shiftId: shift.id,
      type: value.type,
      amount: value.amount,
      reason: value.reason,
      createdBy: user.userid,
    });
    return withDetails(shift);
  },

  // The cashier counts the drawer. The difference is saved, even if it is not zero.
  close: async (user, shiftId, value) => {
    const found = await findShift(user, shiftId);

    await sequelize.transaction(async (t) => {
      // lock the shift so that it is not closed twice
      const shift = await CashShift.findByPk(found.id, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (shift.status !== "open")
        throw new AppError(409, "This shift is already closed");

      const summary = await summarize(shift);
      if (summary.pendingPayments > 0)
        throw new AppError(
          409,
          `${summary.pendingPayments} payment(s) are still pending, check them first`,
        );

      const difference =
        cents(value.countedAmount) - cents(summary.expectedCash);
      await shift.update(
        {
          status: "closed",
          closedAt: new Date(),
          closedBy: user.userid,
          expectedAmount: summary.expectedCash,
          countedAmount: value.countedAmount,
          difference: dollars(difference),
          notes: value.notes || shift.notes,
        },
        { transaction: t },
      );
    });

    return withDetails(await CashShift.findByPk(found.id));
  },

  // GET /shifts?status=open&userId=3&from=2026-12-01&to=2026-12-31
  list: async (user, query) => {
    const where = {};
    if (query.status) {
      if (!["open", "closed"].includes(query.status))
        throw new AppError(400, "status must be open or closed");
      where.status = query.status;
    }
    // a cashier sees only his own shifts
    if (!isManager(user)) where.userId = user.userid;
    else if (query.userId) where.userId = Number(query.userId);

    const dates = {};
    if (query.from) dates[Op.gte] = new Date(query.from + "T00:00:00");
    if (query.to)
      dates[Op.lt] = new Date(
        new Date(query.to + "T00:00:00").getTime() + 86400000,
      );
    if (query.from || query.to) {
      if (
        Number.isNaN(dates[Op.gte]?.getTime()) ||
        Number.isNaN(dates[Op.lt]?.getTime())
      )
        throw new AppError(400, "from and to must be dates like 2026-12-31");
      where.openedAt = dates;
    }

    return CashShift.findAll({ where, order: [["id", "DESC"]], limit: 200 });
  },

  // GET /shifts/report?date=2026-12-01 : all the shifts opened that day
  dayReport: async (date) => {
    const start = new Date(date + "T00:00:00");
    if (Number.isNaN(start.getTime()))
      throw new AppError(400, "date must be like 2026-12-31");
    const end = new Date(start.getTime() + 86400000);

    const shifts = await CashShift.findAll({
      where: { openedAt: { [Op.gte]: start, [Op.lt]: end } },
      order: [["id", "ASC"]],
    });

    const total = {
      orders: 0,
      cashSales: 0,
      cardSales: 0,
      momoSales: 0,
      difference: 0,
    };
    const rows = [];
    for (const shift of shifts) {
      const summary = await summarize(shift);
      total.orders += summary.orders;
      total.cashSales += cents(summary.cashSales);
      total.cardSales += cents(summary.cardSales);
      total.momoSales += cents(summary.momoSales);
      total.difference += cents(shift.difference);
      rows.push({
        id: shift.id,
        userId: shift.userId,
        status: shift.status,
        openedAt: shift.openedAt,
        closedAt: shift.closedAt,
        openingAmount: shift.openingAmount,
        countedAmount: shift.countedAmount,
        difference: shift.difference,
        ...summary,
      });
    }

    return {
      date,
      shifts: rows,
      openShifts: rows.filter((r) => r.status === "open").length,
      totals: {
        orders: total.orders,
        cashSales: dollars(total.cashSales),
        cardSales: dollars(total.cardSales),
        momoSales: dollars(total.momoSales),
        difference: dollars(total.difference),
      },
    };
  },
};

module.exports = shiftService;
