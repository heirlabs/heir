/**
 * Contracts Domain Exports
 * Central export point for smart contract functionality
 */

// Services
export { default as ContractGeneratorService } from './services/ContractGeneratorService';
export { default as ContractDeploymentService } from './services/ContractDeploymentService';
export { default as ContractMonitoringService } from './services/ContractMonitoringService';

// Components
export { ContractBuilder } from './components/ContractBuilder';
export { ContractWizard } from './components/ContractWizard';
export { ContractReview } from './components/ContractReview';
export { ContractDashboard } from './components/ContractDashboard';

// Wizard Steps
export { BlockchainSelection } from './components/wizard/BlockchainSelection';
export { AssetInput } from './components/wizard/AssetInput';
export { BeneficiaryManagement } from './components/wizard/BeneficiaryManagement';
export { InheritanceTemplate } from './components/wizard/InheritanceTemplate';
export { DeadMansSwitch } from './components/wizard/DeadMansSwitch';

// Hooks
export { useContractBuilder } from './hooks/useContractBuilder';
export { useContractDeployment } from './hooks/useContractDeployment';
export { useContractStatus } from './hooks/useContractStatus';

// Utils
export * from './utils/validators';
export * from './utils/gasEstimation';
export * from './utils/contractHelpers';

// Types
export * from './types';