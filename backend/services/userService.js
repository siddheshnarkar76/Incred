const User = require('../models/User');

const getAllUsers = async () => {
  return User.findAll();
};

module.exports = { getAllUsers };
