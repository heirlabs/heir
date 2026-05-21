# Google Play Console Submission Checklist

## Pre-Submission Setup

### 1. Generate Release Keystore (One-time)

Run this command on a machine with Java/Android Studio:

```bash
cd android
keytool -genkey -v \
  -keystore heir-release.jks \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -alias heir \
  -storepass HeirProtocol2026 \
  -keypass HeirProtocol2026 \
  -dname "CN=Heir Protocol, OU=Mobile, O=Heir Labs, L=Miami, ST=Florida, C=US"
```

**BACKUP YOUR KEYSTORE** - If lost, you cannot update your app!

### 2. Build Release Bundle

```bash
cd android
./gradlew bundleRelease
```

Output: `app/build/outputs/bundle/release/app-release.aab`

---

## Google Play Console Steps

### Step 1: Create App

1. Go to [Google Play Console](https://play.google.com/console)
2. Click **"Create app"**
3. Fill in:
   - **App name**: Heir - Digital Inheritance
   - **Default language**: English (United States)
   - **App or game**: App
   - **Free or paid**: Free
4. Accept declarations and create

### Step 2: Store Listing

Navigate to **Grow** > **Store presence** > **Main store listing**

#### App Details
- **App name**: Heir - Digital Inheritance
- **Short description** (80 chars):
  ```
  AI-powered estate planning. Secure your digital legacy with smart contracts.
  ```
- **Full description**: Copy from `fastlane/metadata/android/en-US/full_description.txt`

#### Graphics
Upload these assets:
- [ ] **App icon**: 512x512 PNG (use the geometric H logo)
- [ ] **Feature graphic**: 1024x500 PNG
- [ ] **Phone screenshots**: At least 2 (up to 8)
  - Login screen
  - Home dashboard
  - Chat with Eliza
  - Chat with Elysium
  - Widget on home screen

### Step 3: App Content

Navigate to **Policy** > **App content**

#### Privacy Policy
- **URL**: `https://heir.es/privacy` (or host PRIVACY_POLICY.md)

#### Ads Declaration
- [ ] Select "No, my app does not contain ads"

#### App Access
- [ ] Select "All functionality is available without special access"
  - OR provide test credentials if login required for review

#### Data Safety
Fill out based on PRIVACY_POLICY.md:

| Data Type | Collected | Shared | Purpose |
|-----------|-----------|--------|---------|
| Email | Yes | No | Account management |
| Name | Yes | No | App functionality (beneficiaries) |
| App interactions | Yes | No | Analytics |
| Crash logs | Yes | No | App stability |

- [ ] Data encrypted in transit: Yes
- [ ] Data can be deleted: Yes (contact support)

#### Content Rating
Complete the questionnaire:
- Violence: None
- Sexual content: None
- Language: None
- Controlled substances: None
- **Result**: Likely "Everyone" or "Everyone 10+"

#### Target Audience
- [ ] Select "18 and over" (estate planning is adult content)
- [ ] Confirm NOT designed for children

#### News App
- [ ] Select "No, my app is not a news app"

#### COVID-19 Apps
- [ ] Select "No"

#### Government Apps
- [ ] Select "No"

#### Financial Features
- [ ] Select "Yes, my app has financial features"
- [ ] Describe: "Blockchain-based smart contracts for inheritance distribution"

### Step 4: Release

Navigate to **Release** > **Production**

1. Click **"Create new release"**
2. **App signing**: Let Google manage (recommended)
3. Upload `app-release.aab`
4. **Release name**: 1.0.0
5. **Release notes**:
   ```
   Initial Release v1.0.0
   
   • AI Agent Interface - Chat with Eliza for estate planning and Elysium Architect for funeral planning
   • Magic Link Authentication - Secure, passwordless login via email
   • Home Screen Widget - Quick access to AI agents
   • Multi-language Support - 30+ languages
   • Dark Theme UI with gold accents
   ```
6. **Review release** and submit

---

## Post-Submission

### Review Timeline
- Initial review: 1-7 days (sometimes longer for financial apps)
- May receive questions about financial features

### If Rejected
Common issues:
1. **Login issues**: Provide test account
2. **Privacy policy**: Ensure URL is accessible
3. **Financial compliance**: May need additional disclosures

### After Approval
1. Monitor crash reports in Console
2. Respond to user reviews
3. Plan update cadence

---

## Quick Reference

| Item | Location/Value |
|------|----------------|
| Package name | `es.heir.app` |
| Version code | 1 |
| Version name | 1.0.0 |
| Min SDK | 26 (Android 8.0) |
| Target SDK | 35 (Android 15) |
| AAB path | `app/build/outputs/bundle/release/app-release.aab` |
| Keystore | `heir-release.jks` |

---

## Support Contacts

- Developer email: support@heir.es
- Privacy email: privacy@heir.es
- Website: https://heir.es

