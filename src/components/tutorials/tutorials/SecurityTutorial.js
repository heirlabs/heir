export default {
  id: 'security',
  name: 'Security Settings',
  description: 'Learn about security features that protect your digital estate',
  defaultDuration: 10000,
  steps: [
    {
      id: 'security-overview',
      text: "Security settings protect your digital estate from unauthorized access, hacking attempts, and accidental changes. Proper security is essential for inheritance planning.",
      duration: 12000,
      target: '.security-container',
      action: 'highlight',
      tooltip: "Comprehensive security for your digital estate"
    },
    {
      id: 'pin-protection',
      text: "Your 4-digit PIN encrypts all sensitive data locally. Choose a PIN that's memorable but not easily guessed. This PIN is never sent over the internet - it stays on your device.",
      duration: 12000,
      target: '.pin-settings',
      action: 'highlight',
      tooltip: "PIN-based local encryption protects your data"
    },
    {
      id: 'two-factor-auth',
      text: "Two-factor authentication (2FA) adds an extra layer beyond passwords. Even if someone gets your password, they need your phone or authenticator app to access your account.",
      duration: 12000,
      target: '.two-factor-setup',
      action: 'highlight',
      tooltip: "2FA prevents unauthorized access to your account"
    },
    {
      id: 'session-management',
      text: "Session management shows all active logins to your account. You can see devices, locations, and times, and revoke access from any device immediately if needed.",
      duration: 12000,
      target: '.session-management',
      action: 'highlight',
      tooltip: "Monitor and control all access to your account"
    },
    {
      id: 'login-notifications',
      text: "Login notifications alert you whenever someone accesses your account. Get instant alerts via email, SMS, or push notifications for any suspicious activity.",
      duration: 11000,
      target: '.login-notifications',
      action: 'highlight',
      tooltip: "Immediate alerts for any account access"
    },
    {
      id: 'encryption-settings',
      text: "All data is encrypted both in transit and at rest using military-grade encryption. Your private information is protected even from HEIR employees and government requests.",
      duration: 12000,
      target: '.encryption-info',
      action: 'highlight',
      tooltip: "Military-grade encryption protects all your data"
    },
    {
      id: 'access-controls',
      text: "Access controls let you restrict when and where your account can be accessed. Set allowed IP addresses, time restrictions, or geographic limitations for extra security.",
      duration: 12000,
      target: '.access-controls',
      action: 'highlight',
      tooltip: "Control when, where, and how your account is accessed"
    },
    {
      id: 'audit-logs',
      text: "Audit logs record every action taken in your account - logins, changes, views, and more. These logs help you track activity and investigate any suspicious behavior.",
      duration: 12000,
      target: '.audit-logs',
      action: 'highlight',
      tooltip: "Complete logs of all account activity"
    },
    {
      id: 'security-alerts',
      text: "Security alerts notify you of potential threats: repeated failed logins, unusual access patterns, or changes to critical settings. Act quickly on security alerts.",
      duration: 12000,
      target: '.security-alerts',
      action: 'highlight',
      tooltip: "Proactive alerts about potential security issues"
    },
    {
      id: 'privacy-settings',
      text: "Privacy settings control what information is shared and with whom. Minimize data sharing, review third-party access, and keep your estate planning private.",
      duration: 11000,
      target: '.privacy-settings',
      action: 'highlight',
      tooltip: "Control your privacy and data sharing"
    },
    {
      id: 'security-complete',
      text: "Perfect! Your security settings provide comprehensive protection for your digital estate. Regular security reviews help maintain protection as threats evolve.",
      duration: 11000,
      target: '.security-save-button',
      action: 'pulse',
      tooltip: "Your digital estate is fully secured!"
    }
  ]
};