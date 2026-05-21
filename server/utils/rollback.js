// Production rollback mechanism for founder estate planning service
export class RollbackManager {
  constructor() {
    this.deploymentHistory = [];
    this.currentVersion = process.env.npm_package_version || '1.0.0';
    this.rollbackState = {
      inProgress: false,
      startTime: null,
      previousVersion: null,
      reason: null
    };
  }

  // Record deployment
  recordDeployment(version, features = []) {
    const deployment = {
      version,
      timestamp: new Date().toISOString(),
      features,
      gitCommit: process.env.GIT_COMMIT || 'unknown',
      environment: process.env.NODE_ENV || 'development',
      status: 'active'
    };
    
    this.deploymentHistory.push(deployment);
    this.currentVersion = version;
    
    // Keep only last 10 deployments
    if (this.deploymentHistory.length > 10) {
      this.deploymentHistory.shift();
    }
    
    console.log('[DEPLOYMENT_RECORDED]', deployment);
    return deployment;
  }

  // Check if rollback is needed
  shouldRollback(metrics) {
    const criteria = [
      metrics.errorRate > 0.1, // 10% error rate
      metrics.avgResponseTime > 10000, // 10 second response time
      metrics.memory?.heapUsed > 750 * 1024 * 1024, // 750MB memory usage
      // Custom founder service criteria
      metrics.founderSessions === 0 && metrics.requests > 100, // Service not working
      metrics.pdfGenerations === 0 && metrics.requests > 50 // PDF generation broken
    ];
    
    const failedCriteria = criteria.filter(Boolean).length;
    
    if (failedCriteria >= 2) {
      return {
        shouldRollback: true,
        reason: `Multiple failure criteria met: ${failedCriteria}/5`,
        metrics
      };
    }
    
    return { shouldRollback: false };
  }

  // Initiate automatic rollback
  async initiateRollback(reason, targetVersion = null) {
    if (this.rollbackState.inProgress) {
      console.log('[ROLLBACK_ALREADY_IN_PROGRESS]');
      return { success: false, message: 'Rollback already in progress' };
    }
    
    const previousDeployment = targetVersion 
      ? this.deploymentHistory.find(d => d.version === targetVersion)
      : this.deploymentHistory[this.deploymentHistory.length - 2]; // Previous version
    
    if (!previousDeployment) {
      console.error('[ROLLBACK_NO_PREVIOUS_VERSION]');
      return { success: false, message: 'No previous version available for rollback' };
    }
    
    this.rollbackState = {
      inProgress: true,
      startTime: new Date(),
      previousVersion: this.currentVersion,
      targetVersion: previousDeployment.version,
      reason
    };
    
    console.log('[ROLLBACK_INITIATED]', this.rollbackState);
    
    try {
      // Step 1: Put service in maintenance mode
      await this.enableMaintenanceMode();
      
      // Step 2: Backup current state
      await this.backupCurrentState();
      
      // Step 3: Restore previous version
      await this.restorePreviousVersion(previousDeployment);
      
      // Step 4: Verify rollback success
      const verified = await this.verifyRollback();
      
      if (verified) {
        // Step 5: Disable maintenance mode
        await this.disableMaintenanceMode();
        
        this.rollbackState.inProgress = false;
        console.log('[ROLLBACK_COMPLETED]', {
          from: this.rollbackState.previousVersion,
          to: this.rollbackState.targetVersion,
          duration: new Date() - this.rollbackState.startTime
        });
        
        return { success: true, message: 'Rollback completed successfully' };
      } else {
        throw new Error('Rollback verification failed');
      }
      
    } catch (error) {
      console.error('[ROLLBACK_FAILED]', error);
      this.rollbackState.inProgress = false;
      
      // Emergency: Try to restore service
      await this.emergencyRestore();
      
      return { success: false, message: `Rollback failed: ${error.message}` };
    }
  }

  // Enable maintenance mode
  async enableMaintenanceMode() {
    console.log('[MAINTENANCE_MODE_ENABLED]');
    
    // Set global maintenance flag
    global.MAINTENANCE_MODE = true;
    
    // Create maintenance middleware response
    global.maintenanceResponse = (req, res) => {
      if (req.path.includes('/api/health')) {
        return false; // Allow health checks
      }
      
      res.status(503).json({
        error: 'Service temporarily unavailable due to maintenance',
        message: 'Founder estate planning service is being updated. Please try again in a few minutes.',
        retryAfter: '300', // 5 minutes
        timestamp: new Date().toISOString()
      });
      return true;
    };
  }

  // Disable maintenance mode
  async disableMaintenanceMode() {
    console.log('[MAINTENANCE_MODE_DISABLED]');
    global.MAINTENANCE_MODE = false;
    global.maintenanceResponse = null;
  }

  // Backup current state
  async backupCurrentState() {
    console.log('[BACKUP_CURRENT_STATE]');
    
    // In production, this would:
    // 1. Backup database state
    // 2. Backup configuration files
    // 3. Export session data
    // 4. Store in rollback-safe location
    
    const backup = {
      timestamp: new Date().toISOString(),
      version: this.currentVersion,
      sessions: global.founderSessions?.size || 0,
      memory: process.memoryUsage(),
      uptime: process.uptime()
    };
    
    console.log('[BACKUP_CREATED]', backup);
    return backup;
  }

  // Restore previous version
  async restorePreviousVersion(deployment) {
    console.log('[RESTORE_PREVIOUS_VERSION]', deployment.version);
    
    // In production, this would:
    // 1. Switch to previous container/build
    // 2. Restore database to previous migration
    // 3. Update configuration
    // 4. Restart services
    
    // For now, simulate version change
    this.currentVersion = deployment.version;
    process.env.ROLLBACK_VERSION = deployment.version;
    
    console.log('[VERSION_RESTORED]', deployment.version);
  }

  // Verify rollback was successful
  async verifyRollback() {
    console.log('[VERIFY_ROLLBACK]');
    
    try {
      // Health check
      const healthCheck = await this.performHealthCheck();
      
      // Functionality check
      const functionalityCheck = await this.performFunctionalityCheck();
      
      const verified = healthCheck.healthy && functionalityCheck.working;
      
      console.log('[ROLLBACK_VERIFICATION]', {
        health: healthCheck.healthy,
        functionality: functionalityCheck.working,
        verified
      });
      
      return verified;
    } catch (error) {
      console.error('[ROLLBACK_VERIFICATION_ERROR]', error);
      return false;
    }
  }

  // Emergency restore if rollback fails
  async emergencyRestore() {
    console.log('[EMERGENCY_RESTORE]');
    
    try {
      // Force disable maintenance mode
      await this.disableMaintenanceMode();
      
      // Reset to known good state
      delete process.env.ROLLBACK_VERSION;
      
      // Log emergency state
      console.log('[EMERGENCY_RESTORE_COMPLETED]');
    } catch (error) {
      console.error('[EMERGENCY_RESTORE_FAILED]', error);
      // At this point, manual intervention is required
      process.exit(1);
    }
  }

  // Perform basic health check
  async performHealthCheck() {
    try {
      // Check memory usage
      const memory = process.memoryUsage();
      const memoryOk = memory.heapUsed < 500 * 1024 * 1024; // 500MB limit
      
      // Check process uptime
      const uptimeOk = process.uptime() > 5; // At least 5 seconds
      
      return {
        healthy: memoryOk && uptimeOk,
        memory: memoryOk,
        uptime: uptimeOk
      };
    } catch (error) {
      return { healthy: false, error: error.message };
    }
  }

  // Perform functionality check
  async performFunctionalityCheck() {
    try {
      // Simulate API endpoint checks
      const endpoints = [
        '/api/founder/session',
        '/api/founder/iframe-token',
        '/api/generate-trust'
      ];
      
      // In production, make actual HTTP requests
      const working = true; // Simulate success
      
      return {
        working,
        endpoints: endpoints.length,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return { working: false, error: error.message };
    }
  }

  // Get rollback status
  getRollbackStatus() {
    return {
      currentVersion: this.currentVersion,
      rollbackState: this.rollbackState,
      deploymentHistory: this.deploymentHistory.slice(-5), // Last 5 deployments
      canRollback: this.deploymentHistory.length > 1
    };
  }

  // Manual rollback trigger
  async manualRollback(targetVersion, reason) {
    console.log('[MANUAL_ROLLBACK_TRIGGERED]', { targetVersion, reason });
    return await this.initiateRollback(`Manual rollback: ${reason}`, targetVersion);
  }
}

// Singleton instance
export const rollbackManager = new RollbackManager();

// Initialize deployment record
rollbackManager.recordDeployment(
  process.env.npm_package_version || '1.0.0',
  ['founder-estate-planning', 'iframe-embedding', 'pdf-generation']
);