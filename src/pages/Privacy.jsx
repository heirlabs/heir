import React, { useState } from 'react';
import { Shield, Mail, Trash2, Download, Eye, Edit, Lock, Server, Globe, ArrowRight, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Privacy() {
  const [deleteEmail, setDeleteEmail] = useState('');
  const [deleteSubmitted, setDeleteSubmitted] = useState(false);

  const handleDeleteRequest = (e) => {
    e.preventDefault();
    // Open email client with pre-filled deletion request
    const subject = encodeURIComponent('Account Deletion Request');
    const body = encodeURIComponent(`Hello Heir Support,

I would like to request the deletion of my account and all associated data.

Email: ${deleteEmail}

Please confirm once my data has been deleted.

Thank you.`);
    window.location.href = `mailto:privacy@heir.es?subject=${subject}&body=${body}`;
    setDeleteSubmitted(true);
  };

  const dataTypes = [
    {
      icon: <Mail className="w-5 h-5" />,
      name: 'Email Address',
      purpose: 'Authentication via magic link login',
      shared: false
    },
    {
      icon: <Edit className="w-5 h-5" />,
      name: 'Beneficiary Names',
      purpose: 'Estate planning and contract generation',
      shared: false
    },
    {
      icon: <Lock className="w-5 h-5" />,
      name: 'Wallet Addresses',
      purpose: 'Smart contract deployment',
      shared: false
    },
    {
      icon: <Server className="w-5 h-5" />,
      name: 'App Usage Data',
      purpose: 'Improving our services',
      shared: false
    }
  ];

  const userRights = [
    { icon: <Eye />, title: 'Access', description: 'Request a copy of your personal data' },
    { icon: <Edit />, title: 'Correction', description: 'Request correction of inaccurate data' },
    { icon: <Trash2 />, title: 'Deletion', description: 'Request deletion of your account and data' },
    { icon: <Download />, title: 'Portability', description: 'Receive your data in a portable format' }
  ];

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}>
      {/* Header */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-emerald-900/20 to-transparent" />
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.1) 0%, transparent 50%)`,
        }} />
        
        <div className="relative max-w-4xl mx-auto px-4 py-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-500/20 mb-6">
              <Shield className="w-8 h-8 text-emerald-400" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-4">Privacy Policy</h1>
            <p className="text-xl" style={{ color: 'var(--color-text-muted)' }}>
              Last Updated: January 12, 2026
            </p>
          </motion.div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 pb-20">
        {/* Introduction */}
        <section className="mb-16">
          <p className="text-lg leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
            Heir Labs ("we", "our", or "us") operates the Heir platform and mobile applications. 
            This policy explains how we collect, use, and protect your personal data when you use our services.
          </p>
        </section>

        {/* Data We Collect */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
            <Server className="w-6 h-6 text-emerald-400" />
            Data We Collect
          </h2>
          <div className="grid gap-4">
            {dataTypes.map((type, index) => (
              <motion.div
                key={type.name}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-start gap-4 p-4 rounded-lg" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
              >
                <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
                  {type.icon}
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold">{type.name}</h3>
                  <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{type.purpose}</p>
                </div>
                <div className="text-xs px-2 py-1 rounded bg-emerald-500/20 text-emerald-400">
                  {type.shared ? 'Shared' : 'Not Shared'}
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Data We Don't Collect */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold mb-6">Data We Do NOT Collect</h2>
          <div className="p-6 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
            <ul className="grid md:grid-cols-2 gap-3">
              {[
                'Private keys or seed phrases',
                'Biometric data',
                'Location data',
                'Contacts or call logs',
                'Photos or videos',
                'Browsing history'
              ].map((item) => (
                <li key={item} className="flex items-center gap-2" style={{ color: 'var(--color-text-muted)' }}>
                  <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Your Rights */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold mb-6">Your Rights</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {userRights.map((right, index) => (
              <motion.div
                key={right.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="p-4 rounded-lg" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="text-emerald-400">{right.icon}</div>
                  <h3 className="font-semibold">{right.title}</h3>
                </div>
                <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{right.description}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Third-Party Services */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
            <Globe className="w-6 h-6 text-emerald-400" />
            Third-Party Services
          </h2>
          <div className="space-y-4">
            <div className="p-4 rounded-lg" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
              <h3 className="font-semibold mb-2">Venice AI</h3>
              <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Powers our AI estate planning agents. Chat messages are processed but not stored.</p>
            </div>
            <div className="p-4 rounded-lg" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
              <h3 className="font-semibold mb-2">Blockchain Networks</h3>
              <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Smart contract transactions are recorded on public blockchains and are immutable by design.</p>
            </div>
            <div className="p-4 rounded-lg" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
              <h3 className="font-semibold mb-2">Brevo (Email)</h3>
              <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Used for magic link authentication. Only your email address is shared.</p>
            </div>
          </div>
        </section>

        {/* Security */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
            <Lock className="w-6 h-6 text-emerald-400" />
            Security
          </h2>
          <div className="grid md:grid-cols-3 gap-4">
            {[
              { title: 'Encrypted Transit', desc: 'All data uses HTTPS/TLS encryption' },
              { title: 'Encrypted Storage', desc: 'Sensitive data encrypted at rest' },
              { title: 'Regular Audits', desc: 'Security testing and code reviews' }
            ].map((item) => (
              <div key={item.title} className="p-4 rounded-lg text-center" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                <h3 className="font-semibold mb-1">{item.title}</h3>
                <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Account Deletion */}
        <section className="mb-16" id="delete-account">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
            <Trash2 className="w-6 h-6 text-red-400" />
            Delete Your Account
          </h2>
          <div className="p-6 rounded-xl bg-red-500/10 border border-red-500/20">
            <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>
              You have the right to request deletion of your account and all associated data. 
              Upon request, we will delete your personal information within 30 days.
            </p>
            
            {!deleteSubmitted ? (
              <form onSubmit={handleDeleteRequest} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Your Email Address</label>
                  <input
                    type="email"
                    required
                    value={deleteEmail}
                    onChange={(e) => setDeleteEmail(e.target.value)}
                    placeholder="Enter the email associated with your account"
                    className="w-full px-4 py-3 rounded-lg focus:border-red-400 focus:outline-none transition-colors"
                    style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
                  />
                </div>
                <button
                  type="submit"
                  className="flex items-center gap-2 px-6 py-3 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-400 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  Request Account Deletion
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-3 text-emerald-400">
                <CheckCircle className="w-5 h-5" />
                <span>Email client opened. Please send the pre-filled email to complete your request.</span>
              </div>
            )}
            
            <p className="text-sm mt-4" style={{ color: 'var(--color-text-muted)' }}>
              Note: Data stored on public blockchains (deployed smart contracts) cannot be deleted 
              as they are immutable by design.
            </p>
          </div>
        </section>

        {/* Contact */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold mb-6">Contact Us</h2>
          <div className="p-6 rounded-xl" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
            <p className="mb-4" style={{ color: 'var(--color-text-muted)' }}>
              If you have questions about this Privacy Policy or want to exercise your data rights:
            </p>
            <div className="space-y-2">
              <a href="mailto:privacy@heir.es" className="flex items-center gap-2 text-emerald-400 hover:text-emerald-300 transition-colors">
                <Mail className="w-4 h-4" />
                privacy@heir.es
              </a>
              <a href="mailto:support@heir.es" className="flex items-center gap-2 text-emerald-400 hover:text-emerald-300 transition-colors">
                <Mail className="w-4 h-4" />
                support@heir.es
              </a>
            </div>
          </div>
        </section>

        {/* Policy Updates */}
        <section>
          <h2 className="text-2xl font-bold mb-4">Policy Updates</h2>
          <p style={{ color: 'var(--color-text-muted)' }}>
            We may update this Privacy Policy from time to time. Material changes will be 
            communicated via email or in-app notification. Continued use of our services 
            after changes constitutes acceptance of the updated policy.
          </p>
        </section>
      </div>
    </div>
  );
}
