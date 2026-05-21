import express from 'express';
import jwt from 'jsonwebtoken';
import fetch from 'node-fetch';
import { verifyAuth } from '../middleware/auth.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('MediaRoutes');
const router = express.Router();

// All media routes require authentication to prevent API credit abuse
router.use(verifyAuth);

// Helper to generate Kling AI API Token
const generateKlingToken = () => {
    const accessKey = process.env.KLING_ACCESS_KEY;
    const secretKey = process.env.KLING_SECRET_KEY;

    if (!accessKey || !secretKey) {
        throw new Error('Missing KLING_ACCESS_KEY or KLING_SECRET_KEY');
    }

    const payload = {
        iss: accessKey, // Use 'iss' (issuer) instead of 'ak' as per Kling AI spec
        exp: Math.floor(Date.now() / 1000) + 1800, // 30 minutes expiration
        nbf: Math.floor(Date.now() / 1000) - 5 // Not valid before 5 seconds ago
    };

    return jwt.sign(payload, secretKey, { algorithm: 'HS256', header: { alg: 'HS256', typ: 'JWT' } });
};

// POST /generate-legacy-video
router.post('/generate-legacy-video', async (req, res) => {
    try {
        const { jurisdiction, mode } = req.body;

        // Construct a creative prompt
        const prompt = `Cinematic movie shot, 8k resolution, highly detailed. A vision of a prosperous future for a family legacy in ${jurisdiction || 'Global'}. 
    The atmosphere is dignified and secure, reflecting ${mode || 'secular'} values. 
    Visuals of a glowing golden digital vault, happy family members looking at a futuristic holographic interface showing asset growth. 
    Warm lighting, emotional, inspiring, hopeful, succession planning, wealth preservation.`;

        logger.info('Generating video', { promptLength: prompt.length });

        const token = generateKlingToken();

        const response = await fetch('https://api.klingai.com/v1/videos/text2video', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                model: 'kling-v1', // or 'kling-v1-standard' depending on availability
                prompt: prompt,
                negative_prompt: "blur, distortion, low quality, ugly, deformed, glitch",
                cfg_scale: 0.5,
                mode: 'std',
                aspect_ratio: '16:9',
                duration: 5
            })
        });

        const data = await response.json();

        if (!response.ok) {
            logger.error('Kling API Error:', data);
            return res.status(response.status).json({ error: data.message || 'Failed to start video generation' });
        }

        logger.info('Video task started', { taskId: data.data?.task_id });

        // Kling API usually returns a task_id or similar
        // Adjust based on actual API response structure. Assuming { code: 0, data: { task_id: '...' } }
        const taskId = data.data?.task_id;

        if (!taskId) {
            return res.status(500).json({ error: 'No task ID received from Kling AI' });
        }

        res.json({ success: true, taskId });

    } catch (error) {
        logger.error('Generate Error:', error);
        res.status(500).json({ error: error.message });
    }
});

// GET /status/:taskId
router.get('/status/:taskId', async (req, res) => {
    try {
        const { taskId } = req.params;
        const token = generateKlingToken();

        const response = await fetch(`https://api.klingai.com/v1/videos/text2video/${taskId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            return res.status(response.status).json({ error: 'Failed to check status' });
        }

        // Check status in response
        // Assuming structure: { data: { task_status: 'succeed', task_result: { videos: [{ url: '...' }] } } }
        const status = data.data?.task_status;

        if (status === 'succeed') {
            const videoUrl = data.data?.task_result?.videos?.[0]?.url;
            return res.json({ status: 'completed', url: videoUrl });
        } else if (status === 'failed') {
            return res.json({ status: 'failed', error: data.data?.task_status_msg });
        } else {
            return res.json({ status: 'processing' });
        }

    } catch (error) {
        logger.error('Status Error:', error);
        res.status(500).json({ error: error.message });
    }
});

export default router;
