import mongoose from 'mongoose';

const forumCategorySchema = new mongoose.Schema({
  // Category name
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    maxlength: 100
  },

  // URL-friendly slug
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },

  // Description
  description: {
    type: String,
    maxlength: 500,
    default: ''
  },

  // Icon (emoji or icon name)
  icon: {
    type: String,
    default: '💬'
  },

  // Display order
  order: {
    type: Number,
    default: 0
  },

  // Parent category for sub-forums
  parent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ForumCategory',
    default: null
  },

  // Moderators
  moderators: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],

  // Visibility
  isPublic: {
    type: Boolean,
    default: true
  },

  // Only verified advisors can post
  advisorsOnly: {
    type: Boolean,
    default: false
  },

  // Stats (cached)
  stats: {
    postCount: {
      type: Number,
      default: 0
    },
    replyCount: {
      type: Number,
      default: 0
    }
  },

  // Last activity
  lastPostAt: Date,
  lastPostBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // Status
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes
forumCategorySchema.index({ order: 1 });
forumCategorySchema.index({ parent: 1 });

// Get all active categories with hierarchy
forumCategorySchema.statics.getHierarchy = async function() {
  const categories = await this.find({ isActive: true })
    .sort({ order: 1 })
    .populate('moderators', 'email profile')
    .lean();
  
  // Build hierarchy
  const roots = [];
  const map = {};
  
  categories.forEach(cat => {
    map[cat._id] = { ...cat, children: [] };
  });
  
  categories.forEach(cat => {
    if (cat.parent) {
      map[cat.parent]?.children.push(map[cat._id]);
    } else {
      roots.push(map[cat._id]);
    }
  });
  
  return roots;
};

export default mongoose.model('ForumCategory', forumCategorySchema);

