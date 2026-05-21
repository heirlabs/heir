import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import EstateSelector from '../EstateSelector';

// Mock react-router-dom (Link is used in the component)
vi.mock('react-router-dom', () => ({
  Link: ({ children, to, ...props }) => (
    <a href={to} {...props}>{children}</a>
  )
}));

// Create mock functions at module scope using vi.hoisted
const mockCheckSession = vi.hoisted(() => vi.fn());
const mockSetUser = vi.hoisted(() => vi.fn());
const mockGetContracts = vi.hoisted(() => vi.fn());

vi.mock('../../../services/vault', () => ({
  VaultService: {
    checkSession: mockCheckSession,
    setUser: mockSetUser,
    getContracts: mockGetContracts
  }
}));

// Mock lucide-react icons
vi.mock('lucide-react', () => ({
  Link2: (props) => <div data-testid="icon-link2" {...props} />,
  AlertCircle: (props) => <div data-testid="icon-alert" {...props} />,
  Check: (props) => <div data-testid="icon-check" {...props} />,
  ChevronDown: (props) => <div data-testid="icon-chevron-down" {...props} />,
  ChevronRight: (props) => <div data-testid="icon-chevron-right" {...props} />,
  Plus: (props) => <div data-testid="icon-plus" {...props} />,
  FileText: (props) => <div data-testid="icon-file-text" {...props} />,
  Users: (props) => <div data-testid="icon-users" {...props} />,
  DollarSign: (props) => <div data-testid="icon-dollar" {...props} />,
  RefreshCw: (props) => <div data-testid="icon-refresh" {...props} />
}));

const mockEstates = [
  {
    id: 'estate-1',
    name: 'Family Estate',
    contractAddress: '0x1234567890abcdef1234567890abcdef12345678',
    network: 'ethereum',
    isDraft: false,
    config: {
      beneficiaries: [
        { name: 'Alice', sharePercent: 50 },
        { name: 'Bob', sharePercent: 50 }
      ],
      assets: [
        { description: 'House', type: 'real_estate' }
      ]
    }
  },
  {
    id: 'estate-2',
    name: 'Draft Estate',
    isDraft: true,
    beneficiaries: [
      { name: 'Charlie', sharePercent: 100 }
    ],
    assets: []
  }
];

describe('EstateSelector', () => {
  const mockOnEstateSelect = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Loading State', () => {
    test('shows loading indicator while fetching estates', () => {
      // Set up a promise that never resolves to keep loading state
      mockCheckSession.mockReturnValue(new Promise(() => {}));

      render(
        <EstateSelector
          onEstateSelect={mockOnEstateSelect}
          documentType="will"
        />
      );

      expect(screen.getByText('Loading your estates...')).toBeInTheDocument();
    });
  });

  describe('Error State', () => {
    test('shows error when user is not authenticated', async () => {
      mockCheckSession.mockResolvedValue(null);

      render(
        <EstateSelector
          onEstateSelect={mockOnEstateSelect}
          documentType="will"
        />
      );

      await waitFor(() => {
        expect(screen.getByText('Unable to Load Estates')).toBeInTheDocument();
      });
      expect(screen.getByText('Please log in to view your estates')).toBeInTheDocument();
      expect(screen.getByText('Try Again')).toBeInTheDocument();
    });

    test('shows error when loading estates fails', async () => {
      mockCheckSession.mockResolvedValue({ id: 'user-1' });
      mockGetContracts.mockRejectedValue(new Error('Network error'));

      render(
        <EstateSelector
          onEstateSelect={mockOnEstateSelect}
          documentType="will"
        />
      );

      await waitFor(() => {
        expect(screen.getByText('Unable to Load Estates')).toBeInTheDocument();
      });
      expect(screen.getByText('Failed to load your estates')).toBeInTheDocument();
    });
  });

  describe('Empty Estates', () => {
    test('shows prompt to create estate when no estates exist', async () => {
      mockCheckSession.mockResolvedValue({ id: 'user-1' });
      mockGetContracts.mockResolvedValue({ contracts: [], drafts: [] });

      render(
        <EstateSelector
          onEstateSelect={mockOnEstateSelect}
          documentType="will"
        />
      );

      await waitFor(() => {
        expect(screen.getByText('No Estates Found')).toBeInTheDocument();
      });

      expect(screen.getByText(/You need to create an estate first/)).toBeInTheDocument();
      expect(screen.getByText('Create Your First Estate')).toBeInTheDocument();
    });

    test('displays correct document type in empty state message', async () => {
      mockCheckSession.mockResolvedValue({ id: 'user-1' });
      mockGetContracts.mockResolvedValue({ contracts: [], drafts: [] });

      render(
        <EstateSelector
          onEstateSelect={mockOnEstateSelect}
          documentType="trust"
        />
      );

      await waitFor(() => {
        expect(screen.getByText(/before generating a trust/)).toBeInTheDocument();
      });
    });
  });

  describe('Renders with Estates', () => {
    test('renders estate list after loading', async () => {
      mockCheckSession.mockResolvedValue({ id: 'user-1' });
      mockGetContracts.mockResolvedValue({
        contracts: [mockEstates[0]],
        drafts: [mockEstates[1]]
      });

      render(
        <EstateSelector
          onEstateSelect={mockOnEstateSelect}
          documentType="will"
        />
      );

      await waitFor(() => {
        expect(screen.getByText('Family Estate')).toBeInTheDocument();
      });

      expect(screen.getByText('Draft Estate')).toBeInTheDocument();
      expect(screen.getByText('LINK TO ESTATE')).toBeInTheDocument();
    });

    test('shows deployed and draft status badges', async () => {
      mockCheckSession.mockResolvedValue({ id: 'user-1' });
      mockGetContracts.mockResolvedValue({
        contracts: [mockEstates[0]],
        drafts: [mockEstates[1]]
      });

      render(
        <EstateSelector
          onEstateSelect={mockOnEstateSelect}
          documentType="will"
        />
      );

      await waitFor(() => {
        expect(screen.getByText('DEPLOYED')).toBeInTheDocument();
      });
      expect(screen.getByText('DRAFT')).toBeInTheDocument();
    });

    test('shows beneficiary and asset counts', async () => {
      mockCheckSession.mockResolvedValue({ id: 'user-1' });
      mockGetContracts.mockResolvedValue({
        contracts: [mockEstates[0]],
        drafts: []
      });

      render(
        <EstateSelector
          onEstateSelect={mockOnEstateSelect}
          documentType="will"
        />
      );

      await waitFor(() => {
        expect(screen.getByText('2 beneficiaries')).toBeInTheDocument();
      });
      expect(screen.getByText('1 asset')).toBeInTheDocument();
    });
  });

  describe('Estate Selection', () => {
    test('calls onEstateSelect when estate is clicked', async () => {
      const user = userEvent.setup();
      mockCheckSession.mockResolvedValue({ id: 'user-1' });
      mockGetContracts.mockResolvedValue({
        contracts: [mockEstates[0]],
        drafts: []
      });

      render(
        <EstateSelector
          onEstateSelect={mockOnEstateSelect}
          documentType="will"
        />
      );

      await waitFor(() => {
        expect(screen.getByText('Family Estate')).toBeInTheDocument();
      });

      await user.click(screen.getByText('Family Estate'));

      expect(mockOnEstateSelect).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'estate-1',
          name: 'Family Estate',
          isDraft: false,
          contractAddress: '0x1234567890abcdef1234567890abcdef12345678',
          network: 'ethereum'
        })
      );
    });

    test('shows checkmark on selected estate', async () => {
      const user = userEvent.setup();
      mockCheckSession.mockResolvedValue({ id: 'user-1' });
      mockGetContracts.mockResolvedValue({
        contracts: [mockEstates[0]],
        drafts: []
      });

      render(
        <EstateSelector
          onEstateSelect={mockOnEstateSelect}
          documentType="will"
        />
      );

      await waitFor(() => {
        expect(screen.getByText('Family Estate')).toBeInTheDocument();
      });

      await user.click(screen.getByText('Family Estate'));

      // After selecting, a check icon should appear
      await waitFor(() => {
        expect(screen.getByText('Estate Linked - Data Preview')).toBeInTheDocument();
      });
    });
  });

  describe('Expand/Collapse', () => {
    test('toggles expansion when header is clicked', async () => {
      const user = userEvent.setup();
      mockCheckSession.mockResolvedValue({ id: 'user-1' });
      mockGetContracts.mockResolvedValue({
        contracts: [mockEstates[0]],
        drafts: []
      });

      render(
        <EstateSelector
          onEstateSelect={mockOnEstateSelect}
          documentType="will"
        />
      );

      await waitFor(() => {
        expect(screen.getByText('Family Estate')).toBeInTheDocument();
      });

      // Initially expanded - collapse it
      const headerButton = screen.getByText('LINK TO ESTATE');
      await user.click(headerButton);

      // Estate list should be hidden
      expect(screen.queryByText('Family Estate')).not.toBeInTheDocument();

      // Expand again
      await user.click(headerButton);

      await waitFor(() => {
        expect(screen.getByText('Family Estate')).toBeInTheDocument();
      });
    });
  });
});
