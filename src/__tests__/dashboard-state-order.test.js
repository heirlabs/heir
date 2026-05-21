/**
 * Dashboard State Declaration Order Test
 * 
 * Verifies that useState declarations referenced in useEffect dependency
 * arrays appear BEFORE those useEffect hooks. This prevents TDZ (Temporal 
 * Dead Zone) errors in production builds where variable names are minified.
 * 
 * The original production bug was:
 *   ReferenceError: Cannot access 'Te' before initialization
 * 
 * Caused by setShowProfileModal being used in a useEffect dependency
 * array BEFORE the useState declaration that creates it.
 */

import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Dashboard State Declaration Order', () => {
  const dashboardPath = path.resolve(__dirname, '../pages/Dashboard.jsx');
  const dashboardCode = fs.readFileSync(dashboardPath, 'utf-8');
  const lines = dashboardCode.split('\n');

  it('should declare showProfileModal state before any useEffect that references it', () => {
    const functionStartIndex = lines.findIndex(line => line.includes('function Dashboard()'));
    expect(functionStartIndex).toBeGreaterThan(-1);

    let declarationLine = -1;

    for (let i = functionStartIndex; i < lines.length; i++) {
      const line = lines[i].trim();
      // Find the actual useState declaration (not a comment)
      if (line.includes('setShowProfileModal') && line.includes('useState(')) {
        declarationLine = i;
        break;
      }
    }
    expect(declarationLine).toBeGreaterThan(-1);

    // Find all useEffect hooks and check if any reference setShowProfileModal
    // in their dependency arrays
    for (let i = functionStartIndex; i < lines.length; i++) {
      const line = lines[i].trim();
      // Check for dependency arrays containing setShowProfileModal
      if (line.includes('setShowProfileModal') && 
          (line.includes('], [') || line.startsWith('[')) &&
          !line.includes('useState') &&
          !line.startsWith('//')) {
        // This is a dep array reference - must be after declaration
        expect(declarationLine).toBeLessThan(i);
      }
    }
  });

  it('should declare all state variables referenced in useEffect deps before those effects', () => {
    const functionStartIndex = lines.findIndex(line => line.includes('function Dashboard()'));
    
    // Build map of state setter names to their declaration line
    const stateSetters = new Map();
    for (let i = functionStartIndex; i < lines.length; i++) {
      const line = lines[i].trim();
      const match = line.match(/const\s+\[\w+,\s*(\w+)\]\s*=\s*useState/);
      if (match) {
        stateSetters.set(match[1], i);
      }
    }

    // Find useEffect dependency arrays and verify all state setters
    // referenced there are declared before
    for (let i = functionStartIndex; i < lines.length; i++) {
      const line = lines[i].trim();
      // Match dependency array pattern: ], [dep1, dep2, ...])
      if (line.startsWith('//') || line.startsWith('*')) continue;
      
      // Check if line is a dependency array (ends with ]); and contains setters)
      for (const [setterName, declLine] of stateSetters.entries()) {
        if (line.includes(setterName) && 
            (line.includes('], [') || (line.startsWith('[') && line.includes(']);')))) {
          expect(declLine).toBeLessThan(i);
        }
      }
    }
  });
});

describe('Dashboard Error Handling', () => {
  it('should use correct variable names in error handler contexts', () => {
    const dashboardPath = path.resolve(__dirname, '../pages/Dashboard.jsx');
    const dashboardCode = fs.readFileSync(dashboardPath, 'utf-8');
    
    // Verify that error handlers don't reference undefined 'vaultId'
    // when the function parameter is named 'id'
    const deleteHandler = dashboardCode.match(/handleDeletePlan[\s\S]*?catch/);
    if (deleteHandler) {
      // Should not have bare 'vaultId' (which would be undefined)
      // Should have 'vaultId: id' (explicit property value)
      expect(deleteHandler[0]).not.toMatch(/{\s*action:\s*'deleteVault',\s*vaultId\s*}/);
    }
  });
});

describe('Security - No Dev Bypass in Production', () => {
  it('should not have devmode query parameter bypass in ProtectedRoute', () => {
    const appPath = path.resolve(__dirname, '../App.jsx');
    const appCode = fs.readFileSync(appPath, 'utf-8');
    
    // Verify the dev bypass was removed
    expect(appCode).not.toContain("devmode");
    expect(appCode).not.toContain("isDevBypass");
  });
});
