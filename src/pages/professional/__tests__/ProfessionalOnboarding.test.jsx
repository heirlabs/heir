import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { vi } from 'vitest';

import ProfessionalOnboarding from '../ProfessionalOnboarding';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useNavigate: () => mockNavigate
  };
});

const TestWrapper = ({ children }) => <BrowserRouter>{children}</BrowserRouter>;

function clickNext() {
  fireEvent.click(screen.getByRole('button', { name: /^Next/i }));
}

async function completeToLaunch(user) {
  clickNext(); // Welcome -> Credentials

  await waitFor(() => {
    expect(screen.getByText('Professional Credentials')).toBeInTheDocument();
  });

  fireEvent.click(screen.getByText('Attorney / Lawyer'));
  await user.type(screen.getByPlaceholderText('Primary license number'), 'ABC123456');
  fireEvent.change(screen.getByDisplayValue('Select state'), { target: { value: 'CA' } });
  clickNext(); // Credentials -> Profile

  await waitFor(() => {
    expect(screen.getByText('Build Your Profile')).toBeInTheDocument();
  });

  await user.type(screen.getByPlaceholderText('John'), 'John');
  await user.type(screen.getByPlaceholderText('Smith'), 'Doe');
  await user.type(screen.getByPlaceholderText('Senior Estate Planning Attorney'), 'Senior Attorney');
  await user.type(screen.getByPlaceholderText(/Tell potential clients/i), 'A'.repeat(100));
  clickNext(); // Profile -> Training

  await waitFor(() => {
    expect(screen.getByText('Complete Training')).toBeInTheDocument();
  });

  clickNext(); // Training -> Payment

  await waitFor(() => {
    expect(screen.getByText('Payment Setup')).toBeInTheDocument();
  });

  await user.type(screen.getByPlaceholderText('XX-XXXXXXX'), '123-45-6789');
  clickNext(); // Payment -> Launch

  await waitFor(() => {
    expect(screen.getByText('Ready to Launch')).toBeInTheDocument();
  });
}

describe('ProfessionalOnboarding', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('renders welcome step initially', () => {
    render(
      <TestWrapper>
        <ProfessionalOnboarding />
      </TestWrapper>
    );

    expect(screen.getByText('Welcome to HEIR Professional')).toBeInTheDocument();
    expect(screen.getByText('Join our network of verified inheritance professionals')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Previous/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^Next/i })).toBeEnabled();
  });

  test('validates required fields on credentials step', async () => {
    render(
      <TestWrapper>
        <ProfessionalOnboarding />
      </TestWrapper>
    );

    clickNext(); // Welcome -> Credentials

    await waitFor(() => {
      expect(screen.getByText('Professional Credentials')).toBeInTheDocument();
    });

    clickNext(); // attempt to proceed without required fields

    await waitFor(() => {
      expect(screen.getAllByText('Required')).toHaveLength(3);
    });
  });

  test('completes flow through launch step', async () => {
    const user = userEvent.setup();
    render(
      <TestWrapper>
        <ProfessionalOnboarding />
      </TestWrapper>
    );

    await completeToLaunch(user);
  });

  test('submits onboarding completion and navigates', async () => {
    global.fetch.mockResolvedValueOnce({ ok: true });

    const user = userEvent.setup();
    render(
      <TestWrapper>
        <ProfessionalOnboarding />
      </TestWrapper>
    );

    await completeToLaunch(user);

    fireEvent.click(screen.getByRole('button', { name: /Launch Dashboard/i }));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/professional/onboarding/complete'),
        expect.objectContaining({
          method: 'POST',
          credentials: 'include',
          headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
        })
      );
    });

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith(
        '/community/advisors/apply',
        expect.objectContaining({
          state: expect.objectContaining({
            fromOnboarding: true,
            professionalData: expect.objectContaining({
              firstName: 'John',
              lastName: 'Doe',
              taxId: '123-45-6789'
            })
          })
        })
      );
    });
  });
});

