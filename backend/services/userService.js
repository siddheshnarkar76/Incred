const User = require('../models/User');

const getAllUsers = async () => {
  return User.find().sort({ role: 1, name: 1 }).lean();
};

module.exports = { getAllUsers };
