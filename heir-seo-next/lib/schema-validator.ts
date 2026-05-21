// Schema validation utilities for Google Rich Results Test compliance

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  score: number; // 0-100 quality score
}

export interface ValidationError {
  field: string;
  message: string;
  severity: 'error' | 'warning';
  code: string;
}

export interface ValidationWarning {
  field: string;
  message: string;
  suggestion: string;
  code: string;
}

export interface SchemaQualityMetrics {
  completeness: number; // 0-100 percentage of optional fields filled
  competitiveAdvantage: number; // 0-100 how well it positions against competitors
  richSnippetPotential: number; // 0-100 likelihood of rich snippets
  trustSignals: number; // 0-100 trust and authority signals
}

export class SchemaValidator {
  private requiredFields: Record<string, string[]> = {
    'Organization': ['@context', '@type', 'name', 'url', 'logo'],
    'Product': ['@context', '@type', 'name', 'description', 'offers'],
    'ProfessionalService': ['@context', '@type', 'name', 'provider', 'areaServed'],
    'FAQPage': ['@context', '@type', 'mainEntity'],
    'HowTo': ['@context', '@type', 'name', 'description', 'step'],
    'LocalBusiness': ['@context', '@type', 'name', 'address', 'areaServed'],
    'BreadcrumbList': ['@context', '@type', 'itemListElement'],
    'Review': ['@context', '@type', 'itemReviewed', 'author', 'reviewRating'],
    'AggregateRating': ['@context', '@type', 'itemReviewed', 'ratingValue', 'reviewCount'],
  };

  private recommendedFields: Record<string, string[]> = {
    'Organization': ['description', 'foundingDate', 'address', 'contactPoint', 'sameAs', 'aggregateRating'],
    'Product': ['brand', 'aggregateRating', 'review', 'category', 'image'],
    'ProfessionalService': ['description', 'priceRange', 'aggregateRating', 'serviceType'],
    'FAQPage': [], // All fields are in mainEntity
    'HowTo': ['image', 'video', 'totalTime', 'estimatedCost'],
    'LocalBusiness': ['telephone', 'email', 'priceRange', 'openingHours', 'aggregateRating'],
    'BreadcrumbList': [], // Structure is straightforward
    'Review': ['datePublished', 'reviewBody', 'publisher'],
    'AggregateRating': ['bestRating', 'worstRating'],
  };

  private competitiveFields: Record<string, string[]> = {
    'Organization': ['hasOfferCatalog', 'hasCredential', 'award', 'knowsAbout'],
    'Product': ['competitorComparison', 'securityFeatures', 'compliance'],
    'ProfessionalService': ['knowsAbout', 'hasCredential', 'serviceOutput'],
    'HowTo': ['about', 'author', 'tool', 'supply'],
    'LocalBusiness': ['hasCredential', 'serviceType', 'currenciesAccepted'],
  };

  validate(schema: any): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    // Basic structure validation
    this.validateBasicStructure(schema, errors);
    
    // Type-specific validation
    const schemaType = this.getSchemaType(schema);
    if (schemaType) {
      this.validateRequiredFields(schema, schemaType, errors);
      this.validateRecommendedFields(schema, schemaType, warnings);
      this.validateCompetitiveFields(schema, schemaType, warnings);
      this.validateDataQuality(schema, schemaType, warnings);
    }

    // Calculate quality score
    const metrics = this.calculateQualityMetrics(schema, schemaType);
    const score = this.calculateOverallScore(metrics, errors, warnings);

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      score,
    };
  }

  validateMultipleSchemas(schemas: any[]): ValidationResult {
    const allErrors: ValidationError[] = [];
    const allWarnings: ValidationWarning[] = [];
    const scores: number[] = [];

    schemas.forEach((schema, index) => {
      const result = this.validate(schema);
      
      // Prefix field names with schema index for clarity
      const prefixedErrors = result.errors.map(error => ({
        ...error,
        field: `Schema[${index}].${error.field}`,
      }));
      
      const prefixedWarnings = result.warnings.map(warning => ({
        ...warning,
        field: `Schema[${index}].${warning.field}`,
      }));

      allErrors.push(...prefixedErrors);
      allWarnings.push(...prefixedWarnings);
      scores.push(result.score);
    });

    // Check for schema conflicts and duplications
    this.validateSchemaRelationships(schemas, allWarnings);

    const averageScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;

    return {
      valid: allErrors.length === 0,
      errors: allErrors,
      warnings: allWarnings,
      score: averageScore,
    };
  }

  private validateBasicStructure(schema: any, errors: ValidationError[]): void {
    if (!schema) {
      errors.push({
        field: 'root',
        message: 'Schema is null or undefined',
        severity: 'error',
        code: 'SCHEMA_NULL',
      });
      return;
    }

    if (!schema['@context']) {
      errors.push({
        field: '@context',
        message: 'Missing @context field',
        severity: 'error',
        code: 'MISSING_CONTEXT',
      });
    } else if (schema['@context'] !== 'https://schema.org') {
      errors.push({
        field: '@context',
        message: 'Invalid @context value. Should be "https://schema.org"',
        severity: 'error',
        code: 'INVALID_CONTEXT',
      });
    }

    if (!schema['@type']) {
      errors.push({
        field: '@type',
        message: 'Missing @type field',
        severity: 'error',
        code: 'MISSING_TYPE',
      });
    }
  }

  private getSchemaType(schema: any): string | null {
    const schemaType = schema['@type'];
    if (Array.isArray(schemaType)) {
      return schemaType[0]; // Use primary type for validation
    }
    return schemaType || null;
  }

  private validateRequiredFields(schema: any, schemaType: string, errors: ValidationError[]): void {
    const required = this.requiredFields[schemaType] || [];
    
    required.forEach(field => {
      if (!this.hasValidField(schema, field)) {
        errors.push({
          field,
          message: `Required field "${field}" is missing or empty`,
          severity: 'error',
          code: 'MISSING_REQUIRED_FIELD',
        });
      }
    });

    // Type-specific validations
    this.validateTypeSpecificRequirements(schema, schemaType, errors);
  }

  private validateRecommendedFields(schema: any, schemaType: string, warnings: ValidationWarning[]): void {
    const recommended = this.recommendedFields[schemaType] || [];
    
    recommended.forEach(field => {
      if (!this.hasValidField(schema, field)) {
        warnings.push({
          field,
          message: `Recommended field "${field}" is missing`,
          suggestion: this.getFieldSuggestion(field, schemaType),
          code: 'MISSING_RECOMMENDED_FIELD',
        });
      }
    });
  }

  private validateCompetitiveFields(schema: any, schemaType: string, warnings: ValidationWarning[]): void {
    const competitive = this.competitiveFields[schemaType] || [];
    
    competitive.forEach(field => {
      if (!this.hasValidField(schema, field)) {
        warnings.push({
          field,
          message: `Competitive advantage field "${field}" could improve rankings`,
          suggestion: this.getCompetitiveSuggestion(field, schemaType),
          code: 'MISSING_COMPETITIVE_FIELD',
        });
      }
    });
  }

  private validateDataQuality(schema: any, schemaType: string, warnings: ValidationWarning[]): void {
    // Check for generic/placeholder content
    this.validateContentQuality(schema, warnings);
    
    // Check for proper URLs
    this.validateUrls(schema, warnings);
    
    // Check for proper ratings
    this.validateRatings(schema, warnings);
    
    // Check for rich snippet optimization
    this.validateRichSnippetPotential(schema, schemaType, warnings);
  }

  private validateContentQuality(schema: any, warnings: ValidationWarning[]): void {
    const checkGenericContent = (value: any, field: string) => {
      if (typeof value === 'string') {
        const genericPatterns = [
          /lorem ipsum/i,
          /placeholder/i,
          /example/i,
          /test/i,
          /^.{1,10}$/,  // Too short
        ];
        
        genericPatterns.forEach(pattern => {
          if (pattern.test(value)) {
            warnings.push({
              field,
              message: 'Content appears to be placeholder or too generic',
              suggestion: 'Replace with specific, high-quality content',
              code: 'GENERIC_CONTENT',
            });
          }
        });
      }
    };

    this.traverseSchema(schema, checkGenericContent);
  }

  private validateUrls(schema: any, warnings: ValidationWarning[]): void {
    const checkUrl = (value: any, field: string) => {
      if (typeof value === 'string' && field.toLowerCase().includes('url')) {
        try {
          new URL(value);
          if (!value.startsWith('https://')) {
            warnings.push({
              field,
              message: 'URL should use HTTPS for better SEO',
              suggestion: 'Update URL to use HTTPS protocol',
              code: 'NON_HTTPS_URL',
            });
          }
        } catch {
          warnings.push({
            field,
            message: 'Invalid URL format',
            suggestion: 'Provide a valid, absolute URL',
            code: 'INVALID_URL',
          });
        }
      }
    };

    this.traverseSchema(schema, checkUrl);
  }

  private validateRatings(schema: any, warnings: ValidationWarning[]): void {
    if (schema.aggregateRating) {
      const rating = parseFloat(schema.aggregateRating.ratingValue);
      const reviewCount = parseInt(schema.aggregateRating.reviewCount);

      if (rating > 5 || rating < 1) {
        warnings.push({
          field: 'aggregateRating.ratingValue',
          message: 'Rating value should be between 1-5',
          suggestion: 'Use a rating scale of 1-5 for better compatibility',
          code: 'INVALID_RATING_VALUE',
        });
      }

      if (reviewCount < 5) {
        warnings.push({
          field: 'aggregateRating.reviewCount',
          message: 'Low review count may reduce trust signals',
          suggestion: 'Include more reviews for better credibility',
          code: 'LOW_REVIEW_COUNT',
        });
      }
    }
  }

  private validateRichSnippetPotential(schema: any, schemaType: string, warnings: ValidationWarning[]): void {
    const richSnippetFields: Record<string, string[]> = {
      'Product': ['image', 'offers.price', 'aggregateRating'],
      'Organization': ['logo', 'contactPoint', 'address'],
      'FAQPage': ['mainEntity'],
      'HowTo': ['image', 'step', 'totalTime'],
      'LocalBusiness': ['address', 'telephone', 'openingHours'],
    };

    const requiredForRichSnippets = richSnippetFields[schemaType] || [];
    
    requiredForRichSnippets.forEach(field => {
      if (!this.hasValidField(schema, field)) {
        warnings.push({
          field,
          message: `Field required for rich snippets: "${field}"`,
          suggestion: 'Add this field to improve rich snippet eligibility',
          code: 'RICH_SNIPPET_FIELD_MISSING',
        });
      }
    });
  }

  private validateTypeSpecificRequirements(schema: any, schemaType: string, errors: ValidationError[]): void {
    switch (schemaType) {
      case 'Product':
        if (schema.offers && !schema.offers.price) {
          errors.push({
            field: 'offers.price',
            message: 'Product offers must include price',
            severity: 'error',
            code: 'MISSING_PRODUCT_PRICE',
          });
        }
        break;
        
      case 'FAQPage':
        if (schema.mainEntity && Array.isArray(schema.mainEntity)) {
          schema.mainEntity.forEach((item: any, index: number) => {
            if (!item.name || !item.acceptedAnswer?.text) {
              errors.push({
                field: `mainEntity[${index}]`,
                message: 'FAQ items must have name and acceptedAnswer.text',
                severity: 'error',
                code: 'INVALID_FAQ_ITEM',
              });
            }
          });
        }
        break;
        
      case 'HowTo':
        if (schema.step && Array.isArray(schema.step)) {
          schema.step.forEach((step: any, index: number) => {
            if (!step.name || !step.text) {
              errors.push({
                field: `step[${index}]`,
                message: 'HowTo steps must have name and text',
                severity: 'error',
                code: 'INVALID_HOWTO_STEP',
              });
            }
          });
        }
        break;
    }
  }

  private validateSchemaRelationships(schemas: any[], warnings: ValidationWarning[]): void {
    const schemaTypes = schemas.map(s => s['@type']).filter(Boolean);
    const typeCount = schemaTypes.reduce((acc, type) => {
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Check for duplicate schema types
    Object.entries(typeCount).forEach(([type, count]) => {
      if (count > 1) {
        warnings.push({
          field: `@type`,
          message: `Multiple schemas of type "${type}" detected`,
          suggestion: 'Consider consolidating duplicate schema types',
          code: 'DUPLICATE_SCHEMA_TYPE',
        });
      }
    });

    // Check for missing complementary schemas
    const hasOrganization = schemaTypes.includes('Organization');
    const hasProduct = schemaTypes.includes('Product');
    const hasLocalBusiness = schemaTypes.includes('LocalBusiness');

    if (hasProduct && !hasOrganization) {
      warnings.push({
        field: 'schemas',
        message: 'Product schema should be accompanied by Organization schema',
        suggestion: 'Add Organization schema for better entity relationships',
        code: 'MISSING_COMPLEMENTARY_SCHEMA',
      });
    }

    if (hasLocalBusiness && !hasOrganization) {
      warnings.push({
        field: 'schemas',
        message: 'LocalBusiness schema should reference Organization schema',
        suggestion: 'Add Organization schema or link via @id reference',
        code: 'MISSING_ORGANIZATION_REFERENCE',
      });
    }
  }

  private calculateQualityMetrics(schema: any, schemaType: string | null): SchemaQualityMetrics {
    if (!schemaType) {
      return { completeness: 0, competitiveAdvantage: 0, richSnippetPotential: 0, trustSignals: 0 };
    }

    const recommended = this.recommendedFields[schemaType] || [];
    const competitive = this.competitiveFields[schemaType] || [];
    
    // Completeness: percentage of recommended fields present
    const presentRecommended = recommended.filter(field => this.hasValidField(schema, field)).length;
    const completeness = recommended.length > 0 ? (presentRecommended / recommended.length) * 100 : 100;

    // Competitive advantage: percentage of competitive fields present
    const presentCompetitive = competitive.filter(field => this.hasValidField(schema, field)).length;
    const competitiveAdvantage = competitive.length > 0 ? (presentCompetitive / competitive.length) * 100 : 100;

    // Rich snippet potential
    const richSnippetPotential = this.calculateRichSnippetPotential(schema, schemaType);

    // Trust signals
    const trustSignals = this.calculateTrustSignals(schema, schemaType);

    return {
      completeness,
      competitiveAdvantage,
      richSnippetPotential,
      trustSignals,
    };
  }

  private calculateRichSnippetPotential(schema: any, schemaType: string): number {
    const richSnippetIndicators: Record<string, string[]> = {
      'Product': ['image', 'offers', 'aggregateRating', 'review'],
      'Organization': ['logo', 'address', 'contactPoint', 'aggregateRating'],
      'FAQPage': ['mainEntity'],
      'HowTo': ['image', 'step', 'totalTime'],
      'LocalBusiness': ['address', 'telephone', 'priceRange', 'aggregateRating'],
    };

    const indicators = richSnippetIndicators[schemaType] || [];
    const presentIndicators = indicators.filter(field => this.hasValidField(schema, field)).length;
    
    return indicators.length > 0 ? (presentIndicators / indicators.length) * 100 : 0;
  }

  private calculateTrustSignals(schema: any, schemaType: string): number {
    let trustScore = 0;
    let maxScore = 0;

    // Rating signals
    if (schema.aggregateRating) {
      maxScore += 30;
      const rating = parseFloat(schema.aggregateRating.ratingValue);
      const reviewCount = parseInt(schema.aggregateRating.reviewCount);
      
      if (rating >= 4.5) trustScore += 20;
      else if (rating >= 4.0) trustScore += 15;
      else if (rating >= 3.5) trustScore += 10;
      
      if (reviewCount >= 100) trustScore += 10;
      else if (reviewCount >= 50) trustScore += 7;
      else if (reviewCount >= 10) trustScore += 5;
    }

    // Contact information
    maxScore += 20;
    if (schema.contactPoint || schema.telephone || schema.email) {
      trustScore += 20;
    }

    // Address/location information
    maxScore += 20;
    if (schema.address) {
      trustScore += 20;
    }

    // Credentials and certifications
    maxScore += 15;
    if (schema.hasCredential || schema.award) {
      trustScore += 15;
    }

    // Social proof
    maxScore += 15;
    if (schema.sameAs && Array.isArray(schema.sameAs) && schema.sameAs.length > 0) {
      trustScore += 15;
    }

    return maxScore > 0 ? (trustScore / maxScore) * 100 : 0;
  }

  private calculateOverallScore(
    metrics: SchemaQualityMetrics, 
    errors: ValidationError[], 
    warnings: ValidationWarning[]
  ): number {
    // Start with quality metrics weighted average
    let baseScore = (
      metrics.completeness * 0.3 +
      metrics.competitiveAdvantage * 0.25 +
      metrics.richSnippetPotential * 0.25 +
      metrics.trustSignals * 0.2
    );

    // Deduct points for errors and warnings
    const errorPenalty = errors.length * 15;
    const warningPenalty = warnings.length * 2;

    const finalScore = Math.max(0, baseScore - errorPenalty - warningPenalty);
    return Math.round(finalScore);
  }

  private hasValidField(obj: any, field: string): boolean {
    const parts = field.split('.');
    let current = obj;

    for (const part of parts) {
      if (current === null || current === undefined) {
        return false;
      }
      current = current[part];
    }

    return current !== null && current !== undefined && current !== '';
  }

  private traverseSchema(obj: any, callback: (value: any, field: string) => void, path: string = ''): void {
    for (const [key, value] of Object.entries(obj)) {
      const currentPath = path ? `${path}.${key}` : key;
      
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        this.traverseSchema(value, callback, currentPath);
      } else {
        callback(value, currentPath);
      }
    }
  }

  private getFieldSuggestion(field: string, schemaType: string): string {
    const suggestions: Record<string, string> = {
      'description': 'Add a detailed, keyword-rich description for better SEO',
      'aggregateRating': 'Include customer ratings to improve trust and rich snippets',
      'image': 'Add high-quality images for visual rich snippets',
      'priceRange': 'Include pricing information for better commercial intent matching',
      'address': 'Add complete address for local SEO benefits',
      'telephone': 'Include phone number for improved local business trust',
      'openingHours': 'Add business hours for better local search visibility',
    };
    
    return suggestions[field] || `Consider adding the ${field} field for improved schema completeness`;
  }

  private getCompetitiveSuggestion(field: string, schemaType: string): string {
    const suggestions: Record<string, string> = {
      'hasOfferCatalog': 'Showcase your service offerings to outrank competitors',
      'hasCredential': 'Highlight certifications and credentials for authority',
      'competitorComparison': 'Include competitive advantages in product schema',
      'securityFeatures': 'Emphasize security features for trust and differentiation',
      'compliance': 'Highlight compliance certifications for B2B trust',
      'knowsAbout': 'Add expertise areas to improve topical authority',
    };
    
    return suggestions[field] || `Adding ${field} can provide competitive advantages in search results`;
  }
}

// Utility functions for testing schemas
export function testSchemaWithGoogleRichResults(schema: any): Promise<ValidationResult> {
  // Simulate Google Rich Results Test validation
  const validator = new SchemaValidator();
  return Promise.resolve(validator.validate(schema));
}

export function generateSchemaReport(schemas: any[]): {
  summary: ValidationResult;
  individual: ValidationResult[];
  recommendations: string[];
} {
  const validator = new SchemaValidator();
  const individual = schemas.map(schema => validator.validate(schema));
  const summary = validator.validateMultipleSchemas(schemas);
  
  const recommendations = [
    'Ensure all schemas pass Google Rich Results Test',
    'Include competitor comparison data in Product schemas',
    'Add local business information for geo-targeted pages',
    'Include customer reviews and ratings for trust signals',
    'Use HTTPS URLs throughout all schema markup',
    'Add structured data for FAQ sections on landing pages',
  ];

  return {
    summary,
    individual,
    recommendations,
  };
}

export default SchemaValidator;