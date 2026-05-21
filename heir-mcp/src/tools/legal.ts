/**
 * MCP Tools for Legal Education and Bar Exam Preparation
 */

import type { Tool, CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { HeirApiClient } from '../index.js';

export const legalTools: Tool[] = [
  {
    name: 'heir_legal_explain_concept',
    description: 'Explain a legal concept from bar exam curriculum (Contracts, Evidence, ConLaw, Torts, Property, CivPro, CrimLaw)',
    inputSchema: {
      type: 'object',
      properties: {
        concept: {
          type: 'string',
          description: 'The legal concept to explain (e.g., "hearsay", "proximate cause", "res judicata")',
        },
        subject: {
          type: 'string',
          enum: ['contracts', 'evidence', 'constitutional_law', 'torts', 'real_property', 'civil_procedure', 'criminal_law'],
          description: 'Bar exam subject area',
        },
      },
      required: ['concept'],
    },
  },
  {
    name: 'heir_legal_practice_question',
    description: 'Get a bar exam practice question with answer and explanation',
    inputSchema: {
      type: 'object',
      properties: {
        subject: {
          type: 'string',
          enum: ['contracts', 'evidence', 'constitutional_law', 'torts', 'real_property', 'civil_procedure', 'criminal_law'],
          description: 'Bar exam subject area',
        },
        difficulty: {
          type: 'string',
          enum: ['easy', 'medium', 'hard'],
          description: 'Question difficulty level',
        },
      },
      required: ['subject'],
    },
  },
  {
    name: 'heir_legal_irac_analysis',
    description: 'Perform IRAC (Issue, Rule, Application, Conclusion) analysis on a legal scenario',
    inputSchema: {
      type: 'object',
      properties: {
        scenario: {
          type: 'string',
          description: 'The legal scenario or fact pattern to analyze',
        },
        subject: {
          type: 'string',
          enum: ['contracts', 'evidence', 'constitutional_law', 'torts', 'real_property', 'civil_procedure', 'criminal_law'],
          description: 'Primary subject area for analysis',
        },
      },
      required: ['scenario'],
    },
  },
  {
    name: 'heir_legal_ucc_lookup',
    description: 'Look up UCC (Uniform Commercial Code) provisions, especially Article 2 Sales',
    inputSchema: {
      type: 'object',
      properties: {
        section: {
          type: 'string',
          description: 'UCC section number (e.g., "2-201", "2-207", "2-601")',
        },
        topic: {
          type: 'string',
          description: 'Topic to look up (e.g., "statute of frauds", "battle of the forms", "perfect tender")',
        },
      },
    },
  },
  {
    name: 'heir_legal_estate_issue',
    description: 'Get legal guidance on estate planning issues (will contests, trust disputes, fiduciary duties)',
    inputSchema: {
      type: 'object',
      properties: {
        issue_type: {
          type: 'string',
          enum: ['will_contest', 'trust_dispute', 'fiduciary_breach', 'undue_influence', 'capacity', 'property_transfer'],
          description: 'Type of estate issue',
        },
        jurisdiction: {
          type: 'string',
          description: 'State or jurisdiction (optional)',
        },
        facts: {
          type: 'string',
          description: 'Brief description of the situation',
        },
      },
      required: ['issue_type'],
    },
  },
];

// Legal concept definitions for fallback
const LEGAL_CONCEPTS: Record<string, { definition: string; subject: string; cases?: string[] }> = {
  'hearsay': {
    definition: 'An out-of-court statement offered to prove the truth of the matter asserted. Generally inadmissible under FRE 802 unless an exception (FRE 803, 804) or exemption (FRE 801(d)) applies.',
    subject: 'evidence',
    cases: ['Crawford v. Washington', 'Ohio v. Roberts'],
  },
  'res judicata': {
    definition: 'Claim preclusion. A final judgment on the merits bars relitigation of the same claim between the same parties or their privies.',
    subject: 'civil_procedure',
    cases: ['Cromwell v. County of Sac'],
  },
  'collateral estoppel': {
    definition: 'Issue preclusion. Bars relitigation of an issue actually litigated and necessarily decided in a prior action.',
    subject: 'civil_procedure',
  },
  'proximate cause': {
    definition: 'Legal causation requiring that the harm be a foreseeable result of defendant\'s negligent conduct. Limits liability to reasonably foreseeable consequences.',
    subject: 'torts',
    cases: ['Palsgraf v. Long Island Railroad'],
  },
  'consideration': {
    definition: 'A bargained-for exchange of legal value. Each party must give something of value or forbear from exercising a legal right.',
    subject: 'contracts',
    cases: ['Hamer v. Sidway'],
  },
  'due process': {
    definition: 'Constitutional guarantee (5th and 14th Amendments) that no person shall be deprived of life, liberty, or property without due process of law. Includes procedural (fair procedures) and substantive (fundamental rights) components.',
    subject: 'constitutional_law',
    cases: ['Mathews v. Eldridge', 'Roe v. Wade'],
  },
  'fee simple absolute': {
    definition: 'The most complete form of property ownership. Potentially infinite duration, freely alienable, and descendible without restriction.',
    subject: 'real_property',
  },
  'mens rea': {
    definition: 'Guilty mind. The mental state required for criminal liability. MPC levels: purposely, knowingly, recklessly, negligently.',
    subject: 'criminal_law',
  },
  'miranda rights': {
    definition: 'Rights that must be read to suspects in custodial interrogation: right to silence, statements can be used against you, right to attorney, attorney provided if cannot afford.',
    subject: 'criminal_law',
    cases: ['Miranda v. Arizona'],
  },
};

// UCC sections for fallback
const UCC_SECTIONS: Record<string, { title: string; content: string; keyRules: string[] }> = {
  '2-201': {
    title: 'Statute of Frauds',
    content: 'Contracts for sale of goods $500 or more require a writing signed by party to be charged.',
    keyRules: [
      'Writing must indicate contract and specify quantity',
      'Exceptions: specially manufactured goods, admission in court, part performance',
      'Merchant confirmatory memo: recipient has 10 days to object',
    ],
  },
  '2-207': {
    title: 'Battle of the Forms',
    content: 'Acceptance with additional or different terms can still form a contract.',
    keyRules: [
      'Definite expression of acceptance forms contract even with different terms',
      'Between merchants: additional terms become part unless material alteration',
      'Different terms: knockout rule applies in most jurisdictions',
    ],
  },
  '2-601': {
    title: 'Perfect Tender Rule',
    content: 'Buyer can reject goods that fail to conform to contract in any respect.',
    keyRules: [
      'Buyer may: reject whole, accept whole, or accept part/reject part',
      'Exceptions: cure (§2-508), installment contracts, commercial impracticability',
      'Must reject within reasonable time and notify seller',
    ],
  },
  '2-615': {
    title: 'Commercial Impracticability',
    content: 'Excuse from performance when contingency makes performance impracticable.',
    keyRules: [
      'Event must be unforeseeable',
      'Non-occurrence must have been a basic assumption',
      'Seller must have acted in good faith',
    ],
  },
};

// Sample practice questions
const PRACTICE_QUESTIONS: Record<string, any[]> = {
  contracts: [
    {
      question: 'A buyer orally agreed to purchase 500 widgets from a seller for $2,000. Both parties are merchants. The seller sent a written confirmation memo to the buyer, who received it but never responded. Is the contract enforceable against the buyer?',
      choices: ['A. No, because the buyer never signed a writing.', 'B. No, because oral contracts for goods are unenforceable.', 'C. Yes, because the merchant\'s confirmatory memo satisfies the statute of frauds.', 'D. Yes, because part performance removes the statute of frauds.'],
      correctAnswer: 'C',
      explanation: 'Under UCC § 2-201(2), between merchants, a written confirmation sent within a reasonable time satisfies the statute of frauds against both parties unless the recipient objects in writing within 10 days.',
      difficulty: 'medium',
    },
  ],
  evidence: [
    {
      question: 'A witness testifies: "The defendant told me, \'I was driving too fast when I hit the plaintiff.\'" Is this statement admissible?',
      choices: ['A. No, as inadmissible hearsay.', 'B. No, as not relevant.', 'C. Yes, as a party opponent admission.', 'D. Yes, as a present sense impression.'],
      correctAnswer: 'C',
      explanation: 'Under FRE 801(d)(2)(A), a statement by a party opponent offered against that party is not hearsay. The defendant\'s own statement is admissible against him.',
      difficulty: 'easy',
    },
  ],
  torts: [
    {
      question: 'A bystander sees a child drowning in a shallow pool. The bystander, an excellent swimmer, does nothing and the child drowns. Under traditional common law, is the bystander liable?',
      choices: ['A. Yes, because the bystander had ability to save the child.', 'B. Yes, because a reasonable person would have helped.', 'C. No, because there is generally no duty to rescue.', 'D. No, because the bystander did not create the peril.'],
      correctAnswer: 'C',
      explanation: 'Under traditional common law, there is no general duty to rescue, even if rescue would be easy and riskless. Exceptions exist for special relationships, creating the peril, or undertaking rescue.',
      difficulty: 'medium',
    },
  ],
};

export async function handleLegalTool(
  toolName: string,
  args: Record<string, unknown>,
  client?: HeirApiClient
): Promise<CallToolResult> {
  try {
    // Try API first if client available
    if (client) {
      try {
        const response = await client.post('/api/legal/tool', {
          tool: toolName,
          args,
        });
        return {
          content: [{ type: 'text', text: JSON.stringify(response, null, 2) }],
        };
      } catch (apiError) {
        // Fall through to local handling
      }
    }

    // Local fallback handling
    switch (toolName) {
      case 'heir_legal_explain_concept': {
        const concept = (args.concept as string)?.toLowerCase();
        const conceptInfo = LEGAL_CONCEPTS[concept];
        
        if (conceptInfo) {
          let result = `**${concept.toUpperCase()}** (${conceptInfo.subject})\n\n`;
          result += `**Definition:** ${conceptInfo.definition}\n`;
          if (conceptInfo.cases?.length) {
            result += `\n**Key Cases:** ${conceptInfo.cases.join(', ')}`;
          }
          return { content: [{ type: 'text', text: result }] };
        }
        
        return {
          content: [{
            type: 'text',
            text: `Concept "${args.concept}" not found in local database. Available concepts: ${Object.keys(LEGAL_CONCEPTS).join(', ')}`,
          }],
        };
      }

      case 'heir_legal_practice_question': {
        const subject = args.subject as string;
        const questions = PRACTICE_QUESTIONS[subject];
        
        if (!questions?.length) {
          return {
            content: [{
              type: 'text',
              text: `No practice questions available for ${subject}. Available subjects: ${Object.keys(PRACTICE_QUESTIONS).join(', ')}`,
            }],
          };
        }
        
        const q = questions[Math.floor(Math.random() * questions.length)];
        let result = `**${subject.toUpperCase()} Practice Question** (${q.difficulty})\n\n`;
        result += `${q.question}\n\n`;
        result += q.choices.join('\n');
        result += `\n\n---\n**Correct Answer:** ${q.correctAnswer}\n\n**Explanation:** ${q.explanation}`;
        
        return { content: [{ type: 'text', text: result }] };
      }

      case 'heir_legal_irac_analysis': {
        const scenario = args.scenario as string;
        const subject = args.subject as string || 'general';
        
        const result = `**IRAC Analysis** (${subject})\n\n` +
          `**Scenario:** ${scenario.substring(0, 200)}...\n\n` +
          `**I - Issue:** [Identify the legal question raised by the facts]\n\n` +
          `**R - Rule:** [State the applicable legal rule, elements, and exceptions]\n\n` +
          `**A - Application:** [Apply each element to the specific facts]\n\n` +
          `**C - Conclusion:** [State your conclusion on each issue]\n\n` +
          `*Use the IRAC framework to structure your analysis. Consider both sides where facts are ambiguous.*`;
        
        return { content: [{ type: 'text', text: result }] };
      }

      case 'heir_legal_ucc_lookup': {
        const section = args.section as string;
        const topic = (args.topic as string)?.toLowerCase();
        
        // Direct section lookup
        if (section && UCC_SECTIONS[section]) {
          const s = UCC_SECTIONS[section];
          let result = `**UCC §${section}: ${s.title}**\n\n`;
          result += `${s.content}\n\n`;
          result += `**Key Rules:**\n${s.keyRules.map(r => `• ${r}`).join('\n')}`;
          return { content: [{ type: 'text', text: result }] };
        }
        
        // Topic search
        if (topic) {
          for (const [sectionNum, info] of Object.entries(UCC_SECTIONS)) {
            if (info.title.toLowerCase().includes(topic) || 
                info.content.toLowerCase().includes(topic)) {
              let result = `**UCC §${sectionNum}: ${info.title}**\n\n`;
              result += `${info.content}\n\n`;
              result += `**Key Rules:**\n${info.keyRules.map(r => `• ${r}`).join('\n')}`;
              return { content: [{ type: 'text', text: result }] };
            }
          }
        }
        
        return {
          content: [{
            type: 'text',
            text: `UCC section not found. Available sections: ${Object.keys(UCC_SECTIONS).join(', ')}`,
          }],
        };
      }

      case 'heir_legal_estate_issue': {
        const issueType = args.issue_type as string;
        const jurisdiction = args.jurisdiction as string || 'General';
        const facts = args.facts as string || '';
        
        const guidance: Record<string, string> = {
          'will_contest': `**Will Contest Analysis** (${jurisdiction})\n\n` +
            `Common grounds for contesting a will:\n` +
            `1. **Lack of Testamentary Capacity** - Testator must understand nature of assets, natural objects of bounty, and that they're making a will\n` +
            `2. **Undue Influence** - Overcame testator's free will through improper means\n` +
            `3. **Fraud** - Misrepresentation that induced will execution\n` +
            `4. **Improper Execution** - Failed to comply with formalities (witnesses, signature)\n` +
            `5. **Revocation** - Will was properly revoked by later will or physical act`,
          
          'trust_dispute': `**Trust Dispute Analysis** (${jurisdiction})\n\n` +
            `Key trust issues:\n` +
            `1. **Trust Validity** - Formation requirements, capacity, proper funding\n` +
            `2. **Trustee Duties** - Fiduciary duties of loyalty, prudence, impartiality\n` +
            `3. **Beneficiary Rights** - Right to information, accounting, distributions\n` +
            `4. **Trust Modification** - Grounds for modification or termination\n` +
            `5. **Breach of Trust** - Remedies for trustee misconduct`,
          
          'fiduciary_breach': `**Fiduciary Breach Analysis** (${jurisdiction})\n\n` +
            `Fiduciary duties owed by executors, trustees, and agents:\n` +
            `1. **Duty of Loyalty** - No self-dealing, conflicts of interest\n` +
            `2. **Duty of Care** - Prudent person standard in administration\n` +
            `3. **Duty of Impartiality** - Balance interests of all beneficiaries\n` +
            `4. **Duty to Account** - Provide accurate records and reports\n` +
            `5. **Duty to Preserve** - Maintain and protect assets\n\n` +
            `**Remedies:** Surcharge, removal, denial of compensation, damages`,
          
          'undue_influence': `**Undue Influence Analysis** (${jurisdiction})\n\n` +
            `Elements to prove undue influence:\n` +
            `1. Susceptible person (elderly, ill, isolated)\n` +
            `2. Opportunity to exert influence\n` +
            `3. Disposition to exert influence (motive)\n` +
            `4. Actual exertion resulting in unnatural disposition\n\n` +
            `**Burden shifting:** Confidential relationship + suspicious circumstances may shift burden to proponent`,
          
          'capacity': `**Testamentary Capacity Analysis** (${jurisdiction})\n\n` +
            `Testator must understand:\n` +
            `1. Nature and extent of their property\n` +
            `2. Natural objects of their bounty (family members)\n` +
            `3. That they are making a disposition of property\n` +
            `4. How these elements relate to form a plan\n\n` +
            `**Lower standard than contractual capacity.** Lucid intervals count. Medical diagnosis alone isn't determinative.`,
          
          'property_transfer': `**Property Transfer Analysis** (${jurisdiction})\n\n` +
            `Key considerations:\n` +
            `1. **Deed Requirements** - Writing, description, delivery, acceptance\n` +
            `2. **Recording Acts** - Race, notice, or race-notice jurisdiction\n` +
            `3. **Title Issues** - Chain of title, encumbrances, liens\n` +
            `4. **Joint Tenancy** - Survivorship vs. tenancy in common\n` +
            `5. **Beneficiary Deeds** - Transfer-on-death deeds where available`,
        };
        
        let result = guidance[issueType] || `Unknown issue type: ${issueType}`;
        if (facts) {
          result += `\n\n**Your Facts:** ${facts.substring(0, 300)}...\n\n*Consider how the above framework applies to your specific situation.*`;
        }
        
        return { content: [{ type: 'text', text: result }] };
      }

      default:
        return {
          content: [{ type: 'text', text: `Unknown legal tool: ${toolName}` }],
          isError: true,
        };
    }
  } catch (error) {
    return {
      content: [{
        type: 'text',
        text: `Error handling legal tool: ${error instanceof Error ? error.message : String(error)}`,
      }],
      isError: true,
    };
  }
}
