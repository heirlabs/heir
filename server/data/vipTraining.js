/**
 * VIP Training Module Data
 * Contains all training content for the VIP Professional certification program
 */

export const VIP_TRAINING_VERSION = '1.0';
export const VIP_EXAM_VERSION = '1.0';
export const VIP_PASSING_SCORE = 80;
export const VIP_MAX_EXAM_ATTEMPTS = 3;
export const VIP_TERMS_VERSION = '2025.01';

export const trainingModules = [
  {
    id: 'intro',
    title: 'Introduction to VIP Professional Program',
    description: 'Overview of the VIP Professional program, responsibilities, and benefits.',
    estimatedMinutes: 15,
    order: 1,
    content: {
      sections: [
        {
          title: 'What is a VIP Professional?',
          body: `A Verified Inheritance Professional (VIP) is a licensed professional who has completed our certification program and can use the HEIR.ES AI Copilot to efficiently serve clients with estate planning, trust management, and inheritance services.

As a VIP, you gain access to:
- AI-powered decision support and document drafting tools
- Streamlined client workflows
- Priority support and training resources
- VIP badge displayed on your professional profile`
        },
        {
          title: 'Responsibilities',
          body: `As a VIP Professional, you agree to:
- Always review AI-generated content before presenting to clients
- Maintain your professional licenses and credentials
- Follow all applicable laws and regulations in your jurisdiction
- Protect client confidentiality and data privacy
- Never represent AI outputs as legal/financial advice without proper review`
        },
        {
          title: 'Important Disclaimers',
          body: `The VIP Copilot is a decision-support tool only. It does NOT:
- Replace professional judgment
- Provide licensed legal, tax, or financial advice
- Create binding legal documents without human review
- Guarantee accuracy of any outputs

You remain fully responsible for all advice and documents you provide to clients.`
        }
      ]
    }
  },
  {
    id: 'copilot-basics',
    title: 'Using the VIP Copilot',
    description: 'Learn how to effectively use the AI Copilot for client work.',
    estimatedMinutes: 30,
    order: 2,
    content: {
      sections: [
        {
          title: 'Copilot Overview',
          body: `The VIP Copilot is an AI assistant designed to help you:
- Draft documents and communications
- Research jurisdictional requirements
- Generate checklists and action items
- Summarize client information
- Identify potential issues or considerations

The Copilot uses advanced language models trained on legal and financial knowledge, but always requires your professional oversight.`
        },
        {
          title: 'Best Practices',
          body: `For optimal results:
1. Provide clear context about the client situation
2. Specify the jurisdiction and applicable laws
3. Ask specific questions rather than broad ones
4. Always verify facts and citations
5. Review all outputs for accuracy and appropriateness
6. Never share sensitive client data unnecessarily`
        },
        {
          title: 'Structured Outputs',
          body: `The Copilot can generate structured outputs including:
- Document drafts (wills, trusts, POAs)
- Checklists and task lists
- Client summaries
- Jurisdiction-specific guidance
- Risk assessments

Use the appropriate command or request type to get structured, actionable outputs.`
        }
      ]
    }
  },
  {
    id: 'compliance',
    title: 'Compliance and Ethics',
    description: 'Understanding compliance requirements and ethical obligations.',
    estimatedMinutes: 25,
    order: 3,
    content: {
      sections: [
        {
          title: 'Regulatory Compliance',
          body: `As a VIP Professional, you must:
- Maintain all required professional licenses
- Follow your jurisdiction's rules on technology use
- Ensure AI tool usage complies with professional conduct rules
- Document your review process for AI-assisted work
- Disclose AI assistance to clients when required`
        },
        {
          title: 'Data Privacy',
          body: `Protecting client data is paramount:
- Only share necessary information with the Copilot
- Never include full SSNs, passwords, or banking details
- Use anonymized or partial data when possible
- Understand that conversations may be logged for quality/compliance
- Clients must consent to AI-assisted services`
        },
        {
          title: 'Ethical Obligations',
          body: `Your professional ethics apply to AI-assisted work:
- Competence: Understand the AI's capabilities and limitations
- Diligence: Review all AI outputs thoroughly
- Confidentiality: Protect client information
- Communication: Be transparent about AI use
- Supervision: You are responsible for all work product`
        }
      ]
    }
  },
  {
    id: 'client-workflow',
    title: 'Client Workflow Integration',
    description: 'Integrating VIP tools into your client service workflow.',
    estimatedMinutes: 20,
    order: 4,
    content: {
      sections: [
        {
          title: 'Onboarding Clients',
          body: `When working with clients through HEIR.ES:
1. Verify client identity and eligibility
2. Explain your use of AI-assisted tools
3. Obtain necessary consents
4. Gather comprehensive client information
5. Document the engagement scope`
        },
        {
          title: 'Using Copilot in Client Sessions',
          body: `Effective Copilot use during client work:
- Prepare questions and scenarios beforehand
- Use Copilot for research and drafting, not live client interaction
- Review all outputs before sharing with clients
- Document your review process
- Save important conversations for your records`
        },
        {
          title: 'Deliverables and Sign-off',
          body: `For all client deliverables:
- Professional review is mandatory before delivery
- Add your professional signature/attestation
- Include appropriate disclaimers
- Document the AI-assist + review workflow
- Maintain copies in your professional records`
        }
      ]
    }
  }
];

export const examQuestions = [
  {
    id: 'q1',
    question: 'As a VIP Professional, which of the following is TRUE about AI Copilot outputs?',
    options: [
      { id: 'a', text: 'They can be provided directly to clients without review' },
      { id: 'b', text: 'They replace the need for professional judgment' },
      { id: 'c', text: 'They require professional review before client delivery' },
      { id: 'd', text: 'They constitute licensed legal advice automatically' }
    ],
    correctAnswer: 'c',
    explanation: 'All AI Copilot outputs must be reviewed by a licensed professional before being delivered to clients.',
    moduleId: 'intro'
  },
  {
    id: 'q2',
    question: 'What should you do before using the Copilot for a client matter?',
    options: [
      { id: 'a', text: 'Nothing special, just start using it' },
      { id: 'b', text: 'Obtain client consent for AI-assisted services' },
      { id: 'c', text: 'Share all client documents immediately' },
      { id: 'd', text: 'Tell the client AI will handle everything' }
    ],
    correctAnswer: 'b',
    explanation: 'Clients must consent to AI-assisted services as part of your professional obligations.',
    moduleId: 'compliance'
  },
  {
    id: 'q3',
    question: 'When asking the Copilot for help, you should:',
    options: [
      { id: 'a', text: 'Be as vague as possible' },
      { id: 'b', text: 'Provide clear context and specify the jurisdiction' },
      { id: 'c', text: 'Share all client SSNs and banking details' },
      { id: 'd', text: 'Never specify what type of output you need' }
    ],
    correctAnswer: 'b',
    explanation: 'Providing clear context and jurisdiction helps the Copilot generate more accurate and relevant outputs.',
    moduleId: 'copilot-basics'
  },
  {
    id: 'q4',
    question: 'What type of data should you AVOID sharing with the Copilot?',
    options: [
      { id: 'a', text: 'Client jurisdiction' },
      { id: 'b', text: 'General estate planning scenarios' },
      { id: 'c', text: 'Full Social Security numbers and passwords' },
      { id: 'd', text: 'Beneficiary relationship types' }
    ],
    correctAnswer: 'c',
    explanation: 'Never share sensitive identifiers like full SSNs or passwords. Use anonymized or partial data.',
    moduleId: 'compliance'
  },
  {
    id: 'q5',
    question: 'Who is responsible for the accuracy of work product delivered to clients?',
    options: [
      { id: 'a', text: 'The AI system' },
      { id: 'b', text: 'HEIR.ES platform' },
      { id: 'c', text: 'You, the VIP Professional' },
      { id: 'd', text: 'No one - it\'s shared responsibility' }
    ],
    correctAnswer: 'c',
    explanation: 'As the licensed professional, you are fully responsible for all advice and documents you provide to clients.',
    moduleId: 'intro'
  },
  {
    id: 'q6',
    question: 'The VIP Copilot is best described as:',
    options: [
      { id: 'a', text: 'A replacement for professional services' },
      { id: 'b', text: 'A decision-support and drafting tool' },
      { id: 'c', text: 'A licensed attorney' },
      { id: 'd', text: 'A financial advisor' }
    ],
    correctAnswer: 'b',
    explanation: 'The Copilot is a decision-support tool that assists with research, drafting, and analysis.',
    moduleId: 'copilot-basics'
  },
  {
    id: 'q7',
    question: 'Before delivering AI-assisted work product to a client, you must:',
    options: [
      { id: 'a', text: 'Just add your signature' },
      { id: 'b', text: 'Conduct a thorough professional review' },
      { id: 'c', text: 'Send it immediately to save time' },
      { id: 'd', text: 'Ask the AI to review itself' }
    ],
    correctAnswer: 'b',
    explanation: 'Professional review is mandatory before delivering any AI-assisted work to clients.',
    moduleId: 'client-workflow'
  },
  {
    id: 'q8',
    question: 'Your VIP certification requires you to:',
    options: [
      { id: 'a', text: 'Abandon your professional licenses' },
      { id: 'b', text: 'Only use AI for all client work' },
      { id: 'c', text: 'Maintain all required professional licenses' },
      { id: 'd', text: 'Never disclose AI assistance to clients' }
    ],
    correctAnswer: 'c',
    explanation: 'VIP Professionals must maintain all required professional licenses and credentials.',
    moduleId: 'compliance'
  },
  {
    id: 'q9',
    question: 'When documenting AI-assisted work, you should:',
    options: [
      { id: 'a', text: 'Not keep any records' },
      { id: 'b', text: 'Document your review process and save important conversations' },
      { id: 'c', text: 'Delete all evidence of AI use' },
      { id: 'd', text: 'Claim all work is entirely manual' }
    ],
    correctAnswer: 'b',
    explanation: 'Proper documentation of your review process protects you and your clients.',
    moduleId: 'client-workflow'
  },
  {
    id: 'q10',
    question: 'The VIP badge on your profile indicates:',
    options: [
      { id: 'a', text: 'You are an AI' },
      { id: 'b', text: 'You have completed VIP certification and can use the AI Copilot' },
      { id: 'c', text: 'You no longer need professional credentials' },
      { id: 'd', text: 'You work for HEIR.ES' }
    ],
    correctAnswer: 'b',
    explanation: 'The VIP badge shows you\'ve completed certification and are authorized to use VIP Copilot features.',
    moduleId: 'intro'
  }
];

export const vipTerms = {
  version: VIP_TERMS_VERSION,
  title: 'VIP Professional Terms and Conditions',
  lastUpdated: '2025-01-01',
  sections: [
    {
      title: 'Acceptance of Terms',
      content: 'By participating in the VIP Professional program, you agree to these terms and conditions.'
    },
    {
      title: 'Professional Responsibilities',
      content: `You acknowledge that:
1. You are solely responsible for all advice and work product delivered to clients
2. AI-generated content requires your professional review before delivery
3. You must maintain all required professional licenses and credentials
4. You must comply with all applicable laws, regulations, and professional conduct rules`
    },
    {
      title: 'Data Handling',
      content: `You agree to:
1. Only share necessary client information with the Copilot system
2. Obtain required client consents for AI-assisted services
3. Protect client confidentiality at all times
4. Comply with applicable data protection regulations`
    },
    {
      title: 'Prohibited Uses',
      content: `You may NOT use the VIP Copilot to:
1. Provide services beyond your licensed scope
2. Generate content presented as coming from the AI directly to clients
3. Process highly sensitive data (full SSNs, passwords, etc.)
4. Engage in any illegal or unethical activities`
    },
    {
      title: 'Disclaimer',
      content: `HEIR.ES provides the VIP Copilot "as is" without warranties. You acknowledge that AI outputs may contain errors and require professional verification.`
    },
    {
      title: 'Revocation',
      content: `HEIR.ES may revoke VIP status for violations of these terms, professional misconduct, or loss of required credentials.`
    }
  ]
};

// Helper function to get module by ID
export function getModuleById(moduleId) {
  return trainingModules.find(m => m.id === moduleId);
}

// Helper function to grade exam
export function gradeExam(answers) {
  let correct = 0;
  const results = [];
  
  for (const question of examQuestions) {
    const userAnswer = answers[question.id];
    const isCorrect = userAnswer === question.correctAnswer;
    if (isCorrect) correct++;
    
    results.push({
      questionId: question.id,
      correct: isCorrect,
      userAnswer,
      correctAnswer: question.correctAnswer,
      explanation: question.explanation
    });
  }
  
  const score = Math.round((correct / examQuestions.length) * 100);
  const passed = score >= VIP_PASSING_SCORE;
  
  return {
    score,
    passed,
    passingScore: VIP_PASSING_SCORE,
    totalQuestions: examQuestions.length,
    correctAnswers: correct,
    results
  };
}

export default {
  trainingModules,
  examQuestions,
  vipTerms,
  VIP_TRAINING_VERSION,
  VIP_EXAM_VERSION,
  VIP_PASSING_SCORE,
  VIP_MAX_EXAM_ATTEMPTS,
  VIP_TERMS_VERSION,
  getModuleById,
  gradeExam
};
