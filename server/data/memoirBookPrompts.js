/**
 * Interview prompts for the Memoir Book feature.
 * Maps directly to the 63-page "My Life, My Legacy" PDF template.
 *
 * Each step has:
 *   id         - unique step identifier
 *   type       - step type (welcome, info, photo, text, letter, branch, form, cover, preview, checkout, interlude)
 *   part       - which book part it belongs to (1-6 or null for non-content steps)
 *   title      - display title
 *   subtitle   - short description
 *   primary    - main prompt text (for text/letter types)
 *   secondary  - additional optional prompts (for "Together Activity" areas)
 *   photoSlots - number of photo upload slots (0 = none)
 *   condition  - function name for conditional display logic
 *   pdfPages   - which template pages this maps to
 */

export const BOOK_STEPS = [
  // ── WELCOME ──────────────────────────────────────────────────────
  {
    id: 'welcome',
    type: 'welcome',
    part: null,
    title: 'Your Story Deserves to Be Told',
    subtitle: 'Create a beautiful, personalized book that captures your life, your memories, and your legacy — printed and shipped to your door.',
    estimatedMinutes: 45,
    pacingNote: 'You can finish in one sitting, or pace yourself with daily milestones. Your progress is saved automatically.',
    pdfPages: null
  },

  // ── PART 1: ABOUT ME ────────────────────────────────────────────
  {
    id: 'personal-info',
    type: 'info',
    part: 1,
    title: 'About You',
    subtitle: 'Let\'s start with the basics.',
    fields: [
      { key: 'fullName', label: 'Full name', type: 'text', required: true },
      { key: 'dateOfBirth', label: 'Date of birth', type: 'date', required: false },
      { key: 'birthPlace', label: 'Where were you born?', type: 'text', required: false },
      { key: 'currentCity', label: 'Where do you live now?', type: 'text', required: false }
    ],
    pdfPages: [7]
  },
  {
    id: 'cover-photo',
    type: 'cover-media',
    part: 1,
    title: 'Your Cover Photo',
    subtitle: 'Pick a photo for your cover. Upload one of your own, or generate one with AI.',
    photoSlots: 1,
    photoTarget: 'coverPhoto',
    allowAI: true,
    pdfPages: [1]
  },
  {
    id: 'dedication',
    type: 'text',
    part: 1,
    title: 'Dedication',
    subtitle: 'Who is this book for?',
    primary: 'Write a dedication for this book. Who would you like to dedicate your story to?',
    secondary: [],
    photoSlots: 0,
    placeholder: 'For my beloved family, who gave my life meaning and purpose...',
    pdfPages: [2]
  },
  {
    id: 'interlude-part1',
    type: 'interlude',
    part: null,
    title: 'Great Start',
    subtitle: 'You\'ve laid the foundation. Now let\'s capture your life\'s journey.',
    message: 'Next, you\'ll create a timeline of your life\'s most important moments, then dive into the stories that shaped who you are.',
    pdfPages: null
  },
  {
    id: 'timeline',
    type: 'timeline',
    part: 1,
    title: 'My Life Timeline',
    subtitle: 'Add the major milestones and turning points that shaped your life.',
    placeholder: 'What happened?',
    pdfPages: [8]
  },

  // ── PART 2: MY STORIES ──────────────────────────────────────────
  {
    id: 'story-childhood',
    type: 'story',
    part: 2,
    category: 'childhood',
    title: 'Childhood & Early Years',
    subtitle: 'The home where it all began.',
    primary: 'What are your fondest childhood memories? Describe the home you grew up in, the people who shaped your early years, and the moments you\'ll never forget.',
    secondary: [
      { prompt: 'What is your earliest memory?', key: 'earliestMemory' },
      { prompt: 'Who were the most important people in your childhood?', key: 'importantPeople' },
      { prompt: 'What games did you love to play?', key: 'gamesAndLaughter' }
    ],
    photoSlots: 2,
    pdfPages: [10, 11]
  },
  {
    id: 'story-education',
    type: 'story',
    part: 2,
    category: 'education',
    title: 'Education & Coming of Age',
    subtitle: 'The years that shaped your worldview.',
    primary: 'Tell us about your school years. What teachers or mentors left a lasting impression? When did you first feel like an adult?',
    secondary: [
      { prompt: 'What schools did you attend?', key: 'schools' },
      { prompt: 'Who was a teacher or mentor who changed your life?', key: 'mentors' },
      { prompt: 'What did you dream of becoming when you grew up?', key: 'futureDreams' }
    ],
    photoSlots: 2,
    pdfPages: [12, 13]
  },
  {
    id: 'story-career',
    type: 'story',
    part: 2,
    category: 'career',
    title: 'Career & Calling',
    subtitle: 'The work that defined you.',
    primary: 'Tell the story of your career. What was your first job? What work are you most proud of? What would you tell someone just starting out?',
    secondary: [
      { prompt: 'What was your very first job?', key: 'firstJob' },
      { prompt: 'What professional achievement are you most proud of?', key: 'proudestAchievement' },
      { prompt: 'What career advice would you give to someone starting out?', key: 'careerAdvice' }
    ],
    photoSlots: 1,
    pdfPages: [14]
  },
  {
    id: 'story-love',
    type: 'story',
    part: 2,
    category: 'love',
    title: 'Love & Relationships',
    subtitle: 'The heart of your story.',
    primary: 'Share the story of love in your life. How did you meet your partner? What are your most cherished memories together? What has love taught you?',
    secondary: [
      { prompt: 'How did you and your partner meet?', key: 'howWeMet' },
      { prompt: 'What is your favorite memory with your partner?', key: 'favoriteMemory' },
      { prompt: 'What has love taught you about life?', key: 'lessonsFromLove' }
    ],
    photoSlots: 2,
    condition: 'hasPartner',
    pdfPages: [15, 16]
  },
  {
    id: 'story-family',
    type: 'story',
    part: 2,
    category: 'family',
    title: 'Family & Parenthood',
    subtitle: 'The greatest role you\'ve played.',
    primary: 'What has being a parent meant to you? Share your children\'s birth stories, your funniest family moments, and the traditions that hold you together.',
    secondary: [
      { prompt: 'What is a funny story from raising your children?', key: 'funnyFamilyMoment' },
      { prompt: 'What family traditions are most important to you?', key: 'familyTraditions' },
      { prompt: 'What are your greatest hopes for your children?', key: 'hopesForChildren' }
    ],
    photoSlots: 2,
    condition: 'hasChildren',
    pdfPages: [17, 18]
  },
  {
    id: 'interlude-midpoint',
    type: 'interlude',
    part: null,
    title: 'You\'re Halfway There',
    subtitle: 'Your story is taking shape beautifully.',
    message: 'You\'ve captured the heart of your story — childhood, education, career, love, and family. Now let\'s explore the friendships, adventures, and wisdom that complete it.',
    pdfPages: null
  },
  {
    id: 'story-friendships',
    type: 'story',
    part: 2,
    category: 'friendships',
    title: 'Friendships & Community',
    subtitle: 'The people who walked beside you.',
    primary: 'Who have been the most important friends in your life? What communities shaped you? Tell us about a time a friend was there when you needed them most.',
    secondary: [
      { prompt: 'Who is your closest friend and how did you meet?', key: 'closestFriend' },
      { prompt: 'What communities or groups have you been part of?', key: 'communities' },
      { prompt: 'What do you value most in a friendship?', key: 'friendshipValues' }
    ],
    photoSlots: 1,
    pdfPages: [19, 20]
  },
  {
    id: 'story-travels',
    type: 'story',
    part: 2,
    category: 'travels',
    title: 'Travels & Adventures',
    subtitle: 'The places that changed you.',
    primary: 'What places have you visited that left a lasting mark on you? Where would you still love to go? What adventure changed your perspective on life?',
    secondary: [
      { prompt: 'What is the most memorable place you\'ve ever visited?', key: 'memorablePlace' },
      { prompt: 'What adventure changed your perspective on life?', key: 'perspectiveAdventure' },
      { prompt: 'Where would you still love to travel?', key: 'dreamTrip' }
    ],
    photoSlots: 2,
    pdfPages: [21, 22]
  },
  {
    id: 'story-challenges',
    type: 'story',
    part: 2,
    category: 'challenges',
    title: 'Challenges & Resilience',
    subtitle: 'The strength you found within.',
    primary: 'What was the hardest thing you\'ve ever been through? How did you find the strength to keep going? What did those challenges teach you about yourself?',
    secondary: [
      { prompt: 'Where did you find strength during your hardest times?', key: 'findingStrength' },
      { prompt: 'What did you learn about yourself through adversity?', key: 'selfLessons' },
      { prompt: 'What advice would you give to someone facing a similar challenge?', key: 'adviceForOthers' }
    ],
    photoSlots: 0,
    pdfPages: [23, 24]
  },
  {
    id: 'story-joys',
    type: 'story',
    part: 2,
    category: 'joys',
    title: 'Joys & Proudest Moments',
    subtitle: 'The moments that made it all worth it.',
    primary: 'What are the happiest moments of your life? What accomplishments are you most proud of? When do you feel most alive?',
    secondary: [
      { prompt: 'What accomplishment are you most proud of?', key: 'proudestAccomplishment' },
      { prompt: 'When do you feel most alive and present?', key: 'feelingAlive' }
    ],
    photoSlots: 2,
    pdfPages: [25, 26]
  },
  {
    id: 'story-wisdom',
    type: 'story',
    part: 2,
    category: 'wisdom',
    title: 'Wisdom & Life Lessons',
    subtitle: 'The knowledge only living can teach.',
    primary: 'What are the most important lessons life has taught you? If you could go back and tell your 20-year-old self one thing, what would it be? What advice would you give the world?',
    secondary: [
      { prompt: 'If you could tell your 20-year-old self one thing, what would it be?', key: 'adviceToYoungerSelf' },
      { prompt: 'What advice would you give to the world?', key: 'adviceToWorld' }
    ],
    photoSlots: 0,
    pdfPages: [27, 28]
  },
  {
    id: 'story-favorites',
    type: 'story',
    part: 2,
    category: 'favorites',
    title: 'Favorite Things',
    subtitle: 'The little things that bring you joy.',
    primary: 'What are your favorite things in life? Your favorite book, movie, song, meal? What hobbies bring you peace? What everyday pleasures do you cherish?',
    secondary: [
      { prompt: 'What is your favorite book, movie, or song, and why?', key: 'favoriteMedia' },
      { prompt: 'What is your favorite meal and who makes it best?', key: 'favoriteMeal' },
      { prompt: 'What hobbies or everyday pleasures bring you the most joy?', key: 'hobbies' }
    ],
    photoSlots: 1,
    pdfPages: [29, 30]
  },

  // ── PART 3: LETTERS TO MY LOVED ONES ─────────────────────────────
  {
    id: 'interlude-letters',
    type: 'interlude',
    part: null,
    title: 'Letters to Your Loved Ones',
    subtitle: 'The most meaningful part of your book.',
    message: 'Now it\'s time to write the letters you\'ve always wanted to write. These words will be cherished forever. Take your time — there\'s no rush.',
    pdfPages: null
  },
  {
    id: 'letter-spouse',
    type: 'letter',
    part: 3,
    recipient: 'spouse',
    title: 'Letter to My Spouse / Partner',
    subtitle: 'The words you want them to always have.',
    primary: 'My dearest...',
    placeholder: 'Write the letter you\'d want your partner to read and hold onto forever. What do you want them to know? What do you want to thank them for?',
    condition: 'hasPartner',
    pdfPages: [33, 34]
  },
  {
    id: 'letter-children',
    type: 'letter',
    part: 3,
    recipient: 'children',
    title: 'Letter to My Children',
    subtitle: 'Guidance and love for the road ahead.',
    primary: 'To my beloved children...',
    placeholder: 'Write a letter your children can turn to whenever they need your words. Share your hopes, your pride, and the wisdom you want to pass down.',
    condition: 'hasChildren',
    pdfPages: [35]
  },
  {
    id: 'letter-grandchildren',
    type: 'letter',
    part: 3,
    recipient: 'grandchildren',
    title: 'Letter to My Grandchildren',
    subtitle: 'A bridge across generations.',
    primary: 'To my grandchildren...',
    placeholder: 'Write to the grandchildren who carry your legacy forward. What do you want them to know about you, about life, about the family they come from?',
    condition: 'hasGrandchildren',
    pdfPages: [36]
  },
  {
    id: 'letter-friends',
    type: 'letter',
    part: 3,
    recipient: 'friends',
    title: 'Letter to My Friends',
    subtitle: 'For the ones who shaped your journey.',
    primary: 'To the friends who shaped my life...',
    placeholder: 'Write to the friends who have walked beside you through life. Thank them, share a memory, tell them what their friendship has meant.',
    pdfPages: [37]
  },
  {
    id: 'letter-world',
    type: 'letter',
    part: 3,
    recipient: 'world',
    title: 'A Letter to the World',
    subtitle: 'Your message to anyone who reads these words.',
    primary: 'To anyone who reads these words...',
    placeholder: 'If you could leave one message for the world — for strangers, for future generations — what would you say?',
    pdfPages: [38, 39]
  },

  // ── PART 4: FINAL WISHES (conditional) ───────────────────────────
  {
    id: 'branch-final-wishes',
    type: 'branch',
    part: null,
    title: 'End-of-Life Wishes',
    subtitle: 'Would you like your book to include your end-of-life preferences?',
    message: 'This section covers funeral preferences, burial wishes, and other important details. It can provide peace of mind for your loved ones. You can always skip this.',
    branchKey: 'finalWishesIncluded',
    pdfPages: null
  },
  {
    id: 'final-wishes',
    type: 'final-wishes',
    part: 4,
    title: 'My Final Wishes',
    subtitle: 'Your preferences for when the time comes.',
    condition: 'finalWishesIncluded',
    sections: [
      {
        title: 'Funeral & Memorial',
        fields: [
          {
            key: 'serviceType',
            label: 'Type of service',
            type: 'select',
            options: [
              { value: 'traditional_funeral', label: 'Traditional funeral' },
              { value: 'celebration_of_life', label: 'Celebration of life' },
              { value: 'religious_ceremony', label: 'Religious ceremony' },
              { value: 'private_family', label: 'Private / family only' },
              { value: 'no_service', label: 'No service' },
              { value: 'other', label: 'Other' }
            ]
          },
          { key: 'serviceLocation', label: 'Preferred location', type: 'text' },
          { key: 'officiant', label: 'Preferred officiant', type: 'text' },
          { key: 'speakers', label: 'Who should speak?', type: 'textarea' }
        ]
      },
      {
        title: 'Burial or Cremation',
        fields: [
          {
            key: 'burialPreference',
            label: 'Preference',
            type: 'select',
            options: [
              { value: 'traditional_burial', label: 'Traditional burial' },
              { value: 'cremation', label: 'Cremation' },
              { value: 'green_burial', label: 'Green / natural burial' },
              { value: 'donation_to_science', label: 'Donation to science' },
              { value: 'other', label: 'Other' }
            ]
          },
          { key: 'cemeteryLocation', label: 'Cemetery / location preference', type: 'text' },
          { key: 'ashDisposition', label: 'If cremated, what should be done with ashes?', type: 'text' },
          { key: 'specialRequests', label: 'Any special requests?', type: 'textarea' }
        ]
      },
      {
        title: 'Obituary',
        fields: [
          { key: 'obituaryDraft', label: 'Draft your obituary or key points to include', type: 'textarea' }
        ]
      },
      {
        title: 'Music, Readings & Special Requests',
        fields: [
          { key: 'music', label: 'Songs to be played', type: 'tags' },
          { key: 'readings', label: 'Poems, scriptures, or readings', type: 'tags' },
          { key: 'flowersDonations', label: 'Flowers, donations, or other wishes', type: 'textarea' }
        ]
      }
    ],
    pdfPages: [41, 42, 43, 44]
  },

  // ── PART 5: ESTATE & LEGAL (conditional) ─────────────────────────
  {
    id: 'branch-estate',
    type: 'branch',
    part: null,
    title: 'Estate & Legal Details',
    subtitle: 'Would you like to include important estate and legal information?',
    message: 'This section records where your important documents are, who to contact, and key financial details. It\'s a practical guide for your family. You can always skip this.',
    branchKey: 'estateIncluded',
    pdfPages: null
  },
  {
    id: 'estate-details',
    type: 'estate',
    part: 5,
    title: 'Estate & Legal Affairs',
    subtitle: 'A practical guide for your loved ones.',
    condition: 'estateIncluded',
    sections: [
      {
        title: 'Will & Testament',
        fields: [
          { key: 'hasWill', label: 'Do you have a will?', type: 'boolean' },
          { key: 'willDate', label: 'Date of will', type: 'text' },
          { key: 'willLocation', label: 'Where is it located?', type: 'text' },
          { key: 'attorneyName', label: 'Attorney / law firm', type: 'text' },
          { key: 'attorneyPhone', label: 'Attorney phone', type: 'text' },
          { key: 'executors', label: 'Executor(s)', type: 'textarea' }
        ]
      },
      {
        title: 'Power of Attorney',
        fields: [
          { key: 'financialPoaAgent', label: 'Financial POA agent', type: 'text' },
          { key: 'financialPoaLocation', label: 'Financial POA document location', type: 'text' },
          { key: 'healthcarePoaAgent', label: 'Healthcare POA agent', type: 'text' },
          { key: 'healthcarePoaLocation', label: 'Healthcare POA document location', type: 'text' }
        ]
      },
      {
        title: 'Healthcare Directive',
        fields: [
          { key: 'hasLivingWill', label: 'Do you have a living will?', type: 'boolean' },
          { key: 'livingWillLocation', label: 'Where is it located?', type: 'text' },
          { key: 'lifeSupportPreferences', label: 'Life support preferences', type: 'textarea' },
          { key: 'organDonationWishes', label: 'Organ donation wishes', type: 'textarea' }
        ]
      },
      {
        title: 'Insurance Policies',
        fields: [
          { key: 'insurancePolicies', label: 'Insurance policies', type: 'array', itemFields: [
            { key: 'type', label: 'Type', type: 'text' },
            { key: 'provider', label: 'Company', type: 'text' },
            { key: 'policyNumber', label: 'Policy number', type: 'text' },
            { key: 'beneficiary', label: 'Beneficiary', type: 'text' }
          ]}
        ]
      },
      {
        title: 'Financial Accounts',
        fields: [
          { key: 'financialAccounts', label: 'Accounts', type: 'array', itemFields: [
            { key: 'institution', label: 'Institution', type: 'text' },
            { key: 'type', label: 'Account type', type: 'text' },
            { key: 'accountHint', label: 'Last 4 digits', type: 'text' },
            { key: 'contactInfo', label: 'Contact', type: 'text' }
          ]}
        ]
      },
      {
        title: 'Bank Accounts',
        printable: 'bank',
        fields: [
          { key: 'bankAccounts', label: 'Bank accounts', type: 'array', itemFields: [
            { key: 'bankName', label: 'Bank', type: 'text' },
            { key: 'accountType', label: 'Type (checking, savings)', type: 'text' },
            { key: 'last4', label: 'Last 4 digits', type: 'text' },
            { key: 'branch', label: 'Branch location', type: 'text' },
            { key: 'contactPhone', label: 'Phone', type: 'text' },
            { key: 'notes', label: 'Notes', type: 'text' }
          ]}
        ]
      },
      {
        title: 'Crypto Accounts',
        printable: 'crypto',
        fields: [
          { key: 'cryptoAccounts', label: 'Crypto holdings', type: 'array', itemFields: [
            { key: 'exchange', label: 'Exchange / wallet name', type: 'text' },
            { key: 'asset', label: 'Asset (BTC, ETH...)', type: 'text' },
            { key: 'walletType', label: 'Wallet type (hot, cold, hardware)', type: 'text' },
            { key: 'walletHint', label: 'Identifier hint (last 4 of address)', type: 'text' },
            { key: 'recoveryLocation', label: 'Where recovery info is stored', type: 'text' },
            { key: 'notes', label: 'Notes (no seed phrases or passwords)', type: 'text' }
          ]}
        ]
      },
      {
        title: 'Life Insurance Policies',
        printable: 'life_insurance',
        fields: [
          { key: 'lifeInsurance', label: 'Life insurance policies', type: 'array', itemFields: [
            { key: 'provider', label: 'Insurance company', type: 'text' },
            { key: 'policyNumber', label: 'Policy number', type: 'text' },
            { key: 'policyType', label: 'Type (term, whole, universal)', type: 'text' },
            { key: 'faceValue', label: 'Face value / coverage amount', type: 'text' },
            { key: 'beneficiary', label: 'Beneficiary', type: 'text' },
            { key: 'agentName', label: 'Agent name', type: 'text' },
            { key: 'agentPhone', label: 'Agent phone', type: 'text' },
            { key: 'notes', label: 'Notes', type: 'text' }
          ]}
        ]
      },
      {
        title: 'Property & Real Estate',
        fields: [
          { key: 'properties', label: 'Properties', type: 'array', itemFields: [
            { key: 'address', label: 'Address', type: 'text' },
            { key: 'type', label: 'Type', type: 'text' },
            { key: 'ownership', label: 'Ownership', type: 'text' },
            { key: 'estimatedValue', label: 'Estimated value', type: 'text' }
          ]}
        ]
      },
      {
        title: 'Debts & Liabilities',
        fields: [
          { key: 'debts', label: 'Debts', type: 'array', itemFields: [
            { key: 'creditor', label: 'Creditor', type: 'text' },
            { key: 'type', label: 'Type', type: 'text' },
            { key: 'balance', label: 'Balance', type: 'text' }
          ]}
        ]
      },
      {
        title: 'Beneficiaries',
        fields: [
          { key: 'beneficiaries', label: 'Beneficiary designations', type: 'array', itemFields: [
            { key: 'name', label: 'Name', type: 'text' },
            { key: 'relationship', label: 'Relationship', type: 'text' },
            { key: 'designation', label: 'Account / policy', type: 'text' },
            { key: 'percentage', label: '% or amount', type: 'text' }
          ]}
        ]
      },
      {
        title: 'Digital Accounts & Passwords',
        fields: [
          { key: 'passwordManagerUsed', label: 'Password manager used', type: 'text' },
          { key: 'masterPasswordLocation', label: 'Where is the master password stored?', type: 'text' },
          { key: 'digitalAccountsNote', label: 'Notes about digital accounts', type: 'textarea' }
        ]
      },
      {
        title: 'Important Contacts',
        fields: [
          { key: 'importantContacts', label: 'Key contacts', type: 'array', itemFields: [
            { key: 'role', label: 'Role (attorney, advisor, doctor, etc.)', type: 'text' },
            { key: 'name', label: 'Name', type: 'text' },
            { key: 'phone', label: 'Phone', type: 'text' },
            { key: 'email', label: 'Email', type: 'text' }
          ]}
        ]
      },
      {
        title: 'Document Locator',
        fields: [
          { key: 'documentLocations', label: 'Where are your important documents?', type: 'array', itemFields: [
            { key: 'document', label: 'Document', type: 'text' },
            { key: 'location', label: 'Location', type: 'text' }
          ]}
        ]
      }
    ],
    pdfPages: [45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58]
  },

  // ── PART 6: REFLECTIONS & CLOSING ────────────────────────────────
  {
    id: 'reflections',
    type: 'reflections',
    part: 6,
    title: 'Reflections & Closing',
    subtitle: 'Your final words of wisdom and love.',
    sections: [
      {
        key: 'ethicalWill',
        title: 'My Ethical Will — Values I Leave Behind',
        prompt: 'An ethical will isn\'t about money or possessions — it\'s about the values, beliefs, and life lessons you want to pass on. What do you want your loved ones to carry forward?',
        placeholder: 'The values I want to pass on are...'
      },
      {
        key: 'thingsToKnow',
        title: 'Things I Want You to Know',
        prompt: 'Are there things you\'ve never said? Secrets to share, regrets to express, or gratitude to offer? This is your space for the unspoken.',
        placeholder: 'There are some things I want you to know...'
      },
      {
        key: 'finalWords',
        title: 'Final Words',
        prompt: '"The best and most beautiful things in the world cannot be seen or even touched — they must be felt with the heart." — Helen Keller\n\nThis is your last page. What is the one final message of love you want to leave behind?',
        placeholder: 'My final words to you are...'
      }
    ],
    pdfPages: [60, 61, 62]
  },

  // ── COVER CUSTOMIZATION ──────────────────────────────────────────
  {
    id: 'cover-customization',
    type: 'cover',
    part: null,
    title: 'Design Your Cover',
    subtitle: 'Choose the look and feel of your book.',
    colorThemes: [
      { id: 'gold', label: 'Gold', primary: '#cfb53b', secondary: '#f5e6b8', text: '#2c2c2c' },
      { id: 'navy', label: 'Navy', primary: '#1b3a5c', secondary: '#c8d8e8', text: '#ffffff' },
      { id: 'forest', label: 'Forest', primary: '#2d5a3d', secondary: '#c8ddd0', text: '#ffffff' },
      { id: 'burgundy', label: 'Burgundy', primary: '#722f37', secondary: '#e8c8cc', text: '#ffffff' },
      { id: 'slate', label: 'Slate', primary: '#4a5568', secondary: '#cbd5e0', text: '#ffffff' }
    ],
    pdfPages: [1, 63]
  },

  // ── PREVIEW & CHECKOUT ───────────────────────────────────────────
  {
    id: 'book-preview',
    type: 'preview',
    part: null,
    title: 'Preview Your Book',
    subtitle: 'See how your personalized book will look before you order.',
    pdfPages: null
  },
  {
    id: 'checkout',
    type: 'checkout',
    part: null,
    title: 'Order Your Book',
    subtitle: 'Choose your edition and we\'ll print and ship it to you.',
    pricing: {
      softcover: { price: 3999, label: '$39.99', description: 'Perfect bound, matte finish, full color' },
      hardcover: { price: 5999, label: '$59.99', description: 'Casewrap, gloss laminate, full color' }
    },
    shippingLevels: [
      { id: 'MAIL', label: 'Standard Mail', description: '7-14 business days' },
      { id: 'PRIORITY_MAIL', label: 'Priority Mail', description: '4-7 business days' },
      { id: 'GROUND', label: 'Ground', description: '4-7 business days' },
      { id: 'EXPEDITED', label: 'Expedited', description: '3-5 business days' },
      { id: 'EXPRESS', label: 'Express', description: '1-3 business days' }
    ],
    pdfPages: null
  }
];

/**
 * Returns the step sequence for a given session, respecting conditional steps.
 * Skips steps where the condition isn't met.
 */
export function getActiveSteps(session) {
  return BOOK_STEPS.filter(step => {
    if (!step.condition) return true;

    switch (step.condition) {
      case 'hasPartner':
        return session.hasPartner === true;
      case 'hasChildren':
        return session.hasChildren === true;
      case 'hasGrandchildren':
        return session.hasGrandchildren === true;
      case 'finalWishesIncluded':
        return session.finalWishesIncluded === true;
      case 'estateIncluded':
        return session.estateIncluded === true;
      default:
        return true;
    }
  });
}

/**
 * Get the total number of active steps for a session.
 */
export function getActiveStepCount(session) {
  return getActiveSteps(session).length;
}

/**
 * Get a specific step by its ID.
 */
export function getStepById(stepId) {
  return BOOK_STEPS.find(s => s.id === stepId);
}

export default { BOOK_STEPS, getActiveSteps, getActiveStepCount, getStepById };
