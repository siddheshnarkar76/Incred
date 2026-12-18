const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const DEFAULT_DB_PATH = path.join(__dirname, '..', 'data', 'library.db');

let dbInstance = null;

const getDbPath = () => process.env.DB_PATH || DEFAULT_DB_PATH;

const createSchema = (db) => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS Users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL CHECK (length(trim(name)) >= 2 AND length(trim(name)) <= 100),
      role TEXT NOT NULL CHECK (role IN ('member', 'librarian')),
      createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updatedAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );

    CREATE TABLE IF NOT EXISTS Books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL CHECK (length(trim(title)) >= 1 AND length(trim(title)) <= 200),
      author TEXT NOT NULL CHECK (length(trim(author)) >= 1 AND length(trim(author)) <= 120),
      description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 1000),
      totalCopies INTEGER NOT NULL CHECK (totalCopies >= 1),
      createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updatedAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );

    CREATE TABLE IF NOT EXISTS Loans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      bookId INTEGER NOT NULL,
      borrowDate TEXT NOT NULL,
      dueDate TEXT NOT NULL,
      returnDate TEXT DEFAULT NULL,
      createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updatedAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      FOREIGN KEY (userId) REFERENCES Users(id) ON DELETE RESTRICT,
      FOREIGN KEY (bookId) REFERENCES Books(id) ON DELETE RESTRICT
    );

    CREATE INDEX IF NOT EXISTS idx_users_role_name ON Users(role, name);
    CREATE INDEX IF NOT EXISTS idx_books_title ON Books(title);
    CREATE INDEX IF NOT EXISTS idx_books_author ON Books(author);
    CREATE INDEX IF NOT EXISTS idx_loans_user_active ON Loans(userId, returnDate);
    CREATE INDEX IF NOT EXISTS idx_loans_book_active ON Loans(bookId, returnDate);
    CREATE INDEX IF NOT EXISTS idx_loans_return_due ON Loans(returnDate, dueDate);
  `);
};

/**
 * Initialize and return the SQLite database connection.
 */
const connectDB = () => {
  if (dbInstance) {
    return dbInstance;
  }

  const dbPath = getDbPath();
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');
  db.pragma('busy_timeout = 5000');

  createSchema(db);
  dbInstance = db;

  console.log(`SQLite connected: ${dbPath}`);
  return dbInstance;
};

const getDB = () => connectDB();

const closeDB = () => {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
};

module.exports = {
  connectDB,
  getDB,
  closeDB,
  DEFAULT_DB_PATH,
};
