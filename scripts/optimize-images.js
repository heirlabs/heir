#!/usr/bin/env node
/**
 * Image Optimization Script for Heir.es
 * Converts PNG/JPG images to WebP format for better performance
 * 
 * Usage: node scripts/optimize-images.js
 * 
 * Requirements: 
 * npm install sharp --save-dev
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLIC_DIR = path.join(__dirname, '../public');
const ASSETS_DIR = path.join(PUBLIC_DIR, 'assets');

// Configuration
const CONFIG = {
  webp: {
    quality: 85,
    effort: 6
  },
  png: {
    compressionLevel: 9,
    quality: 80
  },
  jpeg: {
    quality: 85,
    progressive: true
  },
  resize: {
    // Define responsive sizes for images
    sizes: [
      { suffix: '-sm', width: 320 },
      { suffix: '-md', width: 640 },
      { suffix: '-lg', width: 1280 }
    ]
  }
};

async function optimizeImages() {
  let sharp;
  
  try {
    sharp = (await import('sharp')).default;
  } catch (error) {
    console.log('\n📦 Sharp module not found. Installing...\n');
    console.log('Run: npm install sharp --save-dev\n');
    
    // Create a placeholder optimized-images folder
    const outputDir = path.join(ASSETS_DIR, 'optimized');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    
    // Generate a guide file
    fs.writeFileSync(path.join(outputDir, 'README.md'), `# Image Optimization Guide

## Quick Setup

1. Install sharp: \`npm install sharp --save-dev\`
2. Run: \`node scripts/optimize-images.js\`

## Manual Optimization

If you prefer manual optimization, use these online tools:

1. **Squoosh** (Google): https://squoosh.app/
   - Best for individual images
   - WebP conversion with quality control

2. **TinyPNG**: https://tinypng.com/
   - Batch processing
   - PNG and JPEG optimization

3. **ImageOptim** (Mac): https://imageoptim.com/
   - Desktop app for batch processing

## Current Images to Optimize

${fs.readdirSync(ASSETS_DIR)
  .filter(f => /\.(png|jpg|jpeg)$/i.test(f))
  .map(f => `- ${f}`)
  .join('\n')}

## Recommended Image Sizes

- **Logo**: 200x200px (PNG with transparency)
- **Hero images**: 1920x1080px (WebP)
- **Thumbnails**: 320x180px (WebP)
- **Icons**: 64x64px (SVG preferred, or WebP)
`);
    
    console.log('✅ Created optimization guide at public/assets/optimized/README.md');
    return;
  }

  console.log('🖼️  Starting image optimization...\n');

  const outputDir = path.join(ASSETS_DIR, 'optimized');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const imageFiles = fs.readdirSync(ASSETS_DIR)
    .filter(file => /\.(png|jpg|jpeg)$/i.test(file));

  if (imageFiles.length === 0) {
    console.log('No images found to optimize.');
    return;
  }

  let totalOriginalSize = 0;
  let totalOptimizedSize = 0;

  for (const file of imageFiles) {
    const inputPath = path.join(ASSETS_DIR, file);
    const stats = fs.statSync(inputPath);
    totalOriginalSize += stats.size;

    const baseName = path.parse(file).name;
    const ext = path.parse(file).ext.toLowerCase();

    console.log(`Processing: ${file}`);

    try {
      const image = sharp(inputPath);
      const metadata = await image.metadata();

      // 1. Convert to WebP (primary format)
      const webpOutput = path.join(outputDir, `${baseName}.webp`);
      await image
        .webp(CONFIG.webp)
        .toFile(webpOutput);
      
      const webpStats = fs.statSync(webpOutput);
      totalOptimizedSize += webpStats.size;
      console.log(`  ✅ WebP: ${(webpStats.size / 1024).toFixed(1)}KB (${Math.round((1 - webpStats.size / stats.size) * 100)}% smaller)`);

      // 2. Generate responsive sizes
      for (const size of CONFIG.resize.sizes) {
        if (metadata.width > size.width) {
          const responsiveOutput = path.join(outputDir, `${baseName}${size.suffix}.webp`);
          await sharp(inputPath)
            .resize(size.width)
            .webp(CONFIG.webp)
            .toFile(responsiveOutput);
          
          const responsiveStats = fs.statSync(responsiveOutput);
          console.log(`  ✅ ${size.suffix}: ${(responsiveStats.size / 1024).toFixed(1)}KB @ ${size.width}w`);
        }
      }

      // 3. Keep optimized fallback in original format
      if (ext === '.png') {
        const pngOutput = path.join(outputDir, `${baseName}.png`);
        await sharp(inputPath)
          .png(CONFIG.png)
          .toFile(pngOutput);
        console.log(`  ✅ PNG fallback created`);
      } else {
        const jpegOutput = path.join(outputDir, `${baseName}.jpg`);
        await sharp(inputPath)
          .jpeg(CONFIG.jpeg)
          .toFile(jpegOutput);
        console.log(`  ✅ JPEG fallback created`);
      }

    } catch (error) {
      console.error(`  ❌ Error processing ${file}:`, error.message);
    }
  }

  console.log('\n📊 Optimization Summary:');
  console.log(`   Original: ${(totalOriginalSize / 1024).toFixed(1)}KB`);
  console.log(`   Optimized (WebP): ${(totalOptimizedSize / 1024).toFixed(1)}KB`);
  console.log(`   Savings: ${Math.round((1 - totalOptimizedSize / totalOriginalSize) * 100)}%`);
  console.log(`\n📁 Output: ${outputDir}`);
  
  // Generate picture element examples
  console.log('\n📝 Usage in JSX:\n');
  console.log(`<picture>
  <source srcSet="/assets/optimized/logo-geometric.webp" type="image/webp" />
  <source srcSet="/assets/optimized/logo-geometric.png" type="image/png" />
  <img src="/assets/optimized/logo-geometric.png" alt="Heir Logo" />
</picture>`);
}

// Run
optimizeImages().catch(console.error);

