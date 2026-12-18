const { getDB } = require('../config/db');

const formatUser = (row) => {
  if (!row) {
    return null;
  }
  return {
    _id: String(row.id),
    id: row.id,
    name: row.name,
    role: row.role,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
};

const findAll = () => {
  const db = getDB();
  const rows = db
    .prepare(
      'SELECT id, name, role, createdAt, updatedAt FROM Users ORDER BY role ASC, name ASC'
    )
    .all();
  return rows.map(formatUser);
};

const findById = (id) => {
  const db = getDB();
  const row = db
    .prepare('SELECT id, name, role, createdAt, updatedAt FROM Users WHERE id = ?')
    .get(id);
  return formatUser(row);
};

const findOneByNameAndRole = (name, role) => {
  const db = getDB();
  const row = db
    .prepare(
      'SELECT id, name, role, createdAt, updatedAt FROM Users WHERE name = ? AND role = ?'
    )
    .get(name, role);
  return formatUser(row);
};

const create = ({ name, role }) => {
  const db = getDB();
  const now = new Date().toISOString();
  const info = db
    .prepare(
      'INSERT INTO Users (name, role, createdAt, updatedAt) VALUES (?, ?, ?, ?)'
    )
    .run(name.trim(), role, now, now);
  return findById(info.lastInsertRowid);
};

const count = () => {
  const db = getDB();
  return db.prepare('SELECT COUNT(*) AS count FROM Users').get().count;
};

module.exports = {
  formatUser,
  findAll,
  findById,
  findOneByNameAndRole,
  create,
  count,
};
