const bookService = require('../services/bookService');

const getBooks = async (req, res, next) => {
  try {
    const { search } = req.query;
    const books = await bookService.getBooks(search);
    res.status(200).json(books);
  } catch (error) {
    next(error);
  }
};

module.exports = { getBooks };
