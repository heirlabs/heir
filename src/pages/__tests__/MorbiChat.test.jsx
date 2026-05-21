/**
 * MorbiChat: tests verify real behavior with fetch mocked at the boundary.
 * Error display and model list are exercised through the component.
 */

import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import MorbiChat from '../MorbiChat';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});

function renderMorbiChat() {
  return render(
    <HelmetProvider>
      <MemoryRouter>
        <MorbiChat />
      </MemoryRouter>
    </HelmetProvider>
  );
}

describe('MorbiChat', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    vi.clearAllMocks();
  });

  const mockApi = (overrides = {}) => {
    const defaults = {
      models: () => ({ ok: true, json: () => Promise.resolve({ data: [{ id: 'morbi-default' }] }) }),
      memory: () => ({ ok: true, json: () => Promise.resolve({ data: { threadId: 'default', title: '', messages: [] } }) }),
      wallet: () => ({ ok: true, json: () => Promise.resolve({ data: { plan: 'free', tokensRemaining: 1000 } }) }),
      threads: () => ({ ok: true, json: () => Promise.resolve({ data: [] }) }),
      chat: () => ({ ok: true, json: () => Promise.resolve({ data: { content: 'Hi there!', threadId: 'default' } }) })
    };
    const handlers = { ...defaults, ...overrides };
    return vi.fn((url, opts) => {
      if (url.includes('/api/morbi/models')) return Promise.resolve(handlers.models());
      if (url.includes('/api/morbi/threads')) return Promise.resolve(handlers.threads());
      if (url.includes('/api/morbi/memory')) return Promise.resolve(handlers.memory());
      if (url.includes('/api/morbi/wallet')) return Promise.resolve(handlers.wallet());
      if (url.includes('/api/morbi/chat')) return Promise.resolve(handlers.chat());
      return Promise.resolve({ ok: false });
    });
  };

  it('shows error when /api/morbi/models fetch fails', async () => {
    global.fetch = vi.fn((url) => {
      if (url.includes('/api/morbi/models')) return Promise.resolve({ ok: false, status: 500 });
      if (url.includes('/api/morbi/threads')) return Promise.resolve({ ok: true, json: () => Promise.resolve({ data: [] }) });
      if (url.includes('/api/morbi/memory')) return Promise.resolve({ ok: true, json: () => Promise.resolve({ data: { threadId: 'default', title: '', messages: [] } }) });
      if (url.includes('/api/morbi/wallet')) return Promise.resolve({ ok: true, json: () => Promise.resolve({ data: {} }) });
      return Promise.resolve({ ok: false });
    });
    renderMorbiChat();
    await waitFor(() => {
      expect(screen.getByText(/500|Failed to load models/i)).toBeInTheDocument();
    });
  });

  it('displays threads section and uses model from /api/morbi/models', async () => {
    global.fetch = mockApi();
    renderMorbiChat();

    await waitFor(() => {
      expect(screen.getByText('Threads')).toBeInTheDocument();
    });
    const select = screen.getByRole('combobox', { name: /model/i });
    expect(select).toHaveValue('morbi-default');
  });

  it('shows error in UI when sendMessage fetch fails', async () => {
    global.fetch = mockApi({
      chat: () => ({ ok: false, status: 503, json: () => Promise.resolve({ error: 'Service Unavailable' }) })
    });

    renderMorbiChat();

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/Reply/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText(/Reply/i), { target: { value: 'Hello' } });
    fireEvent.click(screen.getByRole('button', { name: /send/i }));

    await waitFor(() => {
      const alert = screen.getByRole('alert');
      expect(alert).toHaveTextContent(/503|Service Unavailable|Error/i);
    });
  });
});
