import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link2, Wallet, Shield, CheckCircle, ArrowRight, X, AlertCircle, Loader2 } from 'lucide-react';

/**
 * DeFAIConnect - Account linking flow for connecting HEIR estate to DeFAI platform
 * Handles wallet verification and estate-to-DeFAI account linking
 */
const DeFAIConnect = ({
  isOpen,
  onClose,
  walletAddress,
  estateId,
  onConnect
}) => {
  const [step, setStep] = useState(1); // 1: intro, 2: verify, 3: link, 4: success
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const steps = [
    { id: 1, title: 'Introduction', description: 'Learn about DeFAI' },
    { id: 2, title: 'Verify Estate', description: 'Confirm ownership' },
    { id: 3, title: 'Link Account', description: 'Connect to DeFAI' },
    { id: 4, title: 'Complete', description: 'Start growing' }
  ];

  const handleConnect = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Simulate API call to link accounts
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Call the actual connect handler
      await onConnect?.({
        walletAddress,
        estateId,
        agreedToTerms
      });
      
      setStep(4);
    } catch (err) {
      setError(err.message || 'Failed to connect. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Simulate estate verification
      await new Promise(resolve => setTimeout(resolve, 1500));
      setStep(3);
    } catch (err) {
      setError('Estate verification failed. Please ensure your estate is fully configured.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          onClick={onClose}
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-lg rounded-2xl overflow-hidden" style={{ background: 'var(--color-bg)', border: '1px solid var(--color-border)' }}
        >
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-lg hover:bg-gray-500/20 transition-colors z-10"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>

          {/* Progress Steps */}
          <div className="px-6 pt-6">
            <div className="flex items-center justify-between mb-6">
              {steps.map((s, idx) => (
                <React.Fragment key={s.id}>
                  <div className="flex flex-col items-center">
                    <div className={`
                      w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium
                      ${step >= s.id 
                        ? 'bg-gradient-to-r from-purple-500 to-green-500 text-white' 
                        : 'text-gray-500'
                      }
                    `} style={step < s.id ? { background: 'var(--color-surface)' } : undefined}>
                      {step > s.id ? <CheckCircle className="w-4 h-4" /> : s.id}
                    </div>
                    <p className={`text-[10px] mt-1 ${step >= s.id ? '' : 'text-gray-500'}`} style={step >= s.id ? { color: 'var(--color-text)' } : undefined}>
                      {s.title}
                    </p>
                  </div>
                  {idx < steps.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-2 ${step > s.id ? 'bg-gradient-to-r from-purple-500 to-green-500' : ''}`} style={step <= s.id ? { background: 'var(--color-border)' } : undefined} />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Content */}
          <div className="px-6 pb-6">
            {/* Step 1: Introduction */}
            {step === 1 && (
              <div>
                <div className="text-center mb-6">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-r from-purple-500/20 to-green-500/20 flex items-center justify-center">
                    <Link2 className="w-8 h-8 text-purple-400" />
                  </div>
                  <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--color-text)' }}>Connect to DeFAI</h2>
                  <p className="text-gray-400 text-sm">
                    Link your HEIR estate to DeFAI platform for wealth growth features
                  </p>
                </div>

                <div className="space-y-3 mb-6">
                  {[
                    { icon: <Shield className="w-4 h-4 text-green-400" />, text: 'Your estate protection remains intact' },
                    { icon: <Wallet className="w-4 h-4 text-purple-400" />, text: 'Stake $HEIR across Solana & Base' },
                    { icon: <Link2 className="w-4 h-4 text-blue-400" />, text: 'AI-powered trading collaboration' }
                  ].map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'var(--color-surface)' }}>
                      {item.icon}
                      <span className="text-sm text-gray-300">{item.text}</span>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => setStep(2)}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-500 to-green-500 text-white font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Step 2: Verify Estate */}
            {step === 2 && (
              <div>
                <div className="text-center mb-6">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-green-500/20 flex items-center justify-center">
                    <Shield className="w-8 h-8 text-green-400" />
                  </div>
                  <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--color-text)' }}>Verify Your Estate</h2>
                  <p className="text-gray-400 text-sm">
                    Confirm you own the connected estate to proceed
                  </p>
                </div>

                <div className="p-4 rounded-xl mb-6" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                  <div className="flex items-center gap-3 mb-3">
                    <Wallet className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-500">Wallet Address</p>
                      <p className="text-sm font-mono" style={{ color: 'var(--color-text)' }}>
                        {walletAddress ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}` : 'Not connected'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Shield className="w-5 h-5 text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-500">Estate ID</p>
                      <p className="text-sm font-mono" style={{ color: 'var(--color-text)' }}>
                        {estateId ? `#${estateId}` : 'Not found'}
                      </p>
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 mb-4">
                    <AlertCircle className="w-4 h-4 text-red-400" />
                    <p className="text-sm text-red-400">{error}</p>
                  </div>
                )}

                <button
                  onClick={handleVerify}
                  disabled={isLoading || !walletAddress || !estateId}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-500 to-green-500 text-white font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      Verify Estate
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Step 3: Link Account */}
            {step === 3 && (
              <div>
                <div className="text-center mb-6">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-purple-500/20 flex items-center justify-center">
                    <Link2 className="w-8 h-8 text-purple-400" />
                  </div>
                  <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--color-text)' }}>Link Your Account</h2>
                  <p className="text-gray-400 text-sm">
                    Review and confirm the connection to DeFAI
                  </p>
                </div>

                <div className="space-y-3 mb-6">
                  <div className="p-4 rounded-xl" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
                    <h4 className="text-sm font-medium mb-2" style={{ color: 'var(--color-text)' }}>What you're agreeing to:</h4>
                    <ul className="space-y-2 text-xs text-gray-400">
                      <li className="flex items-start gap-2">
                        <CheckCircle className="w-3.5 h-3.5 text-green-400 mt-0.5 flex-shrink-0" />
                        <span>DeFAI can read your estate configuration (view-only)</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="w-3.5 h-3.5 text-green-400 mt-0.5 flex-shrink-0" />
                        <span>Growth assets will be included in estate inheritance</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="w-3.5 h-3.5 text-green-400 mt-0.5 flex-shrink-0" />
                        <span>Dead man's switch protects all connected assets</span>
                      </li>
                    </ul>
                  </div>

                  <label className="flex items-start gap-3 p-3 rounded-xl cursor-pointer transition-colors" style={{ background: 'var(--color-surface)' }}>
                    <input
                      type="checkbox"
                      checked={agreedToTerms}
                      onChange={(e) => setAgreedToTerms(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span className="text-xs text-gray-400">
                      I understand and agree to the DeFAI platform terms of service and privacy policy
                    </span>
                  </label>
                </div>

                {error && (
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 mb-4">
                    <AlertCircle className="w-4 h-4 text-red-400" />
                    <p className="text-sm text-red-400">{error}</p>
                  </div>
                )}

                <button
                  onClick={handleConnect}
                  disabled={isLoading || !agreedToTerms}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-500 to-green-500 text-white font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Connecting...
                    </>
                  ) : (
                    <>
                      Connect to DeFAI
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Step 4: Success */}
            {step === 4 && (
              <div className="text-center">
                <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-green-500/20 flex items-center justify-center">
                  <CheckCircle className="w-10 h-10 text-green-400" />
                </div>
                <h2 className="text-xl font-bold mb-2" style={{ color: 'var(--color-text)' }}>Connected!</h2>
                <p className="text-gray-400 text-sm mb-6">
                  Your HEIR estate is now linked to DeFAI. Start growing your wealth!
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={onClose}
                    className="py-3 rounded-xl font-medium transition-colors" style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}
                  >
                    Close
                  </button>
                  <button
                    onClick={() => {
                      onClose();
                      // Navigate to growth dashboard
                      window.location.href = '/grow';
                    }}
                    className="py-3 rounded-xl bg-gradient-to-r from-purple-500 to-green-500 text-white font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                  >
                    Go to Growth
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default DeFAIConnect;
