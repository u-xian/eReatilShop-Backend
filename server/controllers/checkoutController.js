const _ = require("lodash");
const { validate } = require("../models/category");
const Category = require("../models").Category;

const checkoutService = require("../services/checkoutService");

const checkoutController = {
  create: async (req, res) => {
    const result = await checkoutService.checkout(req.user.userid, req.body);
    return res.status(201).json({ data: { status: 1, statusMessage: result } });
  },
};

module.exports = checkoutController;
