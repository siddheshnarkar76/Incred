const express = require('express');
const loanController = require('../controllers/loanController');
const { requireRole } = require('../middleware/roleMiddleware');
const { validateParamId } = require('../middleware/validateObjectId');

const router = express.Router();

router.post('/', requireRole('member'), loanController.borrowBook);
router.get(
  '/my/:userId',
  validateParamId('userId'),
  requireRole('member'),
  loanController.getMyLoans
);
router.get('/', requireRole('librarian'), loanController.getAllActiveLoans);
router.post(
  '/:id/return',
  validateParamId('id'),
  requireRole('member'),
  loanController.returnByMember
);
router.post(
  '/:id/librarian-return',
  validateParamId('id'),
  requireRole('librarian'),
  loanController.returnByLibrarian
);

module.exports = router;
