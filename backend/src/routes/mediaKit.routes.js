/**
 * Media kit routes - public download and admin upload of one PDF
 */
const express = require('express');
const { authMiddleware } = require('../middlewares/auth.middleware');
const { publicReadLimiter } = require('../middlewares/rateLimit.middleware');
const { asyncHandler, AppError, NotFoundError } = require('../middlewares/errorHandler.middleware');
const { MediaKit } = require('../models');

// "Smaller than 4 MB": the largest accepted file is one byte under.
const MAX_BYTES = 4 * 1024 * 1024 - 1;
const QUERY = { key: 'media-kit' };

const info = (kit) => kit
  ? { exists: true, filename: kit.filename, size: kit.size, updatedAt: kit.updatedAt }
  : { exists: false };

const sendInfo = asyncHandler(async (req, res) => {
  res.json(info(await MediaKit.findOne(QUERY).lean()));
});

const download = asyncHandler(async (req, res) => {
  const kit = await MediaKit.findOne(QUERY).select('+data');
  if (!kit) throw new NotFoundError('Media kit not found');
  res.attachment(kit.filename);
  res.type('application/pdf').send(kit.data);
});

const readPdf = express.raw({ type: 'application/pdf', limit: MAX_BYTES });
const parsePdf = (req, res, next) => readPdf(req, res, (err) => {
  if (err && err.type === 'entity.too.large') {
    return next(new AppError('The PDF must be smaller than 4 MB', 413, 'FILE_TOO_LARGE'));
  }
  next(err);
});

const upload = asyncHandler(async (req, res) => {
  const data = req.body;
  if (!Buffer.isBuffer(data) || data.subarray(0, 5).toString() !== '%PDF-') {
    throw new AppError('Please upload a PDF file', 422, 'VALIDATION_ERROR');
  }

  let name = String(req.query.filename || '').replace(/[^\w .()-]/g, '').trim().slice(0, 100);
  if (!name.toLowerCase().endsWith('.pdf')) name = 'media-kit.pdf';

  const kit = await MediaKit.findOneAndUpdate(
    QUERY,
    { filename: name, size: data.length, data, updatedBy: req.user._id },
    { upsert: true, new: true }
  ).lean();
  res.json(info(kit));
});

const remove = asyncHandler(async (req, res) => {
  await MediaKit.deleteOne(QUERY);
  res.json(info(null));
});

const publicRouter = express.Router();
publicRouter.get('/', publicReadLimiter, download);
publicRouter.get('/info', publicReadLimiter, sendInfo);

const adminRouter = express.Router();
adminRouter.use(authMiddleware);
adminRouter.get('/', sendInfo);
adminRouter.put('/', parsePdf, upload);
adminRouter.delete('/', remove);

module.exports = { publicRouter, adminRouter };
