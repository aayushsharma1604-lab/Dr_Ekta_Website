/**
 * Account controller - manage the admin panel's sign-in accounts.
 * Every account has the same access, so each change asks for the signed-in
 * user's current password.
 */
const { body } = require('express-validator');
const { asyncHandler, AppError, NotFoundError, ConflictError } = require('../middlewares/errorHandler.middleware');
const { validators, handleValidationErrors } = require('../middlewares/validate.middleware');
const { User, RefreshToken } = require('../models');

const summary = (user, currentId) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  lastLogin: user.lastLogin || null,
  isCurrent: String(user._id) === String(currentId)
});

// 422, not 401: a 401 would make the admin panel treat the session as expired.
const confirmPassword = async (req) => {
  const me = await User.findById(req.user._id).select('+passwordHash');
  if (!(await me.comparePassword(req.body.currentPassword))) {
    throw new AppError('Your current password is incorrect', 422, 'VALIDATION_ERROR');
  }
  return me;
};

const currentPasswordRule = body('currentPassword').isString().notEmpty().withMessage('Current password required');
// bcrypt ignores everything past 72 bytes
const newPasswordRule = (field) => body(field)
  .isString()
  .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
  .custom((value) => Buffer.byteLength(String(value)) <= 72).withMessage('Password is too long');

const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: 1 });
  res.json({ items: users.map((user) => summary(user, req.user._id)) });
});

const createUser = asyncHandler(async (req, res) => {
  await confirmPassword(req);
  const { name, email, password } = req.body;
  if (await User.exists({ email })) {
    throw new ConflictError('An account with this email already exists');
  }
  const user = await User.create({ name, email, passwordHash: password });
  res.status(201).json(summary(user, req.user._id));
});

const changePassword = asyncHandler(async (req, res) => {
  const me = await confirmPassword(req);
  me.passwordHash = req.body.newPassword;
  await me.save();
  // Every signed-in device has to sign in again with the new password.
  await RefreshToken.deleteMany({ userId: me._id });
  res.json({ message: 'Password changed' });
});

const deleteUser = asyncHandler(async (req, res) => {
  await confirmPassword(req);
  const user = await User.findById(req.params.id);
  if (!user) throw new NotFoundError('Account not found');

  const othersActive = await User.countDocuments({ _id: { $ne: user._id }, status: 'active' });
  if (othersActive === 0) {
    throw new AppError('You cannot delete the only account. Add another one first.', 409, 'CONFLICT_ERROR');
  }

  await user.deleteOne();
  await RefreshToken.deleteMany({ userId: user._id });
  res.json({ message: 'Account deleted' });
});

module.exports = {
  listUsers,
  createUser: [
    currentPasswordRule,
    body('name').isString().trim().isLength({ min: 1, max: 100 }).withMessage('Name required'),
    // Normalised exactly like the login form, or the account could not sign in
    body('email').trim().isEmail().withMessage('Valid email required').normalizeEmail({ gmail_remove_dots: false }),
    newPasswordRule('password'),
    handleValidationErrors,
    createUser
  ],
  changePassword: [currentPasswordRule, newPasswordRule('newPassword'), handleValidationErrors, changePassword],
  deleteUser: [validators.objectId(), currentPasswordRule, handleValidationErrors, deleteUser]
};
