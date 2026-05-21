import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { verifyAuth } from '../middleware/auth.js';
import MyHeirFamilyTree from '../models/MyHeirFamilyTree.js';

const router = express.Router();

router.use(verifyAuth);

router.get('/', async (req, res) => {
  try {
    const tree = await MyHeirFamilyTree.findOne({ userId: req.user._id });
    res.json({ success: true, members: tree?.members || [] });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to load family tree' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, relationship, email, birthDate, isLiving = true, story = '' } = req.body;
    if (!name || !relationship) {
      return res.status(400).json({ error: 'Name and relationship are required' });
    }

    const member = {
      id: uuidv4(),
      name: name.trim(),
      relationship,
      email: email ? email.trim().toLowerCase() : undefined,
      birthDate: birthDate ? new Date(birthDate) : undefined,
      isLiving: Boolean(isLiving),
      metadata: { story },
    };

    const tree = await MyHeirFamilyTree.findOneAndUpdate(
      { userId: req.user._id },
      { $push: { members: member } },
      { new: true, upsert: true }
    );

    res.json({ success: true, member, members: tree.members });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to save family member' });
  }
});

router.patch('/:memberId', async (req, res) => {
  try {
    const { memberId } = req.params;
    const tree = await MyHeirFamilyTree.findOne({ userId: req.user._id });
    if (!tree) {
      return res.status(404).json({ error: 'Family tree not found' });
    }
    const memberIndex = tree.members.findIndex((member) => member.id === memberId);
    if (memberIndex === -1) {
      return res.status(404).json({ error: 'Family member not found' });
    }

    const updates = req.body || {};
    tree.members[memberIndex] = {
      ...tree.members[memberIndex].toObject?.() || tree.members[memberIndex],
      ...updates,
    };
    await tree.save();

    res.json({ success: true, member: tree.members[memberIndex], members: tree.members });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to update family member' });
  }
});

router.delete('/:memberId', async (req, res) => {
  try {
    const { memberId } = req.params;
    const tree = await MyHeirFamilyTree.findOne({ userId: req.user._id });
    if (!tree) {
      return res.status(404).json({ error: 'Family tree not found' });
    }
    const members = tree.members.filter((member) => member.id !== memberId);
    tree.members = members;
    await tree.save();
    res.json({ success: true, members });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to delete family member' });
  }
});

export default router;
