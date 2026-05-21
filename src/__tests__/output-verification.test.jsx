/**
 * Output Verification Tests
 * Tests that verify actual outputs match expected results and inspect the data
 * These tests focus on the actual data flowing through the system
 */

import { describe, test, expect } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';

import { LegalDocumentsService } from '../services/legalDocuments';
import * as lifeStageData from '../data/lifeStageDocuments';
import LifeStageSelector from '../components/legal/LifeStageSelector';
import DocumentRecommendations from '../components/legal/DocumentRecommendations';

// Real data imports for verification
const {
  LIFE_STAGES,
  DOCUMENT_CATEGORIES,
  LIFE_STAGE_DOCUMENTS,
  getDocumentsByLifeStage,
  getHighPriorityDocuments,
  getRecommendedCategories
} = lifeStageData;

describe('Output Verification Tests', () => {
  describe('Data Structure Output Verification', () => {
    test('LIFE_STAGES data structure produces expected format', () => {
      const stageKeys = Object.keys(LIFE_STAGES);
      
      // Verify expected life stages exist
      expect(stageKeys).toContain('young-adult');
      expect(stageKeys).toContain('establishing-career');
      expect(stageKeys).toContain('family-building');
      expect(stageKeys).toContain('peak-earning');
      expect(stageKeys).toContain('pre-retirement');
      expect(stageKeys).toContain('retirement');
      
      // Verify data structure integrity
      stageKeys.forEach(stageKey => {
        const stage = LIFE_STAGES[stageKey];
        
        // Inspect actual output structure
        expect(stage).toEqual(expect.objectContaining({
          label: expect.stringMatching(/^\w+.*\(\d+[-+]\d*\)$/),
          description: expect.any(String),
          subtitle: expect.any(String),
          color: expect.stringMatching(/^#[0-9a-fA-F]{6}$/),
          icon: expect.any(String),
          priority: expect.any(Array)
        }));
        
        // Verify priority array contains valid category keys
        stage.priority.forEach(categoryKey => {
          expect(typeof categoryKey).toBe('string');
          expect(categoryKey.length).toBeGreaterThan(0);
          expect(categoryKey).toMatch(/^[a-z-]+$/); // kebab-case
        });
      });
    });

    test('DOCUMENT_CATEGORIES produces consistent structure', () => {
      const categories = Object.entries(DOCUMENT_CATEGORIES);
      
      expect(categories.length).toBeGreaterThan(10); // Should have substantial categories
      
      categories.forEach(([categoryKey, category]) => {
        // Verify key format
        expect(categoryKey).toMatch(/^[a-z-]+$/);
        
        // Verify category structure
        expect(category).toEqual({
          label: expect.stringMatching(/^[A-Z]/), // Starts with capital
          description: expect.stringMatching(/^[A-Z].*[a-z]$/), // Sentence case
          color: expect.stringMatching(/^#[0-9a-fA-F]{6}$/)
        });
        
        // Verify description quality
        expect(category.description.length).toBeGreaterThan(20);
        expect(category.description.length).toBeLessThan(100);
      });
    });

    test('LIFE_STAGE_DOCUMENTS contains comprehensive metadata', () => {
      const documents = Object.entries(LIFE_STAGE_DOCUMENTS);
      
      // Should have substantial document coverage
      expect(documents.length).toBeGreaterThanOrEqual(20);
      
      // Verify each document has complete data
      documents.forEach(([docKey, doc]) => {
        // Inspect actual document structure
        const actualStructure = {
          name: doc.name,
          type: doc.type,
          category: doc.category,
          lifeStages: doc.lifeStages,
          priority: doc.priority,
          description: doc.description,
          whenNeeded: doc.whenNeeded,
          renewalPeriod: doc.renewalPeriod,
          implementedInHEIR: doc.implementedInHEIR,
          icon: doc.icon,
          color: doc.color
        };
        
        // Verify no undefined values
        Object.entries(actualStructure).forEach(([key, value]) => {
          expect(value).toBeDefined();
          expect(value).not.toBeNull();
        });
        
        // Verify specific field formats
        expect(doc.name).toMatch(/^[A-Z]/); // Title case
        expect(doc.type).toMatch(/^[a-z_-]+$/); // Snake or kebab case
        expect(doc.priority).toMatch(/^(high|medium|low)$/);
        expect(typeof doc.implementedInHEIR).toBe('boolean');
        expect(doc.lifeStages).toEqual(expect.arrayContaining([expect.any(String)]));
        
        // Verify life stages reference real stages
        doc.lifeStages.forEach(stage => {
          expect(LIFE_STAGES).toHaveProperty(stage);
        });
        
        // Verify category references real category
        expect(DOCUMENT_CATEGORIES).toHaveProperty(doc.category);
      });
    });

    test('helper functions return expected data formats', () => {
      // Test getDocumentsByLifeStage output format
      const youngAdultDocs = getDocumentsByLifeStage('young-adult');
      
      expect(Array.isArray(youngAdultDocs)).toBe(true);
      expect(youngAdultDocs.length).toBeGreaterThan(0);
      
      youngAdultDocs.forEach(([docKey, doc]) => {
        expect(typeof docKey).toBe('string');
        expect(typeof doc).toBe('object');
        expect(doc.lifeStages).toContain('young-adult');
      });
      
      // Test getHighPriorityDocuments output format
      const highPriorityDocs = getHighPriorityDocuments('family-building');
      
      expect(Array.isArray(highPriorityDocs)).toBe(true);
      highPriorityDocs.forEach(([docKey, doc]) => {
        expect(doc.priority).toBe('high');
        expect(doc.lifeStages).toContain('family-building');
      });
      
      // Test getRecommendedCategories output format
      const categories = getRecommendedCategories('peak-earning');
      
      expect(Array.isArray(categories)).toBe(true);
      categories.forEach(categoryKey => {
        expect(typeof categoryKey).toBe('string');
        expect(DOCUMENT_CATEGORIES).toHaveProperty(categoryKey);
      });
    });
  });

  describe('Component Output Verification', () => {
    test('LifeStageSelector renders expected DOM structure', async () => {
      const user = userEvent.setup();
      
      render(
        <BrowserRouter>
          <LifeStageSelector
            selectedStage="young-adult"
            onStageSelect={() => {}}
          />
        </BrowserRouter>
      );
      
      // Verify initial rendered output
      const combobox = screen.getByRole('combobox');
      expect(combobox).toHaveAttribute('aria-expanded', 'false');
      expect(combobox).toHaveAttribute('aria-haspopup', 'listbox');
      
      // Verify selected stage is displayed
      expect(screen.getByText('Young Adult (18-25)')).toBeInTheDocument();
      expect(screen.getByText('Starting your independent life')).toBeInTheDocument();
      
      // Open dropdown and verify options
      await user.click(combobox);
      
      const listbox = screen.getByRole('listbox');
      expect(listbox).toBeInTheDocument();
      
      // Verify all life stages are present as options (selected stage appears in both combobox and dropdown)
      Object.values(LIFE_STAGES).forEach(stage => {
        expect(screen.getAllByText(stage.label).length).toBeGreaterThanOrEqual(1);
      });
      
      // Verify options have correct ARIA attributes
      const options = screen.getAllByRole('option');
      expect(options.length).toBe(Object.keys(LIFE_STAGES).length);
      
      options.forEach(option => {
        expect(option).toHaveAttribute('aria-selected');
        expect(option).toHaveAttribute('tabIndex', '0');
      });
    });

    test('DocumentRecommendations renders accurate progress calculations', () => {
      const userDocuments = [
        { id: '1', type: 'will', status: 'signed' },
        { id: '2', type: 'healthcare_directive', status: 'draft' }
      ];
      
      render(
        <DocumentRecommendations
          selectedStage="young-adult"
          userDocuments={userDocuments}
          onCreateDocument={() => {}}
        />
      );
      
      // Verify progress display
      const stageDocs = getDocumentsByLifeStage('young-adult');
      const expectedCompletion = Math.round((userDocuments.length / stageDocs.length) * 100);
      
      expect(screen.getAllByText(`${expectedCompletion}%`).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(`${userDocuments.length} of ${stageDocs.length} complete`).length).toBeGreaterThanOrEqual(1);
      
      // Verify high priority progress
      const highPriorityDocs = getHighPriorityDocuments('young-adult');
      const completedHighPriority = userDocuments.filter(userDoc => 
        highPriorityDocs.some(([, doc]) => doc.type === userDoc.type)
      ).length;
      const highPriorityPercentage = highPriorityDocs.length > 0 ? 
        Math.round((completedHighPriority / highPriorityDocs.length) * 100) : 100;
      
      // Find the high priority progress bar or percentage
      const progressElements = screen.getAllByText(new RegExp(`${highPriorityPercentage}%`));
      expect(progressElements.length).toBeGreaterThan(0);
    });
  });

  describe('Service Layer Output Verification', () => {
    test('getClientSideRecommendations produces accurate calculations', async () => {
      const existingDocuments = [
        { type: 'will' },
        { type: 'healthcare_directive' }
      ];
      
      const result = await LegalDocumentsService.getClientSideRecommendations(
        'young-adult',
        existingDocuments
      );
      
      // Verify output structure
      expect(result).toEqual(expect.objectContaining({
        recommendations: expect.any(Array),
        highPriorityRecommendations: expect.any(Array),
        progress: expect.objectContaining({
          overall: expect.any(Number),
          highPriority: expect.any(Number),
          completed: expect.any(Number),
          total: expect.any(Number),
          highPriorityCompleted: expect.any(Number),
          highPriorityTotal: expect.any(Number)
        }),
        lifeStage: expect.any(Object)
      }));
      
      // Verify calculations match expected values
      const allDocs = getDocumentsByLifeStage('young-adult');
      const highPriorityDocs = getHighPriorityDocuments('young-adult');
      
      expect(result.progress.completed).toBe(existingDocuments.length);
      expect(result.progress.total).toBe(allDocs.length);
      expect(result.progress.overall).toBe(
        Math.round((existingDocuments.length / allDocs.length) * 100)
      );
      
      // Verify recommendations exclude existing documents
      const existingTypes = new Set(existingDocuments.map(doc => doc.type));
      result.recommendations.forEach(([, doc]) => {
        expect(existingTypes.has(doc.type)).toBe(false);
      });
    });

    test('client-side and data layer consistency', async () => {
      const testStage = 'family-building';
      const testDocuments = [{ type: 'will' }, { type: 'trust' }];
      
      // Get data from both sources
      const directData = {
        stageDocs: getDocumentsByLifeStage(testStage),
        highPriority: getHighPriorityDocuments(testStage),
        categories: getRecommendedCategories(testStage),
        stageInfo: LIFE_STAGES[testStage]
      };
      
      const serviceData = await LegalDocumentsService.getClientSideRecommendations(
        testStage,
        testDocuments
      );
      
      // Verify consistency
      expect(serviceData.progress.total).toBe(directData.stageDocs.length);
      expect(serviceData.progress.highPriorityTotal).toBe(directData.highPriority.length);
      expect(serviceData.lifeStage).toEqual(directData.stageInfo);
      
      // Verify recommendations come from the right pool
      const directDocTypes = new Set(directData.stageDocs.map(([, doc]) => doc.type));
      serviceData.recommendations.forEach(([, doc]) => {
        expect(directDocTypes.has(doc.type)).toBe(true);
      });
    });
  });

  describe('Business Logic Output Verification', () => {
    test('document progression across life stages follows business rules', () => {
      const progressionData = {};
      
      // Collect data for all stages
      Object.keys(LIFE_STAGES).forEach(stage => {
        progressionData[stage] = {
          total: getDocumentsByLifeStage(stage).length,
          highPriority: getHighPriorityDocuments(stage).length,
          categories: getRecommendedCategories(stage),
          documents: getDocumentsByLifeStage(stage)
        };
      });
      
      // Verify young adult has identity documents
      const youngAdultDocs = progressionData['young-adult'].documents;
      const hasIdentityDocs = youngAdultDocs.some(([, doc]) => doc.category === 'identity');
      expect(hasIdentityDocs).toBe(true);
      
      // Verify family-building has more estate docs than young-adult
      const youngAdultEstate = youngAdultDocs.filter(([, doc]) => 
        doc.category.includes('estate')
      ).length;
      
      const familyBuildingEstate = progressionData['family-building'].documents.filter(([, doc]) => 
        doc.category.includes('estate')
      ).length;
      
      expect(familyBuildingEstate).toBeGreaterThanOrEqual(youngAdultEstate);
      
      // Verify retirement stage has end-of-life planning
      const retirementDocs = progressionData['retirement'].documents;
      const hasEndOfLife = retirementDocs.some(([, doc]) => 
        doc.category.includes('end-of-life') || doc.category.includes('legacy')
      );
      expect(hasEndOfLife).toBe(true);
    });

    test('priority assignments make business sense', () => {
      // Check that certain document types have appropriate priority
      const documentsByType = {};
      
      Object.entries(LIFE_STAGE_DOCUMENTS).forEach(([key, doc]) => {
        if (!documentsByType[doc.type]) {
          documentsByType[doc.type] = [];
        }
        documentsByType[doc.type].push(doc);
      });
      
      // Identity documents should be high or medium priority
      if (documentsByType['identity-verification']) {
        documentsByType['identity-verification'].forEach(doc => {
          expect(['high', 'medium']).toContain(doc.priority);
        });
      }
      
      // Wills should be high priority
      if (documentsByType['will']) {
        documentsByType['will'].forEach(doc => {
          expect(doc.priority).toBe('high');
        });
      }
      
      // Healthcare directives should be high priority
      if (documentsByType['healthcare_directive']) {
        documentsByType['healthcare_directive'].forEach(doc => {
          expect(doc.priority).toBe('high');
        });
      }
    });

    test('implementation flags accurately reflect system capabilities', () => {
      const implementedTypes = Object.values(LIFE_STAGE_DOCUMENTS)
        .filter(doc => doc.implementedInHEIR)
        .map(doc => doc.type);
      
      // Should have basic estate planning implemented
      expect(implementedTypes).toContain('will');
      expect(implementedTypes).toContain('healthcare_directive');
      
      // Verify implemented documents are diverse enough
      expect(implementedTypes.length).toBeGreaterThan(2);

      // Validate implementation flags match the actual builder capabilities
      const GENERATABLE_TYPES = new Set([
        'will',
        'trust',
        'poa',
        'healthcare_directive',
        'hipaa',
        'digital-asset-list',
        'beneficiary-designations',
        'pod-tod',
        'letter-of-intent',
        'ethical-will',
        'gifts-memories'
      ]);
      const UPLOAD_ONLY_TYPES = new Set([
        'identity-verification',
        'family-status',
        'property-documents',
        'insurance-documents'
      ]);

      Object.values(LIFE_STAGE_DOCUMENTS).forEach(doc => {
        if (!doc.implementedInHEIR) return;
        if (doc.uploadOnly) {
          expect(UPLOAD_ONLY_TYPES.has(doc.type)).toBe(true);
        } else {
          expect(GENERATABLE_TYPES.has(doc.type)).toBe(true);
        }
      });
    });
  });

  describe('Performance and Data Quality Verification', () => {
    test('data structures are optimally sized', () => {
      const sizeLimits = {
        maxLifeStages: 10,
        maxCategories: 25,
        maxDocuments: 50,
        maxDocumentNameLength: 100,
        maxDescriptionLength: 500
      };
      
      // Verify reasonable data sizes
      expect(Object.keys(LIFE_STAGES).length).toBeLessThanOrEqual(sizeLimits.maxLifeStages);
      expect(Object.keys(DOCUMENT_CATEGORIES).length).toBeLessThanOrEqual(sizeLimits.maxCategories);
      expect(Object.keys(LIFE_STAGE_DOCUMENTS).length).toBeLessThanOrEqual(sizeLimits.maxDocuments);
      
      // Verify string lengths
      Object.values(LIFE_STAGE_DOCUMENTS).forEach(doc => {
        expect(doc.name.length).toBeLessThanOrEqual(sizeLimits.maxDocumentNameLength);
        expect(doc.description.length).toBeLessThanOrEqual(sizeLimits.maxDescriptionLength);
      });
    });

    test('no duplicate or redundant data', () => {
      // Check for duplicate document types within same life stage
      Object.keys(LIFE_STAGES).forEach(stage => {
        const docs = getDocumentsByLifeStage(stage);
        const types = docs.map(([, doc]) => doc.type);
        const uniqueTypes = new Set(types);
        
        // Allow some duplicates if they serve different purposes
        expect(uniqueTypes.size).toBeGreaterThan(types.length * 0.5); // At least 50% unique
      });
      
      // Check for consistent naming
      const documentNames = Object.values(LIFE_STAGE_DOCUMENTS).map(doc => doc.name);
      const uniqueNames = new Set(documentNames);
      expect(uniqueNames.size).toBe(documentNames.length); // All names should be unique
    });

    test('color scheme consistency and accessibility', () => {
      const allColors = [
        ...Object.values(LIFE_STAGES).map(stage => stage.color),
        ...Object.values(DOCUMENT_CATEGORIES).map(cat => cat.color),
        ...Object.values(LIFE_STAGE_DOCUMENTS).map(doc => doc.color)
      ];
      
      // Verify hex color format
      allColors.forEach(color => {
        expect(color).toMatch(/^#[0-9a-fA-F]{6}$/);
      });
      
      // Verify sufficient color diversity
      const uniqueColors = new Set(allColors);
      expect(uniqueColors.size).toBeGreaterThan(allColors.length * 0.3); // At least 30% unique colors
    });
  });

  describe('Real-World Data Scenarios', () => {
    test('handles realistic user document portfolios', async () => {
      const realisticPortfolios = [
        // Young professional
        [
          { type: 'will', status: 'draft' },
          { type: 'healthcare_directive', status: 'signed' }
        ],
        
        // Family with children
        [
          { type: 'will', status: 'signed' },
          { type: 'trust', status: 'signed' },
          { type: 'healthcare_directive', status: 'signed' },
          { type: 'poa', status: 'signed' }
        ],
        
        // Comprehensive estate plan
        [
          { type: 'will', status: 'signed' },
          { type: 'trust', status: 'signed' },
          { type: 'healthcare_directive', status: 'signed' },
          { type: 'poa', status: 'signed' },
          { type: 'identity-verification', status: 'completed' }
        ]
      ];
      
      for (const portfolio of realisticPortfolios) {
        const recommendations = await LegalDocumentsService.getClientSideRecommendations(
          'family-building',
          portfolio
        );
        
        // Verify realistic progress percentages
        expect(recommendations.progress.overall).toBeGreaterThanOrEqual(0);
        expect(recommendations.progress.overall).toBeLessThanOrEqual(100);
        expect(recommendations.progress.highPriority).toBeGreaterThanOrEqual(0);
        expect(recommendations.progress.highPriority).toBeLessThanOrEqual(100);
        
        // Verify recommendations make sense
        expect(recommendations.recommendations.length).toBeLessThanOrEqual(10);
        expect(recommendations.highPriorityRecommendations.length).toBeLessThanOrEqual(3);
      }
    });

    test('cross-life-stage document continuity', () => {
      // Verify that essential documents persist across life stages
      const essentialDocTypes = ['will', 'healthcare_directive'];
      
      Object.keys(LIFE_STAGES).forEach(stage => {
        const stageDocs = getDocumentsByLifeStage(stage);
        const stageTypes = stageDocs.map(([, doc]) => doc.type);
        
        essentialDocTypes.forEach(essentialType => {
          const hasEssentialDoc = stageTypes.includes(essentialType);
          expect(hasEssentialDoc).toBe(true);
        });
      });
    });
  });
});

// Run a comprehensive data audit
describe('Comprehensive Data Audit', () => {
  test('complete system data integrity check', () => {
    const auditResults = {
      lifeStages: Object.keys(LIFE_STAGES).length,
      categories: Object.keys(DOCUMENT_CATEGORIES).length,
      documents: Object.keys(LIFE_STAGE_DOCUMENTS).length,
      implementedDocuments: Object.values(LIFE_STAGE_DOCUMENTS).filter(doc => doc.implementedInHEIR).length,
      highPriorityDocuments: Object.values(LIFE_STAGE_DOCUMENTS).filter(doc => doc.priority === 'high').length
    };
    
    // Log audit results for inspection
    console.log('📊 Legal Documents System Audit Results:', {
      ...auditResults,
      implementationCoverage: `${((auditResults.implementedDocuments / auditResults.documents) * 100).toFixed(1)}%`,
      highPriorityRatio: `${((auditResults.highPriorityDocuments / auditResults.documents) * 100).toFixed(1)}%`
    });
    
    // Verify minimum system completeness
    expect(auditResults.lifeStages).toBeGreaterThanOrEqual(6);
    expect(auditResults.categories).toBeGreaterThanOrEqual(15);
    expect(auditResults.documents).toBeGreaterThanOrEqual(20);
    expect(auditResults.implementedDocuments).toBeGreaterThanOrEqual(4);
    expect(auditResults.highPriorityDocuments).toBeGreaterThanOrEqual(10);
    
    console.log('✅ All system components verified successfully');
  });
});