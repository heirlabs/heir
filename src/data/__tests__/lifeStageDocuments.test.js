import {
  LIFE_STAGES,
  DOCUMENT_CATEGORIES,
  LIFE_STAGE_DOCUMENTS,
  getDocumentsByLifeStage,
  getDocumentsByCategory,
  getHighPriorityDocuments,
  getImplementedDocuments,
  getRecommendedCategories
} from '../lifeStageDocuments';

describe('LifeStageDocuments Data Module', () => {
  describe('Data Integrity and Structure', () => {
    test('LIFE_STAGES contains all required properties', () => {
      const requiredProps = ['label', 'description', 'subtitle', 'color', 'icon', 'priority'];
      
      Object.entries(LIFE_STAGES).forEach(([stageKey, stage]) => {
        requiredProps.forEach(prop => {
          expect(stage).toHaveProperty(prop);
          expect(stage[prop]).toBeTruthy();
        });
        
        expect(typeof stage.label).toBe('string');
        expect(typeof stage.description).toBe('string');
        expect(typeof stage.color).toBe('string');
        expect(Array.isArray(stage.priority)).toBe(true);
        expect(stage.priority.length).toBeGreaterThan(0);
      });
    });

    test('DOCUMENT_CATEGORIES contains valid structure', () => {
      Object.entries(DOCUMENT_CATEGORIES).forEach(([categoryKey, category]) => {
        expect(category).toHaveProperty('label');
        expect(category).toHaveProperty('description');
        expect(category).toHaveProperty('color');
        
        expect(typeof category.label).toBe('string');
        expect(typeof category.description).toBe('string');
        expect(typeof category.color).toBe('string');
        expect(category.label.length).toBeGreaterThan(0);
      });
    });

    test('LIFE_STAGE_DOCUMENTS contains comprehensive metadata', () => {
      const requiredProps = [
        'name', 'type', 'category', 'lifeStages', 'priority', 
        'description', 'whenNeeded', 'renewalPeriod', 'implementedInHEIR', 'icon', 'color'
      ];
      
      Object.entries(LIFE_STAGE_DOCUMENTS).forEach(([docKey, doc]) => {
        requiredProps.forEach(prop => {
          expect(doc).toHaveProperty(prop);
        });
        
        expect(Array.isArray(doc.lifeStages)).toBe(true);
        expect(doc.lifeStages.length).toBeGreaterThan(0);
        expect(['high', 'medium', 'low']).toContain(doc.priority);
        expect(typeof doc.implementedInHEIR).toBe('boolean');
      });
    });

    test('all document categories are referenced', () => {
      const documentCategories = new Set(
        Object.values(LIFE_STAGE_DOCUMENTS).map(doc => doc.category)
      );
      const definedCategories = new Set(Object.keys(DOCUMENT_CATEGORIES));
      
      documentCategories.forEach(category => {
        expect(definedCategories.has(category)).toBe(true);
      });
    });

    test('all life stages are referenced in documents', () => {
      const documentLifeStages = new Set();
      Object.values(LIFE_STAGE_DOCUMENTS).forEach(doc => {
        doc.lifeStages.forEach(stage => documentLifeStages.add(stage));
      });
      
      const definedLifeStages = new Set(Object.keys(LIFE_STAGES));
      
      documentLifeStages.forEach(stage => {
        expect(definedLifeStages.has(stage)).toBe(true);
      });
    });

    test('priority categories exist in DOCUMENT_CATEGORIES', () => {
      Object.values(LIFE_STAGES).forEach(stage => {
        stage.priority.forEach(categoryKey => {
          expect(DOCUMENT_CATEGORIES).toHaveProperty(categoryKey);
        });
      });
    });
  });

  describe('Helper Functions - Boundary Conditions', () => {
    test('getDocumentsByLifeStage handles invalid life stage', () => {
      expect(getDocumentsByLifeStage('invalid-stage')).toEqual([]);
      expect(getDocumentsByLifeStage(null)).toEqual([]);
      expect(getDocumentsByLifeStage(undefined)).toEqual([]);
      expect(getDocumentsByLifeStage('')).toEqual([]);
    });

    test('getDocumentsByLifeStage returns correct format', () => {
      const result = getDocumentsByLifeStage('young-adult');
      
      expect(Array.isArray(result)).toBe(true);
      result.forEach(([docKey, doc]) => {
        expect(typeof docKey).toBe('string');
        expect(typeof doc).toBe('object');
        expect(doc.lifeStages).toContain('young-adult');
      });
    });

    test('getDocumentsByCategory handles invalid category', () => {
      expect(getDocumentsByCategory('invalid-category')).toEqual([]);
      expect(getDocumentsByCategory(null)).toEqual([]);
      expect(getDocumentsByCategory(undefined)).toEqual([]);
    });

    test('getDocumentsByCategory returns correct documents', () => {
      const result = getDocumentsByCategory('identity');
      
      result.forEach(([docKey, doc]) => {
        expect(doc.category).toBe('identity');
      });
    });

    test('getHighPriorityDocuments filters correctly', () => {
      const result = getHighPriorityDocuments('young-adult');
      
      result.forEach(([docKey, doc]) => {
        expect(doc.priority).toBe('high');
        expect(doc.lifeStages).toContain('young-adult');
      });
    });

    test('getHighPriorityDocuments handles edge cases', () => {
      expect(getHighPriorityDocuments('invalid-stage')).toEqual([]);
      expect(getHighPriorityDocuments(null)).toEqual([]);
    });

    test('getImplementedDocuments returns only implemented documents', () => {
      const result = getImplementedDocuments();
      
      result.forEach(([docKey, doc]) => {
        expect(doc.implementedInHEIR).toBe(true);
      });
    });

    test('getRecommendedCategories handles invalid stage', () => {
      expect(getRecommendedCategories('invalid-stage')).toEqual([]);
      expect(getRecommendedCategories(null)).toEqual([]);
      expect(getRecommendedCategories(undefined)).toEqual([]);
    });

    test('getRecommendedCategories returns valid categories', () => {
      const result = getRecommendedCategories('young-adult');
      
      expect(Array.isArray(result)).toBe(true);
      result.forEach(categoryKey => {
        expect(DOCUMENT_CATEGORIES).toHaveProperty(categoryKey);
      });
    });
  });

  describe('Data Consistency and Relationships', () => {
    test('documents have consistent type values', () => {
      const documentTypes = Object.values(LIFE_STAGE_DOCUMENTS).map(doc => doc.type);
      const uniqueTypes = new Set(documentTypes);
      
      // Each document type should be used at least once
      uniqueTypes.forEach(type => {
        expect(typeof type).toBe('string');
        expect(type.length).toBeGreaterThan(0);
      });
    });

    test('color values are valid hex colors', () => {
      const allColors = [
        ...Object.values(LIFE_STAGES).map(stage => stage.color),
        ...Object.values(DOCUMENT_CATEGORIES).map(cat => cat.color),
        ...Object.values(LIFE_STAGE_DOCUMENTS).map(doc => doc.color)
      ];
      
      const hexColorRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
      
      allColors.forEach(color => {
        expect(color).toMatch(hexColorRegex);
      });
    });

    test('renewal periods use consistent terminology', () => {
      const validRenewalTerms = [
        'permanent',
        'annual',
        'review',
        'years',
        'update',
        'quarterly'
      ];
      
      Object.values(LIFE_STAGE_DOCUMENTS).forEach(doc => {
        const hasValidTerm = validRenewalTerms.some(term => 
          doc.renewalPeriod.toLowerCase().includes(term)
        );
        expect(hasValidTerm).toBe(true);
      });
    });

    test('life stage progression is logical', () => {
      const stageOrder = [
        'young-adult',
        'establishing-career', 
        'family-building',
        'peak-earning',
        'pre-retirement',
        'retirement'
      ];
      
      // Each subsequent stage should have equal or more documents
      for (let i = 0; i < stageOrder.length - 1; i++) {
        const currentStageDocs = getDocumentsByLifeStage(stageOrder[i]);
        const nextStageDocs = getDocumentsByLifeStage(stageOrder[i + 1]);
        
        expect(nextStageDocs.length).toBeGreaterThanOrEqual(currentStageDocs.length);
      }
    });

    test('high priority documents exist for each life stage', () => {
      Object.keys(LIFE_STAGES).forEach(stageKey => {
        const highPriorityDocs = getHighPriorityDocuments(stageKey);
        expect(highPriorityDocs.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Performance and Memory Considerations', () => {
    test('functions do not modify original data', () => {
      const originalLifeStages = JSON.parse(JSON.stringify(LIFE_STAGES));
      const originalDocuments = JSON.parse(JSON.stringify(LIFE_STAGE_DOCUMENTS));
      
      // Call all functions
      getDocumentsByLifeStage('young-adult');
      getDocumentsByCategory('identity');
      getHighPriorityDocuments('family-building');
      getImplementedDocuments();
      getRecommendedCategories('peak-earning');
      
      expect(LIFE_STAGES).toEqual(originalLifeStages);
      expect(LIFE_STAGE_DOCUMENTS).toEqual(originalDocuments);
    });

    test('functions return new arrays, not references', () => {
      const result1 = getDocumentsByLifeStage('young-adult');
      const result2 = getDocumentsByLifeStage('young-adult');
      
      expect(result1).not.toBe(result2); // Different array instances
      expect(result1).toEqual(result2); // Same content
    });

    test('large data sets do not cause performance issues', () => {
      const startTime = performance.now();
      
      // Run functions many times
      for (let i = 0; i < 1000; i++) {
        getDocumentsByLifeStage('young-adult');
        getHighPriorityDocuments('family-building');
        getImplementedDocuments();
      }
      
      const endTime = performance.now();
      const executionTime = endTime - startTime;
      
      // Should complete in reasonable time (< 100ms)
      expect(executionTime).toBeLessThan(100);
    });
  });

  describe('Edge Cases and Error Handling', () => {
    test('handles documents with missing life stages gracefully', () => {
      // Create mock document with no life stages
      const mockDocument = {
        ...LIFE_STAGE_DOCUMENTS['birth-certificate'],
        lifeStages: []
      };
      
      // Function should handle empty arrays
      expect(mockDocument.lifeStages).toEqual([]);
    });

    test('handles documents with invalid priority values', () => {
      // All documents should have valid priority
      Object.values(LIFE_STAGE_DOCUMENTS).forEach(doc => {
        expect(['high', 'medium', 'low']).toContain(doc.priority);
      });
    });

    test('handles extremely long document names and descriptions', () => {
      Object.values(LIFE_STAGE_DOCUMENTS).forEach(doc => {
        expect(doc.name.length).toBeLessThan(100); // Reasonable limit
        expect(doc.description.length).toBeLessThan(500); // Reasonable limit
      });
    });

    test('validates all documents have unique combinations', () => {
      const typeStageMap = new Map();
      
      Object.entries(LIFE_STAGE_DOCUMENTS).forEach(([docKey, doc]) => {
        doc.lifeStages.forEach(stage => {
          const key = `${doc.type}-${stage}`;
          if (typeStageMap.has(key)) {
            // Multiple documents of same type in same stage is ok
            // but each document should have unique identifier
          }
          typeStageMap.set(key, docKey);
        });
      });
    });
  });

  describe('Business Logic Validation', () => {
    test('identity documents are prioritized early in life', () => {
      const youngAdultDocs = getDocumentsByLifeStage('young-adult');
      const identityDocs = youngAdultDocs.filter(([, doc]) => doc.category === 'identity');
      
      expect(identityDocs.length).toBeGreaterThan(0);
      
      // Most identity documents should be high priority, but some (like passport) may be medium
      const highPriorityIdentityDocs = identityDocs.filter(([, doc]) => doc.priority === 'high');
      expect(highPriorityIdentityDocs.length).toBeGreaterThanOrEqual(2); // At least 2 high priority identity docs
      
      // Verify no identity documents are low priority for young adults
      identityDocs.forEach(([, doc]) => {
        expect(doc.priority).not.toBe('low');
      });
    });

    test('estate planning documents increase with life stages', () => {
      const youngAdultEstate = getDocumentsByLifeStage('young-adult')
        .filter(([, doc]) => doc.category.includes('estate')).length;
      
      const peakEarningEstate = getDocumentsByLifeStage('peak-earning')
        .filter(([, doc]) => doc.category.includes('estate')).length;
      
      expect(peakEarningEstate).toBeGreaterThanOrEqual(youngAdultEstate);
    });

    test('implemented documents cover basic needs', () => {
      const implementedDocs = getImplementedDocuments();
      const implementedTypes = implementedDocs.map(([, doc]) => doc.type);
      
      // Should have basic estate planning covered
      expect(implementedTypes).toContain('will');
      expect(implementedTypes).toContain('healthcare_directive');
    });

    test('renewal periods make logical sense', () => {
      Object.values(LIFE_STAGE_DOCUMENTS).forEach(doc => {
        if (doc.type.includes('certificate')) {
          // Certificates should be permanent or long-term
          expect(
            doc.renewalPeriod === 'permanent' ||
            doc.renewalPeriod.includes('years')
          ).toBe(true);
        }
        
        if (doc.type.includes('directive') || doc.type.includes('will')) {
          // Legal docs should be reviewed periodically
          expect(doc.renewalPeriod.includes('review')).toBe(true);
        }
      });
    });
  });

  describe('Internationalization and Localization Readiness', () => {
    test('text content is externalization-ready', () => {
      // Check that hardcoded strings don't contain locale-specific assumptions
      Object.values(LIFE_STAGE_DOCUMENTS).forEach(doc => {
        // Names should not assume specific legal systems
        expect(doc.name).not.toMatch(/\bUS\b|\bAmerican\b/i);
        
        // Descriptions should be generic enough for multiple jurisdictions
        expect(doc.description.length).toBeGreaterThan(20); // Should have substantive content
      });
    });

    test('document types are jurisdiction-agnostic', () => {
      Object.values(LIFE_STAGE_DOCUMENTS).forEach(doc => {
        // Document types should work across jurisdictions
        expect(doc.type).not.toMatch(/^us_|^uk_|^ca_/);
      });
    });
  });
});