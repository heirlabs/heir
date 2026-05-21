import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { AppVerifyRedirect, BuilderRedirect, ProtectedRoute } from '../App';
import { VaultService } from '../services/vault';

vi.mock('../services/vault', () => ({
  VaultService: {
    user: null,
    checkSession: vi.fn(),
    logout: vi.fn()
  }
}));

function LocationDisplay() {
  const location = useLocation();

  return (
    <div data-testid="location-display">
      {location.pathname}
      {location.search}
      {location.state ? `|${JSON.stringify(location.state)}` : ''}
    </div>
  );
}

describe('App route guards and redirects', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.location.href = 'http://localhost:3000';
    window.location.pathname = '/';
    window.location.search = '';
  });

  test('BuilderRedirect sends users to the dashboard builder section and preserves state', async () => {
    render(
      <MemoryRouter
        initialEntries={[{
          pathname: '/builder',
          state: { fromDrafts: true, vaultId: 'vault-123' }
        }]}
      >
        <Routes>
          <Route path="/builder" element={<BuilderRedirect />} />
          <Route path="/dashboard" element={<LocationDisplay />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('location-display')).toHaveTextContent('/dashboard?section=builder');
      expect(screen.getByTestId('location-display')).toHaveTextContent('"fromDrafts":true');
      expect(screen.getByTestId('location-display')).toHaveTextContent('"vaultId":"vault-123"');
    });
  });

  test('ProtectedRoute renders children for authenticated users', async () => {
    VaultService.checkSession.mockResolvedValue({ id: 'user-1' });

    render(
      <MemoryRouter initialEntries={['/protected']}>
        <Routes>
          <Route
            path="/protected"
            element={(
              <ProtectedRoute>
                <div>Protected content</div>
              </ProtectedRoute>
            )}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(await screen.findByText('Protected content')).toBeInTheDocument();
  });

  test('ProtectedRoute redirects unauthenticated users to home', async () => {
    VaultService.checkSession.mockResolvedValue(null);
    window.location.pathname = '/protected';

    render(
      <MemoryRouter initialEntries={['/protected']}>
        <Routes>
          <Route path="/" element={<LocationDisplay />} />
          <Route
            path="/protected"
            element={(
              <ProtectedRoute>
                <div>Protected content</div>
              </ProtectedRoute>
            )}
          />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('location-display')).toHaveTextContent('/');
    });
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument();
  });

  test('ProtectedRoute keeps users on the route and shows a retry UI for transient auth failures', async () => {
    const transientError = Object.assign(new Error('session check failed'), {
      code: 'AUTH_RATE_LIMITED'
    });
    VaultService.checkSession.mockRejectedValue(transientError);
    window.location.pathname = '/protected';

    render(
      <MemoryRouter initialEntries={['/protected']}>
        <LocationDisplay />
        <Routes>
          <Route
            path="/protected"
            element={(
              <ProtectedRoute>
                <div>Protected content</div>
              </ProtectedRoute>
            )}
          />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });
    expect(screen.getByTestId('location-display')).toHaveTextContent('/protected');
    expect(screen.getByText("We couldn't verify your session")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry access' })).toBeInTheDocument();
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument();
  });

  test('AppVerifyRedirect builds the HEIR deep link when required params exist', async () => {
    render(
      <MemoryRouter initialEntries={['/app/verify?email=test@example.com&token=abc 123']}>
        <Routes>
          <Route path="/app/verify" element={<AppVerifyRedirect />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(window.location.href).toBe(
        'heir://verify?token=abc%20123&email=test%40example.com'
      );
    });
    expect(screen.getByText('Opening HEIR...')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open HEIR App' })).toHaveAttribute(
      'href',
      'heir://verify?token=abc%20123&email=test%40example.com'
    );
  });

  test('AppVerifyRedirect shows an invalid-link state when params are missing', () => {
    render(
      <MemoryRouter initialEntries={['/app/verify?email=test@example.com']}>
        <Routes>
          <Route path="/app/verify" element={<AppVerifyRedirect />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Invalid Link')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Open HEIR App' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Home' })).toHaveAttribute('href', '/');
  });
});
