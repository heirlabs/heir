import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { connectDB } from '../db/mongo.js';
import ForumCategory from '../models/ForumCategory.js';

dotenv.config();

const INITIAL_CATEGORIES = [
  {
    name: 'General Discussion',
    slug: 'general',
    description: 'General conversations about estate planning, introductions, and community announcements',
    icon: '💬',
    order: 1
  },
  {
    name: 'Estate Planning Strategies',
    slug: 'strategies',
    description: 'Discuss different approaches to estate planning, asset protection, and wealth transfer',
    icon: '📜',
    order: 2
  },
  {
    name: 'Crypto & Digital Assets',
    slug: 'crypto',
    description: 'Planning for cryptocurrency, NFTs, and digital asset inheritance',
    icon: '₿',
    order: 3
  },
  {
    name: 'Legal Templates Q&A',
    slug: 'templates',
    description: 'Questions and answers about using HEIR\'s legal document templates',
    icon: '📋',
    order: 4
  },
  {
    name: 'International Planning',
    slug: 'international',
    description: 'Cross-border estate planning, multiple jurisdictions, and international considerations',
    icon: '🌍',
    order: 5
  },
  {
    name: 'Islamic Inheritance',
    slug: 'islamic',
    description: 'Discussions about Sharia-compliant inheritance planning and faraid calculations',
    icon: '☪️',
    order: 6
  },
  {
    name: 'Success Stories',
    slug: 'success-stories',
    description: 'Share your estate planning wins and lessons learned',
    icon: '🏆',
    order: 7
  },
  {
    name: 'Advisor Introductions',
    slug: 'advisor-intros',
    description: 'Verified advisors can introduce themselves and their services',
    icon: '👔',
    order: 8,
    advisorsOnly: true
  },
  {
    name: 'Technical Support',
    slug: 'support',
    description: 'Get help with using the HEIR platform, smart contracts, and technical issues',
    icon: '🔧',
    order: 9
  }
];

async function seedCategories() {
  try {
    await connectDB();
    console.log('Connected to MongoDB');

    // Check if categories already exist
    const existingCount = await ForumCategory.countDocuments();
    
    if (existingCount > 0) {
      console.log(`Found ${existingCount} existing categories. Skipping seed.`);
      console.log('To re-seed, first delete existing categories.');
      process.exit(0);
    }

    // Insert categories
    const result = await ForumCategory.insertMany(INITIAL_CATEGORIES);
    console.log(`Successfully seeded ${result.length} forum categories:`);
    
    result.forEach(cat => {
      console.log(`  ${cat.icon} ${cat.name} (/${cat.slug})`);
    });

    console.log('\nForum categories seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding categories:', error);
    process.exit(1);
  }
}

seedCategories();

