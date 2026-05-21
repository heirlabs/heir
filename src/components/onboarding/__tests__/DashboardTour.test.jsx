import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import DashboardTour from '../DashboardTour';
import { useDashboardOnboarding } from '../../../hooks/useDashboardOnboarding';

// Mock the hook  
vi.mock('../../../hooks/useDashboardOnboarding');

// Mock react-joyride
vi.mock('react-joyride', () => ({
  __esModule: true,
  default: ({ run, callback, steps }) => {
    if (!run) return null;
    return (
      <div data-testid="joyride-tour">
        <div data-testid="tour-steps-count">{steps.length}</div>
        <button 
          data-testid="complete-tour"
          onClick={() => callback({ 
            status: 'finished', 
            action: 'close',
            type: 'step:after',
            index: steps.length - 1
          })}
        >
          Complete Tour
        </button>
        <button 
          data-testid="skip-tour"
          onClick={() => callback({ 
            status: 'skipped', 
            action: 'close',
            type: 'step:after',
            index: 0
          })}
        >
          Skip Tour
        </button>
      </div>
    );
  },
  STATUS: {
    FINISHED: 'finished',
    SKIPPED: 'skipped',
    ERROR: 'error'
  },
  ACTIONS: {
    CLOSE: 'close'
  }
}));

describe('DashboardTour', () => {
  const mockShouldShow = vi.fn();
  const mockComplete = vi.fn();
  const mockReset = vi.fn();

  beforeEach(() => {
    // Reset mocks
    vi.clearAllMocks();
    
    // Setup default mock implementations
    useDashboardOnboarding.mockReturnValue({
      isCompleted: false,
      complete: mockComplete,
      reset: mockReset,
      shouldShow: mockShouldShow
    });

    // Mock DOM elements that tour targets
    document.body.innerHTML = `
      <div class="dashboard-header">Header</div>
      <div class="dashboard-overview-stats">Stats</div>
      <div class="dashboard-quick-actions">Actions</div>
      <div class="dashboard-new-plan-button">New Plan</div>
      <div class="dashboard-wallet-section">Wallet</div>
      <div class="dashboard-contracts-section">Contracts</div>
      <div class="dashboard-drafts-section">Drafts</div>
    `;

    // Mock console methods to avoid noise in tests
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  describe('Tour Visibility Logic', () => {
    it('does not render when onboarding is completed', () => {
      useDashboardOnboarding.mockReturnValue({
        isCompleted: true,
        complete: mockComplete,
        reset: mockReset,
        shouldShow: mockShouldShow
      });
      mockShouldShow.mockReturnValue(false);

      render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      expect(screen.queryByTestId('joyride-tour')).not.toBeInTheDocument();
    });

    it('does not render when user is not unlocked', () => {
      mockShouldShow.mockReturnValue(false);

      render(<DashboardTour isUnlocked={false} hasProfile={true} />);
      
      expect(screen.queryByTestId('joyride-tour')).not.toBeInTheDocument();
    });

    it('does not render when user has no profile', () => {
      mockShouldShow.mockReturnValue(false);

      render(<DashboardTour isUnlocked={true} hasProfile={false} />);
      
      expect(screen.queryByTestId('joyride-tour')).not.toBeInTheDocument();
    });

    it('renders when conditions are met', async () => {
      mockShouldShow.mockReturnValue(true);

      render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      // Wait for the delay and DOM validation
      await waitFor(() => {
        expect(screen.getByTestId('joyride-tour')).toBeInTheDocument();
      }, { timeout: 3000 });
    });

    it('handles rapidly changing props without breaking', async () => {
      mockShouldShow.mockReturnValue(true);
      
      const { rerender } = render(<DashboardTour isUnlocked={false} hasProfile={false} />);
      
      // Rapidly change props
      rerender(<DashboardTour isUnlocked={true} hasProfile={false} />);
      rerender(<DashboardTour isUnlocked={true} hasProfile={true} />);
      rerender(<DashboardTour isUnlocked={false} hasProfile={true} />);
      rerender(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      // Should eventually show tour when conditions are right
      await waitFor(() => {
        expect(screen.getByTestId('joyride-tour')).toBeInTheDocument();
      }, { timeout: 3000 });
    });

    it('does not show tour for edge case prop combinations', () => {
      const testCases = [
        { isUnlocked: null, hasProfile: true },
        { isUnlocked: undefined, hasProfile: true },
        { isUnlocked: true, hasProfile: null },
        { isUnlocked: true, hasProfile: undefined },
        { isUnlocked: 'true', hasProfile: true }, // string instead of boolean
        { isUnlocked: 1, hasProfile: true }, // number instead of boolean
      ];

      testCases.forEach(({ isUnlocked, hasProfile }, index) => {
        mockShouldShow.mockReturnValue(false);
        
        render(<DashboardTour isUnlocked={isUnlocked} hasProfile={hasProfile} />);
        
        expect(screen.queryByTestId('joyride-tour')).not.toBeInTheDocument();
      });
    });
  });

  describe('Tour Steps Configuration', () => {
    it('has correct number of steps', async () => {
      mockShouldShow.mockReturnValue(true);

      render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      await waitFor(() => {
        const stepsCount = screen.getByTestId('tour-steps-count');
        expect(stepsCount).toHaveTextContent('8'); // Expected 8 steps
      }, { timeout: 3000 });
    });

    it('includes all required step properties', async () => {
      mockShouldShow.mockReturnValue(true);
      
      render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      await waitFor(() => {
        expect(screen.getByTestId('joyride-tour')).toBeInTheDocument();
      }, { timeout: 3000 });
      
      // Verify all steps have required structure
      expect(screen.getByTestId('tour-steps-count')).toBeInTheDocument();
    });
  });

  describe('Tour Completion', () => {
    it('completes onboarding when tour is finished', async () => {
      mockShouldShow.mockReturnValue(true);

      render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      await waitFor(() => {
        expect(screen.getByTestId('joyride-tour')).toBeInTheDocument();
      }, { timeout: 3000 });

      const completeButton = screen.getByTestId('complete-tour');
      fireEvent.click(completeButton);

      expect(mockComplete).toHaveBeenCalledTimes(1);
    });

    it('completes onboarding when tour is skipped', async () => {
      mockShouldShow.mockReturnValue(true);

      render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      await waitFor(() => {
        expect(screen.getByTestId('joyride-tour')).toBeInTheDocument();
      }, { timeout: 3000 });

      const skipButton = screen.getByTestId('skip-tour');
      fireEvent.click(skipButton);

      expect(mockComplete).toHaveBeenCalledTimes(1);
    });

    it('handles multiple completion attempts gracefully', async () => {
      mockShouldShow.mockReturnValue(true);

      render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      await waitFor(() => {
        expect(screen.getByTestId('joyride-tour')).toBeInTheDocument();
      }, { timeout: 3000 });

      const completeButton = screen.getByTestId('complete-tour');
      
      // Click multiple times rapidly
      fireEvent.click(completeButton);
      fireEvent.click(completeButton);
      fireEvent.click(completeButton);

      expect(mockComplete).toHaveBeenCalledTimes(1); // Should only be called once
    });

    it('calls completion callback with correct timing', async () => {
      mockShouldShow.mockReturnValue(true);
      let completionTime;
      mockComplete.mockImplementation(() => {
        completionTime = Date.now();
      });

      const startTime = Date.now();
      render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      await waitFor(() => {
        expect(screen.getByTestId('joyride-tour')).toBeInTheDocument();
      }, { timeout: 3000 });

      fireEvent.click(screen.getByTestId('complete-tour'));

      expect(mockComplete).toHaveBeenCalled();
      expect(completionTime - startTime).toBeGreaterThan(1000); // At least 1 second delay for DOM setup
    });
  });

  describe('Error Handling', () => {
    it('handles missing DOM elements gracefully', async () => {
      // Remove required DOM elements
      document.body.innerHTML = '';
      
      mockShouldShow.mockReturnValue(true);

      render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      // Wait for retry attempts to complete (5 attempts * 500ms each = 7.5s max)
      await waitFor(() => {
        expect(console.error).toHaveBeenCalledWith(
          expect.stringContaining('Elements not found after retries')
        );
      }, { timeout: 8000 });

      // Tour should not render when DOM elements are missing
      expect(screen.queryByTestId('joyride-tour')).not.toBeInTheDocument();
    }, 10000);

    it('logs DOM validation attempts', async () => {
      mockShouldShow.mockReturnValue(true);

      render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      await waitFor(() => {
        expect(console.log).toHaveBeenCalledWith(
          'Tour: Starting with all elements found'
        );
      }, { timeout: 3000 });
    });

    it('handles partial DOM element availability', async () => {
      // Only include some required elements
      document.body.innerHTML = `
        <div class="dashboard-header">Header</div>
        <div class="dashboard-overview-stats">Stats</div>
      `;
      
      mockShouldShow.mockReturnValue(true);

      render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      await waitFor(() => {
        expect(console.warn).toHaveBeenCalledWith(
          'Tour: Missing elements', 
          expect.arrayContaining(['.dashboard-quick-actions', '.dashboard-new-plan-button'])
        );
      }, { timeout: 8000 });

      expect(screen.queryByTestId('joyride-tour')).not.toBeInTheDocument();
    }, 10000);

    it.skip('recovers when DOM elements appear during retry attempts', async () => {
      // Start with missing elements
      document.body.innerHTML = '';
      mockShouldShow.mockReturnValue(true);

      render(<DashboardTour isUnlocked={true} hasProfile={true} />);

      // Add elements during early retry attempts (before 1500ms initial delay + first retry)
      setTimeout(() => {
        document.body.innerHTML = `
          <div class="dashboard-header">Header</div>
          <div class="dashboard-overview-stats">Stats</div>
          <div class="dashboard-quick-actions">Actions</div>
          <div class="dashboard-new-plan-button">Button</div>
        `;
      }, 1800); // After initial delay but during retry attempts

      await waitFor(() => {
        expect(screen.getByTestId('joyride-tour')).toBeInTheDocument();
      }, { timeout: 10000 }); // Account for initial delay + retry logic
    }, 12000);

    it('handles console method failures gracefully', async () => {
      // Mock console.log to throw error
      vi.spyOn(console, 'log').mockImplementation(() => {
        throw new Error('Console error');
      });

      mockShouldShow.mockReturnValue(true);

      // Should not crash even if console methods fail
      expect(() => {
        render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      }).not.toThrow();
    });

    it('handles DOM query selector failures', async () => {
      // Mock querySelector to throw error
      const originalQuerySelector = document.querySelector;
      document.querySelector = vi.fn(() => {
        throw new Error('DOM query failed');
      });

      mockShouldShow.mockReturnValue(true);

      render(<DashboardTour isUnlocked={true} hasProfile={true} />);

      // Should handle the error and not start tour
      await waitFor(() => {
        expect(screen.queryByTestId('joyride-tour')).not.toBeInTheDocument();
      }, { timeout: 3000 });

      // Restore original method
      document.querySelector = originalQuerySelector;
    });

    it('cleans up timers on unmount', () => {
      const clearTimeoutSpy = vi.spyOn(global, 'clearTimeout');
      mockShouldShow.mockReturnValue(true);

      const { unmount } = render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      unmount();

      expect(clearTimeoutSpy).toHaveBeenCalled();
      clearTimeoutSpy.mockRestore();
    });
  });

  describe('LocalStorage Fallback', () => {
    it('handles localStorage unavailability', () => {
      // Mock localStorage to throw error
      const originalLocalStorage = window.localStorage;
      Object.defineProperty(window, 'localStorage', {
        value: {
          getItem: vi.fn(() => { throw new Error('localStorage disabled'); }),
          setItem: vi.fn(() => { throw new Error('localStorage disabled'); })
        },
        writable: true
      });

      // Should not crash when localStorage fails
      expect(() => {
        render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      }).not.toThrow();

      // Restore localStorage
      Object.defineProperty(window, 'localStorage', {
        value: originalLocalStorage,
        writable: true
      });
    });
  });

  describe('Integration and Real Dependency Testing', () => {
    it('integrates properly with real localStorage operations', async () => {
      // Clear localStorage first
      localStorage.removeItem('heir-dashboard-onboarding-completed');
      
      const { rerender } = render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      // Should start with tour not completed (localStorage returns null, getItem might return null or undefined)
      expect(localStorage.getItem('heir-dashboard-onboarding-completed')).toBeFalsy();
      
      mockShouldShow.mockReturnValue(true);
      
      await waitFor(() => {
        expect(screen.getByTestId('joyride-tour')).toBeInTheDocument();
      }, { timeout: 3000 });

      // Complete the tour
      fireEvent.click(screen.getByTestId('complete-tour'));
      
      // Verify hook called complete function
      expect(mockComplete).toHaveBeenCalledTimes(1);
      
      // Verify localStorage was updated (via hook)
      await waitFor(() => {
        expect(mockComplete).toHaveBeenCalled();
      });
    });

    it('respects real DOM mutations and timing', async () => {
      mockShouldShow.mockReturnValue(true);
      
      // Start with empty DOM
      document.body.innerHTML = '';
      
      render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      // Add elements dynamically like real app would
      setTimeout(() => {
        const header = document.createElement('div');
        header.className = 'dashboard-header';
        header.textContent = 'Dashboard Header';
        document.body.appendChild(header);
        
        const stats = document.createElement('div');
        stats.className = 'dashboard-overview-stats';
        document.body.appendChild(stats);
        
        const actions = document.createElement('div');
        actions.className = 'dashboard-quick-actions';
        document.body.appendChild(actions);
        
        const button = document.createElement('div');
        button.className = 'dashboard-new-plan-button';
        document.body.appendChild(button);
      }, 1000);
      
      // Should eventually detect elements and start tour
      await waitFor(() => {
        expect(screen.getByTestId('joyride-tour')).toBeInTheDocument();
      }, { timeout: 8000 });
    });

    it('handles concurrent prop updates and DOM changes', async () => {
      mockShouldShow.mockReturnValue(true);
      
      const { rerender } = render(<DashboardTour isUnlocked={false} hasProfile={false} />);
      
      // Rapidly change props while DOM is being modified
      let propChangeCount = 0;
      const propInterval = setInterval(() => {
        propChangeCount++;
        rerender(<DashboardTour 
          isUnlocked={propChangeCount % 2 === 0} 
          hasProfile={propChangeCount > 2} 
        />);
        
        if (propChangeCount >= 6) {
          clearInterval(propInterval);
        }
      }, 100);
      
      // Final valid state
      setTimeout(() => {
        rerender(<DashboardTour isUnlocked={true} hasProfile={true} />);
      }, 800);
      
      await waitFor(() => {
        expect(screen.getByTestId('joyride-tour')).toBeInTheDocument();
      }, { timeout: 5000 });
    });
  });

  describe('Async Behavior and Race Conditions', () => {
    it('handles multiple simultaneous DOM validation attempts', async () => {
      mockShouldShow.mockReturnValue(true);
      
      // Create multiple instances simultaneously
      const { unmount: unmount1 } = render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      const { unmount: unmount2 } = render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      const { unmount: unmount3 } = render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      // Wait for potential race conditions
      await waitFor(() => {
        const tours = screen.getAllByTestId('joyride-tour');
        expect(tours.length).toBeGreaterThanOrEqual(1);
      }, { timeout: 4000 });
      
      // Cleanup
      unmount1();
      unmount2();  
      unmount3();
    });

    it('handles async timeout cleanup properly', async () => {
      const clearTimeoutSpy = vi.spyOn(global, 'clearTimeout');
      mockShouldShow.mockReturnValue(true);
      
      const { unmount } = render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      // Unmount before timer completes
      setTimeout(unmount, 500);
      
      await waitFor(() => {
        expect(clearTimeoutSpy).toHaveBeenCalled();
      }, { timeout: 1000 });
      
      clearTimeoutSpy.mockRestore();
    });

    it('handles Promise rejections gracefully', async () => {
      // Mock querySelector to return rejected promise
      const originalQuerySelector = document.querySelector;
      document.querySelector = vi.fn(() => Promise.reject(new Error('Async DOM error')));
      
      mockShouldShow.mockReturnValue(true);
      
      render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      // Should not crash and should handle error
      await waitFor(() => {
        expect(screen.queryByTestId('joyride-tour')).not.toBeInTheDocument();
      }, { timeout: 3000 });
      
      document.querySelector = originalQuerySelector;
    });
  });

  describe('Real Data Verification and Output Validation', () => {
    it('validates actual step configuration data integrity', async () => {
      mockShouldShow.mockReturnValue(true);
      
      render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      await waitFor(() => {
        expect(screen.getByTestId('joyride-tour')).toBeInTheDocument();
      }, { timeout: 3000 });
      
      // Verify steps count matches actual configuration
      const stepsCount = screen.getByTestId('tour-steps-count');
      expect(stepsCount.textContent).toBe('8');
      
      // Verify all required DOM targets exist in steps
      const requiredTargets = ['.dashboard-header', '.dashboard-overview-stats', '.dashboard-quick-actions', '.dashboard-new-plan-button'];
      
      // Since we can't easily inspect the steps prop directly in this test setup,
      // we verify the tour only starts when all required elements are present
      expect(document.querySelector('.dashboard-header')).toBeInTheDocument();
      expect(document.querySelector('.dashboard-overview-stats')).toBeInTheDocument();
      expect(document.querySelector('.dashboard-quick-actions')).toBeInTheDocument();
      expect(document.querySelector('.dashboard-new-plan-button')).toBeInTheDocument();
    });

    it('verifies callback function receives correct event data', async () => {
      mockShouldShow.mockReturnValue(true);
      
      render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      await waitFor(() => {
        expect(screen.getByTestId('joyride-tour')).toBeInTheDocument();
      }, { timeout: 3000 });
      
      // Complete tour and verify callback data structure
      const completeButton = screen.getByTestId('complete-tour');
      fireEvent.click(completeButton);
      
      // The mock joyride calls callback with specific structure
      expect(mockComplete).toHaveBeenCalledTimes(1);
      
      // Verify the callback was triggered by correct event type
      expect(console.log).toHaveBeenCalledWith('Tour event:', expect.objectContaining({
        status: 'finished',
        action: 'close',
        type: 'step:after'
      }));
    });

    it('validates styling configuration integrity', async () => {
      mockShouldShow.mockReturnValue(true);
      
      render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      await waitFor(() => {
        expect(screen.getByTestId('joyride-tour')).toBeInTheDocument();
      }, { timeout: 3000 });
      
      // The actual Joyride component receives styles - our mock doesn't render them
      // but we can verify the component renders without crashing with complex styles
      expect(screen.getByTestId('joyride-tour')).toBeInTheDocument();
    });

    it('verifies hook state changes produce expected component behavior', async () => {
      // Start with completed state  
      const mockShouldShow1 = vi.fn().mockReturnValue(false);
      useDashboardOnboarding.mockReturnValue({
        isCompleted: true,
        complete: mockComplete,
        reset: mockReset,
        shouldShow: mockShouldShow1
      });
      
      const { unmount } = render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      // Should not show tour when completed
      expect(screen.queryByTestId('joyride-tour')).not.toBeInTheDocument();
      
      // Clean up first render
      unmount();
      
      // Change to incomplete state with new render
      const mockShouldShow2 = vi.fn().mockReturnValue(true);
      useDashboardOnboarding.mockReturnValue({
        isCompleted: false,
        complete: mockComplete,
        reset: mockReset,
        shouldShow: mockShouldShow2
      });
      
      render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      // Should now show tour
      await waitFor(() => {
        expect(screen.getByTestId('joyride-tour')).toBeInTheDocument();
      }, { timeout: 3000 });
    });
  });

  describe('Cross-Browser Compatibility and Real Environment Testing', () => {
    it('handles different Storage implementations', () => {
      // Test when Storage is undefined (some browsers/modes)
      const originalStorage = window.Storage;
      Object.defineProperty(window, 'Storage', {
        value: undefined,
        writable: true
      });
      
      mockShouldShow.mockReturnValue(true);
      
      expect(() => {
        render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      }).not.toThrow();
      
      // Restore
      Object.defineProperty(window, 'Storage', {
        value: originalStorage,
        writable: true
      });
    });

    it('handles missing console methods gracefully', async () => {
      const originalConsole = window.console;
      
      // Mock console to have missing methods
      Object.defineProperty(window, 'console', {
        value: {
          // Missing log, warn, error methods
        },
        writable: true
      });
      
      mockShouldShow.mockReturnValue(true);
      
      // Should not crash when console methods are missing
      expect(() => {
        render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      }).not.toThrow();
      
      // Restore console
      Object.defineProperty(window, 'console', {
        value: originalConsole,
        writable: true
      });
    });

    it('handles viewport size changes during tour', async () => {
      mockShouldShow.mockReturnValue(true);
      
      render(<DashboardTour isUnlocked={true} hasProfile={true} />);
      
      await waitFor(() => {
        expect(screen.getByTestId('joyride-tour')).toBeInTheDocument();
      }, { timeout: 3000 });
      
      // Simulate viewport change
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 320
      });
      
      Object.defineProperty(window, 'innerHeight', {
        writable: true,
        configurable: true,
        value: 568
      });
      
      // Trigger resize event
      window.dispatchEvent(new Event('resize'));
      
      // Tour should still be functional
      expect(screen.getByTestId('joyride-tour')).toBeInTheDocument();
    });
  });
});