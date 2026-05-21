import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';

import ProfessionalOnboarding from '../ProfessionalOnboarding';

const TestWrapper = ({ children }) => <BrowserRouter>{children}</BrowserRouter>;

function clickNext() {
  fireEvent.click(screen.getByRole('button', { name: /^Next/i }));
}

async function navigateToPaymentStep(user) {
  clickNext(); // Welcome -> Credentials

  await waitFor(() => {
    expect(screen.getByText('Professional Credentials')).toBeInTheDocument();
  });

  fireEvent.click(screen.getByText('Attorney / Lawyer'));
  await user.type(screen.getByPlaceholderText('Primary license number'), 'ABC123');
  fireEvent.change(screen.getByDisplayValue('Select state'), { target: { value: 'CA' } });
  clickNext(); // Credentials -> Profile

  await waitFor(() => {
    expect(screen.getByText('Build Your Profile')).toBeInTheDocument();
  });

  await user.type(screen.getByPlaceholderText('John'), 'John');
  await user.type(screen.getByPlaceholderText('Smith'), 'Doe');
  await user.type(screen.getByPlaceholderText('Senior Estate Planning Attorney'), 'Attorney');
  await user.type(screen.getByPlaceholderText(/Tell potential clients/i), 'A'.repeat(100));
  clickNext(); // Profile -> Training

  await waitFor(() => {
    expect(screen.getByText('Complete Training')).toBeInTheDocument();
  });

  clickNext(); // Training -> Payment

  await waitFor(() => {
    expect(screen.getByText('Payment Setup')).toBeInTheDocument();
  });
}

describe('PaymentStep (via ProfessionalOnboarding)', () => {
  test('renders earnings preview and payment fields', async () => {
    const user = userEvent.setup();
    render(
      <TestWrapper>
        <ProfessionalOnboarding />
      </TestWrapper>
    );

    await navigateToPaymentStep(user);

    expect(screen.getByText('Earnings Potential')).toBeInTheDocument();
    expect(screen.getByText('Clients per month')).toBeInTheDocument();
    expect(screen.getByDisplayValue('10')).toBeInTheDocument();
    expect(screen.getByText('Avg service value')).toBeInTheDocument();
    expect(screen.getByDisplayValue('500')).toBeInTheDocument();
    expect(screen.getByText('Estimated monthly earnings')).toBeInTheDocument();
    expect(screen.getByText('$1,250')).toBeInTheDocument();

    expect(screen.getByText('Payment Information')).toBeInTheDocument();
    expect(screen.getByText('Connect with Stripe')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Connect Stripe Account/i })).toBeInTheDocument();

    expect(screen.getByPlaceholderText('XX-XXXXXXX')).toBeInTheDocument();
    expect(screen.getByText('Required for 1099 tax reporting')).toBeInTheDocument();

    expect(screen.getByText('Commission Structure')).toBeInTheDocument();
    expect(screen.getByText('Base Rate')).toBeInTheDocument();
    expect(screen.getByText('25%')).toBeInTheDocument();
  });

  test('requires tax ID before proceeding to launch step', async () => {
    const user = userEvent.setup();
    render(
      <TestWrapper>
        <ProfessionalOnboarding />
      </TestWrapper>
    );

    await navigateToPaymentStep(user);

    clickNext();

    await waitFor(() => {
      expect(screen.getByText('Required for tax reporting')).toBeInTheDocument();
    });

    await user.type(screen.getByPlaceholderText('XX-XXXXXXX'), '123-45-6789');
    clickNext();

    await waitFor(() => {
      expect(screen.getByText('Ready to Launch')).toBeInTheDocument();
    });
  });

  test('shows payout schedule options', async () => {
    const user = userEvent.setup();
    render(
      <TestWrapper>
        <ProfessionalOnboarding />
      </TestWrapper>
    );

    await navigateToPaymentStep(user);

    const payoutSelect = screen.getByRole('combobox');
    expect(payoutSelect).toHaveValue('weekly');
    const values = Array.from(payoutSelect.querySelectorAll('option')).map(opt => opt.value);
    expect(values).toEqual(['daily', 'weekly', 'biweekly', 'monthly']);

    fireEvent.change(payoutSelect, { target: { value: 'monthly' } });
    expect(payoutSelect).toHaveValue('monthly');
  });
});