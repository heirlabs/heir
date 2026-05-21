import express from 'express';
import { ensureMyHeirAgent, sendMyHeirMessage } from '../services/myHeirAgentManager.js';
import { hybridAuth } from '../middleware/apiKeyAuth.js';

const router = express.Router();

router.post('/agents', hybridAuth, async (req, res) => {
  try {
    const { characterJson } = req.body;
    const user = req.user;
    
    if (!characterJson) {
      return res.status(400).json({
        success: false,
        error: 'Character configuration is required'
      });
    }

    const agentId = await ensureMyHeirAgent({
      user,
      character: characterJson
    });

    res.json({
      success: true,
      data: { id: agentId }
    });
  } catch (error) {
    console.error('[AgentsRoute] Error creating agent:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to create agent'
    });
  }
});

router.post('/agents/:agentId/messages', hybridAuth, async (req, res) => {
  try {
    const { agentId } = req.params;
    const { content, metadata } = req.body;
    const userId = req.user._id.toString();

    if (!content) {
      return res.status(400).json({
        success: false,
        error: 'Message content is required'
      });
    }

    const response = await sendMyHeirMessage({
      agentId,
      userId,
      content,
      metadata: metadata || {}
    });

    res.json({
      success: true,
      data: response
    });
  } catch (error) {
    console.error('[AgentsRoute] Error sending message:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to send message'
    });
  }
});

export default router;