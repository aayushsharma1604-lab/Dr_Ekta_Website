/**
 * PressMention controller - "In the Media" entries
 */
const { asyncHandler, NotFoundError } = require('../middlewares/errorHandler.middleware');
const { validators } = require('../middlewares/validate.middleware');
const { PressMention } = require('../models');

const FIELDS = ['type', 'title', 'publication', 'date', 'url', 'image', 'excerpt', 'featured', 'status'];

const pick = (body) => Object.fromEntries(
  FIELDS.filter((field) => body[field] !== undefined).map((field) => [field, body[field]])
);

const pageOptions = (query) => ({
  page: parseInt(query.page, 10) || 1,
  limit: parseInt(query.limit, 10) || 20
});

const findOrFail = async (id) => {
  const mention = await PressMention.findById(id);
  if (!mention) throw new NotFoundError('Press mention not found');
  return mention;
};

const getPublicPressMentions = asyncHandler(async (req, res) => {
  res.json(await PressMention.paginate({ status: 'published' }, pageOptions(req.query)));
});

const getAdminPressMentions = asyncHandler(async (req, res) => {
  res.json(await PressMention.paginate({}, pageOptions(req.query)));
});

const getPressMention = asyncHandler(async (req, res) => {
  const mention = await findOrFail(req.params.id);
  res.json(await mention.populate('image'));
});

const createPressMention = asyncHandler(async (req, res) => {
  const mention = await PressMention.create({ ...pick(req.body), createdBy: req.user._id });
  res.status(201).json(mention);
});

const updatePressMention = asyncHandler(async (req, res) => {
  const mention = await findOrFail(req.params.id);
  mention.set(pick(req.body));
  res.json(await mention.save());
});

const deletePressMention = asyncHandler(async (req, res) => {
  const mention = await findOrFail(req.params.id);
  await mention.deleteOne();
  res.json({ message: 'Press mention deleted successfully' });
});

module.exports = {
  getPublicPressMentions: [validators.pagination, getPublicPressMentions],
  getAdminPressMentions: [validators.pagination, getAdminPressMentions],
  getPressMention: [validators.objectId(), getPressMention],
  createPressMention: [validators.pressMention, createPressMention],
  updatePressMention: [validators.objectId(), validators.pressMentionUpdate, updatePressMention],
  deletePressMention: [validators.objectId(), deletePressMention]
};
