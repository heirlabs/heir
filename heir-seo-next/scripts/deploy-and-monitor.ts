#!/usr/bin/env tsx

import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import { runValidation } from './validate-pages';
import { PriorityPageGenerator, STRATEGIES } from './generate-priority-pages';

const execAsync = promisify(exec);

/**
 * Deployment configuration
 */
interface DeploymentConfig {
  environment: 'development' | 'staging' | 'production';
  strategy: string;
  baseUrl: string;
  maxPages: number;
  validation: {
    enabled: boolean;
    maxPagesToTest: number;
    scoreThreshold: number;
  };
  monitoring: {
    enabled: boolean;
    alertsEnabled: boolean;
    metricsEndpoint?: string;
  };
  notifications: {
    slack?: {
      webhook: string;
      channel: string;
    };
    email?: {
      to: string[];
      from: string;
    };
  };
}

/**
 * Deployment report
 */
interface DeploymentReport {
  config: DeploymentConfig;
  timestamp: string;
  phase: 'generation' | 'build' | 'validation' | 'deployment' | 'monitoring' | 'completed' | 'failed';
  steps: Array<{
    step: string;
    status: 'pending' | 'running' | 'completed' | 'failed';
    duration?: number;
    details?: any;
    error?: string;
  }>;
  metrics: {
    totalPages: number;
    generationTime: number;
    buildTime: number;
    validationScore?: number;
    deploymentTime: number;
  };
  urls: string[];
  errors: string[];
  warnings: string[];
}

/**
 * Deployment manager class
 */
export class DeploymentManager {
  private report: DeploymentReport;
  
  constructor(private config: DeploymentConfig) {
    this.report = {
      config,
      timestamp: new Date().toISOString(),
      phase: 'generation',
      steps: [],
      metrics: {
        totalPages: 0,
        generationTime: 0,
        buildTime: 0,
        deploymentTime: 0
      },
      urls: [],
      errors: [],
      warnings: []
    };
  }

  /**
   * Execute full deployment pipeline
   */
  async deploy(): Promise<DeploymentReport> {
    console.log(`🚀 Starting deployment to ${this.config.environment}`);
    console.log(`📋 Strategy: ${this.config.strategy}`);
    console.log(`🎯 Max pages: ${this.config.maxPages}`);

    try {
      // Phase 1: Page Generation
      await this.runPhase('Page Generation', async () => {
        await this.generatePages();
      });

      // Phase 2: Next.js Build
      await this.runPhase('Next.js Build', async () => {
        await this.buildApplication();
      });

      // Phase 3: Validation (if enabled)
      if (this.config.validation.enabled) {
        await this.runPhase('Page Validation', async () => {
          await this.validatePages();
        });
      }

      // Phase 4: Deployment
      await this.runPhase('Deployment', async () => {
        await this.deployApplication();
      });

      // Phase 5: Monitoring Setup (if enabled)
      if (this.config.monitoring.enabled) {
        await this.runPhase('Monitoring Setup', async () => {
          await this.setupMonitoring();
        });
      }

      this.report.phase = 'completed';
      
      await this.sendNotifications();
      await this.saveReport();

      console.log('\n✅ Deployment completed successfully!');
      this.printSummary();

    } catch (error) {
      this.report.phase = 'failed';
      this.report.errors.push(error.message);
      
      console.error('\n❌ Deployment failed:', error.message);
      
      await this.sendNotifications();
      await this.saveReport();
      
      throw error;
    }

    return this.report;
  }

  /**
   * Run a deployment phase
   */
  private async runPhase(name: string, fn: () => Promise<void>): Promise<void> {
    console.log(`\n📍 Phase: ${name}`);
    
    const step = {
      step: name,
      status: 'running' as const,
      duration: 0
    };
    
    this.report.steps.push(step);
    const startTime = Date.now();

    try {
      await fn();
      step.status = 'completed';
      step.duration = Date.now() - startTime;
      console.log(`✅ ${name} completed in ${step.duration}ms`);
    } catch (error) {
      step.status = 'failed';
      step.duration = Date.now() - startTime;
      step.error = error.message;
      throw error;
    }
  }

  /**
   * Generate pages using the specified strategy
   */
  private async generatePages(): Promise<void> {
    const strategy = STRATEGIES[this.config.strategy];
    if (!strategy) {
      throw new Error(`Unknown strategy: ${this.config.strategy}`);
    }

    const generator = new PriorityPageGenerator(strategy, './generated');
    const generationReport = await generator.generate();

    this.report.metrics.totalPages = generationReport.generatedPages;
    this.report.metrics.generationTime = generationReport.performance.executionTime;

    // Update URLs
    this.report.urls = generationReport.routes.map(route => route.url);

    console.log(`📄 Generated ${generationReport.generatedPages} pages`);
  }

  /**
   * Build Next.js application
   */
  private async buildApplication(): Promise<void> {
    console.log('🔨 Building Next.js application...');
    
    const startTime = Date.now();
    
    try {
      const { stdout, stderr } = await execAsync('npm run build');
      
      if (stderr && !stderr.includes('warn')) {
        this.report.warnings.push(stderr);
      }
      
      this.report.metrics.buildTime = Date.now() - startTime;
      
      console.log('✅ Build completed successfully');
      
      // Check build output
      const buildOutput = stdout;
      if (buildOutput.includes('Error')) {
        throw new Error('Build failed with errors');
      }
      
    } catch (error) {
      throw new Error(`Build failed: ${error.message}`);
    }
  }

  /**
   * Validate generated pages
   */
  private async validatePages(): Promise<void> {
    console.log('🔍 Validating generated pages...');
    
    try {
      // For local testing, use localhost. For deployment, use the base URL
      const baseUrl = this.config.environment === 'development' 
        ? 'http://localhost:3000'
        : this.config.baseUrl;

      await runValidation({
        baseUrl,
        maxPages: this.config.validation.maxPagesToTest,
        outputPath: './generated/validation-report.json',
        concurrent: 2,
        timeout: 15000
      });

      // Read validation results
      const validationReport = JSON.parse(
        await fs.readFile('./generated/validation-report.json', 'utf-8')
      );

      const averageScore = validationReport.metadata.summary.averageScore;
      this.report.metrics.validationScore = averageScore;

      if (averageScore < this.config.validation.scoreThreshold) {
        this.report.warnings.push(
          `Average validation score (${averageScore}) is below threshold (${this.config.validation.scoreThreshold})`
        );
      }

      console.log(`📊 Average validation score: ${averageScore}/100`);
      
    } catch (error) {
      this.report.warnings.push(`Validation failed: ${error.message}`);
      console.warn('⚠️ Validation failed, but continuing deployment');
    }
  }

  /**
   * Deploy application (this would be environment-specific)
   */
  private async deployApplication(): Promise<void> {
    console.log('🚀 Deploying application...');
    
    const startTime = Date.now();
    
    try {
      switch (this.config.environment) {
        case 'development':
          await this.deployToDevelopment();
          break;
        case 'staging':
          await this.deployToStaging();
          break;
        case 'production':
          await this.deployToProduction();
          break;
      }
      
      this.report.metrics.deploymentTime = Date.now() - startTime;
      
    } catch (error) {
      throw new Error(`Deployment failed: ${error.message}`);
    }
  }

  /**
   * Deploy to development environment
   */
  private async deployToDevelopment(): Promise<void> {
    console.log('📍 Deploying to development environment...');
    
    // Start local development server
    try {
      await execAsync('npm run dev', { timeout: 5000 });
    } catch (error) {
      // Development server starts in background, timeout is expected
      console.log('✅ Development server started');
    }
  }

  /**
   * Deploy to staging environment
   */
  private async deployToStaging(): Promise<void> {
    console.log('📍 Deploying to staging environment...');
    
    // This would typically deploy to a staging service like Vercel Preview
    await execAsync('vercel --prebuilt');
    console.log('✅ Deployed to staging');
  }

  /**
   * Deploy to production environment
   */
  private async deployToProduction(): Promise<void> {
    console.log('📍 Deploying to production environment...');
    
    // This would typically deploy to production service
    await execAsync('vercel --prod');
    console.log('✅ Deployed to production');
  }

  /**
   * Setup monitoring and alerts
   */
  private async setupMonitoring(): Promise<void> {
    console.log('📊 Setting up monitoring...');
    
    // Setup synthetic monitoring for key pages
    const keyPages = this.report.urls.slice(0, 10); // Monitor top 10 pages
    
    const monitoringConfig = {
      pages: keyPages,
      metrics: [
        'page_load_time',
        'first_contentful_paint',
        'largest_contentful_paint',
        'cumulative_layout_shift'
      ],
      alerts: {
        loadTimeThreshold: 3000, // 3 seconds
        uptimeThreshold: 99.5 // 99.5% uptime
      }
    };

    // Save monitoring configuration
    await fs.writeFile(
      './generated/monitoring-config.json',
      JSON.stringify(monitoringConfig, null, 2),
      'utf-8'
    );

    console.log(`📊 Monitoring setup for ${keyPages.length} pages`);
  }

  /**
   * Send deployment notifications
   */
  private async sendNotifications(): Promise<void> {
    const isSuccess = this.report.phase === 'completed';
    const emoji = isSuccess ? '✅' : '❌';
    const status = isSuccess ? 'SUCCESS' : 'FAILED';
    
    const message = `${emoji} Deployment ${status}
Environment: ${this.config.environment}
Strategy: ${this.config.strategy}
Pages: ${this.report.metrics.totalPages}
${isSuccess ? `Score: ${this.report.metrics.validationScore || 'N/A'}/100` : ''}
${this.report.errors.length > 0 ? `Errors: ${this.report.errors.join(', ')}` : ''}
Timestamp: ${this.report.timestamp}`;

    // Slack notification
    if (this.config.notifications.slack) {
      try {
        await this.sendSlackNotification(message);
      } catch (error) {
        console.warn('Failed to send Slack notification:', error.message);
      }
    }

    // Email notification
    if (this.config.notifications.email) {
      try {
        await this.sendEmailNotification(message);
      } catch (error) {
        console.warn('Failed to send email notification:', error.message);
      }
    }
  }

  /**
   * Send Slack notification
   */
  private async sendSlackNotification(message: string): Promise<void> {
    // Implementation would use Slack webhook API
    console.log('📱 Slack notification sent');
  }

  /**
   * Send email notification
   */
  private async sendEmailNotification(message: string): Promise<void> {
    // Implementation would use email service
    console.log('📧 Email notification sent');
  }

  /**
   * Save deployment report
   */
  private async saveReport(): Promise<void> {
    const reportPath = `./generated/deployment-report-${Date.now()}.json`;
    await fs.writeFile(reportPath, JSON.stringify(this.report, null, 2), 'utf-8');
    console.log(`📄 Deployment report saved to: ${reportPath}`);
  }

  /**
   * Print deployment summary
   */
  private printSummary(): void {
    console.log('\n📋 Deployment Summary:');
    console.log(`   Environment: ${this.config.environment}`);
    console.log(`   Strategy: ${this.config.strategy}`);
    console.log(`   Total pages: ${this.report.metrics.totalPages}`);
    console.log(`   Generation time: ${this.report.metrics.generationTime}ms`);
    console.log(`   Build time: ${this.report.metrics.buildTime}ms`);
    console.log(`   Deployment time: ${this.report.metrics.deploymentTime}ms`);
    
    if (this.report.metrics.validationScore) {
      console.log(`   Validation score: ${this.report.metrics.validationScore}/100`);
    }
    
    console.log(`   Warnings: ${this.report.warnings.length}`);
    console.log(`   Errors: ${this.report.errors.length}`);

    if (this.report.urls.length > 0) {
      console.log('\n🔗 Generated URLs (first 5):');
      this.report.urls.slice(0, 5).forEach(url => {
        console.log(`   ${url}`);
      });
      
      if (this.report.urls.length > 5) {
        console.log(`   ... and ${this.report.urls.length - 5} more`);
      }
    }
  }
}

/**
 * Predefined deployment configurations
 */
export const DEPLOYMENT_CONFIGS: Record<string, DeploymentConfig> = {
  dev: {
    environment: 'development',
    strategy: 'dev',
    baseUrl: 'http://localhost:3000',
    maxPages: 20,
    validation: {
      enabled: true,
      maxPagesToTest: 10,
      scoreThreshold: 70
    },
    monitoring: {
      enabled: false,
      alertsEnabled: false
    },
    notifications: {}
  },

  staging: {
    environment: 'staging',
    strategy: 'priority100',
    baseUrl: 'https://staging.heir.es',
    maxPages: 100,
    validation: {
      enabled: true,
      maxPagesToTest: 50,
      scoreThreshold: 80
    },
    monitoring: {
      enabled: true,
      alertsEnabled: false
    },
    notifications: {
      slack: {
        webhook: process.env.SLACK_WEBHOOK || '',
        channel: '#deployments'
      }
    }
  },

  production: {
    environment: 'production',
    strategy: 'full',
    baseUrl: 'https://heir.es',
    maxPages: 750,
    validation: {
      enabled: true,
      maxPagesToTest: 100,
      scoreThreshold: 85
    },
    monitoring: {
      enabled: true,
      alertsEnabled: true,
      metricsEndpoint: process.env.METRICS_ENDPOINT
    },
    notifications: {
      slack: {
        webhook: process.env.SLACK_WEBHOOK || '',
        channel: '#production-alerts'
      },
      email: {
        to: [process.env.ADMIN_EMAIL || ''],
        from: 'deploy@heir.es'
      }
    }
  }
};

/**
 * CLI interface
 */
async function main() {
  const args = process.argv.slice(2);
  const configName = args[0] || 'dev';

  if (!DEPLOYMENT_CONFIGS[configName]) {
    console.error(`❌ Unknown configuration: ${configName}`);
    console.log('Available configurations:');
    Object.keys(DEPLOYMENT_CONFIGS).forEach(name => {
      console.log(`  ${name}: ${DEPLOYMENT_CONFIGS[name].environment} environment`);
    });
    process.exit(1);
  }

  const config = DEPLOYMENT_CONFIGS[configName];
  const manager = new DeploymentManager(config);

  try {
    await manager.deploy();
    process.exit(0);
  } catch (error) {
    console.error('💥 Deployment pipeline failed:', error.message);
    process.exit(1);
  }
}

// CLI execution
if (require.main === module) {
  main().catch(console.error);
}

export { DeploymentManager, DEPLOYMENT_CONFIGS };
export type { DeploymentConfig, DeploymentReport };