import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import BookTab from '../components/memoir/BookTab.jsx';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../services/csrf', () => ({
  CsrfService: {
    getHeaders: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock('../components/book/BookPreview3D', () => ({
  default: () => <div data-testid="book-preview-3d">Preview</div>,
}));

function jsonResponse(body, { ok = true, status = 200 } = {}) {
  return {
    ok,
    status,
    json: vi.fn().mockResolvedValue(body),
  };
}

describe('BookTab memoir dashboard', () => {
  beforeEach(() => {
    mockNavigate.mockReset();
    global.fetch = vi.fn();
  });

  test('renders paid books and falls back gracefully for invalid dates', async () => {
    global.fetch
      .mockResolvedValueOnce(jsonResponse({
        orders: [
          {
            _id: 'order-1',
            createdAt: 'not-a-date',
            amountPaid: 12345,
            pdfStatus: 'generated',
            luluStatus: 'created',
            productSnapshot: {
              softcoverQuantity: 1,
              hardcoverQuantity: 1,
            },
          },
        ],
      }))
      .mockResolvedValueOnce(jsonResponse({
        sessions: [
          {
            sessionId: 'session-1',
            createdAt: 'invalid-date',
            completedSteps: [1, 2],
            totalSteps: 5,
            coverDesign: {
              titleText: 'Family Stories',
            },
          },
        ],
      }));

    render(
      <MemoryRouter>
        <BookTab />
      </MemoryRouter>
    );

    expect(await screen.findByText('1 softcover + 1 hardcover')).toBeInTheDocument();
    expect(screen.getByText(/Ordered Recently/)).toBeInTheDocument();
    expect(screen.getByText('Family Stories')).toBeInTheDocument();
    expect(screen.getByText(/Started Recently/)).toBeInTheDocument();
    expect(screen.getByText('40% complete')).toBeInTheDocument();

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledTimes(2);
    });
  });
});
