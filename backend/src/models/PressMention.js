/**
 * PressMention model - "In the Media" entries shown on the website /media page
 */
const mongoose = require('mongoose');

const TYPES = ['article', 'podcast', 'magazine', 'video', 'award'];

const pressMentionSchema = new mongoose.Schema({
  type: { type: String, enum: TYPES, required: true },
  title: { type: String, required: true, trim: true, maxlength: 250 },
  publication: { type: String, required: true, trim: true, maxlength: 120 },
  date: { type: Date, required: true },
  url: { type: String, required: true, trim: true },
  image: { type: mongoose.Schema.Types.ObjectId, ref: 'MediaAsset', default: null },
  excerpt: { type: String, trim: true, maxlength: 600, default: '' },
  featured: { type: Boolean, default: false },
  status: { type: String, enum: ['draft', 'published'], default: 'draft', index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, {
  timestamps: true
});

pressMentionSchema.index({ status: 1, date: -1 });

/**
 * Paginated list, newest first
 * @param {Object} query - Mongo filter
 * @param {Object} options - { page, limit }
 * @returns {Promise<Object>} Paginated results
 */
pressMentionSchema.statics.paginate = async function(query, { page = 1, limit = 20 } = {}) {
  const [items, total] = await Promise.all([
    this.find(query)
      .sort({ date: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('image')
      .lean(),
    this.countDocuments(query)
  ]);

  return {
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  };
};

pressMentionSchema.statics.TYPES = TYPES;

module.exports = mongoose.model('PressMention', pressMentionSchema);
