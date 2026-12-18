const createHttpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const isValidId = (id) => {
  if (typeof id === 'number') {
    return Number.isInteger(id) && id > 0;
  }
  if (typeof id === 'string') {
    return /^[1-9]\d*$/.test(id.trim());
  }
  return false;
};

const parseId = (id) => Number(String(id).trim());

const validateParamId = (paramName) => (req, res, next) => {
  const value = req.params[paramName];
  if (!isValidId(value)) {
    return next(createHttpError(400, `Invalid ${paramName} format`));
  }
  return next();
};

module.exports = { createHttpError, isValidId, parseId, validateParamId };
