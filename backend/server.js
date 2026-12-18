const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { connectDB, closeDB } = require('./config/db');
const userRoutes = require('./routes/userRoutes');
const bookRoutes = require('./routes/bookRoutes');
const loanRoutes = require('./routes/loanRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

const createApp = () => {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.use('/api/users', userRoutes);
  app.use('/api/books', bookRoutes);
  app.use('/api/loans', loanRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

const PORT = process.env.PORT || 5000;

const startServer = () => {
  try {
    connectDB();
    const app = createApp();
    const server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

    const shutdown = () => {
      server.close(() => {
        closeDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);

    return server;
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = { createApp, startServer };
