const User = require('../models/User');
const { createHttpError, isValidObjectId } = require('./validateObjectId');

const getActingUserId = (req) => {
  return (
    req.headers['x-user-id'] ||
    (req.body && req.body.userId) ||
    (req.query && req.query.userId) ||
    null
  );
};

const requireRole = (expectedRole) => async (req, res, next) => {
  try {
    const userId = getActingUserId(req);
    if (!userId) {
      return next(createHttpError(401, 'Acting user ID is required'));
    }
    if (!isValidObjectId(userId)) {
      return next(createHttpError(400, 'Invalid acting user ID format'));
    }

    const user = await User.findById(userId).lean();
    if (!user) {
      return next(createHttpError(404, 'Acting user not found'));
    }

    if (user.role !== expectedRole) {
      return next(
        createHttpError(403, `Access denied: ${expectedRole} role required`)
      );
    }

    req.actingUser = user;
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = { requireRole };
