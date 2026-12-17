# Library Management System

A simple library management application built using Angular, Node.js, Express, and MongoDB.

## Tech Stack
- Angular 19
- TypeScript
- Node.js
- Express.js
- MongoDB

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

### Backend

```bash
cd backend
npm install
```

Create a `.env` file inside `backend`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
```

Seed the database:

```bash
node scripts/seed.js
```

Start the server:

```bash
npm run dev
```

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
