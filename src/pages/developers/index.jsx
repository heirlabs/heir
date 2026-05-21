import { Link, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Zap, Code, Box, Shield, ArrowRight } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

/**
 * Developer Portal Landing Page
 * For unauthenticated users - showcases the API
 */
export default function DeveloperLanding() {
  const { user, loading } = useAuth();

  // If user is logged in, redirect to dashboard
  if (!loading && user) {
    return <Navigate to="/developers/dashboard" replace />;
  }

  const features = [
    {
      icon: Code,
      title: 'RESTful API',
      description: 'Clean, well-documented endpoints for all inheritance contract operations.'
    },
    {
      icon: Box,
      title: 'Multi-Chain Support',
      description: 'Generate contracts for Ethereum, Solana, TON, and more blockchains.'
    },
    {
      icon: Shield,
      title: 'Legal Compliance',
      description: 'Built-in templates for Common Law, Civil Law, and Islamic inheritance.'
    },
    {
      icon: Zap,
      title: 'Webhooks',
      description: 'Real-time notifications for contract deployments, verifications, and triggers.'
    }
  ];

  const codeExample = `// Generate an inheritance contract
const response = await fetch('https://api.heir.es/api/v1/contracts/generate', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer YOUR_API_KEY',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    blockchain: 'evm',
    ownerAddress: '0x...',
    beneficiaries: [
      { name: 'Alice', address: '0x...', percentage: 50 },
      { name: 'Bob', address: '0x...', percentage: 50 }
    ],
    deadMansSwitch: {
      enabled: true,
      interval: 31536000 // 1 year
    }
  })
});

const { contractCode, compiled } = await response.json();`;

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}>
      {/* Header */}
      <header className="border-b" style={{ borderColor: 'var(--color-border)' }}>
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold">H</span>
            </div>
            <span className="text-lg font-semibold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
              HEIR API
            </span>
          </Link>
          <div className="flex items-center gap-4">
            <a 
              href="https://docs.heir.es" 
              target="_blank"
              className="text-sm transition-colors"
              style={{ color: 'var(--color-text-muted)' }}
            >
              Documentation
            </a>
            <Link to="/login" className="dev-btn dev-btn-ghost dev-btn-sm">
              Sign In
            </Link>
            <Link to="/signup" className="dev-btn dev-btn-primary dev-btn-sm">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-6 py-24 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <span className="inline-block px-4 py-1.5 mb-6 text-sm font-medium rounded-full" style={{ background: 'var(--dev-accent-bg)', color: 'var(--dev-accent)', border: '1px solid rgba(99, 102, 241, 0.2)' }}>
            Developer API
          </span>
          <h1 className="text-5xl md:text-6xl font-bold mb-6" style={{ color: 'var(--color-text)' }}>
            Build Intelligent Inheritance
            <br />
            Into Your App
          </h1>
          <p className="text-xl max-w-2xl mx-auto mb-10" style={{ color: 'var(--color-text-muted)' }}>
            The HEIR API lets you generate, deploy, and manage smart contract-based 
            inheritance plans programmatically. Legal, secure, and blockchain-agnostic.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/signup" className="dev-btn dev-btn-primary dev-btn-lg">
              Start Building Free
              <ArrowRight size={20} />
            </Link>
            <a 
              href="https://docs.heir.es" 
              target="_blank"
              className="dev-btn dev-btn-secondary dev-btn-lg"
            >
              Read the Docs
            </a>
          </div>
        </motion.div>
      </section>

      {/* Code Example */}
      <section className="max-w-5xl mx-auto px-6 pb-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="rounded-2xl overflow-hidden"
          style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
        >
          <div className="px-4 py-3 border-b flex items-center gap-2" style={{ borderColor: 'var(--color-border)' }}>
            <div className="w-3 h-3 rounded-full" style={{ background: 'rgba(239, 68, 68, 0.8)' }} />
            <div className="w-3 h-3 rounded-full" style={{ background: 'rgba(234, 179, 8, 0.8)' }} />
            <div className="w-3 h-3 rounded-full" style={{ background: 'rgba(34, 197, 94, 0.8)' }} />
            <span className="ml-3 text-sm" style={{ color: 'var(--color-text-muted)' }}>generate-contract.js</span>
          </div>
          <pre className="p-6 text-sm overflow-x-auto">
            <code style={{ color: 'var(--color-text)' }}>{codeExample}</code>
          </pre>
        </motion.div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-6 pb-24">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold mb-4" style={{ color: 'var(--color-text)' }}>Everything You Need</h2>
          <p style={{ color: 'var(--color-text-muted)' }}>
            A complete toolkit for building inheritance solutions
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 * i }}
              className="dev-card"
            >
              <div className="w-12 h-12 mb-4 rounded-xl flex items-center justify-center" style={{ background: 'var(--dev-accent-bg)' }}>
                <feature.icon size={24} style={{ color: 'var(--dev-accent)' }} />
              </div>
              <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--color-text)' }}>{feature.title}</h3>
              <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="max-w-7xl mx-auto px-6 pb-24">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold mb-4" style={{ color: 'var(--color-text)' }}>Simple Pricing</h2>
          <p style={{ color: 'var(--color-text-muted)' }}>
            Start free, scale as you grow
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          <div className="dev-card">
            <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--color-text)' }}>Free</h3>
            <p className="text-3xl font-bold mb-4" style={{ color: 'var(--color-text)' }}>$0<span className="text-sm font-normal" style={{ color: 'var(--color-text-muted)' }}>/mo</span></p>
            <ul className="text-sm space-y-2 mb-6" style={{ color: 'var(--color-text-muted)' }}>
              <li>• 3,000 requests/month</li>
              <li>• 1 API key</li>
              <li>• Basic support</li>
            </ul>
            <Link to="/signup" className="dev-btn dev-btn-secondary w-full">
              Get Started
            </Link>
          </div>
          <div className="dev-card dev-plan-current relative">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-xs font-semibold rounded-full">
              Popular
            </span>
            <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--color-text)' }}>Partner</h3>
            <p className="text-3xl font-bold mb-4" style={{ color: 'var(--color-text)' }}>$199<span className="text-sm font-normal" style={{ color: 'var(--color-text-muted)' }}>/mo</span></p>
            <ul className="text-sm space-y-2 mb-6" style={{ color: 'var(--color-text-muted)' }}>
              <li>• 100,000 requests/month</li>
              <li>• Unlimited API keys</li>
              <li>• Embeddable wizard</li>
              <li>• Priority support</li>
            </ul>
            <Link to="/signup" className="dev-btn dev-btn-primary w-full">
              Start Free Trial
            </Link>
          </div>
          <div className="dev-card">
            <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--color-text)' }}>Enterprise</h3>
            <p className="text-3xl font-bold mb-4" style={{ color: 'var(--color-text)' }}>Custom</p>
            <ul className="text-sm space-y-2 mb-6" style={{ color: 'var(--color-text-muted)' }}>
              <li>• Unlimited requests</li>
              <li>• Dedicated support</li>
              <li>• Custom integrations</li>
              <li>• SLA guarantee</li>
            </ul>
            <Link to="/contact?plan=enterprise" className="dev-btn dev-btn-secondary w-full">
              Contact Sales
            </Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t" style={{ borderColor: 'var(--color-border)' }}>
        <div className="max-w-4xl mx-auto px-6 py-24 text-center">
          <h2 className="text-3xl font-bold mb-4" style={{ color: 'var(--color-text)' }}>Ready to Build?</h2>
          <p className="mb-8" style={{ color: 'var(--color-text-muted)' }}>
            Join hundreds of developers building the future of digital inheritance.
          </p>
          <Link to="/signup" className="dev-btn dev-btn-primary dev-btn-lg">
            Create Free Account
            <ArrowRight size={20} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t" style={{ borderColor: 'var(--color-border)' }}>
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-wrap justify-between items-center gap-4 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          <p>© 2024 HEIR Labs. All rights reserved.</p>
          <div className="flex gap-6">
            <a href="/privacy" className="transition-colors" style={{ color: 'var(--color-text-muted)' }}>Privacy</a>
            <a href="/terms" className="transition-colors" style={{ color: 'var(--color-text-muted)' }}>Terms</a>
            <a href="https://docs.heir.es" className="transition-colors" style={{ color: 'var(--color-text-muted)' }}>Documentation</a>
            <a href="https://github.com/heirlabs" className="transition-colors" style={{ color: 'var(--color-text-muted)' }}>GitHub</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

