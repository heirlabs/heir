// Schema testing utilities and automated test scripts
import { SchemaValidator, ValidationResult } from './schema-validator';
import { SchemaGenerator, SchemaConfig } from './schema-generator';

export interface TestResult {
  name: string;
  passed: boolean;
  score: number;
  errors: string[];
  warnings: string[];
  duration: number;
}

export interface TestSuite {
  name: string;
  tests: TestResult[];
  overallScore: number;
  passed: boolean;
  duration: number;
}

export class SchemaTestRunner {
  private validator: SchemaValidator;
  private generator: SchemaGenerator;

  constructor() {
    this.validator = new SchemaValidator();
    this.generator = new SchemaGenerator({
      locale: 'en',
      countryCode: 'us',
      baseUrl: 'https://heir.es',
    });
  }

  async runAllTests(): Promise<TestSuite> {
    const startTime = Date.now();
    const tests: TestResult[] = [];

    console.log('🧪 Running schema validation tests...\n');

    // Test Organization Schema
    tests.push(await this.testOrganizationSchema());
    
    // Test Product Schema
    tests.push(await this.testProductSchema());
    
    // Test FAQ Schema
    tests.push(await this.testFAQSchema());
    
    // Test HowTo Schema
    tests.push(await this.testHowToSchema());
    
    // Test Local Business Schema
    tests.push(await this.testLocalBusinessSchema());
    
    // Test Breadcrumb Schema
    tests.push(await this.testBreadcrumbSchema());
    
    // Test Review Schema
    tests.push(await this.testReviewSchema());
    
    // Test Multiple Schema Integration
    tests.push(await this.testMultiSchemaIntegration());
    
    // Test Google Rich Results Compatibility
    tests.push(await this.testGoogleRichResultsCompatibility());

    const endTime = Date.now();
    const duration = endTime - startTime;
    
    const overallScore = tests.reduce((sum, test) => sum + test.score, 0) / tests.length;
    const passed = tests.every(test => test.passed);

    const suite: TestSuite = {
      name: 'Heir Schema Validation Suite',
      tests,
      overallScore: Math.round(overallScore),
      passed,
      duration,
    };

    this.printTestResults(suite);
    return suite;
  }

  private async testOrganizationSchema(): Promise<TestResult> {
    const startTime = Date.now();
    const testName = 'Organization Schema Validation';
    
    try {
      const schema = this.generator.generateOrganizationSchema();
      const result = this.validator.validate(schema);
      
      // Additional organization-specific tests
      const additionalErrors: string[] = [];
      const additionalWarnings: string[] = [];

      // Check for competitive differentiators
      if (!schema.hasOfferCatalog) {
        additionalWarnings.push('Missing hasOfferCatalog for competitive advantage');
      }

      if (!schema.hasCredential || schema.hasCredential.length === 0) {
        additionalWarnings.push('Missing credentials for trust signals');
      }

      if (!schema.aggregateRating) {
        additionalErrors.push('Missing aggregateRating for trust and rich snippets');
      }

      // Check GDPR compliance messaging
      if (!schema.description?.includes('GDPR')) {
        additionalWarnings.push('GDPR compliance not highlighted in description');
      }

      const endTime = Date.now();
      
      return {
        name: testName,
        passed: result.valid && additionalErrors.length === 0,
        score: Math.max(0, result.score - additionalWarnings.length * 2),
        errors: [...result.errors.map(e => e.message), ...additionalErrors],
        warnings: [...result.warnings.map(w => w.message), ...additionalWarnings],
        duration: endTime - startTime,
      };
    } catch (error) {
      return this.createErrorResult(testName, error as Error, startTime);
    }
  }

  private async testProductSchema(): Promise<TestResult> {
    const startTime = Date.now();
    const testName = 'Product Schema Validation';
    
    try {
      const schema = this.generator.generateProductSchema();
      const result = this.validator.validate(schema);
      
      const additionalErrors: string[] = [];
      const additionalWarnings: string[] = [];

      // Test competitive comparison
      if (!schema.competitorComparison) {
        additionalWarnings.push('Missing competitor comparison for differentiation');
      }

      // Test security features
      if (!schema.securityFeatures) {
        additionalWarnings.push('Missing security features highlighting');
      }

      // Test pricing structure
      if (!schema.offers?.price) {
        additionalErrors.push('Product must include pricing information');
      }

      // Test review quality
      if (schema.review && schema.review.length < 3) {
        additionalWarnings.push('Include more reviews for better trust signals');
      }

      const endTime = Date.now();
      
      return {
        name: testName,
        passed: result.valid && additionalErrors.length === 0,
        score: Math.max(0, result.score - additionalWarnings.length * 2),
        errors: [...result.errors.map(e => e.message), ...additionalErrors],
        warnings: [...result.warnings.map(w => w.message), ...additionalWarnings],
        duration: endTime - startTime,
      };
    } catch (error) {
      return this.createErrorResult(testName, error as Error, startTime);
    }
  }

  private async testFAQSchema(): Promise<TestResult> {
    const startTime = Date.now();
    const testName = 'FAQ Schema Validation';
    
    try {
      const customFAQs = [
        {
          question: 'What is cryptocurrency inheritance?',
          answer: 'Cryptocurrency inheritance allows secure transfer of digital assets to beneficiaries using multi-signature technology and time-locked smart contracts.',
        },
        {
          question: 'How does Heir compare to Trust & Will?',
          answer: 'Heir offers native cryptocurrency support, GDPR compliance, and military-grade security that Trust & Will lacks.',
        },
        {
          question: 'Is Heir legally compliant?',
          answer: 'Yes, Heir is GDPR compliant and generates legally valid documents in 15+ countries.',
        },
      ];

      const schema = this.generator.generateFAQSchema(customFAQs);
      const result = this.validator.validate(schema);
      
      const additionalErrors: string[] = [];
      const additionalWarnings: string[] = [];

      // Test FAQ content quality
      if (schema.mainEntity && schema.mainEntity.length < 3) {
        additionalWarnings.push('Include at least 3 FAQs for better rich snippet eligibility');
      }

      // Test competitive questions
      const hasCompetitorQuestion = schema.mainEntity?.some((item: any) => 
        item.name.toLowerCase().includes('trust & will') || 
        item.name.toLowerCase().includes('legalzoom')
      );
      
      if (!hasCompetitorQuestion) {
        additionalWarnings.push('Include competitor comparison questions for SEO advantage');
      }

      const endTime = Date.now();
      
      return {
        name: testName,
        passed: result.valid && additionalErrors.length === 0,
        score: Math.max(0, result.score - additionalWarnings.length * 2),
        errors: [...result.errors.map(e => e.message), ...additionalErrors],
        warnings: [...result.warnings.map(w => w.message), ...additionalWarnings],
        duration: endTime - startTime,
      };
    } catch (error) {
      return this.createErrorResult(testName, error as Error, startTime);
    }
  }

  private async testHowToSchema(): Promise<TestResult> {
    const startTime = Date.now();
    const testName = 'HowTo Schema Validation';
    
    try {
      const schema = this.generator.generateHowToSchema('setup');
      const result = this.validator.validate(schema);
      
      const additionalErrors: string[] = [];
      const additionalWarnings: string[] = [];

      // Test step completeness
      if (!schema.step || schema.step.length < 3) {
        additionalErrors.push('HowTo must have at least 3 clear steps');
      }

      // Test timing information
      if (!schema.totalTime) {
        additionalWarnings.push('Include totalTime for better user experience');
      }

      // Test visual elements
      if (!schema.image) {
        additionalWarnings.push('Include images for visual rich snippets');
      }

      const endTime = Date.now();
      
      return {
        name: testName,
        passed: result.valid && additionalErrors.length === 0,
        score: Math.max(0, result.score - additionalWarnings.length * 2),
        errors: [...result.errors.map(e => e.message), ...additionalErrors],
        warnings: [...result.warnings.map(w => w.message), ...additionalWarnings],
        duration: endTime - startTime,
      };
    } catch (error) {
      return this.createErrorResult(testName, error as Error, startTime);
    }
  }

  private async testLocalBusinessSchema(): Promise<TestResult> {
    const startTime = Date.now();
    const testName = 'LocalBusiness Schema Validation';
    
    try {
      const schema = this.generator.generateLocalBusinessSchema();
      const result = this.validator.validate(schema);
      
      const additionalErrors: string[] = [];
      const additionalWarnings: string[] = [];

      if (!schema) {
        additionalErrors.push('LocalBusiness schema requires country configuration');
        const endTime = Date.now();
        return {
          name: testName,
          passed: false,
          score: 0,
          errors: additionalErrors,
          warnings: [],
          duration: endTime - startTime,
        };
      }

      // Test local business specifics
      if (!schema.address) {
        additionalErrors.push('LocalBusiness must include complete address');
      }

      if (!schema.areaServed) {
        additionalErrors.push('LocalBusiness must specify area served');
      }

      // Test local trust signals
      if (!schema.aggregateRating) {
        additionalWarnings.push('Include ratings for local business trust');
      }

      if (!schema.priceRange) {
        additionalWarnings.push('Include price range for local business queries');
      }

      const endTime = Date.now();
      
      return {
        name: testName,
        passed: result.valid && additionalErrors.length === 0,
        score: Math.max(0, result.score - additionalWarnings.length * 2),
        errors: [...result.errors.map(e => e.message), ...additionalErrors],
        warnings: [...result.warnings.map(w => w.message), ...additionalWarnings],
        duration: endTime - startTime,
      };
    } catch (error) {
      return this.createErrorResult(testName, error as Error, startTime);
    }
  }

  private async testBreadcrumbSchema(): Promise<TestResult> {
    const startTime = Date.now();
    const testName = 'Breadcrumb Schema Validation';
    
    try {
      const customBreadcrumbs = [
        { name: 'Home', url: 'https://heir.es/en', position: 1 },
        { name: 'Crypto Inheritance', url: 'https://heir.es/en/crypto-inheritance', position: 2 },
        { name: 'Bitcoin Estate Planning', url: 'https://heir.es/en/crypto-inheritance/bitcoin-estate-planning', position: 3 },
      ];

      const schema = this.generator.generateBreadcrumbSchema();
      const result = this.validator.validate(schema || {});
      
      const additionalErrors: string[] = [];
      const additionalWarnings: string[] = [];

      if (!schema) {
        additionalWarnings.push('Breadcrumb schema requires page breadcrumb configuration');
      } else {
        // Test breadcrumb structure
        if (!schema.itemListElement || schema.itemListElement.length < 2) {
          additionalWarnings.push('Breadcrumbs should have at least 2 levels');
        }
      }

      const endTime = Date.now();
      
      return {
        name: testName,
        passed: (result.valid || !schema) && additionalErrors.length === 0,
        score: schema ? Math.max(0, result.score - additionalWarnings.length * 2) : 75,
        errors: [...(schema ? result.errors.map(e => e.message) : []), ...additionalErrors],
        warnings: [...(schema ? result.warnings.map(w => w.message) : []), ...additionalWarnings],
        duration: endTime - startTime,
      };
    } catch (error) {
      return this.createErrorResult(testName, error as Error, startTime);
    }
  }

  private async testReviewSchema(): Promise<TestResult> {
    const startTime = Date.now();
    const testName = 'Review/AggregateRating Schema Validation';
    
    try {
      // Test AggregateRating schema
      const aggregateSchema = {
        '@context': 'https://schema.org',
        '@type': 'AggregateRating',
        itemReviewed: {
          '@type': 'Organization',
          name: 'Heir Digital Inheritance',
          '@id': 'https://heir.es/#organization',
        },
        ratingValue: '4.8',
        reviewCount: '250',
        bestRating: '5',
        worstRating: '1',
      };

      const result = this.validator.validate(aggregateSchema);
      
      const additionalErrors: string[] = [];
      const additionalWarnings: string[] = [];

      // Test rating values
      const rating = parseFloat(aggregateSchema.ratingValue);
      const reviewCount = parseInt(aggregateSchema.reviewCount);

      if (rating < 4.0) {
        additionalWarnings.push('Rating below 4.0 may negatively impact trust');
      }

      if (reviewCount < 50) {
        additionalWarnings.push('Low review count may reduce credibility');
      }

      // Test review distribution (realistic ratings)
      if (rating > 4.9) {
        additionalWarnings.push('Extremely high rating may appear unrealistic');
      }

      const endTime = Date.now();
      
      return {
        name: testName,
        passed: result.valid && additionalErrors.length === 0,
        score: Math.max(0, result.score - additionalWarnings.length * 2),
        errors: [...result.errors.map(e => e.message), ...additionalErrors],
        warnings: [...result.warnings.map(w => w.message), ...additionalWarnings],
        duration: endTime - startTime,
      };
    } catch (error) {
      return this.createErrorResult(testName, error as Error, startTime);
    }
  }

  private async testMultiSchemaIntegration(): Promise<TestResult> {
    const startTime = Date.now();
    const testName = 'Multi-Schema Integration Test';
    
    try {
      const schemas = [
        this.generator.generateOrganizationSchema(),
        this.generator.generateProductSchema(),
        this.generator.generateServiceSchema(),
      ];

      const result = this.validator.validateMultipleSchemas(schemas);
      
      const additionalErrors: string[] = [];
      const additionalWarnings: string[] = [];

      // Test schema relationships
      const hasOrganization = schemas.some(s => s['@type'] === 'Organization');
      const hasProduct = schemas.some(s => s['@type'] === 'Product');
      const hasService = schemas.some(s => s['@type'] === 'ProfessionalService');

      if (hasProduct && !hasOrganization) {
        additionalWarnings.push('Product schema should be accompanied by Organization schema');
      }

      if (hasService && !hasOrganization) {
        additionalWarnings.push('Service schema should reference Organization schema');
      }

      // Test ID references
      const organizationId = 'https://heir.es/#organization';
      const productSchema = schemas.find(s => s['@type'] === 'Product');
      
      if (productSchema && productSchema.brand?.['@id'] !== organizationId) {
        additionalWarnings.push('Product should reference organization via @id');
      }

      const endTime = Date.now();
      
      return {
        name: testName,
        passed: result.valid && additionalErrors.length === 0,
        score: Math.max(0, result.score - additionalWarnings.length * 2),
        errors: [...result.errors.map(e => e.message), ...additionalErrors],
        warnings: [...result.warnings.map(w => w.message), ...additionalWarnings],
        duration: endTime - startTime,
      };
    } catch (error) {
      return this.createErrorResult(testName, error as Error, startTime);
    }
  }

  private async testGoogleRichResultsCompatibility(): Promise<TestResult> {
    const startTime = Date.now();
    const testName = 'Google Rich Results Compatibility';
    
    try {
      const schemas = [
        this.generator.generateOrganizationSchema(),
        this.generator.generateProductSchema(),
        this.generator.generateFAQSchema(),
        this.generator.generateHowToSchema(),
      ];

      const additionalErrors: string[] = [];
      const additionalWarnings: string[] = [];

      // Test each schema for rich results compatibility
      for (const schema of schemas) {
        const schemaType = schema['@type'];
        
        switch (schemaType) {
          case 'Organization':
            if (!schema.logo) additionalWarnings.push('Organization missing logo for rich snippets');
            if (!schema.contactPoint) additionalWarnings.push('Organization missing contact info for rich snippets');
            break;
            
          case 'Product':
            if (!schema.image) additionalWarnings.push('Product missing image for rich snippets');
            if (!schema.offers?.price) additionalErrors.push('Product missing price for rich snippets');
            if (!schema.aggregateRating) additionalWarnings.push('Product missing ratings for rich snippets');
            break;
            
          case 'FAQPage':
            if (!schema.mainEntity || schema.mainEntity.length < 3) {
              additionalWarnings.push('FAQ needs at least 3 questions for rich snippets');
            }
            break;
            
          case 'HowTo':
            if (!schema.step || schema.step.length < 3) {
              additionalWarnings.push('HowTo needs at least 3 steps for rich snippets');
            }
            if (!schema.totalTime) additionalWarnings.push('HowTo missing duration for rich snippets');
            break;
        }
      }

      // Test URL structure
      const hasHttpsUrls = schemas.every(schema => {
        const checkUrls = (obj: any): boolean => {
          for (const [key, value] of Object.entries(obj)) {
            if (typeof value === 'string' && key.includes('url') && value.startsWith('http://')) {
              return false;
            }
            if (typeof value === 'object' && value !== null) {
              if (!checkUrls(value)) return false;
            }
          }
          return true;
        };
        return checkUrls(schema);
      });

      if (!hasHttpsUrls) {
        additionalWarnings.push('All URLs should use HTTPS for rich results eligibility');
      }

      const endTime = Date.now();
      
      return {
        name: testName,
        passed: additionalErrors.length === 0,
        score: Math.max(0, 100 - additionalErrors.length * 15 - additionalWarnings.length * 3),
        errors: additionalErrors,
        warnings: additionalWarnings,
        duration: endTime - startTime,
      };
    } catch (error) {
      return this.createErrorResult(testName, error as Error, startTime);
    }
  }

  private createErrorResult(testName: string, error: Error, startTime: number): TestResult {
    const endTime = Date.now();
    return {
      name: testName,
      passed: false,
      score: 0,
      errors: [`Test failed with error: ${error.message}`],
      warnings: [],
      duration: endTime - startTime,
    };
  }

  private printTestResults(suite: TestSuite): void {
    console.log(`\n📊 ${suite.name}`);
    console.log(`${'='.repeat(50)}`);
    console.log(`Overall Score: ${suite.overallScore}/100`);
    console.log(`Status: ${suite.passed ? '✅ PASSED' : '❌ FAILED'}`);
    console.log(`Duration: ${suite.duration}ms\n`);

    suite.tests.forEach(test => {
      const status = test.passed ? '✅' : '❌';
      console.log(`${status} ${test.name} (${test.score}/100) - ${test.duration}ms`);
      
      if (test.errors.length > 0) {
        console.log(`   Errors:`);
        test.errors.forEach(error => console.log(`     ❌ ${error}`));
      }
      
      if (test.warnings.length > 0) {
        console.log(`   Warnings:`);
        test.warnings.forEach(warning => console.log(`     ⚠️  ${warning}`));
      }
      
      console.log('');
    });

    // Summary recommendations
    console.log('📋 Recommendations:');
    console.log('   1. Ensure all schemas include competitive differentiation');
    console.log('   2. Add customer reviews and ratings for trust signals');
    console.log('   3. Include GDPR compliance messaging in descriptions');
    console.log('   4. Use HTTPS URLs throughout all schema markup');
    console.log('   5. Add visual elements (images/videos) for rich snippets');
    console.log('   6. Include competitor comparison in FAQ and Product schemas\n');
  }
}

// Utility function to run tests from CLI or other scripts
export async function runSchemaTests(): Promise<TestSuite> {
  const runner = new SchemaTestRunner();
  return await runner.runAllTests();
}

// Performance testing utility
export async function benchmarkSchemaGeneration(): Promise<void> {
  console.log('🚀 Benchmarking schema generation performance...\n');

  const configs: SchemaConfig[] = [
    { locale: 'en', countryCode: 'us' },
    { locale: 'es', countryCode: 'es' },
    { locale: 'de', countryCode: 'de' },
    { locale: 'fr', countryCode: 'fr' },
    { locale: 'it', countryCode: 'it' },
  ];

  const results = [];

  for (const config of configs) {
    const startTime = Date.now();
    const generator = new SchemaGenerator(config);
    
    // Generate all schema types
    const schemas = [
      generator.generateOrganizationSchema(),
      generator.generateProductSchema(),
      generator.generateServiceSchema(),
      generator.generateFAQSchema(),
      generator.generateHowToSchema(),
    ];

    const endTime = Date.now();
    const duration = endTime - startTime;
    
    results.push({
      locale: config.locale,
      country: config.countryCode,
      schemasGenerated: schemas.length,
      duration,
      avgPerSchema: duration / schemas.length,
    });

    console.log(`${config.locale}-${config.countryCode}: ${schemas.length} schemas in ${duration}ms (${Math.round(duration / schemas.length)}ms avg)`);
  }

  const totalDuration = results.reduce((sum, r) => sum + r.duration, 0);
  const totalSchemas = results.reduce((sum, r) => sum + r.schemasGenerated, 0);

  console.log(`\n📈 Total: ${totalSchemas} schemas in ${totalDuration}ms`);
  console.log(`📊 Average: ${Math.round(totalDuration / totalSchemas)}ms per schema`);
}

export default SchemaTestRunner;