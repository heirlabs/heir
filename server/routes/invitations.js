import express from 'express';
import crypto from 'crypto';
import { verifyAuth } from '../middleware/auth.js';
import VipCertification from '../models/VipCertification.js';
import MyHeirInvitation from '../models/MyHeirInvitation.js';
import MyHeirFamilyTree from '../models/MyHeirFamilyTree.js';
import { sendBrevoTemplate } from '../services/brevo.js';

const router = express.Router();

const buildToken = () => crypto.randomBytes(24).toString('hex');

const addDays = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

const buildInviteUrl = (path, token) => {
  const base = process.env.APP_URL || 'https://heir.es';
  return `${base}${path}?invite=${token}`;
};

router.post('/client', verifyAuth, async (req, res) => {
  try {
    const isVip = await VipCertification.isActiveVip(req.user._id);
    if (!isVip) {
      return res.status(403).json({ error: 'VIP certification required' });
    }

    const { email, name } = req.body;
    if (!email || !email.trim()) {
      return res.status(400).json({ error: 'Client email is required' });
    }

    const token = buildToken();
    const invitation = await MyHeirInvitation.create({
      type: 'vip_to_client',
      inviterId: req.user._id,
      inviterRole: 'vip',
      inviteeEmail: email.trim().toLowerCase(),
      inviteeName: name?.trim() || '',
      token,
      status: 'pending',
      permissions: ['memoir_full_access'],
      expiresAt: addDays(7),
    });

    const templateId = Number(process.env.BREVO_VIP_TEMPLATE_ID || 0);
    if (templateId) {
      const sendResult = await sendBrevoTemplate({
        toEmail: invitation.inviteeEmail,
        toName: invitation.inviteeName,
        templateId,
        params: {
          advisorName: req.user?.profile?.firstName || 'Your advisor',
          clientName: invitation.inviteeName || 'there',
          inviteUrl: buildInviteUrl('/memoir', token),
        },
      });
      if (sendResult.success) {
        invitation.brevoMessageId = sendResult.messageId;
        await invitation.save();
      }
    }

    res.json({ success: true, invitation });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to send client invitation' });
  }
});

router.post('/family', verifyAuth, async (req, res) => {
  try {
    const { email, name, relationship, familyTreeMemberId } = req.body;
    if (!email || !email.trim()) {
      return res.status(400).json({ error: 'Family email is required' });
    }

    let member = null;
    if (familyTreeMemberId) {
      const tree = await MyHeirFamilyTree.findOne({ userId: req.user._id });
      member = tree?.members?.find((item) => item.id === familyTreeMemberId) || null;
    }

    const token = buildToken();
    const invitation = await MyHeirInvitation.create({
      type: 'client_to_family',
      inviterId: req.user._id,
      inviterRole: 'client',
      inviteeEmail: email.trim().toLowerCase(),
      inviteeName: name?.trim() || member?.name || '',
      relationship: relationship?.trim() || member?.relationship || '',
      familyTreeMemberId: familyTreeMemberId || null,
      token,
      status: 'pending',
      permissions: ['memoir_family_access'],
      expiresAt: addDays(14),
    });

    const templateId = Number(process.env.BREVO_FAMILY_TEMPLATE_ID || 0);
    if (templateId) {
      const sendResult = await sendBrevoTemplate({
        toEmail: invitation.inviteeEmail,
        toName: invitation.inviteeName,
        templateId,
        params: {
          inviterName: req.user?.profile?.firstName || 'A family member',
          relationship: invitation.relationship || 'family member',
          familyName: invitation.inviteeName || 'there',
          inviteUrl: buildInviteUrl('/memoir/family', token),
        },
      });
      if (sendResult.success) {
        invitation.brevoMessageId = sendResult.messageId;
        await invitation.save();
      }
    }

    if (member) {
      member.email = invitation.inviteeEmail;
      member.isInvited = true;
      member.invitedAt = new Date();
      await MyHeirFamilyTree.updateOne(
        { userId: req.user._id, 'members.id': member.id },
        { $set: { 'members.$': member } }
      );
    }

    res.json({ success: true, invitation });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to send family invitation' });
  }
});

router.get('/stats', verifyAuth, async (req, res) => {
  try {
    const { from, to } = req.query;
    const createdAt = {};
    if (from) createdAt.$gte = new Date(from);
    if (to) createdAt.$lte = new Date(to);
    const match = {
      inviterId: req.user._id,
      ...(Object.keys(createdAt).length ? { createdAt } : {}),
    };

    const [total, accepted, pending, expired, revoked] = await Promise.all([
      MyHeirInvitation.countDocuments(match),
      MyHeirInvitation.countDocuments({ ...match, status: 'accepted' }),
      MyHeirInvitation.countDocuments({ ...match, status: 'pending' }),
      MyHeirInvitation.countDocuments({ ...match, status: 'expired' }),
      MyHeirInvitation.countDocuments({ ...match, status: 'revoked' }),
    ]);

    const acceptanceRate = total > 0 ? Math.round((accepted / total) * 100) : 0;

    res.json({
      success: true,
      total,
      accepted,
      pending,
      expired,
      revoked,
      acceptanceRate,
    });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to load invitation stats' });
  }
});

router.get('/:token', async (req, res) => {
  try {
    const invitation = await MyHeirInvitation.findOne({ token: req.params.token });
    if (!invitation) {
      return res.status(404).json({ error: 'Invitation not found' });
    }
    if (invitation.status !== 'pending') {
      return res.status(400).json({ error: 'Invitation is no longer active' });
    }
    if (invitation.expiresAt < new Date()) {
      invitation.status = 'expired';
      await invitation.save();
      return res.status(400).json({ error: 'Invitation has expired' });
    }
    res.json({ success: true, invitation });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to load invitation' });
  }
});

router.post('/:token/accept', verifyAuth, async (req, res) => {
  try {
    const invitation = await MyHeirInvitation.findOne({ token: req.params.token });
    if (!invitation) {
      return res.status(404).json({ error: 'Invitation not found' });
    }
    if (invitation.status !== 'pending') {
      return res.status(400).json({ error: 'Invitation is no longer active' });
    }
    if (invitation.expiresAt < new Date()) {
      invitation.status = 'expired';
      await invitation.save();
      return res.status(400).json({ error: 'Invitation has expired' });
    }

    invitation.status = 'accepted';
    invitation.acceptedAt = new Date();
    invitation.linkedUserId = req.user._id;
    await invitation.save();

    if (invitation.familyTreeMemberId) {
      await MyHeirFamilyTree.updateOne(
        { userId: invitation.inviterId, 'members.id': invitation.familyTreeMemberId },
        {
          $set: {
            'members.$.hasAccepted': true,
            'members.$.linkedUserId': req.user._id,
          },
        }
      );
    }

    res.json({ success: true, invitation });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to accept invitation' });
  }
});

export default router;
