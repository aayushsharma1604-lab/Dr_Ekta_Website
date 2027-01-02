/**
 * Account routes - admin sign-in accounts (all protected)
 */
const express = require('express');
const { authMiddleware } = require('../middlewares/auth.middleware');
const { createRateLimiter } = require('../middlewares/rateLimit.middleware');
const controller = require('../controllers/accountController');

const router = express.Router();
router.use(authMiddleware);

// Limits guessing of the current password from a signed-in session
const changeLimiter = createRateLimiter({ max: 30, windowMs: 900000 });

router.get('/users', controller.listUsers);
router.post('/users', changeLimiter, controller.createUser);
router.delete('/users/:id', changeLimiter, controller.deleteUser);
router.put('/password', changeLimiter, controller.changePassword);

module.exports = router;
