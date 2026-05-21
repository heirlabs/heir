import { describe, test, expect } from '@jest/globals';
import {
  parseDelegations,
  cleanDelegationPatterns,
  createDelegationRecord,
  getAgentSwarm,
  agentExists,
  formatDelegationChain,
  SWARM_MAPPINGS
} from '../services/swarmDelegationHandler.js';

describe('Swarm Delegation Handler Tests', () => {

  describe('SWARM_MAPPINGS', () => {
    test('contains wealth swarm agents', () => {
      expect(SWARM_MAPPINGS.wealth).toContain('lead_wealth_advisor');
      expect(SWARM_MAPPINGS.wealth).toContain('estate_attorney');
      expect(SWARM_MAPPINGS.wealth).toContain('islamic_scholar');
    });

    test('contains accounting swarm agents', () => {
      expect(SWARM_MAPPINGS.accounting).toContain('lead_accounting_advisor');
      expect(SWARM_MAPPINGS.accounting).toContain('audit_specialist');
      expect(SWARM_MAPPINGS.accounting).toContain('tax_compliance_specialist');
    });

    test('contains legal swarm agents', () => {
      expect(SWARM_MAPPINGS.legal).toContain('contracts_specialist');
      expect(SWARM_MAPPINGS.legal).toContain('evidence_specialist');
    });
  });

  describe('getAgentSwarm', () => {
    test('returns correct swarm for wealth agents', () => {
      expect(getAgentSwarm('lead_wealth_advisor')).toBe('wealth');
      expect(getAgentSwarm('estate_attorney')).toBe('wealth');
      expect(getAgentSwarm('islamic_scholar')).toBe('wealth');
    });

    test('returns correct swarm for accounting agents', () => {
      expect(getAgentSwarm('lead_accounting_advisor')).toBe('accounting');
      expect(getAgentSwarm('audit_specialist')).toBe('accounting');
    });

    test('returns correct swarm for legal agents', () => {
      expect(getAgentSwarm('contracts_specialist')).toBe('legal');
      expect(getAgentSwarm('torts_specialist')).toBe('legal');
    });

    test('returns null for unknown agent', () => {
      expect(getAgentSwarm('unknown_agent')).toBeNull();
    });
  });

  describe('agentExists', () => {
    test('returns true for existing agents', () => {
      expect(agentExists('lead_wealth_advisor')).toBe(true);
      expect(agentExists('estate_attorney')).toBe(true);
      expect(agentExists('audit_specialist')).toBe(true);
      expect(agentExists('contracts_specialist')).toBe(true);
    });

    test('returns false for non-existent agents', () => {
      expect(agentExists('fake_agent')).toBe(false);
      expect(agentExists('random_advisor')).toBe(false);
    });
  });

  describe('parseDelegations', () => {
    test('parses single delegation pattern', () => {
      const response = 'I recommend consulting with our specialist. [DELEGATE:tax_specialist] They can help with that.';
      const delegations = parseDelegations(response);

      expect(delegations.length).toBe(1);
      expect(delegations[0].type).toBe('delegate');
      expect(delegations[0].targetAgent).toBe('tax_specialist');
      expect(delegations[0].pattern).toBe('[DELEGATE:tax_specialist]');
      expect(delegations[0].swarm).toBe('wealth');
    });

    test('parses multiple delegation patterns', () => {
      const response = '[DELEGATE:estate_attorney] and also [DELEGATE:trust_officer]';
      const delegations = parseDelegations(response);

      expect(delegations.length).toBe(2);
      expect(delegations[0].targetAgent).toBe('estate_attorney');
      expect(delegations[1].targetAgent).toBe('trust_officer');
    });

    test('parses cross-swarm accounting consultation', () => {
      const response = 'You should consult our accounting team. [CONSULT_ACCOUNTING:audit_specialist]';
      const delegations = parseDelegations(response);

      expect(delegations.length).toBe(1);
      expect(delegations[0].type).toBe('consult_accounting');
      expect(delegations[0].targetAgent).toBe('audit_specialist');
      expect(delegations[0].swarm).toBe('accounting');
    });

    test('parses cross-swarm legal consultation', () => {
      const response = 'This requires legal review. [CONSULT_LEGAL:contracts_specialist]';
      const delegations = parseDelegations(response);

      expect(delegations.length).toBe(1);
      expect(delegations[0].type).toBe('consult_legal');
      expect(delegations[0].targetAgent).toBe('contracts_specialist');
      expect(delegations[0].swarm).toBe('legal');
    });

    test('parses cross-swarm wealth consultation', () => {
      const response = 'Let me consult wealth team. [CONSULT_WEALTH:estate_attorney]';
      const delegations = parseDelegations(response);

      expect(delegations.length).toBe(1);
      expect(delegations[0].type).toBe('consult_wealth');
      expect(delegations[0].targetAgent).toBe('estate_attorney');
      expect(delegations[0].swarm).toBe('wealth');
    });

    test('ignores unknown agents', () => {
      const response = '[DELEGATE:fake_agent] This should be ignored';
      const delegations = parseDelegations(response);

      expect(delegations.length).toBe(0);
    });

    test('returns empty array for response without delegations', () => {
      const response = 'This is a regular response with no delegations.';
      const delegations = parseDelegations(response);

      expect(delegations).toEqual([]);
    });

    test('handles null/undefined response', () => {
      expect(parseDelegations(null)).toEqual([]);
      expect(parseDelegations(undefined)).toEqual([]);
      expect(parseDelegations('')).toEqual([]);
    });

    test('parses mixed delegation and consultation', () => {
      const response = `
        First [DELEGATE:tax_specialist] for tax matters.
        Then [CONSULT_ACCOUNTING:audit_specialist] for audit review.
        Finally [CONSULT_LEGAL:contracts_specialist] for contract review.
      `;
      const delegations = parseDelegations(response);

      expect(delegations.length).toBe(3);
      expect(delegations[0].type).toBe('delegate');
      expect(delegations[1].type).toBe('consult_accounting');
      expect(delegations[2].type).toBe('consult_legal');
    });
  });

  describe('cleanDelegationPatterns', () => {
    test('removes delegation patterns', () => {
      const response = 'Let me delegate this. [DELEGATE:tax_specialist] They will help.';
      const cleaned = cleanDelegationPatterns(response);

      expect(cleaned).not.toContain('[DELEGATE:tax_specialist]');
      expect(cleaned).toContain('Let me delegate this.');
      expect(cleaned).toContain('They will help.');
    });

    test('removes all delegation pattern types', () => {
      const response = `
        [DELEGATE:estate_attorney]
        [CONSULT_ACCOUNTING:audit_specialist]
        [CONSULT_LEGAL:contracts_specialist]
        [CONSULT_WEALTH:wealth_manager]
      `;
      const cleaned = cleanDelegationPatterns(response);

      expect(cleaned).not.toContain('[DELEGATE');
      expect(cleaned).not.toContain('[CONSULT_ACCOUNTING');
      expect(cleaned).not.toContain('[CONSULT_LEGAL');
      expect(cleaned).not.toContain('[CONSULT_WEALTH');
    });

    test('handles null/undefined', () => {
      expect(cleanDelegationPatterns(null)).toBe(null);
      expect(cleanDelegationPatterns(undefined)).toBe(undefined);
    });

    test('cleans up extra whitespace', () => {
      const response = 'Hello   [DELEGATE:tax_specialist]   world';
      const cleaned = cleanDelegationPatterns(response);

      expect(cleaned).toBe('Hello world');
    });
  });

  describe('createDelegationRecord', () => {
    test('creates complete delegation record', () => {
      const record = createDelegationRecord(
        'lead_wealth_advisor',
        'tax_specialist',
        'User asked about estate taxes',
        'delegate'
      );

      expect(record).toHaveProperty('delegationId');
      expect(record.delegationId).toMatch(/^del_\d+_/);
      expect(record.fromAgent).toBe('lead_wealth_advisor');
      expect(record.toAgent).toBe('tax_specialist');
      expect(record.fromSwarm).toBe('wealth');
      expect(record.toSwarm).toBe('wealth');
      expect(record.context).toBe('User asked about estate taxes');
      expect(record.reason).toBe('delegate');
      expect(record.timestamp).toBeDefined();
      expect(record.status).toBe('completed');
    });

    test('creates cross-swarm delegation record', () => {
      const record = createDelegationRecord(
        'lead_wealth_advisor',
        'audit_specialist',
        'Need accounting review',
        'consult_accounting'
      );

      expect(record.fromSwarm).toBe('wealth');
      expect(record.toSwarm).toBe('accounting');
    });
  });

  describe('formatDelegationChain', () => {
    test('formats single delegation', () => {
      const delegations = [
        { targetAgent: 'tax_specialist' }
      ];
      const formatted = formatDelegationChain(delegations);

      expect(formatted).toContain('tax_specialist');
      expect(formatted).toContain('Delegation chain');
    });

    test('formats multiple delegations', () => {
      const delegations = [
        { targetAgent: 'tax_specialist' },
        { targetAgent: 'estate_attorney' },
        { targetAgent: 'trust_officer' }
      ];
      const formatted = formatDelegationChain(delegations);

      expect(formatted).toContain('tax_specialist');
      expect(formatted).toContain('estate_attorney');
      expect(formatted).toContain('trust_officer');
      expect(formatted).toContain('\u2192'); // Arrow character
    });

    test('returns empty string for empty array', () => {
      expect(formatDelegationChain([])).toBe('');
    });

    test('returns empty string for null/undefined', () => {
      expect(formatDelegationChain(null)).toBe('');
      expect(formatDelegationChain(undefined)).toBe('');
    });
  });

  describe('Integration Scenarios', () => {
    test('estate planning workflow delegation chain', () => {
      // Simulate a typical estate planning conversation with delegations
      const responses = [
        'Welcome! Let me understand your needs. [DELEGATE:estate_attorney]',
        'For tax optimization, we should consult. [DELEGATE:tax_specialist]',
        'Given the international assets, [DELEGATE:cross_border_specialist]'
      ];

      const allDelegations = [];
      responses.forEach(response => {
        const delegations = parseDelegations(response);
        allDelegations.push(...delegations);
      });

      expect(allDelegations.length).toBe(3);
      expect(allDelegations.map(d => d.targetAgent)).toEqual([
        'estate_attorney',
        'tax_specialist',
        'cross_border_specialist'
      ]);
    });

    test('cross-swarm consultation workflow', () => {
      // Wealth advisor consults accounting and legal
      const response = `
        For this complex matter, I recommend:
        [CONSULT_ACCOUNTING:tax_compliance_specialist] for tax implications
        [CONSULT_LEGAL:contracts_specialist] for contract review
      `;

      const delegations = parseDelegations(response);

      expect(delegations.length).toBe(2);
      expect(delegations[0].swarm).toBe('accounting');
      expect(delegations[1].swarm).toBe('legal');

      // Verify records can be created
      delegations.forEach(d => {
        const record = createDelegationRecord(
          'lead_wealth_advisor',
          d.targetAgent,
          'Multi-swarm consultation',
          d.type
        );
        expect(record.fromSwarm).toBe('wealth');
      });
    });

    test('faith-based advisor delegation', () => {
      const response = 'For Sharia-compliant planning, [DELEGATE:islamic_scholar]';
      const delegations = parseDelegations(response);

      expect(delegations.length).toBe(1);
      expect(delegations[0].targetAgent).toBe('islamic_scholar');
      expect(delegations[0].swarm).toBe('wealth');

      const cleaned = cleanDelegationPatterns(response);
      expect(cleaned).toBe('For Sharia-compliant planning,');
    });
  });
});
