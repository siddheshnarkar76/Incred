const mongoose = require('mongoose');
const User = require('../models/User');
const Book = require('../models/Book');
const Loan = require('../models/Loan');
const { createHttpError, isValidObjectId } = require('../middleware/validateObjectId');

const LOAN_DURATION_DAYS = 14;
const MAX_ACTIVE_LOANS = 3;

const calculateOverdue = (loan) => {
  return loan.returnDate === null && new Date() > new Date(loan.dueDate);
};

const formatLoan = (loan) => ({
  ...loan,
  isOverdue: calculateOverdue(loan),
});

const borrowBook = async ({ userId, bookId }) => {
  if (!userId || !bookId) {
    throw createHttpError(400, 'userId and bookId are required');
  }
  if (!isValidObjectId(userId)) {
    throw createHttpError(400, 'Invalid userId format');
  }
  if (!isValidObjectId(bookId)) {
    throw createHttpError(400, 'Invalid bookId format');
  }

  const session = await mongoose.startSession();
  try {
    let createdLoan;

    await session.withTransaction(async () => {
      const user = await User.findById(userId).session(session);
      if (!user) {
        throw createHttpError(404, 'User not found');
      }
      if (user.role !== 'member') {
        throw createHttpError(403, 'Only members can borrow books');
      }

      // Touch the book document inside the transaction so concurrent borrows
      // for the same book serialize on this document lock instead of experiencing write skew.
      const book = await Book.findOneAndUpdate(
        { _id: bookId },
        { $set: { updatedAt: new Date() } },
        { session, new: true }
      );
      if (!book) {
        throw createHttpError(404, 'Book not found');
      }

      const activeMemberLoans = await Loan.countDocuments({
        userId,
        returnDate: null,
      }).session(session);

      if (activeMemberLoans >= MAX_ACTIVE_LOANS) {
        throw createHttpError(
          400,
          `Member cannot have more than ${MAX_ACTIVE_LOANS} active loans`
        );
      }

      const activeBookLoans = await Loan.countDocuments({
        bookId,
        returnDate: null,
      }).session(session);

      if (book.totalCopies - activeBookLoans <= 0) {
        throw createHttpError(400, 'No available copies for this book');
      }

      const borrowDate = new Date();
      const dueDate = new Date(
        borrowDate.getTime() + LOAN_DURATION_DAYS * 24 * 60 * 60 * 1000
      );

      const [loan] = await Loan.create(
        [
          {
            userId,
            bookId,
            borrowDate,
            dueDate,
            returnDate: null,
          },
        ],
        { session }
      );

      createdLoan = loan;
    });

    const populated = await Loan.findById(createdLoan._id)
      .populate('bookId', 'title author description totalCopies')
      .populate('userId', 'name role')
      .lean();

    return formatLoan(populated);
  } finally {
    await session.endSession();
  }
};

const getMyActiveLoans = async (userId) => {
  const user = await User.findById(userId).lean();
  if (!user) {
    throw createHttpError(404, 'User not found');
  }

  const loans = await Loan.find({ userId, returnDate: null })
    .populate('bookId', 'title author description totalCopies')
    .sort({ dueDate: 1 })
    .lean();

  return loans.map(formatLoan);
};

const getAllActiveLoans = async () => {
  const loans = await Loan.find({ returnDate: null })
    .populate('userId', 'name role')
    .populate('bookId', 'title author totalCopies')
    .sort({ dueDate: 1 })
    .lean();

  return loans.map(formatLoan);
};

const returnLoan = async ({ loanId, actingUserId, requireOwnership }) => {
  const existingLoan = await Loan.findById(loanId);
  if (!existingLoan) {
    throw createHttpError(404, 'Loan not found');
  }

  if (requireOwnership && existingLoan.userId.toString() !== actingUserId.toString()) {
    throw createHttpError(403, 'You can only return your own borrowed books');
  }

  if (existingLoan.returnDate !== null) {
    throw createHttpError(400, 'This loan has already been returned');
  }

  const updatedLoan = await Loan.findOneAndUpdate(
    { _id: loanId, returnDate: null },
    { $set: { returnDate: new Date() } },
    { new: true }
  )
    .populate('userId', 'name role')
    .populate('bookId', 'title author totalCopies')
    .lean();

  if (!updatedLoan) {
    throw createHttpError(400, 'This loan has already been returned');
  }

  return formatLoan(updatedLoan);
};

module.exports = {
  borrowBook,
  getMyActiveLoans,
  getAllActiveLoans,
  returnLoan,
};
