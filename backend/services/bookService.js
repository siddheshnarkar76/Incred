const Book = require('../models/Book');
const Loan = require('../models/Loan');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getBooks = async (search) => {
  const filter = {};
  if (typeof search === 'string' && search.trim().length > 0) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: regex }, { author: regex }];
  }

  const books = await Book.find(filter).sort({ title: 1 }).lean();
  if (books.length === 0) {
    return [];
  }

  const bookIds = books.map((book) => book._id);
  const activeLoanCounts = await Loan.aggregate([
    {
      $match: {
        bookId: { $in: bookIds },
        returnDate: null,
      },
    },
    {
      $group: {
        _id: '$bookId',
        count: { $sum: 1 },
      },
    },
  ]);

  const activeCountMap = new Map(
    activeLoanCounts.map((item) => [item._id.toString(), item.count])
  );

  return books.map((book) => {
    const activeLoans = activeCountMap.get(book._id.toString()) || 0;
    return {
      ...book,
      availableCopies: Math.max(0, book.totalCopies - activeLoans),
    };
  });
};

module.exports = { getBooks };
