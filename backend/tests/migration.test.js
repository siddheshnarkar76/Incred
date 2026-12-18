const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'incred-sqlite-test-'));
const testDbPath = path.join(tempDir, 'test-library.db');
process.env.DB_PATH = testDbPath;

const { connectDB, getDB, closeDB } = require('../config/db');
const { seedDatabase } = require('../scripts/seed');
const { createApp } = require('../server');

const runTests = async () => {
  let server;
  try {
    // 1 & 2. Application/DB starts without MongoDB and creates tables automatically
    const db = connectDB();
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('Users', 'Books', 'Loans')")
      .all()
      .map((r) => r.name)
      .sort();
    assert.deepEqual(tables, ['Books', 'Loans', 'Users'], 'All 3 tables must be created automatically');
    assert.equal(db.pragma('foreign_keys', { simple: true }), 1, 'Foreign keys must be enabled');
    closeDB();
    console.log('PASS 1-2: DB and tables created automatically without MongoDB, foreign_keys ON');

    // 3. Seed script works repeatedly without duplicates
    seedDatabase();
    seedDatabase();
    const seededDb = connectDB();
    const userCount = seededDb.prepare('SELECT COUNT(*) AS c FROM Users').get().c;
    const bookCount = seededDb.prepare('SELECT COUNT(*) AS c FROM Books').get().c;
    const librarianCount = seededDb.prepare("SELECT COUNT(*) AS c FROM Users WHERE role = 'librarian'").get().c;
    const memberCount = seededDb.prepare("SELECT COUNT(*) AS c FROM Users WHERE role = 'member'").get().c;
    const singleCopyCount = seededDb.prepare('SELECT COUNT(*) AS c FROM Books WHERE totalCopies = 1').get().c;
    const multiCopyCount = seededDb.prepare('SELECT COUNT(*) AS c FROM Books WHERE totalCopies > 1').get().c;
    assert.equal(userCount, 3);
    assert.equal(librarianCount, 1);
    assert.equal(memberCount, 2);
    assert.equal(bookCount, 12);
    assert.ok(singleCopyCount >= 1);
    assert.ok(multiCopyCount >= 1);
    console.log('PASS 3: Seed script is idempotent (1 librarian, 2 members, 12 books)');

    // Start HTTP server on ephemeral port
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', resolve);
    });
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}/api`;

    const api = async (endpoint, { method = 'GET', userId, body } = {}) => {
      const headers = {};
      if (userId !== undefined) headers['x-user-id'] = String(userId);
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      const res = await fetch(`${baseUrl}${endpoint}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const data = await res.json();
      return { status: res.status, data };
    };

    // Fetch users
    const usersRes = await api('/users');
    assert.equal(usersRes.status, 200);
    const librarian = usersRes.data.find((u) => u.role === 'librarian');
    const members = usersRes.data.filter((u) => u.role === 'member');
    const member1 = members[0];
    const member2 = members[1];
    assert.ok(librarian && member1 && member2);
    assert.ok(typeof member1._id === 'string');

    // 4. Book search works
    const allBooksRes = await api('/books');
    assert.equal(allBooksRes.status, 200);
    assert.equal(allBooksRes.data.length, 12);

    const titleSearchRes = await api('/books?search=clockwork');
    assert.equal(titleSearchRes.status, 200);
    assert.equal(titleSearchRes.data.length, 1);
    assert.equal(titleSearchRes.data[0].title, 'The Clockwork Orchard');

    const authorSearchRes = await api('/books?search=takahashi');
    assert.equal(authorSearchRes.status, 200);
    assert.equal(authorSearchRes.data.length, 1);
    assert.equal(authorSearchRes.data[0].author, 'Sora Takahashi');
    console.log('PASS 4: Book search works by title and author');

    // Identify single-copy and multi-copy books
    const singleCopyBooks = allBooksRes.data.filter((b) => b.totalCopies === 1);
    const multiCopyBooks = allBooksRes.data.filter((b) => b.totalCopies >= 2);
    assert.ok(singleCopyBooks.length >= 4);
    assert.ok(multiCopyBooks.length >= 2);

    // 5 & 8. Borrowing works and due date is exactly 14 days after borrowing
    const borrow1 = await api('/loans', {
      method: 'POST',
      userId: member1._id,
      body: { userId: member1._id, bookId: multiCopyBooks[0]._id },
    });
    assert.equal(borrow1.status, 201);
    assert.equal(borrow1.data.isOverdue, false);
    assert.equal(borrow1.data.returnDate, null);
    assert.equal(borrow1.data.bookId._id, multiCopyBooks[0]._id);
    assert.equal(borrow1.data.userId._id, member1._id);

    const diffMs = new Date(borrow1.data.dueDate).getTime() - new Date(borrow1.data.borrowDate).getTime();
    assert.equal(diffMs, 14 * 24 * 60 * 60 * 1000, 'Due date must be exactly 14 days after borrowDate');

    const booksAfterBorrow1 = await api('/books');
    const updatedMultiBook = booksAfterBorrow1.data.find((b) => b._id === multiCopyBooks[0]._id);
    assert.equal(updatedMultiBook.availableCopies, multiCopyBooks[0].totalCopies - 1);
    console.log('PASS 5 & 8: Borrowing works, updates availableCopies, and dueDate is +14 days');

    // 6. Four-book borrowing attempt is rejected (member1 borrows 2 more, then 4th fails)
    const borrow2 = await api('/loans', {
      method: 'POST',
      userId: member1._id,
      body: { userId: member1._id, bookId: singleCopyBooks[0]._id },
    });
    assert.equal(borrow2.status, 201);

    const borrow3 = await api('/loans', {
      method: 'POST',
      userId: member1._id,
      body: { userId: member1._id, bookId: singleCopyBooks[1]._id },
    });
    assert.equal(borrow3.status, 201);

    const borrow4 = await api('/loans', {
      method: 'POST',
      userId: member1._id,
      body: { userId: member1._id, bookId: singleCopyBooks[2]._id },
    });
    assert.equal(borrow4.status, 400);
    assert.match(borrow4.data.message, /more than 3 active loans/i);
    console.log('PASS 6: Fourth active loan attempt rejected');

    // 7. Borrowing unavailable books is rejected
    const unavailableBorrow = await api('/loans', {
      method: 'POST',
      userId: member2._id,
      body: { userId: member2._id, bookId: singleCopyBooks[0]._id },
    });
    assert.equal(unavailableBorrow.status, 400);
    assert.match(unavailableBorrow.data.message, /No available copies/i);
    console.log('PASS 7: Borrowing unavailable book rejected');

    // 10. Member cannot return another member's book
    const unauthorizedReturn = await api(`/loans/${borrow2.data._id}/return`, {
      method: 'POST',
      userId: member2._id,
      body: {},
    });
    assert.equal(unauthorizedReturn.status, 403);
    console.log('PASS 10: Member cannot return another member book');

    // 9. Member can return their own book (and duplicate return fails)
    const memberReturn = await api(`/loans/${borrow2.data._id}/return`, {
      method: 'POST',
      userId: member1._id,
      body: {},
    });
    assert.equal(memberReturn.status, 200);
    assert.ok(memberReturn.data.returnDate !== null);

    const dupReturn = await api(`/loans/${borrow2.data._id}/return`, {
      method: 'POST',
      userId: member1._id,
      body: {},
    });
    assert.equal(dupReturn.status, 400);
    console.log('PASS 9: Member can return own book and duplicate return is rejected');

    // 11. Librarian can return any active loan
    const libLoansRes = await api('/loans', { userId: librarian._id });
    assert.equal(libLoansRes.status, 200);
    assert.ok(libLoansRes.data.some((l) => l._id === borrow3.data._id));

    const libReturn = await api(`/loans/${borrow3.data._id}/librarian-return`, {
      method: 'POST',
      userId: librarian._id,
      body: {},
    });
    assert.equal(libReturn.status, 200);
    assert.ok(libReturn.data.returnDate !== null);
    console.log('PASS 11: Librarian can view and return any active loan');

    // 12. Overdue status works (set borrow1 dueDate to the past in SQLite and verify dynamic calculation)
    const pastDueDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
    getDB().prepare('UPDATE Loans SET dueDate = ? WHERE id = ?').run(pastDueDate, Number(borrow1.data._id));

    const myLoansAfterOverdue = await api(`/loans/my/${member1._id}`, { userId: member1._id });
    assert.equal(myLoansAfterOverdue.status, 200);
    const overdueLoan = myLoansAfterOverdue.data.find((l) => l._id === borrow1.data._id);
    assert.equal(overdueLoan.isOverdue, true, 'Active loan past dueDate must have isOverdue = true');

    const libLoansAfterOverdue = await api('/loans', { userId: librarian._id });
    assert.equal(libLoansAfterOverdue.status, 200);
    const libOverdueLoan = libLoansAfterOverdue.data.find((l) => l._id === borrow1.data._id);
    assert.equal(libOverdueLoan.isOverdue, true);

    // Returning overdue loan clears isOverdue
    const returnedOverdue = await api(`/loans/${borrow1.data._id}/return`, {
      method: 'POST',
      userId: member1._id,
      body: {},
    });
    assert.equal(returnedOverdue.status, 200);
    assert.equal(returnedOverdue.data.isOverdue, false);
    console.log('PASS 12: Overdue status works dynamically');

    // 13. Concurrent borrowing of the last copy allows only one successful request
    const lastCopyBook = singleCopyBooks[3];
    const concurrentResults = await Promise.all([
      api('/loans', {
        method: 'POST',
        userId: member1._id,
        body: { userId: member1._id, bookId: lastCopyBook._id },
      }),
      api('/loans', {
        method: 'POST',
        userId: member2._id,
        body: { userId: member2._id, bookId: lastCopyBook._id },
      }),
      api('/loans', {
        method: 'POST',
        userId: member1._id,
        body: { userId: member1._id, bookId: lastCopyBook._id },
      }),
    ]);

    const successes = concurrentResults.filter((r) => r.status === 201);
    const failures = concurrentResults.filter((r) => r.status === 400);
    assert.equal(successes.length, 1, 'Exactly one concurrent borrow of the last copy should succeed');
    assert.equal(failures.length, 2, 'Remaining concurrent borrows of the last copy should fail');

    const booksFinal = await api('/books');
    const finalLastCopy = booksFinal.data.find((b) => b._id === lastCopyBook._id);
    assert.equal(finalLastCopy.availableCopies, 0);
    console.log('PASS 13: Concurrent borrowing of last copy allows only 1 winner');

    console.log('ALL_BACKEND_TESTS_PASSED');
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    closeDB();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
};

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
