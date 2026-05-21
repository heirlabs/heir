export default {
  id: 'inheritance-template',
  name: 'Inheritance Rules',
  description: 'Learn about different inheritance legal frameworks and rules',
  defaultDuration: 11000,
  steps: [
    {
      id: 'inheritance-overview',
      text: "Inheritance templates determine how your assets are legally distributed. Different legal systems have different rules - choose the framework that matches your jurisdiction and beliefs.",
      duration: 12000,
      target: '.inheritance-template-container',
      action: 'highlight',
      tooltip: "Choose the legal framework for your inheritance"
    },
    {
      id: 'common-law',
      text: "Common Law allows maximum freedom in asset distribution. You can leave assets to anyone in any proportion. This system is used in the US, UK, Canada, and other Anglo countries.",
      duration: 12000,
      target: '.common-law-option',
      action: 'highlight',
      tooltip: "Maximum flexibility in asset distribution"
    },
    {
      id: 'civil-law',
      text: "Civil Law systems have 'forced heirship' rules that protect family members. Children and spouses have guaranteed inheritance rights. Common in Europe and Latin America.",
      duration: 12000,
      target: '.civil-law-option',
      action: 'highlight',
      tooltip: "Family members have guaranteed inheritance rights"
    },
    {
      id: 'islamic-law',
      text: "Islamic inheritance law (Sharia) has specific rules about asset distribution based on family relationships. It follows detailed proportions outlined in Islamic jurisprudence.",
      duration: 12000,
      target: '.islamic-law-option',
      action: 'highlight',
      tooltip: "Sharia-compliant inheritance distribution"
    },
    {
      id: 'per-capita',
      text: "Per Capita distribution divides assets equally among beneficiaries at the same level. If someone predeceases you, their share is redistributed among survivors.",
      duration: 11000,
      target: '.per-capita-option',
      action: 'highlight',
      tooltip: "Equal distribution among beneficiaries"
    },
    {
      id: 'per-stirpes',
      text: "Per Stirpes (by branch) passes deceased beneficiaries' shares to their children. This preserves family branches and ensures representation across generations.",
      duration: 12000,
      target: '.per-stirpes-option',
      action: 'highlight',
      tooltip: "Inheritance follows family branches"
    },
    {
      id: 'custom-rules',
      text: "Custom rules let you create your own distribution logic. You can set specific conditions, time delays, performance requirements, or any other criteria you choose.",
      duration: 12000,
      target: '.custom-rules-option',
      action: 'highlight',
      tooltip: "Create your own inheritance conditions"
    },
    {
      id: 'legal-compliance',
      text: "Your chosen template affects legal enforceability. While blockchain contracts execute automatically, local laws may still apply. Consider consulting legal professionals.",
      duration: 12000,
      target: '.legal-compliance-info',
      action: 'highlight',
      tooltip: "Consider local legal requirements"
    },
    {
      id: 'template-preview',
      text: "Preview how your chosen template will distribute assets among your beneficiaries. You can see percentage breakdowns and understand the inheritance flow.",
      duration: 11000,
      target: '.template-preview',
      action: 'highlight',
      tooltip: "Preview asset distribution with your chosen rules"
    },
    {
      id: 'template-complete',
      text: "Perfect! Your inheritance rules are set. These rules will govern how your digital assets are distributed according to your wishes and chosen legal framework.",
      duration: 10000,
      target: '.template-next-button',
      action: 'pulse',
      tooltip: "Continue to estate interview for personalization"
    }
  ]
};