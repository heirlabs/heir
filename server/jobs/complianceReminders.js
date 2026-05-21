/**
 * Compliance Reminders Job
 * 
 * Scheduled job to send compliance reminders for business filings.
 * Runs daily to check for upcoming deadlines and send appropriate notifications.
 */

import cron from 'node-cron';
import { createLogger } from '../utils/logger.js';
import notificationService from '../services/notificationService.js';
import Filing from '../models/Filing.js';

const logger = createLogger('ComplianceReminders');

// Compliance calendar - common filing deadlines by entity type and state
const COMPLIANCE_CALENDAR = {
  // LLC Annual Reports
  'llc_annual_report': {
    'CA': { dueDate: '02-01', reminderDays: [30, 14, 7, 1] }, // February 1st
    'TX': { dueDate: '05-15', reminderDays: [30, 14, 7, 1] }, // May 15th
    'FL': { dueDate: '05-01', reminderDays: [30, 14, 7, 1] }, // May 1st
    'NY': { dueDate: '04-01', reminderDays: [30, 14, 7, 1] }, // April 1st
    'DE': { dueDate: '06-01', reminderDays: [30, 14, 7, 1] }, // June 1st
    'NV': { dueDate: 'anniversary', reminderDays: [45, 30, 14, 7, 1] }, // Anniversary of formation
  },
  
  // Corporation Annual Reports  
  'corp_annual_report': {
    'CA': { dueDate: '03-15', reminderDays: [45, 30, 14, 7, 1] }, // March 15th
    'TX': { dueDate: '05-15', reminderDays: [30, 14, 7, 1] }, // May 15th
    'FL': { dueDate: '05-01', reminderDays: [30, 14, 7, 1] }, // May 1st
    'NY': { dueDate: 'anniversary', reminderDays: [45, 30, 14, 7, 1] }, // Anniversary
    'DE': { dueDate: '03-01', reminderDays: [45, 30, 14, 7, 1] }, // March 1st
  },
  
  // Franchise Tax
  'franchise_tax': {
    'CA': { dueDate: '04-15', reminderDays: [45, 30, 14, 7, 1] }, // April 15th
    'TX': { dueDate: '05-15', reminderDays: [45, 30, 14, 7, 1] }, // May 15th
    'DE': { dueDate: '06-01', reminderDays: [45, 30, 14, 7, 1] }, // June 1st
  },
  
  // Business Licenses (varies by business type)
  'business_license_renewal': {
    'default': { dueDate: 'anniversary', reminderDays: [60, 45, 30, 14, 7, 1] }
  }
};

class ComplianceReminderJob {
  
  constructor() {
    this.isRunning = false;
    this.lastRun = null;
  }

  /**
   * Start the scheduled job
   */
  start() {
    // Run daily at 9 AM
    cron.schedule('0 9 * * *', async () => {
      await this.runDailyReminders();
    }, {
      timezone: 'America/New_York'
    });

    // Run weekly compliance audit on Mondays at 8 AM
    cron.schedule('0 8 * * 1', async () => {
      await this.runWeeklyAudit();
    }, {
      timezone: 'America/New_York'
    });

    logger.info('Compliance reminder jobs scheduled');
  }

  /**
   * Run daily compliance reminders
   */
  async runDailyReminders() {
    if (this.isRunning) {
      logger.warn('Compliance reminder job already running, skipping');
      return;
    }

    this.isRunning = true;
    logger.info('Starting daily compliance reminder check');

    try {
      const reminders = await this.generateReminders();
      
      if (reminders.length === 0) {
        logger.info('No compliance reminders to send today');
        return;
      }

      const results = await notificationService.sendBulkComplianceReminders(reminders);
      logger.info('Daily compliance reminders completed', results);

    } catch (error) {
      logger.error('Error in daily compliance reminder job', { error: error.message });
    } finally {
      this.isRunning = false;
      this.lastRun = new Date();
    }
  }

  /**
   * Run weekly compliance audit
   */
  async runWeeklyAudit() {
    logger.info('Starting weekly compliance audit');

    try {
      // Get all active entities that should have ongoing compliance requirements
      const activeFilings = await Filing.find({
        status: 'approved',
        category: { $in: ['business_formation', 'business_registration'] },
        'data.entityName': { $exists: true }
      }).select('data.entityName jurisdiction createdAt contactInfo category filingType');

      const auditResults = {
        entitiesAudited: activeFilings.length,
        upcomingDeadlines: 0,
        missedDeadlines: 0,
        remindersGenerated: 0
      };

      for (const filing of activeFilings) {
        const deadlines = this.getUpcomingDeadlines(filing);
        auditResults.upcomingDeadlines += deadlines.upcoming.length;
        auditResults.missedDeadlines += deadlines.missed.length;
      }

      logger.info('Weekly compliance audit completed', auditResults);

    } catch (error) {
      logger.error('Error in weekly compliance audit', { error: error.message });
    }
  }

  /**
   * Generate reminders for today
   */
  async generateReminders() {
    const today = new Date();
    const reminders = [];

    try {
      // Get approved business formation filings
      const businessFilings = await Filing.find({
        status: 'approved',
        category: { $in: ['business_formation', 'business_registration'] },
        'data.entityName': { $exists: true }
      }).select('data.entityName jurisdiction createdAt contactInfo category filingType');

      for (const filing of businessFilings) {
        const entityReminders = await this.generateEntityReminders(filing, today);
        reminders.push(...entityReminders);
      }

      // Remove duplicates (same entity, same reminder type, same date)
      const uniqueReminders = this.deduplicateReminders(reminders);
      
      logger.info('Generated compliance reminders', { 
        total: uniqueReminders.length,
        entities: businessFilings.length 
      });

      return uniqueReminders;

    } catch (error) {
      logger.error('Error generating reminders', { error: error.message });
      return [];
    }
  }

  /**
   * Generate reminders for a specific entity
   */
  async generateEntityReminders(filing, checkDate) {
    const reminders = [];
    const entityName = filing.data?.entityName || filing.data?.companyName;
    const email = filing.contactInfo?.email;
    
    if (!entityName || !email) {
      return reminders;
    }

    const jurisdiction = `${filing.jurisdiction.state}, ${filing.jurisdiction.country.toUpperCase()}`;
    const entityType = this.getEntityType(filing.filingType);
    const formationDate = new Date(filing.createdAt);

    // Check each compliance requirement type
    const complianceTypes = this.getComplianceTypes(entityType, filing.jurisdiction.state);
    
    for (const complianceType of complianceTypes) {
      const dueDate = this.calculateDueDate(complianceType, formationDate, filing.jurisdiction.state);
      const daysUntilDue = this.daysBetween(checkDate, dueDate);
      
      const schedule = this.getReminderSchedule(complianceType.type, filing.jurisdiction.state);
      
      if (schedule.reminderDays.includes(daysUntilDue)) {
        const urgencyLevel = this.getUrgencyLevel(daysUntilDue);
        
        reminders.push({
          email,
          reminder: {
            type: complianceType.type,
            title: complianceType.title,
            dueDate: dueDate.toISOString(),
            daysUntilDue,
            entityName,
            jurisdiction,
            description: complianceType.description,
            actionRequired: complianceType.actionRequired,
            urgencyLevel,
            category: this.getCategoryForComplianceType(complianceType.type)
          }
        });
      }
    }

    return reminders;
  }

  /**
   * Get entity type from filing type
   */
  getEntityType(filingType) {
    if (filingType.includes('llc')) return 'llc';
    if (filingType.includes('corp') || filingType.includes('corporation')) return 'corporation';
    if (filingType.includes('partnership')) return 'partnership';
    return 'other';
  }

  /**
   * Get compliance types for entity and state
   */
  getComplianceTypes(entityType, state) {
    const types = [];

    if (entityType === 'llc') {
      types.push({
        type: 'llc_annual_report',
        title: 'LLC Annual Report',
        description: 'Annual statement of information filing required to maintain good standing.',
        actionRequired: 'File your LLC annual report with current member and registered agent information.'
      });
    }

    if (entityType === 'corporation') {
      types.push({
        type: 'corp_annual_report',
        title: 'Corporate Annual Report',
        description: 'Annual corporate filing required to maintain good standing.',
        actionRequired: 'File your corporate annual report with current officer and director information.'
      });
    }

    // Franchise tax applies to most states for LLCs and Corps
    if (['CA', 'TX', 'DE', 'NV', 'FL'].includes(state) && ['llc', 'corporation'].includes(entityType)) {
      types.push({
        type: 'franchise_tax',
        title: 'Franchise Tax Payment',
        description: 'Annual franchise tax payment required to maintain good standing.',
        actionRequired: 'Pay your annual franchise tax to avoid penalties and maintain entity status.'
      });
    }

    return types;
  }

  /**
   * Calculate due date for compliance requirement
   */
  calculateDueDate(complianceType, formationDate, state) {
    const schedule = COMPLIANCE_CALENDAR[complianceType.type];
    const stateSchedule = schedule?.[state] || schedule?.['default'];
    
    if (!stateSchedule) {
      // Default to anniversary date
      const nextYear = new Date(formationDate);
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      return nextYear;
    }

    if (stateSchedule.dueDate === 'anniversary') {
      const nextAnniversary = new Date(formationDate);
      nextAnniversary.setFullYear(new Date().getFullYear());
      
      // If anniversary has passed this year, use next year
      if (nextAnniversary < new Date()) {
        nextAnniversary.setFullYear(nextAnniversary.getFullYear() + 1);
      }
      
      return nextAnniversary;
    }

    // Parse fixed date (MM-DD format)
    const [month, day] = stateSchedule.dueDate.split('-').map(Number);
    const currentYear = new Date().getFullYear();
    const dueDate = new Date(currentYear, month - 1, day);
    
    // If due date has passed this year, use next year
    if (dueDate < new Date()) {
      dueDate.setFullYear(currentYear + 1);
    }
    
    return dueDate;
  }

  /**
   * Get reminder schedule for compliance type and state
   */
  getReminderSchedule(complianceType, state) {
    const schedule = COMPLIANCE_CALENDAR[complianceType];
    return schedule?.[state] || schedule?.['default'] || { reminderDays: [30, 14, 7, 1] };
  }

  /**
   * Get urgency level based on days until due
   */
  getUrgencyLevel(daysUntilDue) {
    if (daysUntilDue <= 7) return 'high';
    if (daysUntilDue <= 30) return 'medium';
    return 'low';
  }

  /**
   * Calculate days between two dates
   */
  daysBetween(date1, date2) {
    const diffTime = date2.getTime() - date1.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  /**
   * Remove duplicate reminders
   */
  deduplicateReminders(reminders) {
    const seen = new Set();
    return reminders.filter(item => {
      const key = `${item.email}:${item.reminder.type}:${item.reminder.dueDate}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  /**
   * Get upcoming deadlines for an entity
   */
  getUpcomingDeadlines(filing) {
    const upcoming = [];
    const missed = [];
    const today = new Date();
    const entityType = this.getEntityType(filing.filingType);
    const complianceTypes = this.getComplianceTypes(entityType, filing.jurisdiction.state);
    
    for (const complianceType of complianceTypes) {
      const dueDate = this.calculateDueDate(complianceType, new Date(filing.createdAt), filing.jurisdiction.state);
      const daysUntilDue = this.daysBetween(today, dueDate);
      
      if (daysUntilDue < 0) {
        missed.push({ ...complianceType, dueDate, daysOverdue: Math.abs(daysUntilDue) });
      } else if (daysUntilDue <= 90) {
        upcoming.push({ ...complianceType, dueDate, daysUntilDue });
      }
    }

    return { upcoming, missed };
  }

  /**
   * Get category for compliance type (for filing URL)
   */
  getCategoryForComplianceType(complianceType) {
    const categoryMap = {
      'llc_annual_report': 'compliance',
      'corp_annual_report': 'compliance', 
      'franchise_tax': 'tax',
      'business_license_renewal': 'license'
    };
    return categoryMap[complianceType] || 'compliance';
  }

  /**
   * Get job status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      lastRun: this.lastRun,
      nextRun: this.getNextRun()
    };
  }

  /**
   * Get next scheduled run time
   */
  getNextRun() {
    const now = new Date();
    const tomorrow9AM = new Date(now);
    tomorrow9AM.setDate(tomorrow9AM.getDate() + 1);
    tomorrow9AM.setHours(9, 0, 0, 0);
    return tomorrow9AM;
  }
}

// Create singleton instance
const complianceReminderJob = new ComplianceReminderJob();

export default complianceReminderJob;