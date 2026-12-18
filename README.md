# Library Management System

A simple library management application built using Angular, Node.js, Express, and SQLite.

## Tech Stack
- Angular 19
- TypeScript
- Node.js
- Express.js
- SQLite (`better-sqlite3`)

## Features
- Browse and search books by title or author.
- Check available book copies.
- Borrow and return books.
- View borrowed books and due dates.
- Track overdue books.
- Librarian can view and return all active loans.
- Maximum 3 active loans per member.
- Loan period of 14 days.

## Project Structure

```text
Incred/
├── backend/
├── frontend/
└── README.md
```

## How to Run

No external database installation or credentials are required. The SQLite database (`backend/data/library.db`) and its tables are created automatically on startup.

### Backend

```bash
cd backend
npm install
npm run seed
npm run dev
```

*(You can also run `npm start` instead of `npm run dev`, and `node scripts/seed.js` instead of `npm run seed`. Running the seed script multiple times is safe and will not create duplicate records.)*

### Frontend

Open another terminal:

```bash
cd frontend
npm install
npm start
```

Open `http://localhost:4200`.

## Mock Users

| Name | Role |
|---|---|
| Clara Vance | Librarian |
| Arjun Mehta | Member |
| Maya Lin | Member |

## AI Usage

- ChatGPT: Planning, debugging, and code assistance.
- Antigravity: Frontend UI and component generation.
- AI-generated code was reviewed and modified during development.

## GitHub

[View Repository](https://github.com/siddheshnarkar76/Incred)
