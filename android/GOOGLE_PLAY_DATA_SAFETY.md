# Google Play Data Safety Form Responses

Use these responses when filling out the Data Safety section in Google Play Console.

---

## Data Collection Overview

### Does your app collect or share any of the required user data types?
**Yes**

### Is all of the user data collected by your app encrypted in transit?
**Yes**

### Do you provide a way for users to request that their data is deleted?
**Yes** (via https://heir.es/privacy#delete-account)

---

## Data Types Collected

### Personal Info

#### Name
- **Collected**: Yes
- **Shared**: No
- **Purpose**: App functionality
- **Details**: Beneficiary names entered by user for inheritance planning
- **Optional**: No (required for core functionality)

#### Email address
- **Collected**: Yes
- **Shared**: No
- **Purpose**: Account management
- **Details**: Used for magic link authentication
- **Optional**: No (required for login)

---

### Financial Info

#### Other financial info
- **Collected**: Yes
- **Shared**: No
- **Purpose**: App functionality
- **Details**: Blockchain wallet addresses for smart contract deployment
- **Optional**: Yes (only if deploying contracts)

---

### App Activity

#### App interactions
- **Collected**: Yes
- **Shared**: No
- **Purpose**: Analytics
- **Details**: Feature usage to improve the app
- **Optional**: No

---

### App Info and Performance

#### Crash logs
- **Collected**: Yes
- **Shared**: No
- **Purpose**: Analytics
- **Details**: Error reports for debugging and stability
- **Optional**: No

#### Diagnostics
- **Collected**: Yes
- **Shared**: No
- **Purpose**: Analytics
- **Details**: Performance metrics
- **Optional**: No

---

### Device or Other IDs

#### Device or other IDs
- **Collected**: Yes
- **Shared**: No
- **Purpose**: App functionality, Analytics
- **Details**: Anonymous device ID for session management
- **Optional**: No

---

## Data NOT Collected

The following data types are NOT collected:
- Location (precise or approximate)
- Phone number
- Race and ethnicity
- Political or religious beliefs
- Sexual orientation
- Health info
- Contacts
- SMS or call logs
- Photos or videos
- Audio files
- Files and docs
- Calendar events
- Web browsing history
- Search history
- Installed apps
- Other user-generated content

---

## Security Practices

### Data encrypted in transit
**Yes** - All API communications use HTTPS/TLS

### Data encrypted at rest
**Yes** - Sensitive data stored using Android EncryptedSharedPreferences

### Data deletion
**Yes** - Users can request deletion via https://heir.es/privacy#delete-account

---

## Third-Party Services

### Venice AI
- Purpose: AI-powered chat agents
- Data shared: Chat messages (not personally identifiable)
- Privacy policy: https://venice.ai/privacy

### Blockchain Networks
- Purpose: Smart contract deployment
- Data shared: Public wallet addresses and transactions
- Note: Blockchain data is public by design

### Brevo (Email)
- Purpose: Magic link authentication emails
- Data shared: Email address
- Privacy policy: https://www.brevo.com/legal/privacypolicy/

