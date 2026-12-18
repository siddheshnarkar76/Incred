const { getDB } = require('../config/db');

const formatPopulatedLoan = (row, { populateUser = true } = {}) => {
  if (!row) {
    return null;
  }

  return {
    _id: String(row.id),
    id: row.id,
    userId: populateUser
      ? {
          _id: String(row.userId),
          id: row.userId,
          name: row.userName,
          role: row.userRole,
        }
      : String(row.userId),
    bookId: {
      _id: String(row.bookId),
      id: row.bookId,
      title: row.bookTitle,
      author: row.bookAuthor,
      ...(row.bookDescription !== undefined ? { description: row.bookDescription } : {}),
      totalCopies: row.bookTotalCopies,
    },
    borrowDate: row.borrowDate,
    dueDate: row.dueDate,
    returnDate: row.returnDate,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
};

const runImmediateTransaction = (fn) => {
  const db = getDB();
  return db.transaction(fn).immediate();
};

const countActiveByUserId = (userId) => {
  const db = getDB();
  return db
    .prepare(
      'SELECT COUNT(*) AS count FROM Loans WHERE userId = ? AND returnDate IS NULL'
    )
    .get(userId).count;
};

const countActiveByBookId = (bookId) => {
  const db = getDB();
  return db
    .prepare(
      'SELECT COUNT(*) AS count FROM Loans WHERE bookId = ? AND returnDate IS NULL'
    )
    .get(bookId).count;
};

const create = ({ userId, bookId, borrowDate, dueDate }) => {
  const db = getDB();
  const now = new Date().toISOString();
  const info = db
    .prepare(
      'INSERT INTO Loans (userId, bookId, borrowDate, dueDate, returnDate, createdAt, updatedAt) VALUES (?, ?, ?, ?, NULL, ?, ?)'
    )
    .run(userId, bookId, borrowDate, dueDate, now, now);
  return info.lastInsertRowid;
};

const findById = (id) => {
  const db = getDB();
  return db
    .prepare(
      'SELECT id, userId, bookId, borrowDate, dueDate, returnDate, createdAt, updatedAt FROM Loans WHERE id = ?'
    )
    .get(id);
};

const findByIdPopulated = (id) => {
  const db = getDB();
  const row = db
    .prepare(
      `
      SELECT
        l.id,
        l.userId,
        l.bookId,
        l.borrowDate,
        l.dueDate,
        l.returnDate,
        l.createdAt,
        l.updatedAt,
        u.name AS userName,
        u.role AS userRole,
        b.title AS bookTitle,
        b.author AS bookAuthor,
        b.description AS bookDescription,
        b.totalCopies AS bookTotalCopies
      FROM Loans l
      INNER JOIN Users u ON u.id = l.userId
      INNER JOIN Books b ON b.id = l.bookId
      WHERE l.id = ?
    `
    )
    .get(id);
  return formatPopulatedLoan(row, { populateUser: true });
};

const findActiveByUserIdPopulated = (userId) => {
  const db = getDB();
  const rows = db
    .prepare(
      `
      SELECT
        l.id,
        l.userId,
        l.bookId,
        l.borrowDate,
        l.dueDate,
        l.returnDate,
        l.createdAt,
        l.updatedAt,
        b.title AS bookTitle,
        b.author AS bookAuthor,
        b.description AS bookDescription,
        b.totalCopies AS bookTotalCopies
      FROM Loans l
      INNER JOIN Books b ON b.id = l.bookId
      WHERE l.userId = ? AND l.returnDate IS NULL
      ORDER BY l.dueDate ASC
    `
    )
    .all(userId);
  return rows.map((row) => formatPopulatedLoan(row, { populateUser: false }));
};

const findAllActivePopulated = () => {
  const db = getDB();
  const rows = db
    .prepare(
      `
      SELECT
        l.id,
        l.userId,
        l.bookId,
        l.borrowDate,
        l.dueDate,
        l.returnDate,
        l.createdAt,
        l.updatedAt,
        u.name AS userName,
        u.role AS userRole,
        b.title AS bookTitle,
        b.author AS bookAuthor,
        b.totalCopies AS bookTotalCopies
      FROM Loans l
      INNER JOIN Users u ON u.id = l.userId
      INNER JOIN Books b ON b.id = l.bookId
      WHERE l.returnDate IS NULL
      ORDER BY l.dueDate ASC
    `
    )
    .all();
  return rows.map((row) => formatPopulatedLoan(row, { populateUser: true }));
};

const markReturned = (id, returnDateIso) => {
  const db = getDB();
  const info = db
    .prepare(
      'UPDATE Loans SET returnDate = ?, updatedAt = ? WHERE id = ? AND returnDate IS NULL'
    )
    .run(returnDateIso, returnDateIso, id);
  return info.changes;
};

module.exports = {
  runImmediateTransaction,
  countActiveByUserId,
  countActiveByBookId,
  create,
  findById,
  findByIdPopulated,
  findActiveByUserIdPopulated,
  findAllActivePopulated,
  markReturned,
};
