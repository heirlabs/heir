# Google Play Store CI/CD Setup Guide

This guide walks you through setting up automated deployments to Google Play Store using GitHub Actions.

## Prerequisites

- Google Play Console account with app created
- GitHub repository with Android code
- Admin access to both platforms

---

## Step 1: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click **Select a project** → **New Project**
3. Name it: `heir-android-deployment`
4. Click **Create**

---

## Step 2: Enable Google Play Developer API

1. In Google Cloud Console, go to **APIs & Services** → **Library**
2. Search for **Google Play Android Developer API**
3. Click **Enable**

---

## Step 3: Create Service Account

1. Go to **IAM & Admin** → **Service Accounts**
2. Click **+ Create Service Account**
3. Fill in:
   - **Name**: `play-store-deployer`
   - **ID**: `play-store-deployer`
   - **Description**: `Service account for automated Play Store deployments`
4. Click **Create and Continue**
5. Skip role assignment (we'll grant access in Play Console)
6. Click **Done**

### Generate JSON Key

1. Click on the service account you created
2. Go to **Keys** tab
3. Click **Add Key** → **Create new key**
4. Select **JSON** format
5. Click **Create**
6. **Save the downloaded file securely** - you'll need it later

---

## Step 4: Add Service Account to Play Console

> **Note (2025)**: Google has updated the process. Service accounts are now added via **Users and permissions** instead of the deprecated API access page. See [official documentation](https://developers.google.com/android-publisher/getting_started).

1. Go to [Google Play Console](https://play.google.com/console)
2. Click **Users and permissions** in the left sidebar
3. Click **Invite new users**
4. Enter the service account email address:
   ```
   play-store-deployer@YOUR_PROJECT_ID.iam.gserviceaccount.com
   ```
5. Set **Account permissions**:
   - ✅ View app information and download bulk reports
   - ✅ Create, edit, and delete draft apps
   - ✅ Release apps to production, exclude devices, and manage signing keys
   - ✅ Manage store presence
6. Optionally set **App permissions** to limit to specific apps
7. Click **Invite user**

The service account will be immediately active - no email acceptance required.

---

## Step 4b: Verify Service Account Connection

Before proceeding, verify the service account can connect to Play Console:

### Using Fastlane

```bash
cd android/fastlane
bundle install
bundle exec fastlane run validate_play_store_json_key json_key:../play-service-account.json
```

### Using Gradle

```bash
cd android
./gradlew bootstrap  # First-time setup to sync with Play Console
```

If successful, you'll see your app information. If not, check troubleshooting section below.

---

## Step 5: Generate and Encode Release Keystore

### Generate Keystore (if not already done)

```bash
keytool -genkey -v \
  -keystore heir-release.jks \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -alias heir \
  -storepass YOUR_STORE_PASSWORD \
  -keypass YOUR_KEY_PASSWORD \
  -dname "CN=Heir Protocol, OU=Mobile, O=Heir Labs, L=Miami, ST=Florida, C=US"
```

### Encode Keystore for GitHub Secrets

```bash
base64 -i heir-release.jks | tr -d '\n' > keystore-base64.txt
```

Copy the contents of `keystore-base64.txt` - you'll need it for GitHub Secrets.

---

## Step 6: Configure GitHub Secrets

1. Go to your GitHub repository
2. Navigate to **Settings** → **Secrets and variables** → **Actions**
3. Click **New repository secret** for each:

| Secret Name | Value |
|-------------|-------|
| `KEYSTORE_BASE64` | Contents of `keystore-base64.txt` |
| `KEYSTORE_PASSWORD` | Your keystore password |
| `KEY_ALIAS` | `heir` |
| `KEY_PASSWORD` | Your key password |
| `PLAY_SERVICE_ACCOUNT_JSON` | Contents of the JSON key file from Step 3 |

### Adding Secrets via CLI (alternative)

```bash
# Install GitHub CLI if needed
brew install gh

# Login
gh auth login

# Add secrets
gh secret set KEYSTORE_BASE64 < keystore-base64.txt
gh secret set KEYSTORE_PASSWORD --body "your_password"
gh secret set KEY_ALIAS --body "heir"
gh secret set KEY_PASSWORD --body "your_password"
gh secret set PLAY_SERVICE_ACCOUNT_JSON < play-service-account.json
```

---

## Step 7: First Manual Upload (Required)

**Important**: Google Play requires the first AAB to be uploaded manually.

1. Build release bundle locally:
   ```bash
   cd android
   ./gradlew bundleRelease
   ```

2. Go to Play Console → **Your App** → **Release** → **Production**

3. Click **Create new release**

4. Upload `app/build/outputs/bundle/release/app-release.aab`

5. Complete all store listing requirements

6. Submit for review

After the first manual release is approved, CI/CD can handle all subsequent releases.

---

## Usage

### Automatic Deployment

Push a tag to trigger deployment:

```bash
# Internal testing
git tag v1.0.0-rc1
git push origin v1.0.0-rc1

# Beta release
git tag v1.0.0-beta
git push origin v1.0.0-beta

# Production release
git tag v1.0.0
git push origin v1.0.0
```

### Manual Deployment (Fastlane)

```bash
cd android/fastlane

# Set credentials
export SUPPLY_JSON_KEY_DATA=$(cat ../play-service-account.json)

# Deploy to internal
bundle exec fastlane internal

# Deploy to beta
bundle exec fastlane beta

# Promote to production
FASTLANE_CONFIRM_PRODUCTION=true bundle exec fastlane production
```

### Gradle Commands

```bash
# Upload to internal track
./gradlew publishBundle --track=internal

# Upload to beta
./gradlew publishBundle --track=beta

# Promote internal → beta
./gradlew promoteReleaseArtifact --from-track=internal --to-track=beta
```

---

## Deployment Flow

```
                    ┌─────────────────┐
                    │   git push tag  │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │  GitHub Actions │
                    │   Build & Test  │
                    └────────┬────────┘
                             │
            ┌────────────────┼────────────────┐
            │                │                │
     v1.0.0-rc*        v1.0.0-beta        v1.0.0
            │                │                │
     ┌──────▼──────┐  ┌──────▼──────┐  ┌──────▼──────┐
     │  Internal   │  │    Beta     │  │ Production  │
     │   Track     │  │   Track     │  │  (10%)      │
     └──────┬──────┘  └──────┬──────┘  └──────┬──────┘
            │                │                │
            └────────────────┴────────────────┘
                             │
                    ┌────────▼────────┐
                    │  Manual Review  │
                    │  in Console     │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │  Full Rollout   │
                    │     (100%)      │
                    └─────────────────┘
```

---

## Troubleshooting

### "iam.disableServiceAccountKeyCreation" Error

This error occurs when creating a JSON key if your Google Cloud organization has a policy preventing key creation.

**Solution:**

```bash
# Check if policy exists at project level
gcloud org-policies describe constraints/iam.disableServiceAccountKeyCreation \
  --project=YOUR_PROJECT_ID

# Disable the policy at project level
gcloud org-policies reset constraints/iam.disableServiceAccountKeyCreation \
  --project=YOUR_PROJECT_ID

# Also check for the managed variant
gcloud org-policies reset constraints/iam.managed.disableServiceAccountKeyCreation \
  --project=YOUR_PROJECT_ID
```

If denied, you may need Organization Policy Admin role at the org level:
```bash
gcloud organizations add-iam-policy-binding YOUR_ORG_ID \
  --member="user:your-email@domain.com" \
  --role="roles/orgpolicy.policyAdmin"
```

### "The caller does not have permission"

- Ensure service account has correct permissions in Play Console
- Wait 24 hours after granting permissions (API access can be delayed)

### "APK/AAB already exists"

- Version code must be incremented for each upload
- Use `fastlane bump` to increment versions

### "App signing not configured"

- Enable Google Play App Signing in Console
- Upload your keystore or let Google manage signing

### "Invalid package name"

- Ensure `applicationId` in build.gradle matches Play Console

### "Release track not found"

- First release must be done manually
- Ensure track exists in Play Console

### "API access" Menu Not Found

Google has deprecated the API access page. Service accounts are now added via **Users and permissions** instead. See Step 4 above for the updated process.

---

## Security Best Practices

1. **Never commit secrets** to version control
2. **Rotate service account keys** annually
3. **Use environment-specific credentials** (staging vs production)
4. **Enable audit logging** in Google Cloud
5. **Backup your release keystore** securely
6. **Use GitHub Environment protection** for production deployments

---

## Quick Reference

| Action | Command |
|--------|---------|
| Build debug | `./gradlew assembleDebug` |
| Build release | `./gradlew bundleRelease` |
| Deploy internal | `./gradlew publishBundle --track=internal` |
| Deploy beta | `./gradlew publishBundle --track=beta` |
| Deploy production | `./gradlew publishBundle --track=production` |
| Bump version | `fastlane bump type:patch` |
| Full release | `fastlane release track:beta` |

---

## Support

- [Google Play Console Help](https://support.google.com/googleplay/android-developer)
- [Fastlane Documentation](https://docs.fastlane.tools/actions/supply/)
- [Gradle Play Publisher](https://github.com/Triple-T/gradle-play-publisher)

