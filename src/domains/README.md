# Domain-Driven Architecture

This directory follows a domain-driven design pattern, organizing code by business domains rather than technical layers.

## Structure

Each domain contains:
- `services/` - Business logic and API interactions
- `components/` - React components specific to this domain
- `hooks/` - Custom React hooks for this domain
- `utils/` - Utility functions and helpers
- `types/` - TypeScript types and interfaces

## Domains

### auth
Authentication and authorization functionality
- User login/logout
- Session management  
- Permission checking
- Magic links and OAuth

### contracts
Smart contract generation and management
- Contract builder wizard
- Contract templates
- Deployment and verification
- Contract monitoring

### defi
DeFi integrations and yield generation
- Staking services
- Vesting schedules
- Cross-chain operations
- Yield optimization

### estate
Estate planning and management
- Vault creation
- Beneficiary management
- Asset tracking
- Inheritance rules

### integrations
Third-party integrations
- Salesforce sync
- Wealth management platforms
- CRM connections
- API webhooks

### payments
Payment processing and billing
- Stripe integration
- Subscription management
- Credit system
- Invoice generation

### legal
Legal document generation
- Will creation
- Trust documents
- Legal templates
- Jurisdiction rules

### analytics
Analytics and monitoring
- User tracking
- Performance metrics
- Error tracking
- Business intelligence

## Migration Guide

When refactoring existing code:
1. Identify the business domain
2. Move services to `domains/{domain}/services/`
3. Move components to `domains/{domain}/components/`
4. Update import paths
5. Add domain-specific types
6. Create domain index exports

## Best Practices

1. **Single Responsibility**: Each domain handles one business area
2. **Loose Coupling**: Domains communicate through well-defined interfaces
3. **High Cohesion**: Related functionality stays together
4. **Domain Isolation**: Minimize cross-domain dependencies
5. **Clear Boundaries**: Use explicit APIs between domains

## Example Usage

```javascript
// Import from domain
import { AuthService } from '@/domains/auth/services';
import { useAuth } from '@/domains/auth/hooks';
import { LoginForm } from '@/domains/auth/components';

// Domain-specific types
import type { User, Session } from '@/domains/auth/types';
```

## Domain Dependencies

```mermaid
graph TD
    contracts --> auth
    contracts --> estate
    defi --> contracts
    defi --> estate
    estate --> auth
    integrations --> auth
    integrations --> estate
    payments --> auth
    legal --> estate
    analytics --> auth
```