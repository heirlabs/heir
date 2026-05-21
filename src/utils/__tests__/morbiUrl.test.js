import { describe, it, expect } from 'vitest';
import { normalizeMorbiBaseUrl } from '../morbiUrl';

describe('normalizeMorbiBaseUrl', () => {
  it('returns normalized URL without trailing slash', () => {
    expect(normalizeMorbiBaseUrl('https://morbi.heir.es/')).toBe('https://morbi.heir.es');
    expect(normalizeMorbiBaseUrl('https://morbi.heir.es')).toBe('https://morbi.heir.es');
  });

  it('allows http and https only', () => {
    expect(normalizeMorbiBaseUrl('https://api.example.com')).toBe('https://api.example.com');
    expect(normalizeMorbiBaseUrl('http://localhost:8000')).toBe('http://localhost:8000');
  });

  it('returns empty string for invalid or dangerous protocols', () => {
    expect(normalizeMorbiBaseUrl('javascript:alert(1)')).toBe('');
    expect(normalizeMorbiBaseUrl('data:text/html,<script>')).toBe('');
    expect(normalizeMorbiBaseUrl('file:///etc/passwd')).toBe('');
  });

  it('returns empty string for empty or whitespace', () => {
    expect(normalizeMorbiBaseUrl('')).toBe('');
    expect(normalizeMorbiBaseUrl('   ')).toBe('');
    expect(normalizeMorbiBaseUrl(null)).toBe('');
    expect(normalizeMorbiBaseUrl(undefined)).toBe('');
  });

  it('returns empty string for non-URL strings', () => {
    expect(normalizeMorbiBaseUrl('not-a-url')).toBe('');
    expect(normalizeMorbiBaseUrl('htps://missing-o.com')).toBe('');
  });

  it('trims leading and trailing whitespace before validating', () => {
    expect(normalizeMorbiBaseUrl('  https://morbi.heir.es  ')).toBe('https://morbi.heir.es');
  });
});
