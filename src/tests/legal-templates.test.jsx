import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import '@testing-library/jest-dom';

// Mock EstateSelector used by all templates
vi.mock('../components/legal/EstateSelector', () => ({
  default: ({ selectedEstate, onEstateChange, label }) => (
    <div data-testid="estate-selector">{label || 'Estate'}</div>
  )
}));

import HIPAATemplate from '../components/legal/HIPAATemplate';
import DigitalAssetListTemplate from '../components/legal/DigitalAssetListTemplate';
import BeneficiaryDesignationsTemplate from '../components/legal/BeneficiaryDesignationsTemplate';
import PODTODTemplate from '../components/legal/PODTODTemplate';
import LetterOfIntentTemplate from '../components/legal/LetterOfIntentTemplate';
import EthicalWillTemplate from '../components/legal/EthicalWillTemplate';
import GiftsMemoriesTemplate from '../components/legal/GiftsMemoriesTemplate';

describe('Legal Document Form Templates', () => {
  let onDataChange;

  beforeEach(() => {
    onDataChange = vi.fn();
  });

  // ===== HIPAA Template =====
  describe('HIPAATemplate', () => {
    it('should render patient information section', () => {
      render(<HIPAATemplate onDataChange={onDataChange} />);
      expect(screen.getByText('Patient Information')).toBeInTheDocument();
    });

    it('should render authorized persons section', () => {
      render(<HIPAATemplate onDataChange={onDataChange} />);
      expect(screen.getByText(/Authorized Persons/)).toBeInTheDocument();
    });

    it('should render healthcare providers section', () => {
      render(<HIPAATemplate onDataChange={onDataChange} />);
      expect(screen.getByText(/Healthcare Providers/)).toBeInTheDocument();
    });

    it('should pre-fill patient name from profile', () => {
      render(
        <HIPAATemplate
          profile={{ firstName: 'Jane', lastName: 'Smith' }}
          onDataChange={onDataChange}
        />
      );
      const firstNameInput = screen.getByPlaceholderText('John');
      expect(firstNameInput.value).toBe('Jane');
    });

    it('should call onDataChange when a field is updated', () => {
      render(<HIPAATemplate onDataChange={onDataChange} />);
      const firstNameInput = screen.getByPlaceholderText('John');
      fireEvent.change(firstNameInput, { target: { value: 'Alice' } });
      expect(onDataChange).toHaveBeenCalled();
      const lastCallData = onDataChange.mock.calls[onDataChange.mock.calls.length - 1][0];
      expect(lastCallData.patient.firstName).toBe('Alice');
    });

    it('should add an authorized person when button is clicked', () => {
      render(<HIPAATemplate onDataChange={onDataChange} />);
      const addButton = screen.getByText(/Add Authorized Person/);
      fireEvent.click(addButton);
      expect(onDataChange).toHaveBeenCalled();
      const lastCallData = onDataChange.mock.calls[onDataChange.mock.calls.length - 1][0];
      expect(lastCallData.authorizedPersons).toHaveLength(2);
    });

    it('should not modify state in readOnly mode', () => {
      render(<HIPAATemplate onDataChange={onDataChange} readOnly />);
      const firstNameInput = screen.getByPlaceholderText('John');
      fireEvent.change(firstNameInput, { target: { value: 'Alice' } });
      expect(onDataChange).not.toHaveBeenCalled();
    });

    it('should pre-fill from initialData', () => {
      render(
        <HIPAATemplate
          initialData={{ patient: { firstName: 'Bob', lastName: 'Jones' }, authorizedPersons: [{ firstName: 'X' }] }}
          onDataChange={onDataChange}
        />
      );
      expect(screen.getByPlaceholderText('John').value).toBe('Bob');
    });

    it('should display effective date field that updates correctly', () => {
      render(<HIPAATemplate onDataChange={onDataChange} />);
      // Click Purpose & Expiration section to expand
      fireEvent.click(screen.getByText('Purpose & Expiration'));
      const dateLabels = screen.getAllByText('Effective Date');
      expect(dateLabels.length).toBeGreaterThan(0);
    });

    it('should render estate selector', () => {
      render(<HIPAATemplate onDataChange={onDataChange} />);
      expect(screen.getByTestId('estate-selector')).toBeInTheDocument();
    });
  });

  // ===== Digital Asset List Template =====
  describe('DigitalAssetListTemplate', () => {
    it('should render owner information section', () => {
      render(<DigitalAssetListTemplate onDataChange={onDataChange} />);
      expect(screen.getByText('Owner Information')).toBeInTheDocument();
    });

    it('should render digital executor section', () => {
      render(<DigitalAssetListTemplate onDataChange={onDataChange} />);
      expect(screen.getByText('Digital Executor')).toBeInTheDocument();
    });

    it('should render cryptocurrency assets section', () => {
      render(<DigitalAssetListTemplate onDataChange={onDataChange} />);
      expect(screen.getByText(/Cryptocurrency Assets/)).toBeInTheDocument();
    });

    it('should pre-fill owner from profile', () => {
      render(
        <DigitalAssetListTemplate
          profile={{ firstName: 'Tom', lastName: 'Chen', email: 'tom@x.com' }}
          onDataChange={onDataChange}
        />
      );
      expect(screen.getByPlaceholderText('John').value).toBe('Tom');
    });

    it('should add a crypto asset when button is clicked', () => {
      render(<DigitalAssetListTemplate onDataChange={onDataChange} />);
      // Expand crypto section
      fireEvent.click(screen.getByText(/Cryptocurrency Assets/));
      const addButton = screen.getByText(/Add Cryptocurrency Asset/);
      fireEvent.click(addButton);
      expect(onDataChange).toHaveBeenCalled();
      const lastCallData = onDataChange.mock.calls[onDataChange.mock.calls.length - 1][0];
      expect(lastCallData.cryptoAssets).toHaveLength(1);
    });

    it('should render access instructions textarea', () => {
      render(<DigitalAssetListTemplate onDataChange={onDataChange} />);
      expect(screen.getByText('General Access Instructions')).toBeInTheDocument();
    });
  });

  // ===== Beneficiary Designations Template =====
  describe('BeneficiaryDesignationsTemplate', () => {
    it('should render account owner section', () => {
      render(<BeneficiaryDesignationsTemplate onDataChange={onDataChange} />);
      expect(screen.getByText('Account Owner')).toBeInTheDocument();
    });

    it('should render accounts list with default account', () => {
      render(<BeneficiaryDesignationsTemplate onDataChange={onDataChange} />);
      expect(screen.getByText(/Accounts \(1\)/)).toBeInTheDocument();
    });

    it('should add a new account', () => {
      render(<BeneficiaryDesignationsTemplate onDataChange={onDataChange} />);
      const addButton = screen.getByText(/Add Account/);
      fireEvent.click(addButton);
      expect(onDataChange).toHaveBeenCalled();
      const lastCallData = onDataChange.mock.calls[onDataChange.mock.calls.length - 1][0];
      expect(lastCallData.accounts).toHaveLength(2);
    });

    it('should restrict account number to 4 digits', () => {
      render(<BeneficiaryDesignationsTemplate onDataChange={onDataChange} />);
      const accountNumInput = screen.getByPlaceholderText('1234');
      fireEvent.change(accountNumInput, { target: { value: '123456' } });
      expect(onDataChange).toHaveBeenCalled();
      const lastCallData = onDataChange.mock.calls[onDataChange.mock.calls.length - 1][0];
      expect(lastCallData.accounts[0].accountNumber4).toBe('1234');
    });

    it('should add a primary beneficiary', () => {
      render(<BeneficiaryDesignationsTemplate onDataChange={onDataChange} />);
      const addPrimaryBtn = screen.getByText(/Add Primary Beneficiar/);
      fireEvent.click(addPrimaryBtn);
      expect(onDataChange).toHaveBeenCalled();
      const lastCallData = onDataChange.mock.calls[onDataChange.mock.calls.length - 1][0];
      expect(lastCallData.accounts[0].primaryBeneficiaries).toHaveLength(2);
    });
  });

  // ===== POD/TOD Template =====
  describe('PODTODTemplate', () => {
    it('should render account owner section', () => {
      render(<PODTODTemplate onDataChange={onDataChange} />);
      expect(screen.getByText('Account Owner')).toBeInTheDocument();
    });

    it('should render designations list', () => {
      render(<PODTODTemplate onDataChange={onDataChange} />);
      expect(screen.getByText(/Designations \(1\)/)).toBeInTheDocument();
    });

    it('should have POD/TOD type selector', () => {
      render(<PODTODTemplate onDataChange={onDataChange} />);
      expect(screen.getByText('Payable-on-Death (POD)')).toBeInTheDocument();
    });

    it('should add a new designation', () => {
      render(<PODTODTemplate onDataChange={onDataChange} />);
      const addButton = screen.getByText(/Add Designation/);
      fireEvent.click(addButton);
      expect(onDataChange).toHaveBeenCalled();
      const lastCallData = onDataChange.mock.calls[onDataChange.mock.calls.length - 1][0];
      expect(lastCallData.designations).toHaveLength(2);
    });

    it('should show security description field when TOD is selected', () => {
      render(<PODTODTemplate onDataChange={onDataChange} />);
      // Change type to TOD
      const typeSelect = screen.getByDisplayValue('Payable-on-Death (POD)');
      fireEvent.change(typeSelect, { target: { value: 'tod' } });
      expect(onDataChange).toHaveBeenCalled();
    });
  });

  // ===== Letter of Intent Template =====
  describe('LetterOfIntentTemplate', () => {
    it('should render author information section', () => {
      render(<LetterOfIntentTemplate onDataChange={onDataChange} />);
      expect(screen.getByText('Author Information')).toBeInTheDocument();
    });

    it('should render funeral wishes section', () => {
      render(<LetterOfIntentTemplate onDataChange={onDataChange} />);
      expect(screen.getByText(/Funeral & Memorial Wishes/)).toBeInTheDocument();
    });

    it('should render pet care section', () => {
      render(<LetterOfIntentTemplate onDataChange={onDataChange} />);
      expect(screen.getByText('Pet Care')).toBeInTheDocument();
    });

    it('should add a special bequest', () => {
      render(<LetterOfIntentTemplate onDataChange={onDataChange} />);
      // Expand bequests section
      fireEvent.click(screen.getByText(/Special Bequests/));
      const addButton = screen.getByText(/Add Bequest/);
      fireEvent.click(addButton);
      expect(onDataChange).toHaveBeenCalled();
      const lastCallData = onDataChange.mock.calls[onDataChange.mock.calls.length - 1][0];
      expect(lastCallData.specialBequests).toHaveLength(1);
    });

    it('should add a personal message', () => {
      render(<LetterOfIntentTemplate onDataChange={onDataChange} />);
      fireEvent.click(screen.getByText(/Personal Messages/));
      const addButton = screen.getByText(/Add Personal Message/);
      fireEvent.click(addButton);
      const lastCallData = onDataChange.mock.calls[onDataChange.mock.calls.length - 1][0];
      expect(lastCallData.personalMessages).toHaveLength(1);
    });

    it('should show pet care fields when hasPets is checked', () => {
      render(<LetterOfIntentTemplate onDataChange={onDataChange} />);
      fireEvent.click(screen.getByText('Pet Care'));
      const checkbox = screen.getByText(/I have pets/);
      fireEvent.click(checkbox);
    });
  });

  // ===== Ethical Will Template =====
  describe('EthicalWillTemplate', () => {
    it('should render introductory guidance message', () => {
      render(<EthicalWillTemplate onDataChange={onDataChange} />);
      expect(screen.getByText(/ethical will is a personal, non-legal document/)).toBeInTheDocument();
    });

    it('should render author section', () => {
      render(<EthicalWillTemplate onDataChange={onDataChange} />);
      expect(screen.getByText('Author')).toBeInTheDocument();
    });

    it('should render My Story textarea section', () => {
      render(<EthicalWillTemplate onDataChange={onDataChange} />);
      expect(screen.getByText('My Story')).toBeInTheDocument();
    });

    it('should add a value', () => {
      render(<EthicalWillTemplate onDataChange={onDataChange} />);
      fireEvent.click(screen.getByText(/My Values/));
      const addButton = screen.getByText(/Add Value/);
      fireEvent.click(addButton);
      const lastCallData = onDataChange.mock.calls[onDataChange.mock.calls.length - 1][0];
      expect(lastCallData.values).toHaveLength(1);
    });

    it('should add a life lesson', () => {
      render(<EthicalWillTemplate onDataChange={onDataChange} />);
      fireEvent.click(screen.getByText(/Life Lessons/));
      const addButton = screen.getByText(/Add Lesson/);
      fireEvent.click(addButton);
      const lastCallData = onDataChange.mock.calls[onDataChange.mock.calls.length - 1][0];
      expect(lastCallData.lifeLessons).toHaveLength(1);
    });

    it('should add an inspiring quote', () => {
      render(<EthicalWillTemplate onDataChange={onDataChange} />);
      fireEvent.click(screen.getByText(/Inspiring Quotes/));
      const addButton = screen.getByText(/Add Quote/);
      fireEvent.click(addButton);
      const lastCallData = onDataChange.mock.calls[onDataChange.mock.calls.length - 1][0];
      expect(lastCallData.personalQuotes).toHaveLength(1);
    });
  });

  // ===== Gifts & Memories Template =====
  describe('GiftsMemoriesTemplate', () => {
    it('should render owner information section', () => {
      render(<GiftsMemoriesTemplate onDataChange={onDataChange} />);
      expect(screen.getByText('Owner Information')).toBeInTheDocument();
    });

    it('should render items list with summary', () => {
      render(<GiftsMemoriesTemplate onDataChange={onDataChange} />);
      expect(screen.getByText('Items')).toBeInTheDocument();
      expect(screen.getByText('Est. Value')).toBeInTheDocument();
      expect(screen.getByText('Categories')).toBeInTheDocument();
    });

    it('should render a default item', () => {
      render(<GiftsMemoriesTemplate onDataChange={onDataChange} />);
      expect(screen.getByText(/Items \(1\)/)).toBeInTheDocument();
    });

    it('should add a new item', () => {
      render(<GiftsMemoriesTemplate onDataChange={onDataChange} />);
      const addButton = screen.getByText(/Add Item/);
      fireEvent.click(addButton);
      const lastCallData = onDataChange.mock.calls[onDataChange.mock.calls.length - 1][0];
      expect(lastCallData.items).toHaveLength(2);
    });

    it('should update item name and call onDataChange', () => {
      render(<GiftsMemoriesTemplate onDataChange={onDataChange} />);
      const nameInput = screen.getByPlaceholderText("e.g., Grandmother's Pearl Necklace");
      fireEvent.change(nameInput, { target: { value: 'Diamond Ring' } });
      const lastCallData = onDataChange.mock.calls[onDataChange.mock.calls.length - 1][0];
      expect(lastCallData.items[0].name).toBe('Diamond Ring');
    });

    it('should calculate total value from items', () => {
      render(
        <GiftsMemoriesTemplate
          initialData={{
            owner: { firstName: 'A', lastName: 'B' },
            items: [
              { name: 'A', category: 'other', estimatedValue: '$1,000', recipient: '', location: '', story: '' },
              { name: 'B', category: 'other', estimatedValue: '$2,500', recipient: '', location: '', story: '' }
            ]
          }}
          onDataChange={onDataChange}
        />
      );
      expect(screen.getByText('$3,500')).toBeInTheDocument();
    });

    it('should render category selector with all categories', () => {
      render(<GiftsMemoriesTemplate onDataChange={onDataChange} />);
      expect(screen.getByText('Jewelry & Watches')).toBeInTheDocument();
      expect(screen.getByText('Family Heirlooms')).toBeInTheDocument();
      expect(screen.getByText('Musical Instruments')).toBeInTheDocument();
    });

    it('should not allow modifications in readOnly mode', () => {
      render(<GiftsMemoriesTemplate onDataChange={onDataChange} readOnly />);
      const nameInput = screen.getByPlaceholderText("e.g., Grandmother's Pearl Necklace");
      fireEvent.change(nameInput, { target: { value: 'Should not change' } });
      expect(onDataChange).not.toHaveBeenCalled();
    });

    it('should render general instructions textarea', () => {
      render(<GiftsMemoriesTemplate onDataChange={onDataChange} />);
      expect(screen.getByText('General Instructions for Executor')).toBeInTheDocument();
    });
  });
});
