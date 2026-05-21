import mongoose from 'mongoose';

const forumReplySchema = new mongoose.Schema({
  // Parent post
  postId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ForumPost',
    required: true
  },

  // Author
  authorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Author's social profile
  authorProfileId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SocialProfile'
  },

  // Reply content (markdown supported)
  content: {
    type: String,
    required: true,
    maxlength: 20000
  },

  // For threaded replies - parent reply
  parentReplyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ForumReply',
    default: null
  },

  // Nesting depth (max 3 levels)
  depth: {
    type: Number,
    default: 0,
    max: 3
  },

  // Voting
  upvotes: {
    type: Number,
    default: 0
  },
  downvotes: {
    type: Number,
    default: 0
  },
  helpfulVotes: {
    type: Number,
    default: 0
  },

  // Voters
  voters: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    vote: {
      type: Number,
      enum: [-1, 1]
    },
    isHelpful: Boolean
  }],

  // For Q&A posts - accepted answer
  isAcceptedAnswer: {
    type: Boolean,
    default: false
  },

  // Moderation
  isHidden: {
    type: Boolean,
    default: false
  },
  hiddenReason: String,

  // Edit tracking
  isEdited: {
    type: Boolean,
    default: false
  },
  editedAt: Date,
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
forumReplySchema.index({ postId: 1, createdAt: 1 });
forumReplySchema.index({ authorId: 1 });
forumReplySchema.index({ parentReplyId: 1 });
forumReplySchema.index({ isAcceptedAnswer: 1 });

// Get replies for a post
forumReplySchema.statics.getForPost = async function(postId, options = {}) {
  const { limit = 50, skip = 0, sortBy = 'oldest' } = options;
  
  const query = {
    postId,
    isHidden: { $ne: true }
  };
  
  let sort;
  switch (sortBy) {
    case 'newest':
      sort = { createdAt: -1 };
      break;
    case 'top':
      sort = { helpfulVotes: -1, upvotes: -1 };
      break;
    case 'oldest':
    default:
      sort = { createdAt: 1 };
  }
  
  const replies = await this.find(query)
    .sort(sort)
    .skip(skip)
    .limit(limit)
    .populate('authorId', 'email profile')
    .populate('authorProfileId', 'displayName handle avatar badges')
    .lean();
  
  // Build threaded structure
  return buildThreadedReplies(replies);
};

// Helper to build threaded reply structure
function buildThreadedReplies(replies) {
  const map = {};
  const roots = [];
  
  // Create map
  replies.forEach(reply => {
    map[reply._id] = { ...reply, children: [] };
  });
  
  // Build tree
  replies.forEach(reply => {
    if (reply.parentReplyId) {
      const parent = map[reply.parentReplyId];
      if (parent) {
        parent.children.push(map[reply._id]);
      } else {
        roots.push(map[reply._id]);
      }
    } else {
      roots.push(map[reply._id]);
    }
  });
  
  return roots;
}

// Mark as accepted answer
forumReplySchema.methods.markAsAccepted = async function() {
  // Unmark any existing accepted answer for this post
  await this.constructor.updateMany(
    { postId: this.postId, isAcceptedAnswer: true },
    { isAcceptedAnswer: false }
  );
  
  // Mark this one as accepted
  this.isAcceptedAnswer = true;
  await this.save();
  
  // Update the post
  const ForumPost = mongoose.model('ForumPost');
  await ForumPost.findByIdAndUpdate(this.postId, {
    hasAcceptedAnswer: true,
    acceptedAnswerId: this._id
  });
  
  return this;
};

export default mongoose.model('ForumReply', forumReplySchema);

