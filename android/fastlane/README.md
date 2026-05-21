# Fastlane for Heir Android

This directory contains Fastlane configuration for automating Play Store releases.

## Setup

### 1. Install Fastlane

```bash
# Using RubyGems
gem install fastlane

# Or using Homebrew (macOS)
brew install fastlane
```

### 2. Configure Play Store API Access

1. Go to [Google Play Console](https://play.google.com/console)
2. Navigate to **Setup** > **API access**
3. Create a new service account or link an existing one
4. Grant the service account **Admin** access (or specific permissions)
5. Download the JSON key file
6. Save it as `fastlane/play-store-key.json`

### 3. Configure Signing

Ensure you have `keystore.properties` configured in the `android/` directory (see `keystore.properties.example`).

## Available Lanes

### Development

```bash
# Build debug APK
fastlane android debug

# Run tests
fastlane android test
```

### Release

```bash
# Build release APK (signed)
fastlane android release_apk

# Build release AAB (App Bundle) for Play Store
fastlane android release_bundle
```

### Deployment

```bash
# Deploy to Internal Testing track
fastlane android internal

# Deploy to Beta track
fastlane android beta

# Deploy to Production
fastlane android production

# Promote internal build to beta
fastlane android promote_to_beta

# Promote beta build to production
fastlane android promote_to_production
```

## Metadata

Store listing metadata is located in `metadata/android/en-US/`:

- `title.txt` - App name (30 chars max)
- `short_description.txt` - Short description (80 chars max)
- `full_description.txt` - Full description (4000 chars max)
- `changelogs/1.txt` - Changelog for version code 1
- `images/` - Screenshots and graphics

### Adding New Languages

Create a new directory for each language:

```
metadata/android/
├── en-US/
├── es-ES/
├── ar/
├── fr-FR/
└── ...
```

## Best Practices

1. **Always test on internal track first** before promoting to beta/production
2. **Update changelogs** with each version code increment
3. **Keep descriptions updated** when features change
4. **Use semantic versioning** (1.0.0, 1.0.1, 1.1.0, etc.)

## Troubleshooting

### "APK has not been signed" Error

Ensure `keystore.properties` exists and has correct values.

### "Authentication failed" Error

Verify `play-store-key.json` exists and the service account has correct permissions.

### "Version code already used" Error

Increment `versionCode` in `app/build.gradle.kts`.

