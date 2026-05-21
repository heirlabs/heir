import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import { kycRequired, moderatorRequired } from '../middleware/kycRequired.js';
import ForumCategory from '../models/ForumCategory.js';
import ForumPost from '../models/ForumPost.js';
import ForumReply from '../models/ForumReply.js';
import SocialProfile from '../models/SocialProfile.js';

const router = express.Router();

// ============================================
// CATEGORY ROUTES
// ============================================

/**
 * GET /api/forums/categories
 * Get all forum categories
 */
router.get('/categories', verifyAuth, kycRequired, async (req, res) => {
  try {
    const categories = await ForumCategory.getHierarchy();
    res.json({ categories });
  } catch (err) {
    console.error('Error fetching categories:', err);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

/**
 * GET /api/forums/categories/:slug
 * Get category by slug with posts
 */
router.get('/categories/:slug', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { slug } = req.params;
    const { page = 1, limit = 20, sortBy = 'recent' } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const category = await ForumCategory.findOne({ slug, isActive: true })
      .populate('moderators', 'email profile');
    
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }
    
    const posts = await ForumPost.getForCategory(category._id, {
      limit: parseInt(limit),
      skip,
      sortBy
    });
    
    const total = await ForumPost.countDocuments({ 
      categoryId: category._id,
      isHidden: { $ne: true }
    });
    
    res.json({
      category,
      posts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    console.error('Error fetching category:', err);
    res.status(500).json({ error: 'Failed to fetch category' });
  }
});

// ============================================
// POST ROUTES
// ============================================

/**
 * GET /api/forums/posts/:id
 * Get single post with replies
 */
router.get('/posts/:id', verifyAuth, kycRequired, async (req, res) => {
  try {
    const post = await ForumPost.findById(req.params.id)
      .populate('authorId', 'email profile')
      .populate('authorProfileId', 'displayName handle avatar badges')
      .populate('categoryId', 'name slug');
    
    if (!post || post.isHidden) {
      return res.status(404).json({ error: 'Post not found' });
    }
    
    // Increment view count
    await post.incrementViews();
    
    // Get replies
    const { sortBy = 'oldest' } = req.query;
    const replies = await ForumReply.getForPost(post._id, { sortBy });
    
    // Check if user has voted
    const userVote = post.voters.find(
      v => v.userId.toString() === req.user._id.toString()
    );
    const isBookmarked = post.bookmarkedBy.includes(req.user._id);
    const isAuthor = post.authorId._id.toString() === req.user._id.toString();
    
    res.json({
      post: {
        ...post.toObject(),
        userVote: userVote?.vote || 0,
        isBookmarked,
        isAuthor
      },
      replies
    });
  } catch (err) {
    console.error('Error fetching post:', err);
    res.status(500).json({ error: 'Failed to fetch post' });
  }
});

/**
 * POST /api/forums/posts
 * Create a new post
 */
router.post('/posts', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { categoryId, title, content, tags, postType = 'discussion', showRealName = true } = req.body;
    
    if (!categoryId || !title?.trim() || !content?.trim()) {
      return res.status(400).json({ error: 'Category, title, and content are required' });
    }
    
    // Verify category exists
    const category = await ForumCategory.findById(categoryId);
    if (!category || !category.isActive) {
      return res.status(404).json({ error: 'Category not found' });
    }
    
    // Check if advisors-only category
    if (category.advisorsOnly) {
      const AdvisorProfile = (await import('../models/AdvisorProfile.js')).default;
      const advisorProfile = await AdvisorProfile.findOne({
        userId: req.user._id,
        verificationStatus: 'verified'
      });
      
      if (!advisorProfile) {
        return res.status(403).json({ error: 'This category is for verified advisors only' });
      }
    }
    
    // Get user's social profile
    const socialProfile = await SocialProfile.findOne({ userId: req.user._id });
    
    const post = await ForumPost.create({
      categoryId,
      authorId: req.user._id,
      authorProfileId: socialProfile?._id,
      title: title.trim(),
      content: content.trim(),
      tags: tags?.map(t => t.toLowerCase().trim()) || [],
      postType,
      showRealName,
      lastReplyAt: new Date()
    });
    
    // Update category stats
    await ForumCategory.findByIdAndUpdate(categoryId, {
      $inc: { 'stats.postCount': 1 },
      lastPostAt: new Date(),
      lastPostBy: req.user._id
    });
    
    // Update user's post count
    if (socialProfile) {
      await SocialProfile.findByIdAndUpdate(socialProfile._id, {
        $inc: { 'stats.postCount': 1 }
      });
    }
    
    await post.populate('categoryId', 'name slug');
    
    res.status(201).json({ post });
  } catch (err) {
    console.error('Error creating post:', err);
    res.status(500).json({ error: 'Failed to create post' });
  }
});

/**
 * PUT /api/forums/posts/:id
 * Update a post
 */
router.put('/posts/:id', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { title, content, tags } = req.body;
    
    const post = await ForumPost.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }
    
    // Only author can edit
    if (post.authorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to edit this post' });
    }
    
    // Check if post is locked
    if (post.isLocked) {
      return res.status(403).json({ error: 'Post is locked and cannot be edited' });
    }
    
    // Save edit history
    post.editHistory.push({
      content: post.content,
      editedAt: new Date()
    });
    
    post.title = title?.trim() || post.title;
    post.content = content?.trim() || post.content;
    post.tags = tags?.map(t => t.toLowerCase().trim()) || post.tags;
    post.isEdited = true;
    
    await post.save();
    
    res.json({ post });
  } catch (err) {
    console.error('Error updating post:', err);
    res.status(500).json({ error: 'Failed to update post' });
  }
});

/**
 * DELETE /api/forums/posts/:id
 * Delete a post (soft delete)
 */
router.delete('/posts/:id', verifyAuth, kycRequired, async (req, res) => {
  try {
    const post = await ForumPost.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }
    
    // Only author or admin can delete
    const isAuthor = post.authorId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin' || req.user.role === 'god';
    
    if (!isAuthor && !isAdmin) {
      return res.status(403).json({ error: 'Not authorized to delete this post' });
    }
    
    post.isHidden = true;
    post.hiddenReason = isAdmin ? 'Removed by moderator' : 'Deleted by author';
    await post.save();
    
    // Update category stats
    await ForumCategory.findByIdAndUpdate(post.categoryId, {
      $inc: { 'stats.postCount': -1 }
    });
    
    res.json({ message: 'Post deleted' });
  } catch (err) {
    console.error('Error deleting post:', err);
    res.status(500).json({ error: 'Failed to delete post' });
  }
});

/**
 * POST /api/forums/posts/:id/vote
 * Upvote or downvote a post
 */
router.post('/posts/:id/vote', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { vote } = req.body; // 1 for upvote, -1 for downvote, 0 to remove vote
    
    if (![1, -1, 0].includes(vote)) {
      return res.status(400).json({ error: 'Invalid vote value' });
    }
    
    const post = await ForumPost.findById(req.params.id);
    
    if (!post || post.isHidden) {
      return res.status(404).json({ error: 'Post not found' });
    }
    
    // Find existing vote
    const existingVoteIndex = post.voters.findIndex(
      v => v.userId.toString() === req.user._id.toString()
    );
    
    if (existingVoteIndex > -1) {
      const oldVote = post.voters[existingVoteIndex].vote;
      
      if (vote === 0) {
        // Remove vote
        post.voters.splice(existingVoteIndex, 1);
        if (oldVote === 1) post.upvotes--;
        else post.downvotes--;
      } else if (oldVote !== vote) {
        // Change vote
        post.voters[existingVoteIndex].vote = vote;
        if (vote === 1) {
          post.upvotes++;
          post.downvotes--;
        } else {
          post.upvotes--;
          post.downvotes++;
        }
      }
    } else if (vote !== 0) {
      // New vote
      post.voters.push({ userId: req.user._id, vote });
      if (vote === 1) post.upvotes++;
      else post.downvotes++;
    }
    
    await post.save();
    
    res.json({ 
      upvotes: post.upvotes, 
      downvotes: post.downvotes,
      userVote: vote
    });
  } catch (err) {
    console.error('Error voting:', err);
    res.status(500).json({ error: 'Failed to vote' });
  }
});

/**
 * POST /api/forums/posts/:id/bookmark
 * Bookmark or unbookmark a post
 */
router.post('/posts/:id/bookmark', verifyAuth, kycRequired, async (req, res) => {
  try {
    const post = await ForumPost.findById(req.params.id);
    
    if (!post || post.isHidden) {
      return res.status(404).json({ error: 'Post not found' });
    }
    
    const isBookmarked = post.bookmarkedBy.includes(req.user._id);
    
    if (isBookmarked) {
      post.bookmarkedBy = post.bookmarkedBy.filter(
        id => id.toString() !== req.user._id.toString()
      );
    } else {
      post.bookmarkedBy.push(req.user._id);
    }
    
    await post.save();
    
    res.json({ isBookmarked: !isBookmarked });
  } catch (err) {
    console.error('Error bookmarking:', err);
    res.status(500).json({ error: 'Failed to bookmark' });
  }
});

// ============================================
// REPLY ROUTES
// ============================================

/**
 * POST /api/forums/posts/:id/replies
 * Add a reply to a post
 */
router.post('/posts/:id/replies', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { content, parentReplyId, showRealName = true } = req.body;
    
    if (!content?.trim()) {
      return res.status(400).json({ error: 'Content is required' });
    }
    
    const post = await ForumPost.findById(req.params.id);
    
    if (!post || post.isHidden) {
      return res.status(404).json({ error: 'Post not found' });
    }
    
    if (post.isLocked) {
      return res.status(403).json({ error: 'Post is locked and cannot receive replies' });
    }
    
    // Get user's social profile
    const socialProfile = await SocialProfile.findOne({ userId: req.user._id });
    
    // Calculate depth for threaded replies
    let depth = 0;
    if (parentReplyId) {
      const parentReply = await ForumReply.findById(parentReplyId);
      if (parentReply) {
        depth = Math.min(parentReply.depth + 1, 3); // Max 3 levels
      }
    }
    
    const reply = await ForumReply.create({
      postId: post._id,
      authorId: req.user._id,
      authorProfileId: socialProfile?._id,
      content: content.trim(),
      parentReplyId: parentReplyId || null,
      depth,
      showRealName
    });
    
    // Update post
    post.replyCount++;
    post.lastReplyAt = new Date();
    post.lastReplyBy = req.user._id;
    await post.save();
    
    // Update category stats
    await ForumCategory.findByIdAndUpdate(post.categoryId, {
      $inc: { 'stats.replyCount': 1 }
    });
    
    await reply.populate('authorId', 'email profile');
    await reply.populate('authorProfileId', 'displayName handle avatar badges');
    
    res.status(201).json({ reply });
  } catch (err) {
    console.error('Error creating reply:', err);
    res.status(500).json({ error: 'Failed to create reply' });
  }
});

/**
 * PUT /api/forums/replies/:id
 * Update a reply
 */
router.put('/replies/:id', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { content } = req.body;
    
    const reply = await ForumReply.findById(req.params.id);
    
    if (!reply || reply.isHidden) {
      return res.status(404).json({ error: 'Reply not found' });
    }
    
    if (reply.authorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to edit this reply' });
    }
    
    // Save edit history
    reply.editHistory.push({
      content: reply.content,
      editedAt: new Date()
    });
    
    reply.content = content.trim();
    reply.isEdited = true;
    reply.editedAt = new Date();
    
    await reply.save();
    
    res.json({ reply });
  } catch (err) {
    console.error('Error updating reply:', err);
    res.status(500).json({ error: 'Failed to update reply' });
  }
});

/**
 * DELETE /api/forums/replies/:id
 * Delete a reply
 */
router.delete('/replies/:id', verifyAuth, kycRequired, async (req, res) => {
  try {
    const reply = await ForumReply.findById(req.params.id);
    
    if (!reply) {
      return res.status(404).json({ error: 'Reply not found' });
    }
    
    const isAuthor = reply.authorId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin' || req.user.role === 'god';
    
    if (!isAuthor && !isAdmin) {
      return res.status(403).json({ error: 'Not authorized to delete this reply' });
    }
    
    reply.isHidden = true;
    reply.hiddenReason = isAdmin ? 'Removed by moderator' : 'Deleted by author';
    await reply.save();
    
    // Update post reply count
    await ForumPost.findByIdAndUpdate(reply.postId, {
      $inc: { replyCount: -1 }
    });
    
    res.json({ message: 'Reply deleted' });
  } catch (err) {
    console.error('Error deleting reply:', err);
    res.status(500).json({ error: 'Failed to delete reply' });
  }
});

/**
 * POST /api/forums/replies/:id/vote
 * Vote on a reply
 */
router.post('/replies/:id/vote', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { vote, isHelpful } = req.body;
    
    const reply = await ForumReply.findById(req.params.id);
    
    if (!reply || reply.isHidden) {
      return res.status(404).json({ error: 'Reply not found' });
    }
    
    const existingVoteIndex = reply.voters.findIndex(
      v => v.userId.toString() === req.user._id.toString()
    );
    
    if (existingVoteIndex > -1) {
      const oldVote = reply.voters[existingVoteIndex];
      
      if (vote === 0) {
        reply.voters.splice(existingVoteIndex, 1);
        if (oldVote.vote === 1) reply.upvotes--;
        else if (oldVote.vote === -1) reply.downvotes--;
        if (oldVote.isHelpful) reply.helpfulVotes--;
      } else {
        if (oldVote.vote !== vote) {
          if (vote === 1) { reply.upvotes++; reply.downvotes--; }
          else { reply.upvotes--; reply.downvotes++; }
        }
        
        if (isHelpful !== undefined && oldVote.isHelpful !== isHelpful) {
          if (isHelpful) reply.helpfulVotes++;
          else reply.helpfulVotes--;
        }
        
        reply.voters[existingVoteIndex] = { 
          userId: req.user._id, 
          vote, 
          isHelpful: isHelpful || false 
        };
      }
    } else if (vote !== 0) {
      reply.voters.push({ userId: req.user._id, vote, isHelpful: isHelpful || false });
      if (vote === 1) reply.upvotes++;
      else reply.downvotes++;
      if (isHelpful) reply.helpfulVotes++;
    }
    
    await reply.save();
    
    // Update author's helpful votes stat
    if (isHelpful !== undefined) {
      const authorProfile = await SocialProfile.findOne({ userId: reply.authorId });
      if (authorProfile) {
        await SocialProfile.findByIdAndUpdate(authorProfile._id, {
          $inc: { 'stats.helpfulVotes': isHelpful ? 1 : -1 }
        });
      }
    }
    
    res.json({
      upvotes: reply.upvotes,
      downvotes: reply.downvotes,
      helpfulVotes: reply.helpfulVotes
    });
  } catch (err) {
    console.error('Error voting on reply:', err);
    res.status(500).json({ error: 'Failed to vote' });
  }
});

/**
 * POST /api/forums/replies/:id/accept
 * Mark reply as accepted answer (only post author can do this)
 */
router.post('/replies/:id/accept', verifyAuth, kycRequired, async (req, res) => {
  try {
    const reply = await ForumReply.findById(req.params.id);
    
    if (!reply || reply.isHidden) {
      return res.status(404).json({ error: 'Reply not found' });
    }
    
    const post = await ForumPost.findById(reply.postId);
    
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }
    
    // Only post author can accept answer
    if (post.authorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Only post author can accept an answer' });
    }
    
    // Only for question posts
    if (post.postType !== 'question') {
      return res.status(400).json({ error: 'Only question posts can have accepted answers' });
    }
    
    await reply.markAsAccepted();
    
    res.json({ message: 'Answer accepted', reply });
  } catch (err) {
    console.error('Error accepting answer:', err);
    res.status(500).json({ error: 'Failed to accept answer' });
  }
});

// ============================================
// SEARCH ROUTES
// ============================================

/**
 * GET /api/forums/search
 * Search posts
 */
router.get('/search', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { q, categoryId, page = 1, limit = 20 } = req.query;
    
    if (!q?.trim()) {
      return res.status(400).json({ error: 'Search query required' });
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const posts = await ForumPost.search(q, {
      categoryId,
      limit: parseInt(limit),
      skip
    });
    
    res.json({ 
      posts,
      query: q
    });
  } catch (err) {
    console.error('Error searching:', err);
    res.status(500).json({ error: 'Failed to search' });
  }
});

/**
 * GET /api/forums/bookmarks
 * Get user's bookmarked posts
 */
router.get('/bookmarks', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const posts = await ForumPost.find({
      bookmarkedBy: req.user._id,
      isHidden: { $ne: true }
    })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('authorProfileId', 'displayName handle avatar')
      .populate('categoryId', 'name slug')
      .sort({ createdAt: -1 });
    
    res.json({ posts });
  } catch (err) {
    console.error('Error fetching bookmarks:', err);
    res.status(500).json({ error: 'Failed to fetch bookmarks' });
  }
});

export default router;

