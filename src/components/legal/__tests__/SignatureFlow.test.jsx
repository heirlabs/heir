import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import SignatureFlow from '../SignatureFlow';

// Mock react-router-dom
const mockNavigate = vi.fn();
vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  useParams: () => ({ documentId: 'test-doc-123' })
}));

// Mock OpenSignService
vi.mock('../../services/opensign', () => ({
  OpenSignService: {
    createSignatureRequest: vi.fn().mockResolvedValue({ opensignId: 'sig-1', signatureUrl: 'https://sign.example.com' }),
    getSignatureStatus: vi.fn().mockResolvedValue({ status: 'pending', signers: [] }),
    resendSignatureRequest: vi.fn().mockResolvedValue({}),
    cancelSignatureRequest: vi.fn().mockResolvedValue({})
  }
}));

// Mock LegalDocumentsService
vi.mock('../../services/legalDocuments', () => ({
  LegalDocumentsService: {
    getDocument: vi.fn().mockResolvedValue({
      id: 'test-doc-123',
      name: 'My Will',
      status: 'draft',
      type: 'will'
    }),
    getDocuments: vi.fn().mockResolvedValue({ documents: [] })
  }
}));

// Mock rateLimit utilities
vi.mock('../../utils/rateLimit', () => ({
  rateLimitedApiCall: vi.fn((key, fn) => fn()),
  pollingRateLimiter: {}
}));

// Mock lucide-react icons
vi.mock('lucide-react', () => ({
  Send: (props) => <div data-testid="icon-send" {...props} />,
  User: (props) => <div data-testid="icon-user" {...props} />,
  Mail: (props) => <div data-testid="icon-mail" {...props} />,
  Plus: (props) => <div data-testid="icon-plus" {...props} />,
  Trash2: (props) => <div data-testid="icon-trash" {...props} />,
  CheckCircle: (props) => <div data-testid="icon-check-circle" {...props} />,
  Clock: (props) => <div data-testid="icon-clock" {...props} />,
  AlertCircle: (props) => <div data-testid="icon-alert-circle" {...props} />,
  ArrowLeft: (props) => <div data-testid="icon-arrow-left" {...props} />,
  RefreshCw: (props) => <div data-testid="icon-refresh" {...props} />
}));

describe('SignatureFlow', () => {
  const mockOnComplete = vi.fn();
  const mockOnCancel = vi.fn();

  const draftDocument = {
    id: 'test-doc-123',
    name: 'My Will',
    status: 'draft',
    type: 'will'
  };

  const pendingDocument = {
    id: 'test-doc-123',
    name: 'My Will',
    status: 'pending_signature',
    type: 'will'
  };

  const signedDocument = {
    id: 'test-doc-123',
    name: 'My Will',
    status: 'signed',
    type: 'will'
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Signer Form (Draft Document)', () => {
    test('renders signer form when document is draft', () => {
      render(
        <SignatureFlow
          document={draftDocument}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      expect(screen.getByText('Send for E-Signature')).toBeInTheDocument();
      expect(screen.getByText('Signers')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Full Name')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('email@example.com')).toBeInTheDocument();
    });

    test('can add and remove signers', async () => {
      const user = userEvent.setup();
      render(
        <SignatureFlow
          document={draftDocument}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      // Initially 1 signer
      expect(screen.getAllByText(/Signer \d+/)).toHaveLength(1);

      // Add a signer
      const addButton = screen.getByText('Add Another Signer');
      await user.click(addButton);

      expect(screen.getAllByText(/Signer \d+/)).toHaveLength(2);

      // Remove button should be visible when more than 1 signer
      const trashIcons = screen.getAllByTestId('icon-trash');
      expect(trashIcons.length).toBeGreaterThan(0);

      // Remove the second signer by clicking its trash button
      await user.click(trashIcons[trashIcons.length - 1]);

      expect(screen.getAllByText(/Signer \d+/)).toHaveLength(1);
    });

    test('validates empty email shows error', async () => {
      const user = userEvent.setup();
      render(
        <SignatureFlow
          document={draftDocument}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      // Fill name but leave email empty
      const nameInput = screen.getByPlaceholderText('Full Name');
      await user.type(nameInput, 'John Doe');

      // Click send
      const sendButton = screen.getByText('Send for Signature');
      await user.click(sendButton);

      await waitFor(() => {
        expect(screen.getByText('Please enter a valid email for all signers')).toBeInTheDocument();
      });
    });

    test('validates invalid email like "@" shows error', async () => {
      const user = userEvent.setup();
      render(
        <SignatureFlow
          document={draftDocument}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      const nameInput = screen.getByPlaceholderText('Full Name');
      await user.type(nameInput, 'John Doe');

      const emailInput = screen.getByPlaceholderText('email@example.com');
      await user.type(emailInput, '@');

      const sendButton = screen.getByText('Send for Signature');
      await user.click(sendButton);

      await waitFor(() => {
        expect(screen.getByText('Please enter a valid email for all signers')).toBeInTheDocument();
      });
    });

    test('validates invalid email like "a@" shows error', async () => {
      const user = userEvent.setup();
      render(
        <SignatureFlow
          document={draftDocument}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      const nameInput = screen.getByPlaceholderText('Full Name');
      await user.type(nameInput, 'John Doe');

      const emailInput = screen.getByPlaceholderText('email@example.com');
      await user.type(emailInput, 'a@');

      const sendButton = screen.getByText('Send for Signature');
      await user.click(sendButton);

      await waitFor(() => {
        expect(screen.getByText('Please enter a valid email for all signers')).toBeInTheDocument();
      });
    });

    test('validates valid email passes', async () => {
      const user = userEvent.setup();
      render(
        <SignatureFlow
          document={draftDocument}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      const nameInput = screen.getByPlaceholderText('Full Name');
      await user.type(nameInput, 'John Doe');

      const emailInput = screen.getByPlaceholderText('email@example.com');
      await user.type(emailInput, 'john@example.com');

      const sendButton = screen.getByText('Send for Signature');
      await user.click(sendButton);

      // Should NOT show email validation error
      await waitFor(() => {
        expect(screen.queryByText('Please enter a valid email for all signers')).not.toBeInTheDocument();
      });
    });

    test('validates empty name shows error', async () => {
      const user = userEvent.setup();
      render(
        <SignatureFlow
          document={draftDocument}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      // Fill email but leave name empty
      const emailInput = screen.getByPlaceholderText('email@example.com');
      await user.type(emailInput, 'john@example.com');

      const sendButton = screen.getByText('Send for Signature');
      await user.click(sendButton);

      await waitFor(() => {
        expect(screen.getByText('Please enter a name for all signers')).toBeInTheDocument();
      });
    });
  });

  describe('Pending Signature Status View', () => {
    test('shows pending signature status view', () => {
      render(
        <SignatureFlow
          document={pendingDocument}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      expect(screen.getByText('Awaiting Signatures')).toBeInTheDocument();
      expect(screen.getByText(/This document has been sent for signature/)).toBeInTheDocument();
      expect(screen.getByText('Signature Status')).toBeInTheDocument();
      expect(screen.getByText('Refresh Status')).toBeInTheDocument();
      expect(screen.getByText('Cancel Request')).toBeInTheDocument();
    });
  });

  describe('Signed Success View', () => {
    test('shows signed success view', () => {
      render(
        <SignatureFlow
          document={signedDocument}
          onComplete={mockOnComplete}
          onCancel={mockOnCancel}
        />
      );

      expect(screen.getByText('Document Signed!')).toBeInTheDocument();
      expect(screen.getByText(/All parties have signed the document/)).toBeInTheDocument();
      expect(screen.getByText('Back to Documents')).toBeInTheDocument();
    });
  });
});
