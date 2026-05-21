import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import { kycRequired, requireSocialProfile } from '../middleware/kycRequired.js';
import Message from '../models/Message.js';
import Conversation from '../models/Conversation.js';
import Connection from '../models/Connection.js';
import SocialProfile from '../models/SocialProfile.js';
import vaultStatusWS from './websocket.js';
import NotificationDispatcher from '../services/notificationDispatcher.js';

const router = express.Router();

/**
 * GET /api/messages/conversations
 * Get user's conversations
 */
router.get('/conversations', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { page = 1, limit = 50, includeArchived = false } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const conversations = await Conversation.getForUser(req.user._id, {
      limit: parseInt(limit),
      skip,
      includeArchived: includeArchived === 'true'
    });
    
    // Enrich with social profiles and unread counts
    const enriched = await Promise.all(
      conversations.map(async (conv) => {
        const otherUserId = conv.participants.find(
          p => p._id.toString() !== req.user._id.toString()
        );
        
        const socialProfile = await SocialProfile.findOne({ 
          userId: otherUserId._id 
        });
        
        const unreadCount = conv.unreadCounts?.get(req.user._id.toString()) || 0;
        
        return {
          _id: conv._id,
          conversationId: conv.conversationId,
          otherUser: {
            _id: otherUserId._id,
            profile: otherUserId.profile,
            socialProfile: socialProfile?.toPublicProfile(true)
          },
          lastMessage: conv.lastMessage,
          unreadCount,
          updatedAt: conv.updatedAt
        };
      })
    );
    
    res.json({ conversations: enriched });
  } catch (err) {
    console.error('Error fetching conversations:', err);
    res.status(500).json({ error: 'Failed to fetch conversations' });
  }
});

/**
 * GET /api/messages/conversation/:userId
 * Get or create conversation with a user
 */
router.get('/conversation/:userId', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Check if user exists
    const otherProfile = await SocialProfile.findOne({ userId });
    
    if (!otherProfile) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Check messaging permissions
    const isBlocked = await Connection.isBlocked(req.user._id, userId);
    if (isBlocked) {
      return res.status(403).json({ error: 'Cannot message this user' });
    }
    
    const isConnected = await Connection.areConnected(req.user._id, userId);
    
    if (otherProfile.privacy.allowMessages === 'none') {
      return res.status(403).json({ error: 'User has disabled messaging' });
    }
    
    if (otherProfile.privacy.allowMessages === 'connections' && !isConnected) {
      return res.status(403).json({ 
        error: 'User only accepts messages from connections',
        code: 'CONNECTIONS_ONLY'
      });
    }
    
    const conversation = await Conversation.findOrCreate(req.user._id, userId);
    
    res.json({ 
      conversation: {
        _id: conversation._id,
        conversationId: conversation.conversationId,
        otherUser: {
          userId,
          socialProfile: otherProfile.toPublicProfile(isConnected)
        }
      }
    });
  } catch (err) {
    console.error('Error getting conversation:', err);
    res.status(500).json({ error: 'Failed to get conversation' });
  }
});

/**
 * GET /api/messages/:conversationId
 * Get messages for a conversation
 */
router.get('/:conversationId', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { limit = 50, before, after } = req.query;
    
    // Verify user is part of conversation
    const conversation = await Conversation.findOne({
      conversationId,
      participants: req.user._id
    });
    
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    
    const messages = await Message.getForConversation(
      conversationId, 
      req.user._id,
      { limit: parseInt(limit), before, after }
    );
    
    // Mark as read
    await Message.markAsRead(conversationId, req.user._id);
    
    // Reset unread count
    await Conversation.findOneAndUpdate(
      { conversationId },
      { $set: { [`unreadCounts.${req.user._id}`]: 0 } }
    );
    
    res.json({ messages: messages.reverse() }); // Return in chronological order
  } catch (err) {
    console.error('Error fetching messages:', err);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

/**
 * POST /api/messages/:conversationId
 * Send a message
 */
router.post('/:conversationId', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { content, contentType = 'text', attachments, replyTo } = req.body;
    
    if (!content?.trim()) {
      return res.status(400).json({ error: 'Message content required' });
    }
    
    // Verify user is part of conversation
    const conversation = await Conversation.findOne({
      conversationId,
      participants: req.user._id
    });
    
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    
    // Get recipient
    const recipientId = conversation.participants.find(
      p => p.toString() !== req.user._id.toString()
    );
    
    // Check if blocked
    const isBlocked = await Connection.isBlocked(req.user._id, recipientId);
    if (isBlocked) {
      return res.status(403).json({ error: 'Cannot send message' });
    }
    
    // Create message
    const message = await Message.create({
      conversationId,
      sender: req.user._id,
      recipient: recipientId,
      content: content.trim(),
      contentType,
      attachments: attachments || [],
      replyTo
    });
    
    // Update conversation
    await Conversation.findOneAndUpdate(
      { conversationId },
      {
        lastMessage: {
          content: content.substring(0, 100),
          sender: req.user._id,
          sentAt: new Date()
        },
        $inc: { [`unreadCounts.${recipientId}`]: 1 }
      }
    );
    
    // Populate sender info
    await message.populate('sender', 'email profile');
    
    // Emit socket event for real-time delivery
    vaultStatusWS.sendUserMessage(recipientId, {
      type: 'new_message',
      message: {
        _id: message._id,
        content: message.content,
        sender: message.sender,
        conversationId
      }
    });

    // Push notification handling is managed by real-time WebSocket delivery above
    // Additional notification systems (email/push) would be implemented here if needed
    
    res.json({ message });
  } catch (err) {
    console.error('Error sending message:', err);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

/**
 * PUT /api/messages/:messageId
 * Edit a message
 */
router.put('/:messageId', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { messageId } = req.params;
    const { content } = req.body;
    
    const message = await Message.findOne({
      _id: messageId,
      sender: req.user._id
    });
    
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }
    
    // Can only edit within 15 minutes
    const fifteenMinutes = 15 * 60 * 1000;
    if (Date.now() - message.createdAt > fifteenMinutes) {
      return res.status(400).json({ error: 'Message can no longer be edited' });
    }
    
    message.content = content.trim();
    message.isEdited = true;
    message.editedAt = new Date();
    await message.save();
    
    res.json({ message });
  } catch (err) {
    console.error('Error editing message:', err);
    res.status(500).json({ error: 'Failed to edit message' });
  }
});

/**
 * DELETE /api/messages/:messageId
 * Delete a message (soft delete for user)
 */
router.delete('/:messageId', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { messageId } = req.params;
    
    const message = await Message.findById(messageId);
    
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }
    
    // Determine if user is sender or recipient
    if (message.sender.toString() === req.user._id.toString()) {
      message.deletedBySender = true;
    } else if (message.recipient.toString() === req.user._id.toString()) {
      message.deletedByRecipient = true;
    } else {
      return res.status(403).json({ error: 'Not authorized' });
    }
    
    await message.save();
    
    res.json({ message: 'Message deleted' });
  } catch (err) {
    console.error('Error deleting message:', err);
    res.status(500).json({ error: 'Failed to delete message' });
  }
});

/**
 * POST /api/messages/:conversationId/read
 * Mark messages as read
 */
router.post('/:conversationId/read', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { conversationId } = req.params;
    
    const count = await Message.markAsRead(conversationId, req.user._id);
    
    // Reset unread count
    await Conversation.findOneAndUpdate(
      { conversationId },
      { $set: { [`unreadCounts.${req.user._id}`]: 0 } }
    );
    
    res.json({ markedRead: count });
  } catch (err) {
    console.error('Error marking as read:', err);
    res.status(500).json({ error: 'Failed to mark as read' });
  }
});

/**
 * GET /api/messages/unread/count
 * Get total unread message count
 */
router.get('/unread/count', verifyAuth, kycRequired, async (req, res) => {
  try {
    const count = await Message.getUnreadCount(req.user._id);
    res.json({ unreadCount: count });
  } catch (err) {
    console.error('Error getting unread count:', err);
    res.status(500).json({ error: 'Failed to get unread count' });
  }
});

/**
 * PUT /api/messages/conversation/:conversationId/archive
 * Archive a conversation
 */
router.put('/conversation/:conversationId/archive', verifyAuth, kycRequired, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { archive = true } = req.body;
    
    await Conversation.findOneAndUpdate(
      { conversationId, participants: req.user._id },
      { $set: { [`participantState.${req.user._id}.isArchived`]: archive } }
    );
    
    res.json({ message: archive ? 'Conversation archived' : 'Conversation unarchived' });
  } catch (err) {
    console.error('Error archiving conversation:', err);
    res.status(500).json({ error: 'Failed to archive conversation' });
  }
});

export default router;

