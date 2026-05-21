export default {
  id: 'dead-mans-switch',
  name: 'Dead Man\'s Switch',
  description: 'Configure how your inheritance contract knows when to activate',
  defaultDuration: 11000,
  steps: [
    {
      id: 'switch-overview',
      text: "The dead man's switch determines when your inheritance activates. This is crucial - it's how the system knows you're no longer able to manage your assets yourself.",
      duration: 12000,
      target: '.dead-mans-switch-container',
      action: 'highlight',
      tooltip: "Configure when your inheritance should activate"
    },
    {
      id: 'timeout-method',
      text: "Timeout method requires you to check in regularly (weekly, monthly, etc.). If you miss several check-ins in a row, the system assumes you need help and begins inheritance procedures.",
      duration: 13000,
      target: '.timeout-method-option',
      action: 'highlight',
      tooltip: "Automated activation based on your check-in schedule"
    },
    {
      id: 'oracle-method',
      text: "Oracle method uses external data sources - like death certificates, hospital records, or trusted contacts - to determine activation. This provides more reliable triggers but requires setup.",
      duration: 13000,
      target: '.oracle-method-option',
      action: 'highlight',
      tooltip: "Use external data sources for activation triggers"
    },
    {
      id: 'manual-method',
      text: "Manual method requires trusted contacts to trigger inheritance. Multiple people can be authorized, and you can require consensus to prevent abuse or accidents.",
      duration: 12000,
      target: '.manual-method-option',
      action: 'highlight',
      tooltip: "Trusted contacts trigger inheritance when needed"
    },
    {
      id: 'lockup-period',
      text: "Set your lockup period - how long you can go without checking in before inheritance activates. Consider your lifestyle: frequent travelers might want longer periods.",
      duration: 12000,
      target: '.lockup-period-input',
      action: 'highlight',
      tooltip: "Choose your maximum time between check-ins"
    },
    {
      id: 'grace-period',
      text: "Grace period gives you extra time after initial trigger to cancel if you're still alive but unable to check in normally. This prevents false activations during emergencies.",
      duration: 13000,
      target: '.grace-period-input',
      action: 'highlight',
      tooltip: "Extra time to cancel accidental activation"
    },
    {
      id: 'emergency-contacts',
      text: "Emergency contacts can pause or activate your inheritance in urgent situations. Choose trustworthy people who understand your wishes and can act responsibly.",
      duration: 12000,
      target: '.emergency-contacts-section',
      action: 'highlight',
      tooltip: "Trusted people who can manage emergency situations"
    },
    {
      id: 'notification-system',
      text: "Set up notifications to remind you about check-ins and alert you if activation is pending. Early warnings help prevent accidental triggering of inheritance.",
      duration: 12000,
      target: '.notification-settings',
      action: 'highlight',
      tooltip: "Stay informed about your inheritance status"
    },
    {
      id: 'testing-mode',
      text: "Testing mode lets you simulate activation without actually transferring assets. This helps you verify everything works correctly before going live.",
      duration: 11000,
      target: '.testing-mode-option',
      action: 'highlight',
      tooltip: "Test your setup without real asset transfers"
    },
    {
      id: 'switch-security',
      text: "Your dead man's switch settings are encrypted and secure. Only you can modify them, and activation requires multiple confirmations to prevent accidents or attacks.",
      duration: 12000,
      target: '.switch-security-info',
      action: 'highlight',
      tooltip: "Multiple security layers prevent unauthorized activation"
    },
    {
      id: 'switch-complete',
      text: "Excellent! Your dead man's switch is configured. This mechanism protects your assets while ensuring they transfer to beneficiaries when needed. Ready for final review!",
      duration: 11000,
      target: '.switch-next-button',
      action: 'pulse',
      tooltip: "Continue to contract review and generation"
    }
  ]
};