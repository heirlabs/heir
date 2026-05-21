# Heir Android App

A native Android application for the HEIR digital inheritance platform, featuring AI-powered estate and funeral planning agents.

## Features

- **AI Agent Interface**: Chat with Eliza (Estate Planning) and Elysium Architect (Funeral Planning)
- **Home Screen Widget**: Quick access to agents directly from your home screen
- **Secure Authentication**: Magic link authentication with encrypted token storage
- **Multi-language Support**: Inherits server-side language support for 30+ languages
- **Deep Link Support**: Open specific features via `heir://` URLs

## Tech Stack

- **Language**: Kotlin 2.0
- **UI**: Jetpack Compose with Material 3
- **Navigation**: Navigation Compose
- **Networking**: Retrofit + Kotlinx Serialization
- **Security**: EncryptedSharedPreferences for token storage
- **Widgets**: Glance (Compose-based widgets)

## Requirements

- Android Studio Hedgehog (2023.1.1) or newer
- JDK 17+
- Android SDK 35 (compile SDK)
- Minimum SDK: 26 (Android 8.0)

## Setup

1. **Clone the repository**:
   ```bash
   cd /path/to/heir/site/android
   git init
   git remote add origin https://github.com/heirlabs/android.git
   ```

2. **Open in Android Studio**:
   - Open Android Studio
   - Select "Open an existing project"
   - Navigate to the `android/` directory

3. **Configure API URL** (optional):
   
   By default, the app connects to `https://api.heir.es`. For development, you can change this in `app/build.gradle.kts`:
   ```kotlin
   buildConfigField("String", "API_BASE_URL", "\"http://10.0.2.2:3000\"") // Emulator localhost
   ```

4. **Build and run**:
   ```bash
   ./gradlew assembleDebug
   ```

## Project Structure

```
android/
├── app/
│   └── src/main/
│       ├── java/es/heir/app/
│       │   ├── MainActivity.kt          # Main entry point + navigation
│       │   ├── HeirApplication.kt       # Application class
│       │   ├── HeirApiClient.kt         # API client wrapper
│       │   ├── api/
│       │   │   └── HeirApi.kt           # Retrofit interface
│       │   ├── data/
│       │   │   ├── Models.kt            # Data classes
│       │   │   └── TokenManager.kt      # Secure token storage
│       │   ├── ui/
│       │   │   ├── screens/
│       │   │   │   ├── LoginScreen.kt   # Magic link authentication
│       │   │   │   ├── HomeScreen.kt    # Dashboard
│       │   │   │   └── AgentChatScreen.kt # AI chat interface
│       │   │   └── theme/
│       │   │       ├── Theme.kt         # Heir dark theme
│       │   │       └── Type.kt          # Typography
│       │   └── widget/
│       │       ├── AgentWidget.kt       # Home screen widget
│       │       └── AgentWidgetReceiver.kt
│       └── res/
│           ├── values/
│           │   ├── colors.xml
│           │   ├── strings.xml
│           │   └── themes.xml
│           └── xml/
│               └── agent_widget_info.xml
├── build.gradle.kts                     # Project-level build
├── settings.gradle.kts
└── gradle/
    └── libs.versions.toml               # Version catalog
```

## AI Agents

### Eliza (Estate Planning Companion)

Eliza helps users plan their inheritance with culturally-aware guidance. Supports:
- Islamic inheritance (Fara'id/Mirth, Wasiyyah, Waqf)
- Common Law (testamentary freedom)
- Civil Law (forced heirship)
- Hindu, Jewish, Chinese, Japanese, and more

### Elysium Architect (Funeral Planning)

The Elysium Architect guides users in designing meaningful farewell ceremonies based on their personal beliefs, cultural heritage, and values.

## Widget

The Heir Agent widget provides quick access to AI agents from the home screen:

- **Compact (4x1)**: Single-tap to open Eliza
- **Expanded (4x2)**: Choose between Eliza and Elysium

To add the widget:
1. Long-press on your home screen
2. Select "Widgets"
3. Find "Heir Agent"
4. Drag to home screen

## Deep Links

The app supports the following deep link schemes:

```
heir://app/agent/eliza     # Open Eliza chat
heir://app/agent/elysium   # Open Elysium chat
https://heir.es/app/agent/eliza
https://heir.es/app/agent/elysium
```

## Security

- All authentication tokens are stored using `EncryptedSharedPreferences`
- Access tokens expire after 15 minutes and are auto-refreshed
- Refresh tokens are stored securely and can be revoked on logout
- No sensitive data is included in backups (see `backup_rules.xml`)

## Building for Release

### 1. Generate Signing Key

```bash
keytool -genkey -v \
  -keystore heir-release.jks \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -alias heir \
  -dname "CN=Heir Protocol, OU=Mobile, O=Heir Labs, L=City, ST=State, C=US"
```

### 2. Configure Signing

Copy `keystore.properties.example` to `keystore.properties` and fill in your values:

```properties
storeFile=heir-release.jks
storePassword=your_keystore_password
keyAlias=heir
keyPassword=your_key_password
```

> **IMPORTANT**: Never commit `keystore.properties` or `.jks` files to git!

### 3. Build Release

```bash
# Build signed APK
./gradlew assembleRelease

# Build App Bundle (AAB) for Play Store
./gradlew bundleRelease
```

Output locations:
- APK: `app/build/outputs/apk/release/app-release.apk`
- AAB: `app/build/outputs/bundle/release/app-release.aab`

## Play Store Deployment

### Using Fastlane (Recommended)

1. Install Fastlane:
   ```bash
   gem install fastlane
   ```

2. Configure Play Store API access (see `fastlane/README.md`)

3. Deploy:
   ```bash
   cd fastlane
   
   # Deploy to Internal Testing
   fastlane android internal
   
   # Deploy to Beta
   fastlane android beta
   
   # Deploy to Production
   fastlane android production
   ```

### Manual Upload

1. Build the release bundle: `./gradlew bundleRelease`
2. Go to [Google Play Console](https://play.google.com/console)
3. Select your app > Release > Production (or Testing)
4. Upload `app-release.aab`
5. Complete the release notes and roll out

## Store Listing

Store listing metadata is in `fastlane/metadata/android/en-US/`:
- `title.txt` - App name
- `short_description.txt` - 80 character tagline
- `full_description.txt` - Full app description
- `changelogs/` - Release notes by version code
- `images/` - Screenshots and feature graphic

## Privacy Policy

See [PRIVACY_POLICY.md](PRIVACY_POLICY.md) for the full privacy policy required for Play Store.

## Release Checklist

Before each release:

- [ ] Update `versionCode` and `versionName` in `app/build.gradle.kts`
- [ ] Add changelog in `fastlane/metadata/android/en-US/changelogs/{versionCode}.txt`
- [ ] Test release build on physical device
- [ ] Verify ProGuard doesn't break functionality
- [ ] Test deep links in release mode
- [ ] Test widget functionality
- [ ] Update screenshots if UI changed

## License

Proprietary - HEIR Protocol

## Contact

- Website: https://heir.es
- Support: support@heir.es
- Privacy: privacy@heir.es

