const {
  validateOpen,
  validateClose,
  validateMovement,
} = require("../models/cashshift");
const shiftService = require("../services/shiftService");
const AppError = require("../AppError");

function check(error) {
  if (error) throw new AppError(400, error.details[0].message);
}

// :shiftId is a number, or "current" for the open shift of the logged-in user
function shiftIdOf(req) {
  return req.params.shiftId;
}

const shiftsController = {
  open: async (req, res) => {
    const { error, value } = validateOpen(req.body);
    check(error);
    const shift = await shiftService.open(req.user, value);
    res.status(201).json({ data: shift });
  },

  list: async (req, res) => {
    const shifts = await shiftService.list(req.user, req.query);
    res.status(200).json({ data: shifts });
  },

  listById: async (req, res) => {
    const shift = await shiftService.get(req.user, shiftIdOf(req));
    res.status(200).json({ data: shift });
  },

  addMovement: async (req, res) => {
    const { error, value } = validateMovement(req.body);
    check(error);
    const shift = await shiftService.addMovement(
      req.user,
      shiftIdOf(req),
      value,
    );
    res.status(201).json({ data: shift });
  },

  close: async (req, res) => {
    const { error, value } = validateClose(req.body);
    check(error);
    const shift = await shiftService.close(req.user, shiftIdOf(req), value);
    res.status(200).json({ data: shift });
  },

  dayReport: async (req, res) => {
    if (!req.query.date)
      throw new AppError(400, "date is needed, like 2026-12-31");
    const report = await shiftService.dayReport(req.query.date);
    res.status(200).json({ data: report });
  },
};

module.exports = shiftsController;
