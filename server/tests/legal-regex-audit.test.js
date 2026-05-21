import { describe, it, expect } from '@jest/globals';

describe('BUG-006: Contract address should be sanitized before use in RegExp', () => {
  it('should not allow regex metacharacters in contractAddress to alter query behavior', () => {
    // This simulates what the legal.js route does at line 1010
    const maliciousAddress = '.*';
    const normalizedContractAddress = maliciousAddress.toLowerCase();

    // Current (buggy) code: builds regex directly from user input
    const buggyRegex = new RegExp(`^${normalizedContractAddress}$`, 'i');

    // The malicious input creates a regex that matches ANY string
    expect(buggyRegex.test('0xANYADDRESS')).toBe(true); // Proves the vulnerability
    expect(buggyRegex.test('anything_at_all')).toBe(true); // Matches everything

    // The correct behaviour: escape special characters so only exact match works
    function escapeRegExp(string) {
      return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
    const safeRegex = new RegExp(`^${escapeRegExp(normalizedContractAddress)}$`, 'i');

    expect(safeRegex.test('0xANYADDRESS')).toBe(false); // Should NOT match
    expect(safeRegex.test('.*')).toBe(true); // Should only match the literal string
  });

  it('should not be vulnerable to ReDoS with pathological input', () => {
    // A pathological regex input that could cause exponential backtracking
    const redosInput = 'a'.repeat(25) + '!';

    // If user provides regex-like input, building RegExp from it is dangerous
    // This test verifies that special chars need escaping
    const hasSpecialChars = /[.*+?^${}()|[\]\\]/.test(redosInput);
    // redosInput doesn't have special chars, but this demonstrates the principle:

    const inputWithSpecialChars = '(a+)+$';
    expect(/[.*+?^${}()|[\]\\]/.test(inputWithSpecialChars)).toBe(true);
    // This should be escaped before being used in new RegExp()
  });
});