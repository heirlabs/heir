#!/usr/bin/env node

import fs from 'fs';
import path from 'path';

const MILESTONE_DASHBOARD_PATH = path.join(process.cwd(), 'MILESTONE_DASHBOARD.json');

function updateMilestoneProgress(milestone, jiraTicket, progress) {
    try {
        // Load existing dashboard data
        let dashboard = {};
        if (fs.existsSync(MILESTONE_DASHBOARD_PATH)) {
            dashboard = JSON.parse(fs.readFileSync(MILESTONE_DASHBOARD_PATH, 'utf8'));
        }

        // Initialize milestone if not exists
        if (!dashboard[milestone]) {
            dashboard[milestone] = {
                completedTasks: [],
                totalTasks: getMilestoneTotalTasks(milestone),
                lastUpdated: new Date().toISOString(),
                progress: 0
            };
        }

        // Add completed task if not already present
        if (jiraTicket && !dashboard[milestone].completedTasks.includes(jiraTicket)) {
            dashboard[milestone].completedTasks.push(jiraTicket);
        }

        // Calculate progress
        const completedCount = dashboard[milestone].completedTasks.length;
        const totalCount = dashboard[milestone].totalTasks;
        const calculatedProgress = Math.round((completedCount / totalCount) * 100);

        dashboard[milestone].progress = calculatedProgress;
        dashboard[milestone].lastUpdated = new Date().toISOString();

        // Save dashboard
        fs.writeFileSync(MILESTONE_DASHBOARD_PATH, JSON.stringify(dashboard, null, 2));

        console.log(`✅ Updated ${milestone}: ${calculatedProgress}% complete (${completedCount}/${totalCount} tasks)`);

        // Check if milestone is complete
        if (calculatedProgress >= 100) {
            console.log(`🎉 Milestone ${milestone} COMPLETED!`);
            triggerMilestoneCompletion(milestone);
        }

        return { success: true, progress: calculatedProgress };
    } catch (error) {
        console.error('Error updating milestone progress:', error);
        return { success: false, error: error.message };
    }
}

function getMilestoneTotalTasks(milestone) {
    const milestoneTasks = {
        'MILESTONE-1.0': 25,  // Total tasks for MVP
        'MILESTONE-1.1': 15,  // Total tasks for Professional Features  
        'MILESTONE-2.0': 20   // Total tasks for Ecosystem Integration
    };
    return milestoneTasks[milestone] || 10;
}

function triggerMilestoneCompletion(milestone) {
    // Create release tag
    const version = milestone.replace('MILESTONE-', 'v');
    
    try {
        const { execSync } = require('child_process');
        execSync(`git tag -a ${version} -m "Release ${version} - Milestone ${milestone} completed"`, { stdio: 'inherit' });
        console.log(`🏷️ Created release tag: ${version}`);
        
        // Optionally push tag to remote
        try {
            execSync(`git push origin ${version}`, { stdio: 'inherit' });
            console.log(`📤 Pushed tag ${version} to remote`);
        } catch (pushError) {
            console.warn(`Warning: Could not push tag to remote: ${pushError.message}`);
        }
    } catch (error) {
        console.error('Error creating release tag:', error.message);
    }
}

// Run if called directly
if (process.argv[2]) {
    const milestone = process.argv[2];
    const jiraTicket = process.argv[3];
    const progress = process.argv[4];
    
    updateMilestoneProgress(milestone, jiraTicket, progress);
}

export { updateMilestoneProgress };