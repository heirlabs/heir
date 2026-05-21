import mongoose from 'mongoose';

const photoSchema = new mongoose.Schema({
  url: { type: String, required: true },
  ipfsHash: String,
  caption: String,
  position: { type: Number, default: 0 },
  originalFilename: String,
  mimeType: String,
  sizeBytes: Number,
  source: {
    type: String,
    enum: ['upload', 'ai_generated'],
    default: 'upload'
  },
  aiPrompt: String,
  aiModel: String,
  aiVariants: [String]
}, { _id: true });

const cryptoAccountSchema = new mongoose.Schema({
  exchange: String,
  asset: String,
  walletType: { type: String, enum: ['hot', 'cold', 'hardware', 'custodial', 'other', ''], default: '' },
  walletHint: String,
  recoveryLocation: String,
  notes: String
}, { _id: false });

const bankAccountSchema = new mongoose.Schema({
  bankName: String,
  accountType: { type: String, enum: ['checking', 'savings', 'cd', 'money_market', 'other', ''], default: '' },
  last4: String,
  branch: String,
  contactPhone: String,
  notes: String
}, { _id: false });

const lifeInsuranceSchema = new mongoose.Schema({
  provider: String,
  policyNumber: String,
  policyType: { type: String, enum: ['term', 'whole', 'universal', 'variable', 'other', ''], default: '' },
  faceValue: String,
  beneficiary: String,
  agentName: String,
  agentPhone: String,
  notes: String
}, { _id: false });

const secondaryPromptSchema = new mongoose.Schema({
  prompt: { type: String, required: true },
  answer: { type: String, default: '' }
}, { _id: false });

const sectionStateSchema = new mongoose.Schema({
  status: {
    type: String,
    enum: ['unstarted', 'in_progress', 'completed', 'skipped', 'blank_print'],
    default: 'unstarted'
  },
  skippedReason: { type: String, default: '' },
  lastUpdatedAt: { type: Date, default: Date.now }
}, { _id: false });

const storySchema = new mongoose.Schema({
  primaryText: { type: String, default: '' },
  secondaryPrompts: [secondaryPromptSchema],
  photos: [photoSchema],
  sectionState: { type: sectionStateSchema, default: () => ({}) }
}, { _id: false });

const letterSchema = new mongoose.Schema({
  included: { type: Boolean, default: false },
  text: { type: String, default: '' },
  sectionState: { type: sectionStateSchema, default: () => ({}) }
}, { _id: false });

const timelineEntrySchema = new mongoose.Schema({
  year: { type: Number, required: true },
  event: { type: String, required: true },
  category: {
    type: String,
    enum: ['birth', 'education', 'career', 'family', 'milestone', 'other'],
    default: 'milestone'
  }
}, { _id: false });

const insurancePolicySchema = new mongoose.Schema({
  provider: String,
  policyNumber: String,
  type: String,
  beneficiary: String
}, { _id: false });

const financialAccountSchema = new mongoose.Schema({
  institution: String,
  type: String,
  accountHint: String,
  contactInfo: String
}, { _id: false });

const propertySchema = new mongoose.Schema({
  address: String,
  type: String,
  ownership: String,
  estimatedValue: String
}, { _id: false });

const debtSchema = new mongoose.Schema({
  creditor: String,
  type: String,
  balance: String
}, { _id: false });

const beneficiarySchema = new mongoose.Schema({
  name: String,
  relationship: String,
  designation: String,
  percentage: String
}, { _id: false });

const importantContactSchema = new mongoose.Schema({
  name: String,
  role: String,
  phone: String,
  email: String
}, { _id: false });

const documentLocationSchema = new mongoose.Schema({
  document: String,
  location: String
}, { _id: false });

const MemoirBookSessionSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, unique: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', sparse: true },
  email: { type: String, sparse: true },

  // Interview Progress
  currentStep: { type: Number, default: 1 },
  completedSteps: [{ type: Number }],
  skippedSteps: [{ type: String }],
  startedAt: { type: Date, default: Date.now },
  lastActiveAt: { type: Date, default: Date.now },
  completedAt: { type: Date },
  lastSavedAt: { type: Date },

  // Workflow Mode: full guided drafting vs. blank printable workbook
  bookMode: {
    type: String,
    enum: ['guided', 'blank_workbook'],
    default: 'guided'
  },

  // Privacy / Consent acknowledgement
  privacyAck: {
    acknowledgedAt: Date,
    version: { type: String, default: '1.0' },
    aiImageryOptIn: { type: Boolean, default: false },
    estateImportConsent: { type: Boolean, default: false }
  },

  // Reminder & Re-Engagement
  reminders: {
    optedOut: { type: Boolean, default: false },
    suppressed: { type: Boolean, default: false },
    nextReminderAt: Date,
    lastSentAt: Date,
    sendCount: { type: Number, default: 0 },
    lastTier: { type: String, enum: ['none', 'day3', 'day7', 'day14', 'day30', 'final'], default: 'none' }
  },

  // Agentic Chat Progress
  chatProgress: {
    currentTopic: { type: String, default: 'intro' },
    completedTopics: [{ type: String }],
    messageCount: { type: Number, default: 0 }
  },

  // Conditional branching state
  hasPartner: { type: Boolean, default: null },
  hasChildren: { type: Boolean, default: null },
  hasGrandchildren: { type: Boolean, default: null },

  // Part 1: About Me
  personalInfo: {
    fullName: { type: String, default: '' },
    dateOfBirth: { type: String, default: '' },
    birthPlace: { type: String, default: '' },
    currentCity: { type: String, default: '' },
    coverPhotoUrl: String,
    coverPhotoIpfsHash: String,
    coverPhotoSource: { type: String, enum: ['upload', 'ai_generated', ''], default: '' },
    coverPhotoAiPrompt: String,
    coverPhotoFocalX: { type: Number, default: 0.5 },
    coverPhotoFocalY: { type: Number, default: 0.5 },
    coverPhotoFitMode: { type: String, enum: ['cover', 'contain', 'fill'], default: 'cover' },
    dedicationText: { type: String, default: '' },
    timeline: [timelineEntrySchema]
  },

  // Part 2: My Stories
  stories: {
    childhood: { type: storySchema, default: () => ({}) },
    education: { type: storySchema, default: () => ({}) },
    career: { type: storySchema, default: () => ({}) },
    love: { type: storySchema, default: () => ({}) },
    family: { type: storySchema, default: () => ({}) },
    friendships: { type: storySchema, default: () => ({}) },
    travels: { type: storySchema, default: () => ({}) },
    challenges: { type: storySchema, default: () => ({}) },
    joys: { type: storySchema, default: () => ({}) },
    wisdom: { type: storySchema, default: () => ({}) },
    favorites: { type: storySchema, default: () => ({}) }
  },

  // Part 3: Letters to My Loved Ones
  letters: {
    spouse: { type: letterSchema, default: () => ({}) },
    children: { type: letterSchema, default: () => ({}) },
    grandchildren: { type: letterSchema, default: () => ({}) },
    friends: { type: letterSchema, default: () => ({}) },
    world: { type: letterSchema, default: () => ({}) }
  },

  // Part 4: My Final Wishes (conditional)
  finalWishesIncluded: { type: Boolean, default: false },
  finalWishes: {
    serviceType: {
      type: String,
      enum: ['traditional_funeral', 'celebration_of_life', 'religious_ceremony', 'private_family', 'no_service', 'other', ''],
      default: ''
    },
    serviceLocation: { type: String, default: '' },
    officiant: { type: String, default: '' },
    speakers: { type: String, default: '' },
    burialPreference: {
      type: String,
      enum: ['traditional_burial', 'cremation', 'green_burial', 'donation_to_science', 'other', ''],
      default: ''
    },
    cemeteryLocation: { type: String, default: '' },
    ashDisposition: { type: String, default: '' },
    specialRequests: { type: String, default: '' },
    obituaryDraft: { type: String, default: '' },
    music: [{ type: String }],
    readings: [{ type: String }],
    flowersDonations: { type: String, default: '' }
  },

  // Part 5: Estate & Legal (conditional)
  estateIncluded: { type: Boolean, default: false },
  estate: {
    hasWill: { type: Boolean, default: null },
    willDate: String,
    willLocation: String,
    attorneyName: String,
    attorneyPhone: String,
    executors: String,
    financialPoaAgent: String,
    financialPoaLocation: String,
    healthcarePoaAgent: String,
    healthcarePoaLocation: String,
    hasLivingWill: { type: Boolean, default: null },
    livingWillLocation: String,
    lifeSupportPreferences: String,
    organDonationWishes: String,
    insurancePolicies: [insurancePolicySchema],
    financialAccounts: [financialAccountSchema],
    cryptoAccounts: [cryptoAccountSchema],
    bankAccounts: [bankAccountSchema],
    lifeInsurance: [lifeInsuranceSchema],
    properties: [propertySchema],
    debts: [debtSchema],
    beneficiaries: [beneficiarySchema],
    digitalAccountsNote: String,
    passwordManagerUsed: String,
    masterPasswordLocation: String,
    importantContacts: [importantContactSchema],
    documentLocations: [documentLocationSchema],
    // Imports from platform estate/legal data
    importedLegalDocumentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'LegalDocument' }],
    importedEstateLinkIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'EstateLink' }],
    importSnapshots: [{
      sourceType: { type: String, enum: ['legal_document', 'estate_link', 'family_member', 'vault'] },
      sourceId: String,
      label: String,
      snapshot: { type: mongoose.Schema.Types.Mixed },
      importedAt: { type: Date, default: Date.now }
    }],
    blankPrintSections: [{
      type: String,
      enum: ['crypto', 'bank', 'life_insurance', 'other_assets', 'document_locations', 'liabilities']
    }]
  },

  // Part 6: Reflections & Closing
  reflections: {
    ethicalWill: { type: String, default: '' },
    thingsToKnow: { type: String, default: '' },
    finalWords: { type: String, default: '' }
  },

  // Cover Customization
  coverDesign: {
    colorTheme: {
      type: String,
      enum: ['gold', 'navy', 'forest', 'burgundy', 'slate'],
      default: 'gold'
    },
    titleText: { type: String, default: 'My Life, My Legacy' },
    subtitleText: { type: String, default: 'A Memoir & Estate Preparation Guide' },
    authorDisplayName: { type: String, default: '' },
    layoutMode: { type: String, enum: ['classic', 'photo_full', 'photo_top', 'minimal'], default: 'classic' }
  },

  // Per-section media (AI / upload metadata for non-cover sections)
  sectionMedia: {
    type: Map,
    of: new mongoose.Schema({
      url: String,
      ipfsHash: String,
      source: { type: String, enum: ['upload', 'ai_generated'], default: 'upload' },
      aiPrompt: String,
      aiModel: String,
      focalX: { type: Number, default: 0.5 },
      focalY: { type: Number, default: 0.5 },
      fitMode: { type: String, enum: ['cover', 'contain', 'fill'], default: 'cover' },
      approvedAt: Date,
      variants: [String]
    }, { _id: false }),
    default: () => new Map()
  },

  // Shipping Address
  shippingAddress: {
    name: String,
    street1: String,
    street2: String,
    city: String,
    stateProvince: String,
    postalCode: String,
    countryCode: { type: String, default: 'US' },
    phone: String
  },

  // Product Selection — supports mixed quantities & per-copy personalization
  productOptions: {
    bookType: { type: String, enum: ['softcover', 'hardcover'], default: 'softcover' },
    quantity: { type: Number, default: 1, min: 1, max: 25 },
    shippingLevel: {
      type: String,
      enum: ['MAIL', 'PRIORITY_MAIL', 'GROUND', 'EXPEDITED', 'EXPRESS'],
      default: 'MAIL'
    },
    softcoverQuantity: { type: Number, default: 0, min: 0, max: 25 },
    hardcoverQuantity: { type: Number, default: 0, min: 0, max: 25 },
    copies: [{
      bookType: { type: String, enum: ['softcover', 'hardcover'], required: true },
      personalization: {
        recipientName: { type: String, default: '' },
        inscription: { type: String, default: '' },
        coverNameOverride: { type: String, default: '' }
      }
    }]
  }
}, { timestamps: true });

MemoirBookSessionSchema.index({ lastActiveAt: 1 });
MemoirBookSessionSchema.index({ 'reminders.nextReminderAt': 1 });

export default mongoose.model('MemoirBookSession', MemoirBookSessionSchema);
