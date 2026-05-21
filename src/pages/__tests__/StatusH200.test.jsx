/**
 * StatusH200: tests verify real behavior with fetch mocked at the boundary.
 * Formatting and error display are exercised through the component.
 */

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import StatusH200 from '../StatusH200';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => mockNavigate };
});

function renderStatusH200() {
  return render(
    <HelmetProvider>
      <MemoryRouter>
        <StatusH200 />
      </MemoryRouter>
    </HelmetProvider>
  );
}

describe('StatusH200', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    vi.clearAllMocks();
  });

  it('shows error when healthz/status fetch fails', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 502, text: () => Promise.resolve('Bad Gateway') });
    renderStatusH200();
    await waitFor(() => {
      expect(screen.getByText('Endpoint unreachable')).toBeInTheDocument();
      expect(screen.getByText(/502|Bad Gateway/i)).toBeInTheDocument();
    });
  });

  it('displays formatted health and status when fetch succeeds', async () => {
    global.fetch = vi.fn((url) => {
      if (url.includes('/healthz')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            loaded: true,
            cuda: true,
            gpu_name: 'NVIDIA H200',
            vram_total_mb: 143156,
            vram_allocated_mb: 10747
          })
        });
      }
      if (url.includes('/status')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            model: { id: 'morbi', base_model: 'Llama-3.2', adapter: 'v1' },
            uptime_s: 3600,
            tokens: { total: 1000, prompt_total: 400, completion_total: 600 },
            requests: { active: 0, total: 50, errors_total: 0 },
            rates: { last_60s: { tokens_per_min: 120, requests_per_min: 2 } },
            latency_ms: { p50: 100, p95: 200, last: 90 },
            recent: [],
            now_s: Math.floor(Date.now() / 1000)
          })
        });
      }
      return Promise.resolve({ ok: false });
    });

    renderStatusH200();

    await waitFor(() => {
      expect(screen.getByText('NVIDIA H200')).toBeInTheDocument();
    });
    expect(screen.getByText('1,000')).toBeInTheDocument();
    expect(screen.getByText(/100ms p50/)).toBeInTheDocument();
    expect(screen.getByText('yes')).toBeInTheDocument();
  });
});
