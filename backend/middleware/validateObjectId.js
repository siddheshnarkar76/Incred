const mongoose = require('mongoose');

const createHttpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const validateParamId = (paramName) => (req, res, next) => {
  const value = req.params[paramName];
  if (!isValidObjectId(value)) {
    return next(createHttpError(400, `Invalid ${paramName} format`));
  }
  return next();
};

module.exports = { createHttpError, isValidObjectId, validateParamId };
