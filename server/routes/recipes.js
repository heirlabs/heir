import express from 'express';
import { verifyAuth } from '../middleware/auth.js';
import MyHeirRecipe from '../models/MyHeirRecipe.js';

const router = express.Router();

router.use(verifyAuth);

router.get('/', async (req, res) => {
  try {
    const recipes = await MyHeirRecipe.find({ userId: req.user._id })
      .sort({ createdAt: -1 });
    res.json({ success: true, recipes });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to load recipes' });
  }
});

router.post('/', async (req, res) => {
  try {
    const {
      title,
      story = '',
      linkedPersonId = null,
      linkedPersonName = '',
      ingredients = [],
      steps = [],
      isSharedWithFamily = true,
      voiceRecordingUrl = null,
      photos = [],
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Recipe title is required' });
    }

    const recipe = await MyHeirRecipe.create({
      userId: req.user._id,
      title: title.trim(),
      story,
      linkedPersonId,
      linkedPersonName,
      ingredients,
      steps,
      isSharedWithFamily,
      voiceRecordingUrl,
      photos,
    });

    res.json({ success: true, recipe });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to save recipe' });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const recipe = await MyHeirRecipe.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: req.body },
      { new: true }
    );
    if (!recipe) {
      return res.status(404).json({ error: 'Recipe not found' });
    }
    res.json({ success: true, recipe });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to update recipe' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const recipe = await MyHeirRecipe.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!recipe) {
      return res.status(404).json({ error: 'Recipe not found' });
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message || 'Failed to delete recipe' });
  }
});

export default router;
