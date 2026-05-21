# HEIR Social Network Features

## Overview

The HEIR social network enables KYC-verified members to connect, communicate, and collaborate on estate planning matters. All social features require identity verification to ensure a trusted community.

## Key Features

### 1. Social Profiles
- **Display Name & Handle**: Public identity separate from legal name
- **Avatar & Cover Image**: Profile customization
- **Bio & Professional Info**: Optional details about profession, company
- **Interests**: Tag areas of interest (estate planning, crypto, real estate, etc.)
- **Verification Badges**: KYC verified, email verified, wallet verified, advisor verified

### 2. Privacy Controls
- **Private by Default**: Users must opt-in to be discoverable
- **Granular Settings**: Control visibility of location, profession, messaging permissions
- **Connection-Only Messaging**: Restrict messages to connections only

### 3. Connections System
- **Connection Requests**: Send/accept/reject connection requests
- **Connection Types**: Peer, advisor, family, professional
- **Block Functionality**: Block unwanted users

### 4. Direct Messaging
- **One-on-One Chat**: Private conversations between members
- **Read Receipts**: See when messages are read
- **Message History**: Persistent conversation history
- **Privacy Respect**: Honors messaging preferences

### 5. Community Forums
- **Categorized Discussions**: Organized by topic (estate planning, crypto, Islamic law, etc.)
- **Post Types**: Discussion, question, announcement, guide, success story
- **Voting System**: Upvote/downvote posts and replies
- **Threaded Replies**: Nested conversation threads
- **Accepted Answers**: Mark best answers for question posts
- **Bookmarks**: Save posts for later

### 6. Professional Advisor Network
- **Verified Professionals**: Lawyers, CPAs, CFPs, insurance specialists with verified credentials
- **Jurisdictionally Appropriate Matching**: Smart algorithm finds advisors licensed in your state/country
- **Professional Types**: Estate attorneys, tax attorneys, CPAs, CFPs, wealth managers, insurance specialists, notaries, trust officers, Islamic finance scholars
- **Searchable Directory**: Filter by specialization, jurisdiction, language
- **Reviews & Ratings**: Client feedback system
- **Featured Listings**: Premium advisor placement
- **Application Workflow**: Admin verification of credentials
- **Credential Verification**: State bar lookups, CPA license verification, CFP board verification

### 7. Smart Advisor Matching
- **Needs Analysis**: Automatically analyzes user's estate planning needs from their vaults and profile
- **Jurisdiction Detection**: Matches legal system (common law, civil law, Islamic law)
- **Match Scoring**: 0-100% match score based on multiple factors
- **Team Building**: Recommends complete advisory team (attorney + CPA + financial planner)
- **Priority Classification**: Critical, high, recommended, optional professional types

## Security & Privacy

### KYC Gate
All social endpoints require KYC verification. Users without verified identity are redirected to complete verification.

### Privacy Engine
- Non-discoverable users are hidden from search
- Financial data (vaults, contracts) is never exposed
- Anonymous posting option in forums

## API Endpoints

### Social Profiles
```
GET    /api/social/profile           - Get own profile
POST   /api/social/profile           - Create/update profile
GET    /api/social/profile/:handle   - Get public profile
PUT    /api/social/profile/privacy   - Update privacy settings
GET    /api/social/discover          - Discover members
GET    /api/social/check-handle/:handle - Check handle availability
```

### Connections
```
GET    /api/social/connections       - List connections
GET    /api/social/connections/pending - Pending requests
POST   /api/social/connections/request - Send request
POST   /api/social/connections/:id/accept - Accept request
POST   /api/social/connections/:id/reject - Reject request
DELETE /api/social/connections/:id   - Remove connection
POST   /api/social/connections/:id/block - Block user
```

### Messages
```
GET    /api/messages/conversations        - List conversations
GET    /api/messages/conversation/:userId - Get/create conversation
GET    /api/messages/:conversationId      - Get messages
POST   /api/messages/:conversationId      - Send message
PUT    /api/messages/:messageId           - Edit message
DELETE /api/messages/:messageId           - Delete message
POST   /api/messages/:conversationId/read - Mark as read
GET    /api/messages/unread/count         - Unread count
```

### Forums
```
GET    /api/forums/categories         - List categories
GET    /api/forums/categories/:slug   - Category with posts
GET    /api/forums/posts/:id          - Single post with replies
POST   /api/forums/posts              - Create post
PUT    /api/forums/posts/:id          - Update post
DELETE /api/forums/posts/:id          - Delete post
POST   /api/forums/posts/:id/vote     - Vote on post
POST   /api/forums/posts/:id/bookmark - Bookmark post
POST   /api/forums/posts/:id/replies  - Add reply
PUT    /api/forums/replies/:id        - Update reply
DELETE /api/forums/replies/:id        - Delete reply
POST   /api/forums/replies/:id/vote   - Vote on reply
POST   /api/forums/replies/:id/accept - Accept answer
GET    /api/forums/search             - Search posts
GET    /api/forums/bookmarks          - User's bookmarks
```

### Advisors
```
GET    /api/advisors                  - List verified advisors
GET    /api/advisors/featured         - Featured advisors
GET    /api/advisors/:id              - Single advisor
POST   /api/advisors/apply            - Apply to become advisor
GET    /api/advisors/my-profile       - Own advisor profile
PUT    /api/advisors/my-profile       - Update advisor profile
POST   /api/advisors/:id/review       - Leave review
POST   /api/advisors/:id/review/:reviewId/respond - Respond to review
GET    /api/advisors/specializations  - List specializations
GET    /api/advisors/admin/pending    - Pending applications (admin)
POST   /api/advisors/admin/:id/verify - Approve/reject (admin)
```

### Advisor Matching
```
GET    /api/advisors/match               - Get personalized recommendations
POST   /api/advisors/search              - Advanced advisor search
GET    /api/advisors/professional-types  - List professional types
GET    /api/advisors/legal-systems       - Legal systems info
GET    /api/advisors/jurisdictions       - All supported jurisdictions
GET    /api/advisors/jurisdictions/:country/:state - Jurisdiction requirements
GET    /api/advisors/by-jurisdiction/:country/:state - Advisors by jurisdiction
GET    /api/advisors/team-builder        - Build complete advisory team
```

## Database Models

### SocialProfile
- userId, displayName, handle, avatar, coverImage, bio
- location, website, profession, company, credentials
- privacy settings, badges, stats, interests, jurisdictions

### Connection
- requester, recipient, status, connectionType, message
- acceptedAt, rejectedAt, blockedAt, blockedBy

### Conversation
- conversationId, participants, lastMessage
- unreadCounts, participantState

### Message
- conversationId, sender, recipient, content, contentType
- attachments, readAt, deliveredAt, deletedBy flags

### ForumCategory
- name, slug, description, icon, order
- parent, moderators, isPublic, advisorsOnly, stats

### ForumPost
- categoryId, authorId, title, content, tags, postType
- isPinned, isLocked, viewCount, replyCount, votes
- bookmarkedBy, acceptedAnswerId

### ForumReply
- postId, authorId, content, parentReplyId, depth
- upvotes, downvotes, helpfulVotes, isAcceptedAnswer

### AdvisorProfile
- userId, socialProfileId, professionalType, title, firm
- credentials: bar admissions, CPA license, CFP cert, insurance licenses, FINRA registrations
- licenseNumber, licenseState, yearsExperience, education
- specializations, jurisdictions, languages, consultationType
- verificationStatus, verifiedAt, verifiedBy
- reviews, stats (rating, reviewCount, clientsHelped, responseTime)
- isFeatured, featuredUntil, acceptingClients, profileCompleteness

### Professional Types
- estate_attorney: Estate Planning Attorney
- tax_attorney: Tax Attorney
- cpa: Certified Public Accountant
- cfp: Certified Financial Planner
- wealth_manager: Wealth Manager
- insurance_specialist: Insurance Specialist
- notary: Notary Public
- trust_officer: Trust Officer
- islamic_scholar: Islamic Finance Scholar

## Frontend Routes

```
/community              - Social hub (main dashboard)
/community/setup        - Profile setup wizard
/community/profile/:handle - View profile
/community/connections  - Manage connections
/community/messages     - Message inbox
/community/messages/:userId - Chat with user
/community/forums       - Forum categories
/community/forums/c/:categorySlug - Category posts
/community/forums/post/:postId - Single post
/community/advisors     - Advisor directory
/community/advisors/match - Smart advisor matching
/community/advisors/:advisorId - Advisor profile
/community/discover     - Member discovery
```

## Setup Instructions

### 1. Seed Forum Categories
```bash
cd server
node scripts/seed-forum-categories.js
```

### 2. Environment Variables
No additional environment variables required. Uses existing MongoDB connection.

### 3. First User Setup
1. Log in and complete KYC verification
2. Navigate to `/community`
3. Complete profile setup wizard
4. Start connecting with other verified members

## Future Enhancements

- [ ] Real-time messaging with WebSocket/Socket.io
- [ ] Push notifications via Telegram/email for social events
- [ ] Group conversations
- [ ] Forum moderation tools
- [ ] Advisor booking integration
- [ ] Activity feed
- [ ] Member search by jurisdiction

