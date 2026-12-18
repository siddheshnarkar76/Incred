const User = require('../models/User');
const Book = require('../models/Book');
const Loan = require('../models/Loan');
const { createHttpError, isValidId, parseId } = require('../middleware/validateId');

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
  if (!isValidId(userId)) {
    throw createHttpError(400, 'Invalid userId format');
  }
  if (!isValidId(bookId)) {
    throw createHttpError(400, 'Invalid bookId format');
  }

  const parsedUserId = parseId(userId);
  const parsedBookId = parseId(bookId);

  const createdLoanId = Loan.runImmediateTransaction(() => {
    const user = User.findById(parsedUserId);
    if (!user) {
      throw createHttpError(404, 'User not found');
    }
    if (user.role !== 'member') {
      throw createHttpError(403, 'Only members can borrow books');
    }

    const book = Book.findById(parsedBookId);
    if (!book) {
      throw createHttpError(404, 'Book not found');
    }

    const activeMemberLoans = Loan.countActiveByUserId(parsedUserId);
    if (activeMemberLoans >= MAX_ACTIVE_LOANS) {
      throw createHttpError(
        400,
        `Member cannot have more than ${MAX_ACTIVE_LOANS} active loans`
      );
    }

    const activeBookLoans = Loan.countActiveByBookId(parsedBookId);
    if (book.totalCopies - activeBookLoans <= 0) {
      throw createHttpError(400, 'No available copies for this book');
    }

    const borrowDate = new Date();
    const dueDate = new Date(
      borrowDate.getTime() + LOAN_DURATION_DAYS * 24 * 60 * 60 * 1000
    );

    return Loan.create({
      userId: parsedUserId,
      bookId: parsedBookId,
      borrowDate: borrowDate.toISOString(),
      dueDate: dueDate.toISOString(),
    });
  });

  const populated = Loan.findByIdPopulated(createdLoanId);
  return formatLoan(populated);
};

const getMyActiveLoans = async (userId) => {
  if (!isValidId(userId)) {
    throw createHttpError(400, 'Invalid userId format');
  }
  const parsedUserId = parseId(userId);
  const user = User.findById(parsedUserId);
  if (!user) {
    throw createHttpError(404, 'User not found');
  }

  const loans = Loan.findActiveByUserIdPopulated(parsedUserId);
  return loans.map(formatLoan);
};

const getAllActiveLoans = async () => {
  const loans = Loan.findAllActivePopulated();
  return loans.map(formatLoan);
};

const returnLoan = async ({ loanId, actingUserId, requireOwnership }) => {
  if (!isValidId(loanId)) {
    throw createHttpError(400, 'Invalid id format');
  }
  const parsedLoanId = parseId(loanId);
  const parsedActingUserId = parseId(actingUserId);

  Loan.runImmediateTransaction(() => {
    const existingLoan = Loan.findById(parsedLoanId);
    if (!existingLoan) {
      throw createHttpError(404, 'Loan not found');
    }

    if (requireOwnership && Number(existingLoan.userId) !== parsedActingUserId) {
      throw createHttpError(403, 'You can only return your own borrowed books');
    }

    if (existingLoan.returnDate !== null) {
      throw createHttpError(400, 'This loan has already been returned');
    }

    const changes = Loan.markReturned(parsedLoanId, new Date().toISOString());
    if (changes === 0) {
      throw createHttpError(400, 'This loan has already been returned');
    }
  });

  const updatedLoan = Loan.findByIdPopulated(parsedLoanId);
  return formatLoan(updatedLoan);
};

module.exports = {
  borrowBook,
  getMyActiveLoans,
  getAllActiveLoans,
  returnLoan,
};
