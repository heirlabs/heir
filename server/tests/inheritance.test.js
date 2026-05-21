import { calculateIslamicShares } from '../templates/islamicLaw.js';
import { calculateJewishShares } from '../templates/jewishLaw.js';
import { calculateChristianShares } from '../templates/christianLaw.js';
import { calculateHinduShares } from '../templates/hinduLaw.js';
import { calculateChineseShares } from '../templates/chineseLaw.js';
import { calculateJapaneseShares } from '../templates/japaneseLaw.js';
import { calculateAfricanShares } from '../templates/africanLaw.js';
import { calculateIndigenousShares } from '../templates/indigenousLaw.js';
import { calculateBrazilShares } from '../templates/jurisdictions/brazil.js';
import { calculateFranceShares } from '../templates/jurisdictions/france.js';
import { calculateGermanyShares } from '../templates/jurisdictions/germany.js';

// Mock Data Helpers
const createBeneficiary = (addr, relation, gender, extra = {}) => ({
  address: addr,
  relationship: relation,
  gender: gender,
  ...extra
});

describe('Inheritance Logic Tests', () => {

  describe('Islamic Law', () => {
    test('Case 1: Wife, Son, Daughter', () => {
      const beneficiaries = [
        createBeneficiary('wife', 'spouse', 'female'),
        createBeneficiary('son', 'son', 'male'),
        createBeneficiary('daughter', 'daughter', 'female')
      ];
      const res = calculateIslamicShares(beneficiaries, { deceasedGender: 'male' });
      expect(res['wife']).toBe(1250);
      expect(Math.abs(res['son'] - 5833)).toBeLessThanOrEqual(1);
      expect(Math.abs(res['daughter'] - 2917)).toBeLessThanOrEqual(1);
    });

    test('Case 2: Husband, Brother', () => {
      const beneficiaries = [
        createBeneficiary('husband', 'spouse', 'male'),
        createBeneficiary('brother', 'brother', 'male', { type: 'full' })
      ];
      const res = calculateIslamicShares(beneficiaries, { deceasedGender: 'female' });
      expect(res['husband']).toBe(5000);
      expect(res['brother']).toBe(5000);
    });
  });

  describe('Jewish Law', () => {
    test('Case 1: Firstborn Son + Regular Son', () => {
      const beneficiaries = [
        createBeneficiary('son1', 'son', 'male', { isFirstborn: true }),
        createBeneficiary('son2', 'son', 'male')
      ];
      const res = calculateJewishShares(beneficiaries, { useShtarChatziZachar: false });
      expect(Math.abs(res['son1'] - 6667)).toBeLessThanOrEqual(1);
      expect(Math.abs(res['son2'] - 3333)).toBeLessThanOrEqual(1);
    });

    test('Case 2: Son + Daughter (Shtar Chatzi Zachar)', () => {
      const beneficiaries = [
        createBeneficiary('son', 'son', 'male'),
        createBeneficiary('daughter', 'daughter', 'female')
      ];
      const res = calculateJewishShares(beneficiaries, { useShtarChatziZachar: true });
      expect(Math.abs(res['son'] - 6667)).toBeLessThanOrEqual(1);
      expect(Math.abs(res['daughter'] - 3333)).toBeLessThanOrEqual(1);
    });
  });

  describe('Christian Law', () => {
    test('Case 1: Tithe 10% + Spouse + 2 Children', () => {
      const beneficiaries = [
        createBeneficiary('church', 'church', null, { type: 'church' }),
        createBeneficiary('spouse', 'spouse', 'female'),
        createBeneficiary('child1', 'child', 'male'),
        createBeneficiary('child2', 'child', 'female')
      ];
      const res = calculateChristianShares(beneficiaries, { tithingPercent: 10, spouseMinPercent: 50 });
      expect(res['church']).toBe(1000);
      expect(res['spouse']).toBe(4500);
      expect(res['child1']).toBe(2250);
    });
  });

  describe('Hindu Law', () => {
    test('Case 1: Class I Heirs', () => {
      const beneficiaries = [
        createBeneficiary('widow', 'spouse', 'female'),
        createBeneficiary('son', 'son', 'male'),
        createBeneficiary('daughter', 'daughter', 'female'),
        createBeneficiary('mother', 'mother', 'female')
      ];
      const res = calculateHinduShares(beneficiaries, { deceasedGender: 'male' });
      expect(res['widow']).toBe(2500);
      expect(res['son']).toBe(2500);
      expect(res['daughter']).toBe(2500);
      expect(res['mother']).toBe(2500);
    });
  });

  describe('Chinese Law', () => {
    test('Case 1: Caregiver Bonus', () => {
      const beneficiaries = [
        createBeneficiary('son1', 'son', 'male', { providedCare: true }),
        createBeneficiary('son2', 'son', 'male'),
      ];
      const res = calculateChineseShares(beneficiaries, { careGiverBonus: 10, useTraditional: true });
      expect(res['son1']).toBe(5500);
      expect(res['son2']).toBe(4500);
    });
  });

  describe('Japanese Law', () => {
    test('Case 1: Spouse + Parent', () => {
      const beneficiaries = [
        createBeneficiary('spouse', 'spouse', 'female'),
        createBeneficiary('father', 'father', 'male')
      ];
      const res = calculateJapaneseShares(beneficiaries);
      expect(res['spouse']).toBe(6667);
      expect(res['father']).toBe(3333);
    });
  });

  describe('African Law', () => {
    test('Case 1: Ubuntu Share', () => {
      const beneficiaries = [
        createBeneficiary('community', 'community', null),
        createBeneficiary('son', 'son', 'male'),
        createBeneficiary('daughter', 'daughter', 'female')
      ];
      const res = calculateAfricanShares(beneficiaries, { ubuntuCommunityShare: 10 });
      expect(res['community']).toBe(1000);
      expect(res['son']).toBe(4500);
    });
  });

  describe('Indigenous Law', () => {
    test('Case 1: 7th Generation Reserve', () => {
      const beneficiaries = [
        createBeneficiary('future', 'future_generation_fund', null),
        createBeneficiary('heir', 'child', 'male')
      ];
      const res = calculateIndigenousShares(beneficiaries, { seventhGenerationReserve: 15 });
      expect(res['future']).toBe(1500);
      expect(res['heir']).toBe(8500);
    });
  });

  describe('Brazil Law', () => {
    test('Case 1: Spouse + 2 Children', () => {
      const beneficiaries = [
        createBeneficiary('spouse', 'spouse', 'female'),
        createBeneficiary('child1', 'child', 'male'),
        createBeneficiary('child2', 'child', 'female')
      ];
      const res = calculateBrazilShares(beneficiaries);
      expect(Math.abs(res['spouse'] - 3333)).toBeLessThanOrEqual(2);
    });
  });

  describe('France Law', () => {
    test('Case 1: 2 Children', () => {
      const beneficiaries = [
        createBeneficiary('child1', 'child', 'male'),
        createBeneficiary('child2', 'child', 'female')
      ];
      const res = calculateFranceShares(beneficiaries);
      expect(res['child1']).toBe(5000);
    });
  });

  describe('Germany Law', () => {
    test('Case 1: Spouse + 2 Children', () => {
      const beneficiaries = [
        createBeneficiary('spouse', 'spouse', 'female'),
        createBeneficiary('child1', 'child', 'male'),
        createBeneficiary('child2', 'child', 'female')
      ];
      const res = calculateGermanyShares(beneficiaries);
      expect(res['spouse']).toBeGreaterThan(4000);
    });
  });

});
