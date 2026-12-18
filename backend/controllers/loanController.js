const loanService = require('../services/loanService');
const { createHttpError, isValidId, parseId } = require('../middleware/validateId');

const borrowBook = async (req, res, next) => {
  try {
    const actingUserId = req.actingUser.id;
    const { userId, bookId } = req.body;
    if (userId !== undefined && userId !== null && userId !== '') {
      if (!isValidId(userId)) {
        return next(createHttpError(400, 'Invalid userId format'));
      }
      if (parseId(userId) !== actingUserId) {
        return next(createHttpError(403, 'Members can only borrow books for themselves'));
      }
    }

    const loan = await loanService.borrowBook({ userId: actingUserId, bookId });
    res.status(201).json(loan);
  } catch (error) {
    next(error);
  }
};

const getMyLoans = async (req, res, next) => {
  try {
    if (req.actingUser.id !== parseId(req.params.userId)) {
      return next(createHttpError(403, 'You can only view your own loans'));
    }

    const loans = await loanService.getMyActiveLoans(req.params.userId);
    res.status(200).json(loans);
  } catch (error) {
    next(error);
  }
};

const getAllActiveLoans = async (req, res, next) => {
  try {
    const loans = await loanService.getAllActiveLoans();
    res.status(200).json(loans);
  } catch (error) {
    next(error);
  }
};

const returnByMember = async (req, res, next) => {
  try {
    const loan = await loanService.returnLoan({
      loanId: req.params.id,
      actingUserId: req.actingUser.id,
      requireOwnership: true,
    });
    res.status(200).json(loan);
  } catch (error) {
    next(error);
  }
};

const returnByLibrarian = async (req, res, next) => {
  try {
    const loan = await loanService.returnLoan({
      loanId: req.params.id,
      actingUserId: req.actingUser.id,
      requireOwnership: false,
    });
    res.status(200).json(loan);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  borrowBook,
  getMyLoans,
  getAllActiveLoans,
  returnByMember,
  returnByLibrarian,
};
