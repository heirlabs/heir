import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import '../../styles/filings.css';
import { 
  Building2, User, MapPin, Phone, Mail, Hash, Calendar,
  Plus, Trash2, ChevronDown, ChevronUp, Info, AlertCircle,
  HelpCircle, Check
} from 'lucide-react';

// Field schemas for different filing types
const FIELD_SCHEMAS = {
  // US LLC Formation
  llc_formation: {
    sections: [
      {
        id: 'entity',
        title: 'Entity Information',
        icon: Building2,
        fields: [
          { id: 'entityName', label: 'LLC Name', type: 'text', required: true, placeholder: 'Enter LLC name (must end with LLC, L.L.C., etc.)', help: 'Must include LLC designation' },
          { id: 'purpose', label: 'Business Purpose', type: 'textarea', required: false, placeholder: 'Describe the business activities', default: 'To engage in any lawful act or activity.' },
          { id: 'managementType', label: 'Management Type', type: 'select', required: true, options: [
            { value: 'member-managed', label: 'Member-Managed' },
            { value: 'manager-managed', label: 'Manager-Managed' }
          ], help: 'Member-managed: All members participate. Manager-managed: Designated managers run operations.' }
        ]
      },
      {
        id: 'organizer',
        title: 'Organizer Information',
        icon: User,
        fields: [
          { id: 'organizer.name.firstName', label: 'First Name', type: 'text', required: true },
          { id: 'organizer.name.lastName', label: 'Last Name', type: 'text', required: true },
          { id: 'organizer.address.street1', label: 'Street Address', type: 'text', required: true },
          { id: 'organizer.address.city', label: 'City', type: 'text', required: true },
          { id: 'organizer.address.state', label: 'State', type: 'state', required: true },
          { id: 'organizer.address.zip', label: 'ZIP Code', type: 'text', required: true, pattern: '^\\d{5}(-\\d{4})?$' },
          { id: 'organizer.email', label: 'Email', type: 'email', required: false },
          { id: 'organizer.phone', label: 'Phone', type: 'tel', required: false }
        ]
      },
      {
        id: 'registeredAgent',
        title: 'Registered Agent',
        icon: User,
        fields: [
          { id: 'registeredAgent.type', label: 'Agent Type', type: 'select', required: true, options: [
            { value: 'individual', label: 'Individual' },
            { value: 'commercial', label: 'Commercial Service' }
          ]},
          { id: 'registeredAgent.name', label: 'Agent Name', type: 'text', required: true },
          { id: 'registeredAgent.address.street1', label: 'Street Address', type: 'text', required: true, help: 'Must be a physical address in the state of formation (no P.O. Box)' },
          { id: 'registeredAgent.address.city', label: 'City', type: 'text', required: true },
          { id: 'registeredAgent.address.state', label: 'State', type: 'state', required: true },
          { id: 'registeredAgent.address.zip', label: 'ZIP Code', type: 'text', required: true }
        ]
      }
    ]
  },
  
  // Corporation Formation
  corporation_formation: {
    sections: [
      {
        id: 'entity',
        title: 'Corporation Information',
        icon: Building2,
        fields: [
          { id: 'entityName', label: 'Corporation Name', type: 'text', required: true, placeholder: 'Must end with Inc., Corp., etc.' },
          { id: 'corporationType', label: 'Corporation Type', type: 'select', required: true, options: [
            { value: 'c-corp', label: 'C Corporation' },
            { value: 's-corp', label: 'S Corporation' },
            { value: 'benefit-corp', label: 'Benefit Corporation' },
            { value: 'professional', label: 'Professional Corporation' }
          ]},
          { id: 'purpose', label: 'Business Purpose', type: 'textarea', required: false },
          { id: 'sharesAuthorized', label: 'Authorized Shares', type: 'number', required: true, min: 1, default: 10000000 },
          { id: 'parValue', label: 'Par Value per Share', type: 'number', required: false, step: 0.0001, help: 'Leave blank for no par value' }
        ]
      },
      {
        id: 'incorporator',
        title: 'Incorporator',
        icon: User,
        fields: [
          { id: 'incorporator.name.firstName', label: 'First Name', type: 'text', required: true },
          { id: 'incorporator.name.lastName', label: 'Last Name', type: 'text', required: true },
          { id: 'incorporator.address.street1', label: 'Street Address', type: 'text', required: true },
          { id: 'incorporator.address.city', label: 'City', type: 'text', required: true },
          { id: 'incorporator.address.state', label: 'State', type: 'state', required: true },
          { id: 'incorporator.address.zip', label: 'ZIP Code', type: 'text', required: true }
        ]
      },
      {
        id: 'registeredAgent',
        title: 'Registered Agent',
        icon: User,
        fields: [
          { id: 'registeredAgent.type', label: 'Agent Type', type: 'select', required: true, options: [
            { value: 'individual', label: 'Individual' },
            { value: 'commercial', label: 'Commercial Service' }
          ]},
          { id: 'registeredAgent.name', label: 'Agent Name', type: 'text', required: true },
          { id: 'registeredAgent.address.street1', label: 'Street Address', type: 'text', required: true },
          { id: 'registeredAgent.address.city', label: 'City', type: 'text', required: true },
          { id: 'registeredAgent.address.state', label: 'State', type: 'state', required: true },
          { id: 'registeredAgent.address.zip', label: 'ZIP Code', type: 'text', required: true }
        ]
      }
    ]
  },

  // Deed Recording
  warranty_deed: {
    sections: [
      {
        id: 'grantor',
        title: 'Grantor (Current Owner)',
        icon: User,
        fields: [
          { id: 'grantor.type', label: 'Grantor Type', type: 'select', required: true, options: [
            { value: 'individual', label: 'Individual' },
            { value: 'married_couple', label: 'Married Couple' },
            { value: 'entity', label: 'Entity/Company' },
            { value: 'trust', label: 'Trust' }
          ]},
          { id: 'grantor.name', label: 'Grantor Name', type: 'text', required: true },
          { id: 'grantor.spouseName', label: 'Spouse Name', type: 'text', required: false, showIf: { field: 'grantor.type', value: 'married_couple' }},
          { id: 'grantor.address.street1', label: 'Street Address', type: 'text', required: true },
          { id: 'grantor.address.city', label: 'City', type: 'text', required: true },
          { id: 'grantor.address.state', label: 'State', type: 'state', required: true },
          { id: 'grantor.address.zip', label: 'ZIP Code', type: 'text', required: true }
        ]
      },
      {
        id: 'grantee',
        title: 'Grantee (New Owner)',
        icon: User,
        fields: [
          { id: 'grantee.type', label: 'Grantee Type', type: 'select', required: true, options: [
            { value: 'individual', label: 'Individual' },
            { value: 'married_couple', label: 'Married Couple' },
            { value: 'entity', label: 'Entity/Company' },
            { value: 'trust', label: 'Trust' }
          ]},
          { id: 'grantee.name', label: 'Grantee Name', type: 'text', required: true },
          { id: 'grantee.vesting', label: 'How Title is Held', type: 'select', required: true, options: [
            { value: 'sole_separate', label: 'Sole and Separate Property' },
            { value: 'joint_tenants', label: 'Joint Tenants with Right of Survivorship' },
            { value: 'tenants_in_common', label: 'Tenants in Common' },
            { value: 'community_property', label: 'Community Property' }
          ]},
          { id: 'grantee.address.street1', label: 'Street Address', type: 'text', required: true },
          { id: 'grantee.address.city', label: 'City', type: 'text', required: true },
          { id: 'grantee.address.state', label: 'State', type: 'state', required: true },
          { id: 'grantee.address.zip', label: 'ZIP Code', type: 'text', required: true }
        ]
      },
      {
        id: 'property',
        title: 'Property Information',
        icon: MapPin,
        fields: [
          { id: 'property.legalDescription.type', label: 'Description Type', type: 'select', required: true, options: [
            { value: 'lot_block', label: 'Lot and Block' },
            { value: 'metes_bounds', label: 'Metes and Bounds' },
            { value: 'government_survey', label: 'Government Survey' }
          ]},
          { id: 'property.legalDescription.description', label: 'Legal Description', type: 'textarea', required: true, placeholder: 'Enter the complete legal description from current deed' },
          { id: 'property.parcelNumber', label: 'Parcel/APN Number', type: 'text', required: false },
          { id: 'property.streetAddress.street1', label: 'Property Address', type: 'text', required: false },
          { id: 'property.county', label: 'County', type: 'text', required: true }
        ]
      },
      {
        id: 'consideration',
        title: 'Consideration',
        icon: Hash,
        fields: [
          { id: 'consideration.type', label: 'Consideration Type', type: 'select', required: true, options: [
            { value: 'monetary', label: 'Monetary' },
            { value: 'gift', label: 'Gift' },
            { value: 'love_affection', label: 'Love and Affection' }
          ]},
          { id: 'consideration.amount', label: 'Amount ($)', type: 'number', required: false, showIf: { field: 'consideration.type', value: 'monetary' }}
        ]
      }
    ]
  },

  // Annual Report
  annual_report: {
    sections: [
      {
        id: 'entity',
        title: 'Entity Information',
        icon: Building2,
        fields: [
          { id: 'entityName', label: 'Entity Name', type: 'text', required: true },
          { id: 'entityType', label: 'Entity Type', type: 'select', required: true, options: [
            { value: 'llc', label: 'LLC' },
            { value: 'corporation', label: 'Corporation' },
            { value: 'nonprofit', label: 'Nonprofit' },
            { value: 'lp', label: 'Limited Partnership' }
          ]},
          { id: 'stateFileNumber', label: 'State File Number', type: 'text', required: true }
        ]
      },
      {
        id: 'registeredAgent',
        title: 'Registered Agent (Confirm or Update)',
        icon: User,
        fields: [
          { id: 'registeredAgent.type', label: 'Agent Type', type: 'select', required: true, options: [
            { value: 'individual', label: 'Individual' },
            { value: 'commercial', label: 'Commercial Service' }
          ]},
          { id: 'registeredAgent.name', label: 'Agent Name', type: 'text', required: true },
          { id: 'registeredAgent.address.street1', label: 'Street Address', type: 'text', required: true },
          { id: 'registeredAgent.address.city', label: 'City', type: 'text', required: true },
          { id: 'registeredAgent.address.state', label: 'State', type: 'state', required: true },
          { id: 'registeredAgent.address.zip', label: 'ZIP Code', type: 'text', required: true }
        ]
      },
      {
        id: 'principalOffice',
        title: 'Principal Office',
        icon: Building2,
        fields: [
          { id: 'principalOffice.street1', label: 'Street Address', type: 'text', required: true },
          { id: 'principalOffice.city', label: 'City', type: 'text', required: true },
          { id: 'principalOffice.state', label: 'State', type: 'state', required: true },
          { id: 'principalOffice.zip', label: 'ZIP Code', type: 'text', required: true }
        ]
      },
      {
        id: 'signer',
        title: 'Authorized Signer',
        icon: User,
        fields: [
          { id: 'authorizedSigner.name', label: 'Name', type: 'text', required: true },
          { id: 'authorizedSigner.title', label: 'Title', type: 'text', required: true, placeholder: 'e.g., Manager, President, Member' }
        ]
      }
    ]
  },

  // UK Ltd Formation
  ltd_formation: {
    sections: [
      {
        id: 'company',
        title: 'Company Details',
        icon: Building2,
        fields: [
          { id: 'companyName', label: 'Company Name', type: 'text', required: true, placeholder: 'Enter company name (without Ltd suffix)', help: 'The name will automatically include "Limited" or "Ltd"' },
          { id: 'sicCodes', label: 'SIC Codes', type: 'multi-select', required: true, help: 'Standard Industrial Classification codes describing your business activities' },
          { id: 'registeredOffice.street1', label: 'Registered Office Street', type: 'text', required: true },
          { id: 'registeredOffice.city', label: 'City', type: 'text', required: true },
          { id: 'registeredOffice.postcode', label: 'Postcode', type: 'text', required: true, pattern: '^[A-Z]{1,2}[0-9][0-9A-Z]?\\s?[0-9][A-Z]{2}$' },
          { id: 'registeredOffice.country', label: 'Country', type: 'select', required: true, options: [
            { value: 'england', label: 'England' },
            { value: 'wales', label: 'Wales' },
            { value: 'scotland', label: 'Scotland' },
            { value: 'northern-ireland', label: 'Northern Ireland' }
          ]}
        ]
      },
      {
        id: 'directors',
        title: 'Directors',
        icon: User,
        repeatable: true,
        minItems: 1,
        fields: [
          { id: 'firstName', label: 'First Name', type: 'text', required: true },
          { id: 'lastName', label: 'Last Name', type: 'text', required: true },
          { id: 'dateOfBirth', label: 'Date of Birth', type: 'date', required: true },
          { id: 'nationality', label: 'Nationality', type: 'text', required: true },
          { id: 'occupation', label: 'Occupation', type: 'text', required: true },
          { id: 'address.street1', label: 'Street Address', type: 'text', required: true },
          { id: 'address.city', label: 'City', type: 'text', required: true },
          { id: 'address.postcode', label: 'Postcode', type: 'text', required: true },
          { id: 'address.country', label: 'Country', type: 'text', required: true },
          { id: 'consentToAct', label: 'Consent to Act as Director', type: 'checkbox', required: true }
        ]
      },
      {
        id: 'shareholders',
        title: 'Shareholders',
        icon: User,
        repeatable: true,
        minItems: 1,
        fields: [
          { id: 'type', label: 'Shareholder Type', type: 'select', required: true, options: [
            { value: 'individual', label: 'Individual' },
            { value: 'corporate', label: 'Corporate Entity' }
          ]},
          { id: 'name', label: 'Full Name/Company Name', type: 'text', required: true },
          { id: 'address.street1', label: 'Street Address', type: 'text', required: true },
          { id: 'address.city', label: 'City', type: 'text', required: true },
          { id: 'address.postcode', label: 'Postcode', type: 'text', required: true },
          { id: 'sharesHeld', label: 'Number of Shares', type: 'number', required: true, min: 1 },
          { id: 'shareClass', label: 'Share Class', type: 'select', required: true, options: [
            { value: 'ordinary', label: 'Ordinary Shares' },
            { value: 'preference', label: 'Preference Shares' }
          ]}
        ]
      },
      {
        id: 'statementOfCapital',
        title: 'Statement of Capital',
        icon: Hash,
        fields: [
          { id: 'totalShares', label: 'Total Number of Shares', type: 'number', required: true, min: 1 },
          { id: 'totalValue', label: 'Total Nominal Value (£)', type: 'number', required: true, min: 1, step: 0.01 },
          { id: 'currency', label: 'Currency', type: 'select', required: true, options: [
            { value: 'GBP', label: 'British Pounds (GBP)' },
            { value: 'USD', label: 'US Dollars (USD)' },
            { value: 'EUR', label: 'Euros (EUR)' }
          ]}
        ]
      }
    ]
  },

  // German GmbH Formation  
  gmbh_formation: {
    sections: [
      {
        id: 'company',
        title: 'Gesellschaft Details',
        icon: Building2,
        fields: [
          { id: 'companyName', label: 'Firmenname', type: 'text', required: true, placeholder: 'Enter company name (without GmbH suffix)', help: 'Der Name wird automatisch "GmbH" enthalten' },
          { id: 'businessPurpose', label: 'Unternehmensgegenstand', type: 'textarea', required: true, placeholder: 'Describe the business purpose in German' },
          { id: 'shareCapital', label: 'Stammkapital (€)', type: 'number', required: true, min: 25000, help: 'Minimum €25,000 required for GmbH' },
          { id: 'registeredOffice.street', label: 'Geschäftsanschrift - Straße', type: 'text', required: true },
          { id: 'registeredOffice.city', label: 'Stadt', type: 'text', required: true },
          { id: 'registeredOffice.postalCode', label: 'PLZ', type: 'text', required: true, pattern: '^[0-9]{5}$' },
          { id: 'registeredOffice.state', label: 'Bundesland', type: 'select', required: true, options: [
            { value: 'baden-wuerttemberg', label: 'Baden-Württemberg' },
            { value: 'bayern', label: 'Bayern' },
            { value: 'berlin', label: 'Berlin' },
            { value: 'brandenburg', label: 'Brandenburg' },
            { value: 'bremen', label: 'Bremen' },
            { value: 'hamburg', label: 'Hamburg' },
            { value: 'hessen', label: 'Hessen' },
            { value: 'mecklenburg-vorpommern', label: 'Mecklenburg-Vorpommern' },
            { value: 'niedersachsen', label: 'Niedersachsen' },
            { value: 'nordrhein-westfalen', label: 'Nordrhein-Westfalen' },
            { value: 'rheinland-pfalz', label: 'Rheinland-Pfalz' },
            { value: 'saarland', label: 'Saarland' },
            { value: 'sachsen', label: 'Sachsen' },
            { value: 'sachsen-anhalt', label: 'Sachsen-Anhalt' },
            { value: 'schleswig-holstein', label: 'Schleswig-Holstein' },
            { value: 'thueringen', label: 'Thüringen' }
          ]}
        ]
      },
      {
        id: 'geschaeftsfuehrer',
        title: 'Geschäftsführer',
        icon: User,
        repeatable: true,
        minItems: 1,
        fields: [
          { id: 'firstName', label: 'Vorname', type: 'text', required: true },
          { id: 'lastName', label: 'Nachname', type: 'text', required: true },
          { id: 'dateOfBirth', label: 'Geburtsdatum', type: 'date', required: true },
          { id: 'placeOfBirth', label: 'Geburtsort', type: 'text', required: true },
          { id: 'nationality', label: 'Staatsangehörigkeit', type: 'text', required: true },
          { id: 'address.street', label: 'Straße und Hausnummer', type: 'text', required: true },
          { id: 'address.city', label: 'Stadt', type: 'text', required: true },
          { id: 'address.postalCode', label: 'PLZ', type: 'text', required: true },
          { id: 'address.country', label: 'Land', type: 'text', required: true, default: 'Deutschland' }
        ]
      },
      {
        id: 'gesellschafter',
        title: 'Gesellschafter',
        icon: User,
        repeatable: true,
        minItems: 1,
        fields: [
          { id: 'type', label: 'Typ', type: 'select', required: true, options: [
            { value: 'individual', label: 'Natürliche Person' },
            { value: 'corporate', label: 'Juristische Person' }
          ]},
          { id: 'name', label: 'Name/Firmenname', type: 'text', required: true },
          { id: 'address.street', label: 'Straße', type: 'text', required: true },
          { id: 'address.city', label: 'Stadt', type: 'text', required: true },
          { id: 'address.postalCode', label: 'PLZ', type: 'text', required: true },
          { id: 'capitalContribution', label: 'Stammeinlage (€)', type: 'number', required: true, min: 1 },
          { id: 'percentage', label: 'Anteil (%)', type: 'number', required: true, min: 0.01, max: 100, step: 0.01 }
        ]
      }
    ]
  },

  // French SARL Formation
  sarl_formation: {
    sections: [
      {
        id: 'company',
        title: 'Informations sur la Société',
        icon: Building2,
        fields: [
          { id: 'companyName', label: 'Dénomination sociale', type: 'text', required: true, placeholder: 'Nom de la société (sans SARL)', help: 'Le nom incluera automatiquement "SARL"' },
          { id: 'businessPurpose', label: 'Objet social', type: 'textarea', required: true, placeholder: 'Décrivez l\'activité de la société' },
          { id: 'shareCapital', label: 'Capital social (€)', type: 'number', required: true, min: 1, help: 'Capital social minimum de 1€' },
          { id: 'duration', label: 'Durée (années)', type: 'number', required: true, min: 1, max: 99, default: 99 },
          { id: 'registeredOffice.street', label: 'Adresse du siège - Rue', type: 'text', required: true },
          { id: 'registeredOffice.city', label: 'Ville', type: 'text', required: true },
          { id: 'registeredOffice.postalCode', label: 'Code postal', type: 'text', required: true, pattern: '^[0-9]{5}$' },
          { id: 'registeredOffice.department', label: 'Département', type: 'select', required: true, options: [
            { value: '75', label: 'Paris (75)' },
            { value: '13', label: 'Bouches-du-Rhône (13)' },
            { value: '69', label: 'Rhône (69)' },
            { value: '06', label: 'Alpes-Maritimes (06)' },
            { value: '31', label: 'Haute-Garonne (31)' },
            { value: '59', label: 'Nord (59)' },
            { value: '33', label: 'Gironde (33)' },
            { value: '67', label: 'Bas-Rhin (67)' },
            { value: '44', label: 'Loire-Atlantique (44)' },
            { value: '92', label: 'Hauts-de-Seine (92)' }
          ]}
        ]
      },
      {
        id: 'gerants',
        title: 'Gérants',
        icon: User,
        repeatable: true,
        minItems: 1,
        fields: [
          { id: 'firstName', label: 'Prénom', type: 'text', required: true },
          { id: 'lastName', label: 'Nom', type: 'text', required: true },
          { id: 'dateOfBirth', label: 'Date de naissance', type: 'date', required: true },
          { id: 'placeOfBirth', label: 'Lieu de naissance', type: 'text', required: true },
          { id: 'nationality', label: 'Nationalité', type: 'text', required: true },
          { id: 'address.street', label: 'Adresse', type: 'text', required: true },
          { id: 'address.city', label: 'Ville', type: 'text', required: true },
          { id: 'address.postalCode', label: 'Code postal', type: 'text', required: true },
          { id: 'address.country', label: 'Pays', type: 'text', required: true, default: 'France' }
        ]
      },
      {
        id: 'associes',
        title: 'Associés',
        icon: User,
        repeatable: true,
        minItems: 1,
        fields: [
          { id: 'type', label: 'Type', type: 'select', required: true, options: [
            { value: 'individual', label: 'Personne physique' },
            { value: 'corporate', label: 'Personne morale' }
          ]},
          { id: 'name', label: 'Nom/Dénomination', type: 'text', required: true },
          { id: 'address.street', label: 'Adresse', type: 'text', required: true },
          { id: 'address.city', label: 'Ville', type: 'text', required: true },
          { id: 'address.postalCode', label: 'Code postal', type: 'text', required: true },
          { id: 'capitalContribution', label: 'Apport en numéraire (€)', type: 'number', required: true, min: 0 },
          { id: 'sharesHeld', label: 'Nombre de parts', type: 'number', required: true, min: 1 }
        ]
      }
    ]
  },

  // Singapore Pte Ltd Formation
  pte_ltd_formation: {
    sections: [
      {
        id: 'company',
        title: 'Company Particulars',
        icon: Building2,
        fields: [
          { id: 'companyName', label: 'Company Name', type: 'text', required: true, placeholder: 'Enter company name (without Pte Ltd suffix)', help: 'The name will automatically include "Pte Ltd"' },
          { id: 'ssicCodes', label: 'SSIC Codes', type: 'multi-select', required: true, help: 'Singapore Standard Industrial Classification codes' },
          { id: 'shareCapital', label: 'Share Capital (S$)', type: 'number', required: true, min: 1, default: 1 },
          { id: 'paidUpCapital', label: 'Paid-up Capital (S$)', type: 'number', required: true, min: 1, default: 1 },
          { id: 'businessActivity', label: 'Principal Business Activity', type: 'textarea', required: true },
          { id: 'registeredOffice.street', label: 'Registered Office Address', type: 'text', required: true },
          { id: 'registeredOffice.unit', label: 'Unit/Level', type: 'text', required: false },
          { id: 'registeredOffice.building', label: 'Building Name', type: 'text', required: false },
          { id: 'registeredOffice.postalCode', label: 'Postal Code', type: 'text', required: true, pattern: '^[0-9]{6}$' }
        ]
      },
      {
        id: 'directors',
        title: 'Directors',
        icon: User,
        repeatable: true,
        minItems: 1,
        help: 'At least one director must be ordinarily resident in Singapore',
        fields: [
          { id: 'firstName', label: 'First Name', type: 'text', required: true },
          { id: 'lastName', label: 'Last Name', type: 'text', required: true },
          { id: 'dateOfBirth', label: 'Date of Birth', type: 'date', required: true },
          { id: 'nationality', label: 'Nationality', type: 'text', required: true },
          { id: 'nricPassport', label: 'NRIC/Passport Number', type: 'text', required: true },
          { id: 'residentialAddress.street', label: 'Residential Address', type: 'text', required: true },
          { id: 'residentialAddress.city', label: 'City', type: 'text', required: true },
          { id: 'residentialAddress.postalCode', label: 'Postal Code', type: 'text', required: true },
          { id: 'residentialAddress.country', label: 'Country', type: 'text', required: true },
          { id: 'isResident', label: 'Ordinarily Resident in Singapore', type: 'checkbox', required: false },
          { id: 'qualifications', label: 'Professional Qualifications', type: 'text', required: false }
        ]
      },
      {
        id: 'shareholders',
        title: 'Shareholders',
        icon: User,
        repeatable: true,
        minItems: 1,
        fields: [
          { id: 'type', label: 'Shareholder Type', type: 'select', required: true, options: [
            { value: 'individual', label: 'Individual' },
            { value: 'corporate', label: 'Corporate Entity' }
          ]},
          { id: 'name', label: 'Full Name/Company Name', type: 'text', required: true },
          { id: 'nricPassport', label: 'NRIC/UEN/Passport', type: 'text', required: true },
          { id: 'address.street', label: 'Address', type: 'text', required: true },
          { id: 'address.city', label: 'City', type: 'text', required: true },
          { id: 'address.postalCode', label: 'Postal Code', type: 'text', required: true },
          { id: 'address.country', label: 'Country', type: 'text', required: true },
          { id: 'sharesHeld', label: 'Number of Shares', type: 'number', required: true, min: 1 },
          { id: 'shareType', label: 'Share Type', type: 'select', required: true, options: [
            { value: 'ordinary', label: 'Ordinary Shares' },
            { value: 'preference', label: 'Preference Shares' }
          ]}
        ]
      },
      {
        id: 'secretary',
        title: 'Company Secretary',
        icon: User,
        fields: [
          { id: 'name', label: 'Secretary Name', type: 'text', required: true },
          { id: 'licenseNumber', label: 'License Number', type: 'text', required: false, help: 'Required if corporate secretary' },
          { id: 'address.street', label: 'Address', type: 'text', required: true },
          { id: 'address.city', label: 'City', type: 'text', required: true },
          { id: 'address.postalCode', label: 'Postal Code', type: 'text', required: true },
          { id: 'qualifications', label: 'Professional Qualifications', type: 'text', required: false }
        ]
      }
    ]
  }
};

// US States for dropdown
const US_STATES = [
  { code: 'AL', name: 'Alabama' }, { code: 'AK', name: 'Alaska' }, { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' }, { code: 'CA', name: 'California' }, { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' }, { code: 'DE', name: 'Delaware' }, { code: 'FL', name: 'Florida' },
  { code: 'GA', name: 'Georgia' }, { code: 'HI', name: 'Hawaii' }, { code: 'ID', name: 'Idaho' },
  { code: 'IL', name: 'Illinois' }, { code: 'IN', name: 'Indiana' }, { code: 'IA', name: 'Iowa' },
  { code: 'KS', name: 'Kansas' }, { code: 'KY', name: 'Kentucky' }, { code: 'LA', name: 'Louisiana' },
  { code: 'ME', name: 'Maine' }, { code: 'MD', name: 'Maryland' }, { code: 'MA', name: 'Massachusetts' },
  { code: 'MI', name: 'Michigan' }, { code: 'MN', name: 'Minnesota' }, { code: 'MS', name: 'Mississippi' },
  { code: 'MO', name: 'Missouri' }, { code: 'MT', name: 'Montana' }, { code: 'NE', name: 'Nebraska' },
  { code: 'NV', name: 'Nevada' }, { code: 'NH', name: 'New Hampshire' }, { code: 'NJ', name: 'New Jersey' },
  { code: 'NM', name: 'New Mexico' }, { code: 'NY', name: 'New York' }, { code: 'NC', name: 'North Carolina' },
  { code: 'ND', name: 'North Dakota' }, { code: 'OH', name: 'Ohio' }, { code: 'OK', name: 'Oklahoma' },
  { code: 'OR', name: 'Oregon' }, { code: 'PA', name: 'Pennsylvania' }, { code: 'RI', name: 'Rhode Island' },
  { code: 'SC', name: 'South Carolina' }, { code: 'SD', name: 'South Dakota' }, { code: 'TN', name: 'Tennessee' },
  { code: 'TX', name: 'Texas' }, { code: 'UT', name: 'Utah' }, { code: 'VT', name: 'Vermont' },
  { code: 'VA', name: 'Virginia' }, { code: 'WA', name: 'Washington' }, { code: 'WV', name: 'West Virginia' },
  { code: 'WI', name: 'Wisconsin' }, { code: 'WY', name: 'Wyoming' }, { code: 'DC', name: 'District of Columbia' }
];

function DynamicFilingForm({ category, filingType, jurisdiction, requiredFields, data, onChange, errors }) {
  const [expandedSections, setExpandedSections] = useState({});
  const [showHelp, setShowHelp] = useState({});
  const [sectionItems, setSectionItems] = useState({}); // For repeatable sections

  // Get schema for the filing type
  const schema = useMemo(() => {
    return FIELD_SCHEMAS[filingType] || { sections: [] };
  }, [filingType]);

  // Initialize expanded sections and repeatable section items
  useEffect(() => {
    const initialExpanded = {};
    const initialItems = {};
    
    schema.sections.forEach((section, idx) => {
      initialExpanded[section.id] = idx === 0; // Expand first section by default
      
      // Initialize repeatable sections
      if (section.repeatable) {
        const existingItems = data[section.id];
        if (Array.isArray(existingItems) && existingItems.length > 0) {
          initialItems[section.id] = existingItems.length;
        } else {
          // Start with minimum required items
          initialItems[section.id] = section.minItems || 1;
          
          // Initialize data structure for repeatable section
          const emptyItems = Array.from({ length: section.minItems || 1 }, () => ({}));
          if (!data[section.id]) {
            onChange({ ...data, [section.id]: emptyItems });
          }
        }
      }
    });
    
    setExpandedSections(initialExpanded);
    setSectionItems(initialItems);
  }, [schema, data]);

  // Get nested value from data object
  const getNestedValue = (path) => {
    return path.split('.').reduce((obj, key) => obj?.[key], data) ?? '';
  };

  // Set nested value in data object
  const setNestedValue = (path, value) => {
    const keys = path.split('.');
    const newData = { ...data };
    let current = newData;
    
    for (let i = 0; i < keys.length - 1; i++) {
      if (!current[keys[i]]) {
        current[keys[i]] = {};
      } else {
        current[keys[i]] = { ...current[keys[i]] };
      }
      current = current[keys[i]];
    }
    
    current[keys[keys.length - 1]] = value;
    onChange(newData);
  };

  // Check if field should be shown based on conditional logic
  const shouldShowField = (field) => {
    if (!field.showIf) return true;
    const dependentValue = getNestedValue(field.showIf.field);
    return dependentValue === field.showIf.value;
  };

  // Get error for a specific field
  const getFieldError = (fieldId) => {
    return errors?.find(e => e.field === fieldId || e.field?.endsWith(fieldId))?.message;
  };

  const toggleSection = (sectionId) => {
    setExpandedSections(prev => ({ ...prev, [sectionId]: !prev[sectionId] }));
  };

  const toggleHelp = (fieldId) => {
    setShowHelp(prev => ({ ...prev, [fieldId]: !prev[fieldId] }));
  };

  // Functions for repeatable sections
  const addSectionItem = (sectionId) => {
    const currentCount = sectionItems[sectionId] || 0;
    const newCount = currentCount + 1;
    setSectionItems(prev => ({ ...prev, [sectionId]: newCount }));
    
    // Add empty item to data
    const currentItems = data[sectionId] || [];
    const newItems = [...currentItems, {}];
    onChange({ ...data, [sectionId]: newItems });
  };

  const removeSectionItem = (sectionId, itemIndex) => {
    const section = schema.sections.find(s => s.id === sectionId);
    const currentCount = sectionItems[sectionId] || 0;
    const minItems = section?.minItems || 1;
    
    if (currentCount > minItems) {
      setSectionItems(prev => ({ ...prev, [sectionId]: currentCount - 1 }));
      
      // Remove item from data
      const currentItems = data[sectionId] || [];
      const newItems = currentItems.filter((_, idx) => idx !== itemIndex);
      onChange({ ...data, [sectionId]: newItems });
    }
  };

  // Get nested value for repeatable sections
  const getRepeatableValue = (sectionId, itemIndex, fieldId) => {
    const sectionData = data[sectionId];
    if (!Array.isArray(sectionData) || !sectionData[itemIndex]) return '';
    return fieldId.split('.').reduce((obj, key) => obj?.[key], sectionData[itemIndex]) ?? '';
  };

  // Set nested value for repeatable sections
  const setRepeatableValue = (sectionId, itemIndex, fieldId, value) => {
    const currentItems = data[sectionId] || [];
    const newItems = [...currentItems];
    
    if (!newItems[itemIndex]) {
      newItems[itemIndex] = {};
    }
    
    const keys = fieldId.split('.');
    let current = newItems[itemIndex];
    
    for (let i = 0; i < keys.length - 1; i++) {
      if (!current[keys[i]]) {
        current[keys[i]] = {};
      } else {
        current[keys[i]] = { ...current[keys[i]] };
      }
      current = current[keys[i]];
    }
    
    current[keys[keys.length - 1]] = value;
    onChange({ ...data, [sectionId]: newItems });
  };

  const styles = {
    section: {
      marginBottom: '1.5rem',
      background: 'var(--color-surface)',
      borderRadius: '16px',
      border: '1px solid var(--color-border)',
      overflow: 'hidden'
    },
    sectionHeader: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '1rem 1.25rem',
      cursor: 'pointer',
      transition: 'background 0.2s ease'
    },
    sectionTitle: {
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem',
      fontSize: '1rem',
      fontWeight: '600',
      color: 'var(--color-text)'
    },
    sectionIcon: {
      width: '36px',
      height: '36px',
      borderRadius: '10px',
      background: 'linear-gradient(135deg, #cfb53b 0%, #b8860b 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    },
    sectionContent: {
      padding: '0 1.25rem 1.25rem',
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
      gap: '1rem'
    },
    field: {
      display: 'flex',
      flexDirection: 'column',
      gap: '0.375rem'
    },
    fieldLabel: {
      fontSize: '0.85rem',
      fontWeight: '500',
      color: 'var(--color-text)',
      display: 'flex',
      alignItems: 'center',
      gap: '0.375rem'
    },
    requiredStar: {
      color: '#ef4444'
    },
    helpButton: {
      background: 'none',
      border: 'none',
      padding: '2px',
      cursor: 'pointer',
      color: 'var(--color-text-subtle)'
    },
    input: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '10px',
      padding: '0.75rem 1rem',
      color: 'var(--color-text)',
      fontSize: '0.95rem',
      outline: 'none',
      transition: 'border-color 0.2s ease'
    },
    inputError: {
      borderColor: '#ef4444'
    },
    select: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '10px',
      padding: '0.75rem 1rem',
      color: 'var(--color-text)',
      fontSize: '0.95rem',
      outline: 'none',
      cursor: 'pointer'
    },
    textarea: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '10px',
      padding: '0.75rem 1rem',
      color: 'var(--color-text)',
      fontSize: '0.95rem',
      outline: 'none',
      minHeight: '100px',
      resize: 'vertical'
    },
    helpText: {
      fontSize: '0.75rem',
      color: 'var(--color-text-muted)',
      lineHeight: 1.4
    },
    errorText: {
      fontSize: '0.75rem',
      color: '#ef4444'
    },
    emptyState: {
      textAlign: 'center',
      padding: '3rem',
      color: 'var(--color-text-muted)'
    },
    repeatableSection: {
      border: '1px solid var(--color-border)',
      borderRadius: '12px',
      marginBottom: '1rem',
      background: 'var(--color-surface)'
    },
    repeatableHeader: {
      padding: '0.75rem 1rem',
      borderBottom: '1px solid var(--color-border)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      background: 'var(--color-surface)'
    },
    repeatableTitle: {
      fontWeight: '600',
      color: 'var(--color-text)',
      fontSize: '0.9rem'
    },
    repeatableContent: {
      padding: '1rem',
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
      gap: '1rem'
    },
    addButton: {
      background: 'rgba(207, 181, 59, 0.1)',
      border: '1px solid rgba(207, 181, 59, 0.3)',
      borderRadius: '8px',
      color: '#cfb53b',
      padding: '0.5rem 1rem',
      cursor: 'pointer',
      fontSize: '0.85rem',
      display: 'flex',
      alignItems: 'center',
      gap: '0.375rem',
      transition: 'all 0.2s ease'
    },
    removeButton: {
      background: 'rgba(239, 68, 68, 0.1)',
      border: '1px solid rgba(239, 68, 68, 0.3)',
      borderRadius: '6px',
      color: '#ef4444',
      padding: '0.25rem',
      cursor: 'pointer',
      fontSize: '0.75rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: '24px',
      height: '24px'
    },
    checkbox: {
      width: '18px',
      height: '18px',
      accentColor: '#cfb53b'
    },
    multiSelect: {
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: '10px',
      padding: '0.75rem',
      minHeight: '60px',
      color: 'var(--color-text)',
      fontSize: '0.9rem'
    },
    tag: {
      display: 'inline-block',
      background: 'rgba(207, 181, 59, 0.2)',
      color: '#cfb53b',
      padding: '0.25rem 0.5rem',
      borderRadius: '6px',
      fontSize: '0.8rem',
      margin: '0.125rem',
      cursor: 'pointer'
    }
  };

  const renderField = (field, sectionId = null, itemIndex = null) => {
    if (!shouldShowField(field)) return null;
    
    // Use appropriate value getter based on whether this is in a repeatable section
    const value = sectionId && itemIndex !== null 
      ? getRepeatableValue(sectionId, itemIndex, field.id)
      : getNestedValue(field.id);
    const error = getFieldError(field.id);
    const isShowingHelp = showHelp[`${sectionId || ''}_${itemIndex || ''}_${field.id}`];

    const setValue = (newValue) => {
      if (sectionId && itemIndex !== null) {
        setRepeatableValue(sectionId, itemIndex, field.id, newValue);
      } else {
        setNestedValue(field.id, newValue);
      }
    };

    return (
      <div key={field.id} style={styles.field}>
        <label style={styles.fieldLabel}>
          {field.label}
          {field.required && <span style={styles.requiredStar}>*</span>}
          {field.help && (
            <button 
              style={styles.helpButton}
              onClick={() => toggleHelp(field.id)}
              type="button"
            >
              <HelpCircle size={14} />
            </button>
          )}
        </label>

        {field.type === 'select' ? (
          <select
            style={{ ...styles.select, ...(error ? styles.inputError : {}) }}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          >
            <option value="">Select...</option>
            {field.options.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        ) : field.type === 'state' ? (
          <select
            style={{ ...styles.select, ...(error ? styles.inputError : {}) }}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          >
            <option value="">Select State...</option>
            {US_STATES.map(state => (
              <option key={state.code} value={state.code}>{state.name}</option>
            ))}
          </select>
        ) : field.type === 'textarea' ? (
          <textarea
            style={{ ...styles.textarea, ...(error ? styles.inputError : {}) }}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={field.placeholder}
            rows={4}
          />
        ) : field.type === 'checkbox' ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input
              type="checkbox"
              style={styles.checkbox}
              checked={!!value}
              onChange={(e) => setValue(e.target.checked)}
            />
            <span style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)' }}>
              {field.label}
            </span>
          </div>
        ) : field.type === 'multi-select' ? (
          <div style={styles.multiSelect}>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '0.5rem' }}>
              Click to select multiple {field.label.toLowerCase()}:
            </div>
            {/* This would integrate with a proper multi-select component */}
            <textarea
              style={{ ...styles.textarea, minHeight: '60px' }}
              value={Array.isArray(value) ? value.join(', ') : value}
              onChange={(e) => setValue(e.target.value.split(',').map(v => v.trim()).filter(Boolean))}
              placeholder={`Enter ${field.label.toLowerCase()} separated by commas`}
            />
          </div>
        ) : field.type === 'date' ? (
          <input
            type="date"
            style={{ ...styles.input, ...(error ? styles.inputError : {}) }}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        ) : (
          <input
            type={field.type}
            style={{ ...styles.input, ...(error ? styles.inputError : {}) }}
            value={value}
            onChange={(e) => setValue(field.type === 'number' ? parseFloat(e.target.value) || '' : e.target.value)}
            placeholder={field.placeholder}
            min={field.min}
            max={field.max}
            step={field.step}
            pattern={field.pattern}
          />
        )}

        <AnimatePresence>
          {isShowingHelp && field.help && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              style={styles.helpText}
            >
              {field.help}
            </motion.div>
          )}
        </AnimatePresence>

        {error && (
          <div style={styles.errorText}>{error}</div>
        )}
      </div>
    );
  };

  if (!schema.sections.length) {
    return (
      <div style={styles.emptyState}>
        <Info size={40} color="rgba(255, 255, 255, 0.3)" style={{ marginBottom: '1rem' }} />
        <p>No form schema available for this filing type.</p>
        <p style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>Please contact support or select a different filing type.</p>
      </div>
    );
  }

  return (
    <div>
      {schema.sections.map((section) => {
        const Icon = section.icon || Building2;
        const isExpanded = expandedSections[section.id];
        
        return (
          <div key={section.id} style={styles.section} className="filing-form-section">
            <div 
              style={styles.sectionHeader}
              className="filing-section-header"
              onClick={() => toggleSection(section.id)}
            >
              <div style={styles.sectionTitle} className="filing-section-title">
                <div style={styles.sectionIcon} className="filing-section-icon">
                  <Icon size={18} color="#0a0a0a" />
                </div>
                {section.title}
              </div>
              {isExpanded ? (
                <ChevronUp size={20} color="rgba(255, 255, 255, 0.5)" />
              ) : (
                <ChevronDown size={20} color="rgba(255, 255, 255, 0.5)" />
              )}
            </div>
            
            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <div style={styles.sectionContent} className="filing-section-content">
                    {section.fields.map(renderField)}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

export default DynamicFilingForm;
