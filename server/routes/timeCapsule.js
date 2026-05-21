import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import MyHeirTimeCapsule from '../models/MyHeirTimeCapsule.js';
import { sendBrevoTemplate } from '../services/brevo.js';

const router = express.Router();

router.use(verifyAuth);

router.get('/', async (req, res) => {
  try {
    const capsules = await MyHeirTimeCapsule.find({ userId: req.user._id })
      .sort({ deliveryDate: 1 });
    res.json({ success: true, capsules });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to load time capsules' });
  }
});

router.post('/', async (req, res) => {
  try {
    const {
      recipientId,
      recipientEmail,
      deliveryDate,
      deliveryTrigger = 'date',
      contentType = 'text',
      content,
    } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Content is required' });
    }
    if (!deliveryDate) {
      return res.status(400).json({ error: 'Delivery date is required' });
    }

    const capsule = await MyHeirTimeCapsule.create({
      userId: req.user._id,
      recipientId,
      recipientEmail,
      deliveryDate: new Date(deliveryDate),
      deliveryTrigger,
      contentType,
      content,
      isDelivered: false,
      deliveredVia: recipientEmail ? 'brevo' : 'in_app',
    });

    // Send immediately if delivery date is in the past or today.
    const now = new Date();
    if (recipientEmail && capsule.deliveryDate <= now) {
      const templateId = Number(process.env.BREVO_TIMECAPSULE_TEMPLATE_ID || 0);
      if (templateId) {
        await sendBrevoTemplate({
          toEmail: recipientEmail,
          toName: '',
          templateId,
          params: {
            message: content,
          },
        });
        capsule.isDelivered = true;
        await capsule.save();
      }
    }

    res.json({ success: true, capsule });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to create time capsule' });
  }
});

export default router;
