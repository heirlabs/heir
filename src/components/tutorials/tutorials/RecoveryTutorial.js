export default {
  id: 'recovery',
  name: 'Recovery System',
  description: 'Learn how to set up and use account recovery features',
  defaultDuration: 10000,
  steps: [
    {
      id: 'recovery-overview',
      text: "Recovery systems protect your access to HEIR if you lose your password, PIN, or device. Setting up recovery is crucial - without it, you could lose access to your estate plans.",
      duration: 12000,
      target: '.recovery-container',
      action: 'highlight',
      tooltip: "Protect your access with recovery systems"
    },
    {
      id: 'recovery-methods',
      text: "Choose from multiple recovery methods: email recovery, SMS codes, recovery phrases, trusted contacts, or hardware keys. Using multiple methods provides the best security.",
      duration: 12000,
      target: '.recovery-methods',
      action: 'highlight',
      tooltip: "Multiple recovery options for maximum security"
    },
    {
      id: 'email-recovery',
      text: "Email recovery sends secure links to your registered email addresses. Use multiple email accounts from different providers to ensure you can always access one.",
      duration: 11000,
      target: '.email-recovery-setup',
      action: 'highlight',
      tooltip: "Email recovery using multiple secure addresses"
    },
    {
      id: 'sms-recovery',
      text: "SMS recovery sends codes to your phone numbers. Add multiple numbers if possible - your primary phone and a backup or family member's phone for emergencies.",
      duration: 11000,
      target: '.sms-recovery-setup',
      action: 'highlight',
      tooltip: "SMS codes sent to multiple phone numbers"
    },
    {
      id: 'recovery-phrase',
      text: "Recovery phrases are 12-24 word sequences that restore full access. Write them down and store safely - they're like master keys to your entire estate planning system.",
      duration: 12000,
      target: '.recovery-phrase-setup',
      action: 'highlight',
      tooltip: "Seed phrases provide complete account recovery"
    },
    {
      id: 'trusted-contacts',
      text: "Trusted contacts can help you recover access by confirming your identity. Choose people you trust completely - they'll have significant power over your account recovery.",
      duration: 12000,
      target: '.trusted-contacts-setup',
      action: 'highlight',
      tooltip: "Trusted people who can verify your identity"
    },
    {
      id: 'hardware-keys',
      text: "Hardware security keys (like YubiKey) provide the strongest protection against account takeover. They're physical devices that prove your identity cryptographically.",
      duration: 12000,
      target: '.hardware-key-setup',
      action: 'highlight',
      tooltip: "Physical security keys for maximum protection"
    },
    {
      id: 'recovery-testing',
      text: "Test your recovery methods regularly to ensure they work when needed. Testing doesn't affect your account but confirms you can recover access if necessary.",
      duration: 11000,
      target: '.recovery-testing',
      action: 'highlight',
      tooltip: "Regular testing ensures recovery methods work"
    },
    {
      id: 'recovery-security',
      text: "Recovery security features include time delays, notification requirements, and multi-factor confirmation to prevent unauthorized access by attackers or mistakes.",
      duration: 12000,
      target: '.recovery-security-features',
      action: 'highlight',
      tooltip: "Security measures prevent unauthorized recovery"
    },
    {
      id: 'emergency-recovery',
      text: "Emergency recovery procedures help if all normal methods fail. This involves identity verification through legal documents and may take several days to complete.",
      duration: 12000,
      target: '.emergency-recovery-info',
      action: 'highlight',
      tooltip: "Last resort recovery through legal identity verification"
    },
    {
      id: 'recovery-complete',
      text: "Excellent! Your recovery systems are set up. These safeguards ensure you can always access your estate plans while keeping them secure from unauthorized access.",
      duration: 11000,
      target: '.recovery-save-button',
      action: 'pulse',
      tooltip: "Your account recovery is fully protected!"
    }
  ]
};