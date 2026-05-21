import mongoose from 'mongoose';

const forumPostSchema = new mongoose.Schema({
  // Category
  categoryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ForumCategory',
    required: true
  },

  // Author
  authorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Author's social profile (for display name preference)
  authorProfileId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SocialProfile'
  },

  // Post title
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },

  // Post content (markdown supported)
  content: {
    type: String,
    required: true,
    maxlength: 50000
  },

  // Tags for filtering
  tags: [{
    type: String,
    lowercase: true,
    trim: true
  }],

  // Post type
  postType: {
    type: String,
    enum: ['discussion', 'question', 'announcement', 'guide', 'success_story'],
    default: 'discussion'
  },

  // Moderation
  isPinned: {
    type: Boolean,
    default: false
  },
  isLocked: {
    type: Boolean,
    default: false
  },
  isHidden: {
    type: Boolean,
    default: false
  },
  hiddenReason: String,

  // Stats
  viewCount: {
    type: Number,
    default: 0
  },
  replyCount: {
    type: Number,
    default: 0
  },
  upvotes: {
    type: Number,
    default: 0
  },
  downvotes: {
    type: Number,
    default: 0
  },

  // Users who voted (to prevent duplicate votes)
  voters: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    vote: {
      type: Number,
      enum: [-1, 1]
    }
  }],

  // Bookmarks
  bookmarkedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],

  // Last activity
  lastReplyAt: Date,
  lastReplyBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // For questions - mark accepted answer
  hasAcceptedAnswer: {
    type: Boolean,
    default: false
  },
  acceptedAnswerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ForumReply'
  },

  // Edit tracking
  isEdited: {
    type: Boolean,
    default: false
  },
  editHistory: [{
    content: String,
    editedAt: Date
  }],

  // Display preferences
  showRealName: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes
forumPostSchema.index({ categoryId: 1, createdAt: -1 });
forumPostSchema.index({ authorId: 1 });
forumPostSchema.index({ tags: 1 });
forumPostSchema.index({ isPinned: -1, lastReplyAt: -1 });
forumPostSchema.index({ title: 'text', content: 'text' });

// Get posts for a category with pagination
forumPostSchema.statics.getForCategory = async function(categoryId, options = {}) {
  const { limit = 20, skip = 0, sortBy = 'recent' } = options;
  
  const query = {
    categoryId,
    isHidden: { $ne: true }
  };
  
  let sort;
  switch (sortBy) {
    case 'popular':
      sort = { upvotes: -1, replyCount: -1 };
      break;
    case 'unanswered':
      query.replyCount = 0;
      sort = { createdAt: -1 };
      break;
    case 'recent':
    default:
      sort = { isPinned: -1, lastReplyAt: -1, createdAt: -1 };
  }
  
  return this.find(query)
    .sort(sort)
    .skip(skip)
    .limit(limit)
    .populate('authorId', 'email profile')
    .populate('authorProfileId', 'displayName handle avatar badges')
    .populate('categoryId', 'name slug');
};

// Search posts
forumPostSchema.statics.search = async function(searchTerm, options = {}) {
  const { limit = 20, skip = 0, categoryId } = options;
  
  const query = {
    $text: { $search: searchTerm },
    isHidden: { $ne: true }
  };
  
  if (categoryId) {
    query.categoryId = categoryId;
  }
  
  return this.find(query, { score: { $meta: 'textScore' } })
    .sort({ score: { $meta: 'textScore' } })
    .skip(skip)
    .limit(limit)
    .populate('authorProfileId', 'displayName handle avatar');
};

// Increment view count
forumPostSchema.methods.incrementViews = async function() {
  this.viewCount += 1;
  return this.save();
};

export default mongoose.model('ForumPost', forumPostSchema);

