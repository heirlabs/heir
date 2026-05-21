import squadPowerupService from '../services/squadPowerupService.js';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('SquadMultiplier');

/**
 * Middleware to apply squad points multipliers
 * This should be applied to any route that awards points
 */
export function applySquadMultiplier(activityType = 'general') {
  return async (req, res, next) => {
    // Store original json method
    const originalJson = res.json.bind(res);
    
    // Override json method to intercept responses
    res.json = async function(data) {
      try {
        // Check if response contains points that were awarded
        if (data && typeof data === 'object') {
          const userId = req.waitlistId || req.user?._id;
          
          // Look for common point fields in response
          const pointFields = [
            'pointsEarned',
            'points',
            'basePoints',
            'totalPoints',
            'rewardPoints'
          ];
          
          let pointsModified = false;
          
          for (const field of pointFields) {
            if (data[field] && typeof data[field] === 'number' && data[field] > 0) {
              // Apply multiplier
              const originalPoints = data[field];
              const boostedPoints = await squadPowerupService.applyPointsMultiplier(
                userId,
                originalPoints,
                activityType
              );
              
              if (boostedPoints > originalPoints) {
                // Add bonus information to response
                data[field] = boostedPoints;
                data.pointsBonus = boostedPoints - originalPoints;
                data.pointsMultiplier = boostedPoints / originalPoints;
                data.squadBoost = true;
                pointsModified = true;
                
                logger.debug('Points multiplier applied', {
                  userId,
                  activityType,
                  originalPoints,
                  boostedPoints,
                  multiplier: data.pointsMultiplier
                });
              }
            }
            
            // Handle nested data structures (like in success responses)
            if (data.data && typeof data.data === 'object') {
              for (const nestedField of pointFields) {
                if (data.data[nestedField] && typeof data.data[nestedField] === 'number' && data.data[nestedField] > 0) {
                  const originalPoints = data.data[nestedField];
                  const boostedPoints = await squadPowerupService.applyPointsMultiplier(
                    userId,
                    originalPoints,
                    activityType
                  );
                  
                  if (boostedPoints > originalPoints) {
                    data.data[nestedField] = boostedPoints;
                    data.data.pointsBonus = boostedPoints - originalPoints;
                    data.data.pointsMultiplier = boostedPoints / originalPoints;
                    data.data.squadBoost = true;
                    pointsModified = true;
                  }
                }
              }
            }
          }
        }
      } catch (error) {
        logger.error('Error applying squad multiplier', { error: error.message });
      }
      
      // Call original json method
      return originalJson(data);
    };
    
    next();
  };
}

/**
 * Middleware to protect streaks with Squad Accelerator insurance
 */
export async function protectSquadStreaks(req, res, next) {
  try {
    const userId = req.waitlistId || req.user?._id;
    
    if (userId && req.path.includes('checkin')) {
      // Store original method
      const originalJson = res.json.bind(res);
      
      // Override to check for streak breaks
      res.json = async function(data) {
        if (data && data.error && data.error.includes('streak')) {
          // Check if squad has streak insurance
          const isProtected = await squadPowerupService.protectStreak(userId);
          
          if (isProtected) {
            // Modify response to show streak was protected
            data = {
              success: true,
              streakProtected: true,
              message: 'Your streak was protected by Squad Accelerator!',
              currentStreak: data.currentStreak || req.entry?.currentStreak || 0
            };
            
            logger.info('Streak protected by insurance', { userId });
          }
        }
        
        return originalJson(data);
      };
    }
    
    next();
  } catch (error) {
    logger.error('Error in streak protection middleware', { error: error.message });
    next();
  }
}

/**
 * Middleware to check for priority event access
 */
export async function checkPriorityEventAccess(req, res, next) {
  try {
    const userId = req.waitlistId || req.user?._id;
    
    if (userId && req.path.includes('event')) {
      const entry = await WaitlistEntry.findById(userId);
      
      if (entry?.squadId) {
        const hasPriority = await squadPowerupService.hasPriorityEventAccess(entry.squadId);
        
        if (hasPriority) {
          req.hasPriorityAccess = true;
          req.eventAccessBonus = 1.5; // 50% more rewards from events
          
          logger.debug('Priority event access granted', { 
            userId, 
            squadId: entry.squadId 
          });
        }
      }
    }
    
    next();
  } catch (error) {
    logger.error('Error checking priority event access', { error: error.message });
    next();
  }
}

export default {
  applySquadMultiplier,
  protectSquadStreaks,
  checkPriorityEventAccess
};