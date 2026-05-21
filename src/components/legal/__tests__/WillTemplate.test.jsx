import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import WillTemplate from '../WillTemplate';

// Mock EstateSelector since it has its own tests and makes API calls
vi.mock('../EstateSelector', () => ({
  default: function MockEstateSelector({ onEstateSelect, selectedEstate, documentType }) {
    return (
      <div data-testid="estate-selector">
        <span>Estate Selector ({documentType})</span>
        <button
          data-testid="mock-select-estate"
          onClick={() => onEstateSelect({
            id: 'estate-1',
            name: 'Test Estate',
            beneficiaries: [
              { name: 'Alice', sharePercent: 60 },
              { name: 'Bob', sharePercent: 40 }
            ],
            assets: [
              { description: 'House', type: 'real_estate', value: '500000' }
            ]
          })}
        >
          Select Estate
        </button>
      </div>
    );
  }
}));

// Mock lucide-react icons
vi.mock('lucide-react', () => ({
  User: (props) => <div data-testid="icon-user" {...props} />,
  Users: (props) => <div data-testid="icon-users" {...props} />,
  Home: (props) => <div data-testid="icon-home" {...props} />,
  DollarSign: (props) => <div data-testid="icon-dollar" {...props} />,
  Shield: (props) => <div data-testid="icon-shield" {...props} />,
  AlertCircle: (props) => <div data-testid="icon-alert" {...props} />,
  Plus: (props) => <div data-testid="icon-plus" {...props} />,
  Trash2: (props) => <div data-testid="icon-trash" {...props} />,
  ChevronDown: (props) => <div data-testid="icon-chevron-down" {...props} />,
  ChevronUp: (props) => <div data-testid="icon-chevron-up" {...props} />,
  Link2: (props) => <div data-testid="icon-link2" {...props} />
}));

describe('WillTemplate', () => {
  const mockOnDataChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering Form Fields', () => {
    test('renders testator information section by default', () => {
      render(<WillTemplate onDataChange={mockOnDataChange} />);

      expect(screen.getByText('Your Information (Testator)')).toBeInTheDocument();
      // Use getAllByText for labels that appear in multiple sections (testator + executor)
      expect(screen.getAllByText('First Name *').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('Last Name *').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Date of Birth *')).toBeInTheDocument();
      expect(screen.getByText('Marital Status *')).toBeInTheDocument();
      expect(screen.getByText('Address *')).toBeInTheDocument();
      expect(screen.getByText('City *')).toBeInTheDocument();
      expect(screen.getByText('State/Province *')).toBeInTheDocument();
      expect(screen.getByText('Country *')).toBeInTheDocument();
    });

    test('renders executor section by default', () => {
      render(<WillTemplate onDataChange={mockOnDataChange} />);

      expect(screen.getByText('Executor')).toBeInTheDocument();
      expect(screen.getByText(/The executor is responsible for carrying out/)).toBeInTheDocument();
    });

    test('renders guardian section header', () => {
      render(<WillTemplate onDataChange={mockOnDataChange} />);

      expect(screen.getByText('Guardian for Minor Children')).toBeInTheDocument();
    });

    test('renders special instructions section header', () => {
      render(<WillTemplate onDataChange={mockOnDataChange} />);

      expect(screen.getByText('Special Instructions')).toBeInTheDocument();
    });
  });

  describe('Form Data Updates', () => {
    test('calls onDataChange when testator first name is updated', async () => {
      const user = userEvent.setup();
      render(<WillTemplate onDataChange={mockOnDataChange} />);

      // The first textbox is testator firstName
      const firstNameInputs = screen.getAllByRole('textbox');
      const testatorFirstName = firstNameInputs[0];

      await user.type(testatorFirstName, 'J');

      expect(mockOnDataChange).toHaveBeenCalled();
      const lastCall = mockOnDataChange.mock.calls[mockOnDataChange.mock.calls.length - 1][0];
      expect(lastCall.testator.firstName).toBe('J');
    });

    test('updates marital status on selection change', async () => {
      const user = userEvent.setup();
      render(<WillTemplate onDataChange={mockOnDataChange} />);

      const maritalSelect = screen.getByDisplayValue('Single');
      await user.selectOptions(maritalSelect, 'married');

      expect(mockOnDataChange).toHaveBeenCalled();
      const lastCall = mockOnDataChange.mock.calls[mockOnDataChange.mock.calls.length - 1][0];
      expect(lastCall.testator.maritalStatus).toBe('married');
    });
  });

  describe('Estate Selector Integration', () => {
    test('renders estate selector when not read-only', () => {
      render(<WillTemplate onDataChange={mockOnDataChange} />);

      expect(screen.getByTestId('estate-selector')).toBeInTheDocument();
      expect(screen.getByText('Estate Selector (will)')).toBeInTheDocument();
    });

    test('does not render estate selector in read-only mode', () => {
      render(<WillTemplate onDataChange={mockOnDataChange} readOnly />);

      expect(screen.queryByTestId('estate-selector')).not.toBeInTheDocument();
    });

    test('populates beneficiaries and assets when estate is selected', async () => {
      const user = userEvent.setup();
      render(<WillTemplate onDataChange={mockOnDataChange} />);

      const selectButton = screen.getByTestId('mock-select-estate');
      await user.click(selectButton);

      expect(mockOnDataChange).toHaveBeenCalled();
      const lastCall = mockOnDataChange.mock.calls[mockOnDataChange.mock.calls.length - 1][0];
      expect(lastCall.linkedEstate).toBeTruthy();
      expect(lastCall.beneficiaries.length).toBe(2);
      expect(lastCall.assets.length).toBe(1);
    });
  });

  describe('Read-Only Mode', () => {
    test('disables all inputs in read-only mode', () => {
      render(<WillTemplate onDataChange={mockOnDataChange} readOnly />);

      // Get all input and select elements
      const inputs = screen.getAllByRole('textbox');
      inputs.forEach(input => {
        expect(input).toBeDisabled();
      });

      // Marital status select should also be disabled
      const selects = screen.getAllByRole('combobox');
      selects.forEach(select => {
        expect(select).toBeDisabled();
      });
    });

    test('shows linked estate info in read-only mode when estate is linked', () => {
      const initialData = {
        linkedEstate: { name: 'My Family Estate' },
        beneficiaries: [{ id: 1, firstName: 'Alice', lastName: 'Smith', percentage: 100 }],
        assets: [{ id: 1, description: 'House', type: 'real_estate' }],
        testator: { firstName: 'John', lastName: 'Doe', dateOfBirth: '', address: '', city: '', state: '', country: '', maritalStatus: 'single' },
        executor: { firstName: '', lastName: '', relationship: '', address: '', phone: '', email: '' },
        alternateExecutor: { firstName: '', lastName: '', relationship: '', address: '', phone: '', email: '' },
        guardians: { primary: { firstName: '', lastName: '', relationship: '', address: '' }, alternate: { firstName: '', lastName: '', relationship: '', address: '' } },
        hasMinorChildren: false,
        specialInstructions: '',
        witnessCount: 2,
        notarizationRequired: false
      };

      render(
        <WillTemplate
          initialData={initialData}
          onDataChange={mockOnDataChange}
          readOnly
        />
      );

      expect(screen.getByText('Linked Estate')).toBeInTheDocument();
      expect(screen.getByText(/My Family Estate/)).toBeInTheDocument();
    });
  });

  describe('Profile Pre-fill', () => {
    test('pre-fills testator info from profile', () => {
      const profile = {
        firstName: 'Jane',
        lastName: 'Smith',
        address: '123 Main St',
        city: 'Springfield',
        state: 'IL',
        country: 'USA'
      };

      render(
        <WillTemplate
          profile={profile}
          onDataChange={mockOnDataChange}
        />
      );

      expect(screen.getByDisplayValue('Jane')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Smith')).toBeInTheDocument();
      expect(screen.getByDisplayValue('123 Main St')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Springfield')).toBeInTheDocument();
    });
  });

  describe('Jurisdiction Rules', () => {
    test('shows jurisdiction requirements when rules are provided', () => {
      const jurisdictionRules = {
        witnessCount: 3,
        notarizationRequired: true
      };

      render(
        <WillTemplate
          jurisdictionRules={jurisdictionRules}
          onDataChange={mockOnDataChange}
        />
      );

      expect(screen.getByText('Jurisdiction Requirements')).toBeInTheDocument();
      expect(screen.getByText(/This will requires 3 witnesses/)).toBeInTheDocument();
      expect(screen.getByText('Notarization is required in your jurisdiction')).toBeInTheDocument();
    });

    test('does not show jurisdiction section when no rules provided', () => {
      render(<WillTemplate onDataChange={mockOnDataChange} />);

      expect(screen.queryByText('Jurisdiction Requirements')).not.toBeInTheDocument();
    });
  });

  describe('Section Expand/Collapse', () => {
    test('toggles guardian section expansion', async () => {
      const user = userEvent.setup();
      render(<WillTemplate onDataChange={mockOnDataChange} />);

      const guardianHeader = screen.getByText('Guardian for Minor Children');

      // Guardians section starts collapsed by default
      expect(screen.queryByText('I have minor children who need a guardian')).not.toBeInTheDocument();

      // Expand
      await user.click(guardianHeader);

      await waitFor(() => {
        expect(screen.getByText('I have minor children who need a guardian')).toBeInTheDocument();
      });
    });

    test('toggles special instructions section', async () => {
      const user = userEvent.setup();
      render(<WillTemplate onDataChange={mockOnDataChange} />);

      const specialHeader = screen.getByText('Special Instructions');

      // Starts collapsed
      expect(screen.queryByText(/Add any special requests/)).not.toBeInTheDocument();

      // Expand
      await user.click(specialHeader);

      await waitFor(() => {
        expect(screen.getByText(/Add any special requests/)).toBeInTheDocument();
      });
    });
  });

  describe('Guardian Section', () => {
    test('shows guardian fields when minor children checkbox is checked', async () => {
      const user = userEvent.setup();
      render(<WillTemplate onDataChange={mockOnDataChange} />);

      // Expand guardian section
      await user.click(screen.getByText('Guardian for Minor Children'));

      await waitFor(() => {
        expect(screen.getByText('I have minor children who need a guardian')).toBeInTheDocument();
      });

      // Check the checkbox
      const checkbox = screen.getByRole('checkbox');
      await user.click(checkbox);

      await waitFor(() => {
        expect(screen.getByText('Guardian First Name *')).toBeInTheDocument();
        expect(screen.getByText('Guardian Last Name *')).toBeInTheDocument();
      });
    });
  });
});
