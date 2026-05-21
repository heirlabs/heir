import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink, Layers, PlugZap, ShieldCheck, Sparkles } from 'lucide-react';

export default function IntegrationsOverview() {
  const navigate = useNavigate();

  return (
    <div className="integrations-overview-page">
      <section className="integrations-overview-hero">
        <div className="integrations-overview-hero-inner">
          <span className="integrations-overview-kicker">Estate Elements</span>
          <h1>Integrations that keep every estate in sync</h1>
          <p>
            Estate Elements connect your vault to the institutions that hold
            assets, documents, and compliance data. Use the marketplace to
            install first-party connectors or build your own with the HEIR SDK.
          </p>
          <div className="integrations-overview-cta">
            <button
              className="integrations-overview-button primary"
              onClick={() => navigate('/integrations/marketplace')}
            >
              Browse Marketplace
            </button>
            <a
              className="integrations-overview-button"
              href="https://docs.heir.es"
              target="_blank"
              rel="noreferrer"
            >
              Read SDK Docs
              <ExternalLink className="integrations-overview-link-icon" />
            </a>
          </div>
        </div>
      </section>

      <section className="integrations-overview-grid">
        <div className="integrations-overview-card">
          <div className="integrations-overview-icon">
            <Layers />
          </div>
          <h3>Unified estate layer</h3>
          <p>
            Estate Elements normalize holdings, beneficiaries, and metadata so
            every vault action uses a consistent, verified source of truth.
          </p>
        </div>
        <div className="integrations-overview-card">
          <div className="integrations-overview-icon">
            <PlugZap />
          </div>
          <h3>Real-time asset sync</h3>
          <p>
            Pull balances, transaction history, and document updates from
            banking, brokerage, CRM, and document providers.
          </p>
        </div>
        <div className="integrations-overview-card">
          <div className="integrations-overview-icon">
            <ShieldCheck />
          </div>
          <h3>Compliance-ready data</h3>
          <p>
            Maintain auditable trails for regulators and trustees with secure
            tokenized access and permissioned sync logs.
          </p>
        </div>
        <div className="integrations-overview-card">
          <div className="integrations-overview-icon">
            <Sparkles />
          </div>
          <h3>SDK-first workflows</h3>
          <p>
            Build custom elements in days. The HEIR SDK exposes event hooks,
            entitlement scopes, and vault-safe data storage.
          </p>
        </div>
      </section>

      <section className="integrations-overview-steps">
        <div className="integrations-overview-step">
          <span>01</span>
          <div>
            <h4>Install or connect</h4>
            <p>
              Choose a connector from the marketplace or create a private
              integration for your firm.
            </p>
          </div>
        </div>
        <div className="integrations-overview-step">
          <span>02</span>
          <div>
            <h4>Authorize with magic link</h4>
            <p>
              Authentication flows reuse the existing magic-link login to keep
              vault access secure.
            </p>
          </div>
        </div>
        <div className="integrations-overview-step">
          <span>03</span>
          <div>
            <h4>Sync and automate</h4>
            <p>
              Trigger automations, rebalance rules, and compliance exports using
              the SDK or built-in workflows.
            </p>
          </div>
        </div>
      </section>

      <section className="integrations-overview-footer">
        <div>
          <h3>Build your own Estate Elements</h3>
          <p>
            Read the SDK documentation to design new connectors, webhooks, and
            Estate Element services for enterprise teams.
          </p>
        </div>
        <a
          href="https://docs.heir.es"
          target="_blank"
          rel="noreferrer"
          className="integrations-overview-button"
        >
          Go to docs.heir.es
          <ExternalLink className="integrations-overview-link-icon" />
        </a>
      </section>
    </div>
  );
}
