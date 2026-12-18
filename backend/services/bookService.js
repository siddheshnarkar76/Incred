const Book = require('../models/Book');

const getBooks = async (search) => {
  return Book.findWithAvailability(search);
};

module.exports = { getBooks };
