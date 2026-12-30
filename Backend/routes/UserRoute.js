const express = require('express');
const users = require('../controllers/userController');
const { requireDatabase, requireAuth } = require('../middleware/userMiddleware');
const { authLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

router.use(requireDatabase);

router.post('/signup', authLimiter, users.signup);
router.post('/login', authLimiter, users.login);

router.get('/', requireAuth, users.getProfile);
router.put('/:id', requireAuth, users.updateUser);
router.delete('/:id', requireAuth, users.deleteUser);

module.exports = router;
