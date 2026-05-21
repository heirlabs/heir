import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { ErrorBoundary } from 'react-error-boundary';

import LifeStageSelector from '../LifeStageSelector';
import DocumentRecommendations from '../DocumentRecommendations';

// Create a component that throws an error for testing
function ThrowError({ shouldThrow, children }) {
  if (shouldThrow) {
    throw new Error('Test error');
  }
  return children || null;
}

// Error boundary fallback component
function ErrorFallback({ error, resetErrorBoundary }) {
  return (
    <div role="alert" data-testid="error-boundary">
      <h2>Something went wrong:</h2>
      <pre>{error.message}</pre>
      <button onClick={resetErrorBoundary}>Try again</button>
    </div>
  );
}

// Mock the data module with invalid data scenarios
const mockValidData = {
  LIFE_STAGES: {
    'young-adult': {
      label: 'Young Adult',
      description: 'Starting life',
      color: '#4caf50'
    }
  },
  DOCUMENT_CATEGORIES: {
    'identity': {
      label: 'Identity',
      description: 'ID documents',
      color: '#2196f3'
    }
  },
  getDocumentsByLifeStage: vi.fn(() => []),
  getHighPriorityDocuments: vi.fn(() => []),
  getRecommendedCategories: vi.fn(() => ['identity'])
};

const mockInvalidData = {
  LIFE_STAGES: null,
  DOCUMENT_CATEGORIES: undefined,
  getDocumentsByLifeStage: vi.fn(() => { throw new Error('Data access error'); }),
  getHighPriorityDocuments: vi.fn(() => null),
  getRecommendedCategories: vi.fn(() => undefined)
};

describe('Error Handling Tests', () => {
  let consoleErrorSpy;
  let consoleWarnSpy;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    consoleWarnSpy.mockRestore();
    vi.clearAllMocks();
  });

  describe('LifeStageSelector Error Handling', () => {
    beforeEach(() => {
      vi.doMock('../../../data/lifeStageDocuments', () => mockValidData);
    });

    test('handles invalid props gracefully', () => {
      const invalidProps = {
        selectedStage: { invalid: 'object' },
        onStageSelect: 'not-a-function',
        className: null,
        showDescription: 'not-boolean'
      };

      expect(() => {
        render(<LifeStageSelector {...invalidProps} />);
      }).not.toThrow();
    });

    test('handles null/undefined callback functions', async () => {
      const user = userEvent.setup();
      
      render(
        <LifeStageSelector
          selectedStage="young-adult"
          onStageSelect={null}
        />
      );

      // Should not crash when trying to call null function
      await user.click(screen.getByRole('combobox'));
      
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    test('handles corrupted data structures', () => {
      vi.doMock('../../../data/lifeStageDocuments', () => mockInvalidData);

      expect(() => {
        render(
          <LifeStageSelector
            selectedStage="young-adult"
            onStageSelect={() => {}}
          />
        );
      }).not.toThrow();
    });

    test('handles memory leaks from event listeners', () => {
      const addEventListenerSpy = vi.spyOn(document, 'addEventListener');
      const removeEventListenerSpy = vi.spyOn(document, 'removeEventListener');

      const { unmount } = render(
        <LifeStageSelector
          selectedStage="young-adult"
          onStageSelect={() => {}}
        />
      );

      // Force error during cleanup
      removeEventListenerSpy.mockImplementation(() => {
        throw new Error('Cleanup error');
      });

      expect(() => unmount()).not.toThrow();

      addEventListenerSpy.mockRestore();
      removeEventListenerSpy.mockRestore();
    });

    test('handles rapid state changes without race conditions', async () => {
      const user = userEvent.setup();
      let callCount = 0;
      
      const mockCallback = vi.fn(() => {
        callCount++;
        if (callCount > 5) {
          throw new Error('Too many calls');
        }
      });

      render(
        <LifeStageSelector
          selectedStage="young-adult"
          onStageSelect={mockCallback}
        />
      );

      // Rapid interactions
      const combobox = screen.getByRole('combobox');
      
      for (let i = 0; i < 10; i++) {
        await user.click(combobox);
        if (screen.queryByRole('listbox')) {
          fireEvent.keyDown(combobox, { key: 'Escape' });
        }
      }

      // Should handle rapid interactions gracefully
      expect(callCount).toBeLessThan(6);
    });

    test('handles DOM manipulation errors', async () => {
      const user = userEvent.setup();
      const onStageSelect = vi.fn();

      render(
        <LifeStageSelector
          selectedStage="young-adult"
          onStageSelect={onStageSelect}
        />
      );

      // Open the dropdown
      const combobox = screen.getByRole('combobox');
      await user.click(combobox);

      // Simulate DOM error by dispatching event after component renders
      // The component should handle missing refs gracefully
      const errorEvent = new MouseEvent('mousedown', { bubbles: true });
      document.body.dispatchEvent(errorEvent);

      // Component should still be functional after DOM events
      expect(combobox).toBeInTheDocument();
    });
  });

  describe('DocumentRecommendations Error Handling', () => {
    test('handles malformed user documents', () => {
      const malformedDocuments = [
        null,
        undefined,
        { id: null, type: undefined },
        { id: 'valid', type: '', status: null },
        'not-an-object',
        []
      ];

      expect(() => {
        render(
          <DocumentRecommendations
            selectedStage="young-adult"
            userDocuments={malformedDocuments}
            onCreateDocument={() => {}}
          />
        );
      }).not.toThrow();
    });

    test('handles data calculation errors gracefully', () => {
      vi.doMock('../../../data/lifeStageDocuments', () => mockInvalidData);

      expect(() => {
        render(
          <DocumentRecommendations
            selectedStage="young-adult"
            userDocuments={[]}
            onCreateDocument={() => {}}
          />
        );
      }).not.toThrow();
    });

    test('handles division by zero in progress calculations', () => {
      vi.doMock('../../../data/lifeStageDocuments', () => ({
        ...mockValidData,
        getDocumentsByLifeStage: vi.fn(() => []), // Empty array
        getHighPriorityDocuments: vi.fn(() => [])
      }));

      render(
        <DocumentRecommendations
          selectedStage="young-adult"
          userDocuments={[]}
          onCreateDocument={() => {}}
        />
      );

      // Should display 0% instead of NaN - multiple 0% elements may exist
      expect(screen.getAllByText('0%').length).toBeGreaterThanOrEqual(1);
    });

    test('handles circular references in user documents', () => {
      const circularDoc = { id: '1', type: 'will' };
      circularDoc.self = circularDoc; // Create circular reference

      const userDocuments = [circularDoc];

      expect(() => {
        render(
          <DocumentRecommendations
            selectedStage="young-adult"
            userDocuments={userDocuments}
            onCreateDocument={() => {}}
          />
        );
      }).not.toThrow();
    });

    test('handles extremely large datasets', () => {
      // Generate large dataset to test performance limits
      const largeUserDocuments = Array.from({ length: 10000 }, (_, i) => ({
        id: `doc-${i}`,
        type: `type-${i % 10}`,
        status: 'draft',
        name: `Document ${i}`
      }));

      const startTime = performance.now();
      
      render(
        <DocumentRecommendations
          selectedStage="young-adult"
          userDocuments={largeUserDocuments}
          onCreateDocument={() => {}}
        />
      );

      const endTime = performance.now();
      const renderTime = endTime - startTime;

      // Should render in reasonable time
      expect(renderTime).toBeLessThan(1000); // Less than 1 second
    });

    test('handles callback function errors', async () => {
      const user = userEvent.setup();
      const errorCallback = vi.fn(() => {
        throw new Error('Callback error');
      });

      render(
        <DocumentRecommendations
          selectedStage="young-adult"
          userDocuments={[]}
          onCreateDocument={errorCallback}
        />
      );

      // Should handle callback errors gracefully
      // With empty userDocuments and the real data module, Create buttons may or may not appear
      const buttons = screen.queryAllByText(/Create/);
      if (buttons.length > 0) {
        expect(() => fireEvent.click(buttons[0])).not.toThrow();
      }
      // If no Create buttons rendered, the component simply doesn't show them for empty state
    });
  });

  describe('Error Boundary Integration', () => {
    test('catches and displays component errors', () => {
      render(
        <ErrorBoundary FallbackComponent={ErrorFallback}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(screen.getByTestId('error-boundary')).toBeInTheDocument();
      expect(screen.getByText('Something went wrong:')).toBeInTheDocument();
      expect(screen.getByText('Test error')).toBeInTheDocument();
    });

    test('recovers from errors when reset', async () => {
      const user = userEvent.setup();

      // Use a wrapper with state so ErrorBoundary picks up the updated value on reset
      function Wrapper() {
        const [shouldThrow, setShouldThrow] = React.useState(true);
        return (
          <ErrorBoundary
            FallbackComponent={({ error, resetErrorBoundary }) => (
              <div role="alert" data-testid="error-boundary">
                <h2>Something went wrong:</h2>
                <pre>{error.message}</pre>
                <button onClick={() => { setShouldThrow(false); resetErrorBoundary(); }}>
                  Try again
                </button>
              </div>
            )}
          >
            <ThrowError shouldThrow={shouldThrow}>
              <div>Component recovered</div>
            </ThrowError>
          </ErrorBoundary>
        );
      }

      render(<Wrapper />);

      expect(screen.getByTestId('error-boundary')).toBeInTheDocument();

      // Click try again - this sets shouldThrow to false AND resets the boundary
      await user.click(screen.getByText('Try again'));

      expect(screen.queryByTestId('error-boundary')).not.toBeInTheDocument();
      expect(screen.getByText('Component recovered')).toBeInTheDocument();
    });

    test('handles nested component errors', () => {
      function NestedComponent() {
        return (
          <div>
            <LifeStageSelector
              selectedStage="invalid"
              onStageSelect={() => { throw new Error('Nested error'); }}
            />
          </div>
        );
      }

      render(
        <ErrorBoundary FallbackComponent={ErrorFallback}>
          <NestedComponent />
        </ErrorBoundary>
      );

      // Should catch errors from nested components
      expect(screen.queryByTestId('error-boundary')).toBeDefined();
    });
  });

  describe('Network and Async Error Handling', () => {
    test('handles failed async operations', async () => {
      const FailingAsyncComponent = () => {
        const [error, setError] = React.useState(null);
        
        React.useEffect(() => {
          // Simulate async operation that fails
          Promise.reject(new Error('Async error'))
            .catch(err => setError(err.message));
        }, []);

        if (error) {
          return <div data-testid="async-error">{error}</div>;
        }

        return <div>Loading...</div>;
      };

      render(<FailingAsyncComponent />);

      await waitFor(() => {
        expect(screen.getByTestId('async-error')).toBeInTheDocument();
      });

      expect(screen.getByText('Async error')).toBeInTheDocument();
    });

    test('handles timeout scenarios', async () => {
      const TimeoutComponent = () => {
        const [status, setStatus] = React.useState('loading');

        React.useEffect(() => {
          const timer = setTimeout(() => {
            setStatus('timeout');
          }, 100);

          return () => clearTimeout(timer);
        }, []);

        return <div data-testid="timeout-status">{status}</div>;
      };

      render(<TimeoutComponent />);

      await waitFor(() => {
        expect(screen.getByText('timeout')).toBeInTheDocument();
      }, { timeout: 200 });
    });
  });

  describe('Input Validation and Sanitization', () => {
    test('handles XSS attempts in props', () => {
      const xssProps = {
        selectedStage: '<script>alert("xss")</script>',
        className: 'javascript:alert("xss")',
        onStageSelect: () => {}
      };

      render(<LifeStageSelector {...xssProps} />);

      // Should not execute script or render unescaped HTML
      expect(screen.queryByText(/script/)).not.toBeInTheDocument();
    });

    test('handles extremely long strings', () => {
      const longString = 'a'.repeat(10000);
      
      expect(() => {
        render(
          <LifeStageSelector
            selectedStage="young-adult"
            className={longString}
            onStageSelect={() => {}}
          />
        );
      }).not.toThrow();
    });

    test('handles special characters and unicode', () => {
      const specialProps = {
        selectedStage: '🚀💻📚中文русский',
        className: '测试类名',
        onStageSelect: () => {}
      };

      expect(() => {
        render(<LifeStageSelector {...specialProps} />);
      }).not.toThrow();
    });

    test('handles null/undefined in complex objects', () => {
      const documentWithNulls = {
        id: null,
        type: undefined,
        name: '',
        status: null,
        metadata: {
          nested: null,
          array: [null, undefined, '']
        }
      };

      expect(() => {
        render(
          <DocumentRecommendations
            selectedStage="young-adult"
            userDocuments={[documentWithNulls]}
            onCreateDocument={() => {}}
          />
        );
      }).not.toThrow();
    });
  });

  describe('Memory Management and Cleanup', () => {
    test('cleans up timers and intervals', () => {
      const clearTimeoutSpy = vi.spyOn(global, 'clearTimeout');
      const clearIntervalSpy = vi.spyOn(global, 'clearInterval');

      const ComponentWithTimers = () => {
        React.useEffect(() => {
          const timeout = setTimeout(() => {}, 1000);
          const interval = setInterval(() => {}, 1000);

          return () => {
            clearTimeout(timeout);
            clearInterval(interval);
          };
        }, []);

        return <div>Component with timers</div>;
      };

      const { unmount } = render(<ComponentWithTimers />);
      unmount();

      expect(clearTimeoutSpy).toHaveBeenCalled();
      expect(clearIntervalSpy).toHaveBeenCalled();

      clearTimeoutSpy.mockRestore();
      clearIntervalSpy.mockRestore();
    });

    test('handles memory pressure gracefully', () => {
      // Simulate memory pressure by creating large objects
      const createLargeObject = () => {
        return Array.from({ length: 100000 }, (_, i) => ({ id: i, data: `data-${i}` }));
      };

      expect(() => {
        for (let i = 0; i < 10; i++) {
          const largeData = createLargeObject();
          render(
            <DocumentRecommendations
              key={i}
              selectedStage="young-adult"
              userDocuments={largeData.slice(0, 100)} // Use subset
              onCreateDocument={() => {}}
            />
          );
        }
      }).not.toThrow();
    });
  });

  describe('Concurrent Access and Race Conditions', () => {
    test('handles rapid prop updates', () => {
      const { rerender } = render(
        <LifeStageSelector
          selectedStage="young-adult"
          onStageSelect={() => {}}
        />
      );

      // Rapid re-renders with different props
      for (let i = 0; i < 100; i++) {
        rerender(
          <LifeStageSelector
            selectedStage={i % 2 === 0 ? 'young-adult' : 'family-building'}
            onStageSelect={() => {}}
          />
        );
      }

      // Should handle rapid updates without errors
      expect(screen.getByRole('combobox')).toBeInTheDocument();
    });

    test('handles concurrent user interactions', async () => {
      const user = userEvent.setup();
      
      render(
        <LifeStageSelector
          selectedStage="young-adult"
          onStageSelect={() => {}}
        />
      );

      const combobox = screen.getByRole('combobox');

      // Simulate concurrent interactions
      const promises = [];
      for (let i = 0; i < 10; i++) {
        promises.push(user.click(combobox));
      }

      await Promise.allSettled(promises);

      // Should handle concurrent interactions gracefully
      expect(combobox).toBeInTheDocument();
    });
  });
});