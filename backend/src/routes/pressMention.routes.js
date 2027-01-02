/**
 * PressMention routes - Public and admin (separate routers to avoid route conflicts)
 */
const express = require('express');
const { authMiddleware } = require('../middlewares/auth.middleware');
const { publicReadLimiter } = require('../middlewares/rateLimit.middleware');
const controller = require('../controllers/pressMentionController');

const publicRouter = express.Router();
publicRouter.get('/', publicReadLimiter, controller.getPublicPressMentions);

const adminRouter = express.Router();
adminRouter.use(authMiddleware);
adminRouter.get('/', controller.getAdminPressMentions);
adminRouter.get('/:id', controller.getPressMention);
adminRouter.post('/', controller.createPressMention);
adminRouter.put('/:id', controller.updatePressMention);
adminRouter.delete('/:id', controller.deletePressMention);

module.exports = {
  publicRouter,
  adminRouter
};
