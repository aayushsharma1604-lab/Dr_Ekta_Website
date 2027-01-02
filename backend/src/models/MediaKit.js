/**
 * MediaKit model - the single downloadable PDF on the website /media page.
 * The file is kept in MongoDB itself: it is capped at 4 MB, well under the
 * 16 MB document limit.
 */
const mongoose = require('mongoose');

const mediaKitSchema = new mongoose.Schema({
  key: { type: String, default: 'media-kit', unique: true },
  filename: { type: String, required: true, trim: true },
  size: { type: Number, required: true },
  data: { type: Buffer, required: true, select: false },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, {
  timestamps: true
});

module.exports = mongoose.model('MediaKit', mediaKitSchema);
