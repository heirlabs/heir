# Google Play Store Assets Guide

## Required Assets

### 1. App Icon (REQUIRED)
- **File**: `icon.png`
- **Size**: 512 x 512 px
- **Format**: PNG (32-bit with alpha)
- **Source**: Use `logo-geometric.png` from `/public/assets/`

### 2. Feature Graphic (REQUIRED)
- **File**: `featureGraphic.png`
- **Size**: 1024 x 500 px
- **Format**: PNG or JPG
- **Content**: Brand banner shown at top of Play Store listing
- **Tips**: 
  - Dark background (#0a0a0a or #111111)
  - HEIR logo centered
  - Tagline: "Secure Your Digital Legacy"
  - Can include app screenshot mockup

### 3. Phone Screenshots (REQUIRED - minimum 2, max 8)
- **Location**: `phoneScreenshots/`
- **Files**: `1.png`, `2.png`, `3.png`, etc.
- **Size**: 1080 x 1920 px (or 9:16 ratio)
- **Format**: PNG or JPG

**Suggested Screenshots:**
1. `1.png` - Home screen with AI agents (Eliza & Elysium cards)
2. `2.png` - Chat with Eliza AI
3. `3.png` - Beneficiary management
4. `4.png` - Contract dashboard
5. `5.png` - Home screen widget preview

---

## Optional Assets

### Tablet Screenshots (7-inch)
- **Location**: `sevenInchScreenshots/`
- **Size**: 1200 x 1920 px (or similar)

### Tablet Screenshots (10-inch)
- **Location**: `tenInchScreenshots/`
- **Size**: 1600 x 2560 px (or similar)

### Promotional Video
- **File**: `video.txt` (contains YouTube URL)
- **Format**: YouTube link to promo video
- **Length**: 30 seconds to 2 minutes

---

## Quick Setup Commands

### Copy existing logo as app icon (needs resize to 512x512):
```bash
# Using ImageMagick (brew install imagemagick)
convert ../../../../../../public/assets/logo-geometric.png -resize 512x512 icon.png
```

### Generate feature graphic template:
```bash
# Create 1024x500 dark background with centered logo
convert -size 1024x500 xc:'#0a0a0a' \
  \( ../../../../../../public/assets/logo-geometric.png -resize 200x200 \) \
  -gravity center -composite \
  -font Helvetica-Bold -pointsize 48 -fill white \
  -gravity south -annotate +0+100 'Secure Your Digital Legacy' \
  featureGraphic.png
```

---

## Existing Assets You Can Adapt

| Asset | Location | Use For |
|-------|----------|---------|
| Logo (geometric) | `/public/assets/logo-geometric.png` | App icon base |
| Logo (text) | `/public/assets/logo-text-en.png` | Feature graphic |
| Chrome screenshot | `/chrome-extension/store-assets/screenshot-1280x800.png` | Reference for style |

---

## Generating Screenshots

### Option 1: Android Emulator
1. Run app in Android Studio emulator
2. Use emulator screenshot button
3. Save to `phoneScreenshots/`

### Option 2: Physical Device
1. Install debug APK on device
2. Take screenshots (Power + Volume Down)
3. Transfer to `phoneScreenshots/`

### Option 3: Design Tool (Figma/Canva)
1. Create phone mockups
2. Export at 1080x1920
3. Save to `phoneScreenshots/`

---

## File Checklist

```
images/
├── icon.png                    [ ] 512x512 - App icon
├── featureGraphic.png          [ ] 1024x500 - Store banner
├── phoneScreenshots/
│   ├── 1.png                   [ ] Home screen
│   ├── 2.png                   [ ] AI Chat
│   ├── 3.png                   [ ] Dashboard
│   └── 4.png                   [ ] Widget
├── sevenInchScreenshots/       (optional)
└── tenInchScreenshots/         (optional)
```
