/**
 * Auth Domain Exports
 * Central export point for authentication functionality
 */

// Services
export { default as AuthService } from './services/AuthService';
export { default as SessionService } from './services/SessionService';
export { default as MagicLinkService } from './services/MagicLinkService';

// Hooks
export { useAuth } from './hooks/useAuth';
export { useSession } from './hooks/useSession';
export { usePermissions } from './hooks/usePermissions';

// Components
export { LoginForm } from './components/LoginForm';
export { LogoutButton } from './components/LogoutButton';
export { AuthGuard } from './components/AuthGuard';
export { PrivateRoute } from './components/PrivateRoute';

// Utils
export * from './utils/validators';
export * from './utils/tokens';

// Types
export * from './types';