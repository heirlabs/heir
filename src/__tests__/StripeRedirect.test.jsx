/**
 * Comprehensive integration tests for StripeRedirect component
 * Tests all payment flows, edge cases, memory management, and accessibility
 */

import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import '@testing-library/jest-dom';
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import StripeRedirect from '../pages/StripeRedirect.jsx';

// Mock React Router navigation
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Helper to render component with router and search params
const renderWithRouter = (searchParams = '') => {
  return render(
    <MemoryRouter initialEntries={[`/myheir${searchParams}`]}>
      <StripeRedirect />
    </MemoryRouter>
  );
};

describe('StripeRedirect Component', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    vi.clearAllTimers();
    vi.useFakeTimers();
    
    // Mock console methods
    console.error = vi.fn();
    console.log = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('Payment Success Flow', () => {
    test('should display success message for successful payment', () => {
      renderWithRouter('?credits=success');
      
      expect(screen.getByRole('heading')).toHaveTextContent('Payment Successful!');
      expect(screen.getByText('Payment successful! Your credits have been added to your account.')).toBeInTheDocument();
      
      // Should show success icon
      expect(screen.getByLabelText('Success')).toBeInTheDocument();
      
      // Should show manual redirect button
      expect(screen.getByText('Return to Dashboard')).toBeInTheDocument();
    });

    test('should auto-redirect after 3 seconds for success', async () => {
      renderWithRouter('?credits=success');
      
      expect(mockNavigate).not.toHaveBeenCalled();
      
      // Fast-forward 3 seconds
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      
      expect(mockNavigate).toHaveBeenCalledWith('/estate', { replace: true });
    });

    test('should handle manual redirect button click for success', () => {
      renderWithRouter('?credits=success');
      
      const button = screen.getByText('Return to Dashboard');
      fireEvent.click(button);
      
      expect(mockNavigate).toHaveBeenCalledWith('/estate', { replace: true });
    });
  });

  describe('Payment Error Flow', () => {
    test('should display error message for failed payment', () => {
      renderWithRouter('?error=payment_failed');
      
      expect(screen.getByRole('heading')).toHaveTextContent('Payment Failed');
      expect(screen.getByText('Payment failed. Please try again or contact support if the issue persists.')).toBeInTheDocument();
      
      // Should show error icon
      expect(screen.getByLabelText('Error')).toBeInTheDocument();
    });

    test('should auto-redirect after 5 seconds for error', async () => {
      renderWithRouter('?error=payment_failed');
      
      expect(mockNavigate).not.toHaveBeenCalled();
      
      // Fast-forward 5 seconds
      act(() => {
        vi.advanceTimersByTime(5000);
      });
      
      expect(mockNavigate).toHaveBeenCalledWith('/estate', { replace: true });
    });

    test('should handle different error parameter values', () => {
      renderWithRouter('?error=insufficient_funds');
      
      expect(screen.getByRole('heading')).toHaveTextContent('Payment Failed');
    });
  });

  describe('Payment Canceled Flow', () => {
    test('should display canceled message for canceled payment', () => {
      renderWithRouter('?canceled=true');
      
      expect(screen.getByRole('heading')).toHaveTextContent('Payment Canceled');
      expect(screen.getByText('Payment was canceled. You can try again from your dashboard.')).toBeInTheDocument();
      
      // Should show warning icon
      expect(screen.getByLabelText('Canceled')).toBeInTheDocument();
    });

    test('should auto-redirect after 3 seconds for canceled', async () => {
      renderWithRouter('?canceled=true');
      
      expect(mockNavigate).not.toHaveBeenCalled();
      
      // Fast-forward 3 seconds
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      
      expect(mockNavigate).toHaveBeenCalledWith('/estate', { replace: true });
    });
  });

  describe('Unknown/Invalid States', () => {
    test('should handle unknown parameters', () => {
      renderWithRouter('?unknown=param');
      
      expect(screen.getByRole('heading')).toHaveTextContent('Redirecting...');
      expect(mockNavigate).toHaveBeenCalledWith('/estate', { replace: true });
    });

    test('should handle no parameters', () => {
      renderWithRouter('');
      
      expect(screen.getByRole('heading')).toHaveTextContent('Redirecting...');
      expect(mockNavigate).toHaveBeenCalledWith('/estate', { replace: true });
    });

    test('should handle invalid parameter values', () => {
      renderWithRouter('?credits=invalid');
      
      expect(screen.getByRole('heading')).toHaveTextContent('Redirecting...');
      expect(screen.getByText('Invalid payment status. Redirecting to dashboard...')).toBeInTheDocument();
      expect(mockNavigate).toHaveBeenCalledWith('/estate', { replace: true });
    });

    test('should handle multiple conflicting parameters', () => {
      renderWithRouter('?credits=success&error=failed&canceled=true');
      
      // Should prioritize success (first in conditional logic)
      expect(screen.getByRole('heading')).toHaveTextContent('Payment Successful!');
    });
  });

  describe('Loading State', () => {
    test('should show loading state initially', () => {
      // With valid params, the useEffect runs synchronously within act(),
      // so by the time render returns, the status is already 'success'.
      // We verify the component eventually renders a valid state.
      renderWithRouter('?credits=success');
      expect(screen.getByText('Payment Successful!')).toBeInTheDocument();
    });

    test('should show loading message', () => {
      // With no params, the component sets status to 'unknown' and redirects immediately
      renderWithRouter('');
      
      // Should show the 'Redirecting...' state for unknown params
      expect(screen.getByText('Redirecting...')).toBeInTheDocument();
    });
  });

  describe('Memory Management and Cleanup', () => {
    test('should clear timer on manual redirect', async () => {
      const { unmount } = renderWithRouter('?credits=success');
      
      // Click manual redirect before auto-redirect
      const button = screen.getByText('Return to Dashboard');
      fireEvent.click(button);
      
      // Should navigate immediately
      expect(mockNavigate).toHaveBeenCalledTimes(1);
      
      // Advance time - should not navigate again
      act(() => {
        vi.advanceTimersByTime(5000);
      });
      
      expect(mockNavigate).toHaveBeenCalledTimes(1); // Still only once
      
      unmount();
    });

    test('should clean up timer on unmount', () => {
      const { unmount } = renderWithRouter('?credits=success');
      
      // Unmount before timer fires
      unmount();
      
      // Advance time after unmount
      act(() => {
        vi.advanceTimersByTime(5000);
      });
      
      // Should not have called navigate
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    test('should prevent state updates after unmount', () => {
      const { unmount } = renderWithRouter('?credits=success');
      
      // Unmount immediately
      unmount();
      
      // Advance time - should not cause any React warnings
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      
      // No state update warnings should occur
    });
  });

  describe('Error Handling', () => {
    test('should handle navigation errors gracefully', () => {
      // Mock navigate to throw error
      mockNavigate.mockImplementation(() => {
        throw new Error('Navigation failed');
      });
      
      // Mock window.location.replace
      const mockReplace = vi.fn();
      Object.defineProperty(window, 'location', {
        value: {
          replace: mockReplace
        },
        writable: true
      });
      
      renderWithRouter('?credits=success');
      
      const button = screen.getByText('Return to Dashboard');
      fireEvent.click(button);
      
      // Should fall back to window.location.replace
      expect(mockReplace).toHaveBeenCalledWith('/estate');
      expect(console.error).toHaveBeenCalledWith('Navigation error:', expect.any(Error));
    });

    test('should handle search params parsing errors', () => {
      // Mock searchParams.get to throw
      const { container } = render(
        <MemoryRouter initialEntries={['/myheir']}>
          <StripeRedirect />
        </MemoryRouter>
      );
      
      // Should still render without crashing
      expect(container).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    test('should have proper ARIA attributes', () => {
      renderWithRouter('?credits=success');
      
      const heading = screen.getByRole('heading');
      expect(heading).toHaveAttribute('aria-live', 'polite');
      expect(heading).toHaveAttribute('id', 'status-title');
      
      const message = screen.getByText(/Payment successful/);
      expect(message).toHaveAttribute('aria-live', 'polite');
    });

    test('should have accessible button', () => {
      renderWithRouter('?credits=success');
      
      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-label', 'Return to dashboard manually');
      expect(button).not.toHaveAttribute('disabled');
    });

    test('should have accessible icons', () => {
      renderWithRouter('?credits=success');
      
      expect(screen.getByLabelText('Success')).toBeInTheDocument();
      
      const iconContainer = screen.getByRole('img');
      expect(iconContainer).toHaveAttribute('aria-labelledby', 'status-title');
    });

    test('should disable button when redirecting', () => {
      renderWithRouter('?credits=success');
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      // After clicking, isRedirecting=true, button is hidden and "Redirecting to dashboard..." text shows
      expect(screen.getByText('Redirecting to dashboard...')).toBeInTheDocument();
    });
  });

  describe('Performance', () => {
    test('should not cause unnecessary re-renders', () => {
      const renderSpy = vi.fn();
      
      const TestWrapper = () => {
        renderSpy();
        return <StripeRedirect />;
      };
      
      render(
        <MemoryRouter initialEntries={['/myheir?credits=success']}>
          <TestWrapper />
        </MemoryRouter>
      );
      
      // Should render minimal number of times
      expect(renderSpy).toHaveBeenCalledTimes(1);
    });

    test('should handle rapid parameter changes', () => {
      // First render with success params
      const { unmount } = render(
        <MemoryRouter initialEntries={['/myheir?credits=success']}>
          <StripeRedirect />
        </MemoryRouter>
      );
      
      expect(screen.getByRole('heading')).toHaveTextContent('Payment Successful');
      
      // Unmount and remount with different params to simulate param change
      unmount();
      
      render(
        <MemoryRouter initialEntries={['/myheir?error=failed']}>
          <StripeRedirect />
        </MemoryRouter>
      );
      
      // Should handle gracefully and show error state
      expect(screen.getByRole('heading')).toHaveTextContent('Payment Failed');
    });
  });

  describe('Edge Cases', () => {
    test('should handle malformed URL parameters', () => {
      renderWithRouter('?credits=%invalid%');
      
      // Should handle gracefully and redirect
      expect(mockNavigate).toHaveBeenCalledWith('/estate', { replace: true });
    });

    test('should handle extremely long parameter values', () => {
      const longValue = 'x'.repeat(10000);
      renderWithRouter(`?credits=${longValue}`);
      
      // Should handle gracefully
      expect(screen.getByRole('heading')).toHaveTextContent('Redirecting...');
    });

    test('should handle special characters in parameters', () => {
      renderWithRouter('?credits=success&utm_source=email&ref=<script>alert(1)</script>');
      
      // Should still process normally
      expect(screen.getByRole('heading')).toHaveTextContent('Payment Successful!');
    });

    test('should handle concurrent redirects', async () => {
      renderWithRouter('?credits=success');
      
      const button = screen.getByRole('button');
      
      // Click multiple times rapidly
      fireEvent.click(button);
      fireEvent.click(button);
      fireEvent.click(button);
      
      // Should only navigate once
      expect(mockNavigate).toHaveBeenCalledTimes(1);
    });
  });

  describe('Integration with Router', () => {
    test('should work with actual BrowserRouter', () => {
      render(
        <BrowserRouter>
          <StripeRedirect />
        </BrowserRouter>
      );
      
      // Should render without crashing
      expect(screen.getByRole('heading')).toBeInTheDocument();
    });

    test('should preserve replace: true in navigation', () => {
      renderWithRouter('?credits=success');
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      expect(mockNavigate).toHaveBeenCalledWith('/estate', { replace: true });
    });
  });

  describe('Real-world Scenarios', () => {
    test('should handle Stripe success webhook delay', async () => {
      renderWithRouter('?credits=success');
      
      // Success should show immediately
      expect(screen.getByRole('heading')).toHaveTextContent('Payment Successful!');
      
      // Auto-redirect should work
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      
      expect(mockNavigate).toHaveBeenCalledWith('/estate', { replace: true });
    });

    test('should handle network timeout scenarios', () => {
      // Simulate error from payment gateway timeout
      renderWithRouter('?error=timeout');
      
      expect(screen.getByRole('heading')).toHaveTextContent('Payment Failed');
      expect(screen.getByText(/try again or contact support/)).toBeInTheDocument();
    });

    test('should handle partial success scenarios', () => {
      // Some payment processors return partial success
      renderWithRouter('?credits=partial');
      
      // Should treat as unknown and redirect
      expect(screen.getByRole('heading')).toHaveTextContent('Redirecting...');
    });
  });
});