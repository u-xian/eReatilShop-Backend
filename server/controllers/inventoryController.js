const reports = require("../services/inventoryReportService");

const inventoryController = {
  movements: async (req, res) => {
    const result = await reports.movements(req.query);
    res.status(200).json(result);
  },

  summary: async (req, res) => {
    res.status(200).json({ data: await reports.summary(req.query) });
  },

  valuation: async (req, res) => {
    res.status(200).json({ data: await reports.valuation(req.query) });
  },

  lowStock: async (req, res) => {
    res.status(200).json({ data: await reports.lowStock() });
  },
};

module.exports = inventoryController;
