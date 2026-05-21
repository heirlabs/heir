import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MemoirBook from './MemoirBook';
import { CsrfService } from '../services/csrf';

const navigateMock = vi.fn();

vi.mock('uuid', () => ({
  v4: () => 'local-fallback-session'
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => navigateMock,
    useSearchParams: () => [new URLSearchParams('mode=classic')]
  };
});

vi.mock('../components/book/BookInterviewEngine', () => ({
  default: function MockBookInterviewEngine({ session, ensureServerSession }) {
    return (
      <div>
        <div data-testid="session-id">{session?.sessionId}</div>
        <div data-testid="local-only">{String(!!session?.localOnly)}</div>
        <button
          type="button"
          onClick={() => ensureServerSession(session)}
        >
          Sync Session
        </button>
      </div>
    );
  }
}));

vi.mock('../components/book/BookChatEngine', () => ({
  default: function MockBookChatEngine() {
    return <div>Mock chat engine</div>;
  }
}));

vi.mock('../services/csrf', () => ({
  CsrfService: {
    initialize: vi.fn(),
    getHeaders: vi.fn()
  }
}));

describe('MemoirBook', () => {
  beforeEach(() => {
    let sessionCreateAttempts = 0;

    navigateMock.mockReset();
    CsrfService.initialize.mockResolvedValue('csrf-token');
    CsrfService.getHeaders.mockResolvedValue({ 'x-csrf-token': 'csrf-token' });

    global.localStorage.getItem.mockReset();
    global.localStorage.setItem.mockReset();
    global.localStorage.removeItem.mockReset();
    global.localStorage.clear.mockReset();
    global.localStorage.key = vi.fn();
    global.localStorage.length = 0;

    global.fetch = vi.fn(async (input, init = {}) => {
      const url = String(input);
      const method = init.method || 'GET';

      if (url.endsWith('/api/memoir-book/prompts') && method === 'GET') {
        return {
          ok: true,
          json: async () => ({
            steps: [{ id: 'welcome', type: 'welcome', title: 'Welcome', subtitle: 'Start' }]
          })
        };
      }

      if (url.endsWith('/api/memoir-book/session') && method === 'POST') {
        sessionCreateAttempts += 1;

        if (sessionCreateAttempts === 1) {
          return {
            ok: false,
            json: async () => ({ error: 'initial create failed' })
          };
        }

        return {
          ok: true,
          json: async () => ({
            session: {
              sessionId: 'server-session-123',
              currentStep: 1,
              completedSteps: [],
              personalInfo: {},
              stories: {},
              letters: {},
              reflections: {},
              coverDesign: {},
              shippingAddress: {},
              productOptions: {}
            }
          })
        };
      }

      if (url.endsWith('/api/memoir-book/session/server-session-123') && method === 'PUT') {
        return {
          ok: true,
          json: async () => ({
            session: {
              sessionId: 'server-session-123',
              currentStep: 1,
              completedSteps: [],
              personalInfo: {},
              stories: {},
              letters: {},
              reflections: {},
              coverDesign: {},
              shippingAddress: {},
              productOptions: {}
            }
          })
        };
      }

      throw new Error(`Unexpected fetch: ${method} ${url}`);
    });
  });

  it('promotes a local-only fallback session to a real server session', async () => {
    const user = userEvent.setup();

    render(<MemoirBook />);

    await waitFor(() => {
      expect(screen.getByTestId('session-id')).toHaveTextContent('local-fallback-session');
    });
    expect(screen.getByTestId('local-only')).toHaveTextContent('true');

    await user.click(screen.getByRole('button', { name: 'Sync Session' }));

    await waitFor(() => {
      expect(screen.getByTestId('session-id')).toHaveTextContent('server-session-123');
    });
    expect(screen.getByTestId('local-only')).toHaveTextContent('false');

    expect(global.localStorage.removeItem).toHaveBeenCalledWith('memoir-book-local-fallback-session');
    expect(global.localStorage.setItem).toHaveBeenCalledWith(
      'memoir-book-server-session-123',
      expect.stringContaining('"sessionId":"server-session-123"')
    );
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/memoir-book/session/server-session-123'),
      expect.objectContaining({ method: 'PUT' })
    );
  });
});
