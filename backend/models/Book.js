const { getDB } = require('../config/db');

const escapeLike = (value) => value.replace(/[\\%_]/g, '\\$&');

const formatBook = (row) => {
  if (!row) {
    return null;
  }
  const formatted = {
    _id: String(row.id),
    id: row.id,
    title: row.title,
    author: row.author,
    description: row.description,
    totalCopies: row.totalCopies,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
  if (typeof row.activeLoans === 'number') {
    formatted.availableCopies = Math.max(0, row.totalCopies - row.activeLoans);
  }
  return formatted;
};

const findWithAvailability = (search) => {
  const db = getDB();
  const hasSearch = typeof search === 'string' && search.trim().length > 0;

  let query = `
    SELECT
      b.id,
      b.title,
      b.author,
      b.description,
      b.totalCopies,
      b.createdAt,
      b.updatedAt,
      COUNT(l.id) AS activeLoans
    FROM Books b
    LEFT JOIN Loans l ON l.bookId = b.id AND l.returnDate IS NULL
  `;

  const params = [];
  if (hasSearch) {
    const pattern = `%${escapeLike(search.trim())}%`;
    query += `
      WHERE LOWER(b.title) LIKE LOWER(?) ESCAPE '\\'
         OR LOWER(b.author) LIKE LOWER(?) ESCAPE '\\'
    `;
    params.push(pattern, pattern);
  }

  query += `
    GROUP BY b.id
    ORDER BY b.title COLLATE NOCASE ASC
  `;

  const rows = db.prepare(query).all(...params);
  return rows.map(formatBook);
};

const findById = (id) => {
  const db = getDB();
  const row = db
    .prepare(
      'SELECT id, title, author, description, totalCopies, createdAt, updatedAt FROM Books WHERE id = ?'
    )
    .get(id);
  return formatBook(row);
};

const findOneByTitleAndAuthor = (title, author) => {
  const db = getDB();
  const row = db
    .prepare(
      'SELECT id, title, author, description, totalCopies, createdAt, updatedAt FROM Books WHERE title = ? AND author = ?'
    )
    .get(title, author);
  return formatBook(row);
};

const create = ({ title, author, description = '', totalCopies }) => {
  const db = getDB();
  const now = new Date().toISOString();
  const info = db
    .prepare(
      'INSERT INTO Books (title, author, description, totalCopies, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(title.trim(), author.trim(), description.trim(), totalCopies, now, now);
  return findById(info.lastInsertRowid);
};

const count = () => {
  const db = getDB();
  return db.prepare('SELECT COUNT(*) AS count FROM Books').get().count;
};

module.exports = {
  formatBook,
  findWithAvailability,
  findById,
  findOneByTitleAndAuthor,
  create,
  count,
};
