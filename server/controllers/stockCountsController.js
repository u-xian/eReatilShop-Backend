const {
  validateOpen,
  validateCounted,
  validateApprove,
} = require("../models/stockcount");
const stockCountService = require("../services/stockCountService");
const AppError = require("../AppError");

function check(error) {
  if (error) throw new AppError(400, error.details[0].message);
}

const stockCountsController = {
  open: async (req, res) => {
    const { error, value } = validateOpen(req.body);
    check(error);
    const count = await stockCountService.open(req.user, value);
    res.status(201).json({ data: count });
  },

  list: async (req, res) => {
    res.status(200).json({ data: await stockCountService.list() });
  },

  listById: async (req, res) => {
    res
      .status(200)
      .json({ data: await stockCountService.get(req.params.countId) });
  },

  enterCounts: async (req, res) => {
    const { error, value } = validateCounted(req.body);
    check(error);
    const count = await stockCountService.enterCounts(
      req.params.countId,
      value,
    );
    res.status(200).json({ data: count });
  },

  approve: async (req, res) => {
    const { error, value } = validateApprove(req.body);
    check(error);
    const count = await stockCountService.approve(
      req.user,
      req.params.countId,
      value,
    );
    res.status(200).json({ data: count });
  },

  cancel: async (req, res) => {
    res
      .status(200)
      .json({ data: await stockCountService.cancel(req.params.countId) });
  },
};

module.exports = stockCountsController;
