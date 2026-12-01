const {
  validateAdjustment,
  validateDecision,
} = require("../models/stockadjustment");
const adjustmentService = require("../services/adjustmentService");
const AppError = require("../AppError");

function check(error) {
  if (error) throw new AppError(400, error.details[0].message);
}

const adjustmentsController = {
  create: async (req, res) => {
    const { error, value } = validateAdjustment(req.body);
    check(error);
    const adjustment = await adjustmentService.request(req.user, value);
    res.status(201).json({ data: adjustment });
  },

  list: async (req, res) => {
    res.status(200).json({ data: await adjustmentService.list(req.query) });
  },

  listById: async (req, res) => {
    res
      .status(200)
      .json({ data: await adjustmentService.get(req.params.adjustmentId) });
  },

  approve: async (req, res) => {
    const adjustment = await adjustmentService.approve(
      req.user,
      req.params.adjustmentId,
    );
    res.status(200).json({ data: adjustment });
  },

  reject: async (req, res) => {
    const { error, value } = validateDecision(req.body);
    check(error);
    const adjustment = await adjustmentService.reject(
      req.user,
      req.params.adjustmentId,
      value,
    );
    res.status(200).json({ data: adjustment });
  },
};

module.exports = adjustmentsController;
