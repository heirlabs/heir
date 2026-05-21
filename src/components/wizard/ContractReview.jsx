import React, { useState, useEffect } from 'react';
import { Copy, Check, Download, ExternalLink, Rocket, AlertTriangle, Loader, FileText, ChevronRight, ChevronDown, Save, Shield, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { ethers } from 'ethers';
import { useNavigate } from 'react-router-dom';
import ContractPreview from '../deployment/ContractPreview';
import PaymentMethodSelector from '../deployment/PaymentMethodSelector';
import StripePayment from '../deployment/StripePayment';
import { generateLegalWrapper } from '../../utils/LegalWrapper';
import { useAppKitAccount } from '@reown/appkit/react';
import { API } from '../../config';

function ContractReview({ contract, formData, onBack, onSaveDraft, isSaving }) {
  const navigate = useNavigate();
  const { address } = useAppKitAccount();
  const [deployedAddress, setDeployedAddress] = useState(null);
  const [isDeploying, setIsDeploying] = useState(false);
  const [deployError, setDeployError] = useState(null);
  const [network, setNetwork] = useState('sepolia');
  const [paymentMethod, setPaymentMethod] = useState('wallet');
  const [showCode, setShowCode] = useState(false); // Collapsible code view
  
  // Gas Estimates
  const [gasQuote, setGasQuote] = useState(null);
  const [isLoadingQuote, setIsLoadingQuote] = useState(false);

  // Stripe State
  const [showStripe, setShowStripe] = useState(false);

  // Fetch gas quote when network changes
  useEffect(() => {
    const fetchQuote = async () => {
      setIsLoadingQuote(true);
      try {
        const bytecodeLength = contract?.compiled?.bytecode?.length || 15000;
        const res = await fetch(`${API.URL}/api/payments/quote-gas?network=${network}&bytecodeLength=${bytecodeLength}`);
        const data = await res.json();
        setGasQuote(data);
      } catch (err) {
        console.error("Failed to fetch gas quote", err);
      } finally {
        setIsLoadingQuote(false);
      }
    };
    
    if (contract) {
        fetchQuote();
    }
  }, [network, contract]);

  const recordDeployment = async (contractAddress, txHash, paymentId = null) => {
    try {
      await fetch(`${API.CONTRACTS}/record-deployment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userAddress: address || formData.ownerAddress, // Use provided address if wallet not connected (for Stripe flow)
          contractAddress,
          network,
          deploymentTx: txHash,
          contractInfo: contract.contractInfo,
          abi: contract.compiled.abi,
          paymentId
        }),
      });
    } catch (err) {
      console.error("Failed to record deployment:", err);
    }
  };

  const handleWalletDeploy = async () => {
    if (!window.ethereum) {
      setDeployError("Please install MetaMask or another Web3 wallet to deploy.");
      return;
    }

    // Debug: Check what's in the contract object
    console.log('[Deploy Debug] Contract object:', contract);
    console.log('[Deploy Debug] Has compiled?', !!contract.compiled);
    
    if (!contract.compiled) {
      setDeployError("Compilation artifacts missing. Cannot deploy automatically.");
      return;
    }

    setIsDeploying(true);
    setDeployError(null);

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);
      const signer = await provider.getSigner();

      // Check network match (optional but good practice)
      // const currentNetwork = await provider.getNetwork();
      // if (currentNetwork.name !== network) ... warn user

      const factory = new ethers.ContractFactory(
        contract.compiled.abi,
        contract.compiled.bytecode,
        signer
      );

      const lockupPeriod = contract.contractInfo.lockupPeriod || 31536000;
      // Pass constructor arguments here
      const deployment = await factory.deploy(lockupPeriod);

      await deployment.waitForDeployment();
      const address = await deployment.getAddress();
      const txHash = deployment.deploymentTransaction()?.hash;

      // Record in backend
      await recordDeployment(address, txHash);

      setDeployedAddress(address);

    } catch (err) {
      console.error("Deployment failed:", err);
      setDeployError(err.message || "Deployment failed");
    } finally {
      setIsDeploying(false);
    }
  };

  const handleStripeSuccess = async (paymentIntent) => {
    // Payment successful - call backend to deploy contract using platform relayer
    setIsDeploying(true);
    setShowStripe(false);
    
    try {
      let response;
      
      // Use different endpoints for different blockchains
      if (formData.blockchain === 'solana') {
        // Solana gasless deployment
        response = await fetch(`${API.URL}/api/solana/deploy-gasless`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            paymentIntentId: paymentIntent.id,
            contractCode: contract.contractCode,
            network: network === 'mainnet' ? 'mainnet' : network.includes('devnet') ? 'devnet' : 'testnet'
          }),
        });
      } else {
        // EVM gasless deployment
        response = await fetch(`${API.URL}/api/contracts/deploy-gasless`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            paymentIntentId: paymentIntent.id,
            network,
            contractData: {
              abi: contract.compiled?.abi,
              bytecode: contract.compiled?.bytecode,
              constructorArgs: [contract.contractInfo?.lockupPeriod || formData.deadMansSwitch?.lockupPeriod || 31536000],
              contractInfo: contract.contractInfo
            },
            ownerAddress: address || formData.ownerAddress
          }),
        });
      }
      
      const result = await response.json();
      
      if (!response.ok || !result.success) {
        throw new Error(result.error || result.message || 'Deployment failed');
      }
      
      // Solana uses programId, EVM uses contractAddress
      const deployedAddr = result.programId || result.contractAddress;
      await recordDeployment(deployedAddr, result.transactionHash, paymentIntent.id);
      setDeployedAddress(deployedAddr);
        
    } catch (err) {
      console.error('Gasless deployment failed:', err);
      setDeployError(
        err.message === 'Gasless deployment not available' 
          ? "Gasless deployment is coming soon. Please use wallet deployment for now, or contact support with Payment ID: " + paymentIntent.id
          : "Platform deployment failed: " + err.message + ". Contact support with Payment ID: " + paymentIntent.id
      );
    } finally {
      setIsDeploying(false);
    }
  };

  // Handle Solana deployment via server
  const handleSolanaDeploy = async () => {
    setIsDeploying(true);
    setDeployError(null);
    
    try {
      // First check if server-side deployment is available
      const statusRes = await fetch(`${API.URL}/api/solana/status`);
      const status = await statusRes.json();
      
      if (!status.ready) {
        // Server can't compile - guide to manual download
        setDeployError(
          "Server-side Solana deployment is not yet available. Please download the code and deploy using 'anchor build && anchor deploy'."
        );
        return;
      }
      
      // Deploy via server
      const deployRes = await fetch(`${API.URL}/api/solana/deploy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          contractCode: contract.contractCode,
          network: network === 'mainnet' ? 'mainnet' : network.includes('devnet') ? 'devnet' : 'testnet'
        })
      });
      
      const result = await deployRes.json();
      
      if (result.success) {
        setDeployedAddress(result.programId);
        // Record deployment
        await recordDeployment(result.programId, null);
      } else {
        setDeployError(result.message || result.error || 'Deployment failed');
      }
    } catch (err) {
      console.error('Solana deployment error:', err);
      setDeployError(err.message || 'Deployment failed. Please try downloading and deploying manually.');
    } finally {
      setIsDeploying(false);
    }
  };

  const handleDeployClick = () => {
    // Handle Solana deployment
    if (formData.blockchain === 'solana') {
      if (paymentMethod === 'stripe') {
        setShowStripe(true);
      } else {
        handleSolanaDeploy();
      }
      return;
    }
    
    // TON still requires manual deployment for now
    if (formData.blockchain === 'ton') {
      setDeployError("TON contracts require TON CLI for deployment. Please download the code and deploy manually.");
      return;
    }
    
    // EVM deployment
    if (paymentMethod === 'stripe') {
      setShowStripe(true);
    } else {
      handleWalletDeploy();
    }
  };

  const getPlainEnglishSummary = () => {
    if (!contract) return '';

    // Get blockchain from formData (more reliable) or contract.contractInfo
    const blockchain = formData.blockchain || contract.contractInfo?.blockchain || 'Ethereum';
    const blockchainDisplay = blockchain === 'evm' ? 'Ethereum' : blockchain.charAt(0).toUpperCase() + blockchain.slice(1);
    
    let summary = `This ${blockchainDisplay} smart contract will manage the inheritance of your digital assets.\n\n`;

    // Get lockup period from formData.deadMansSwitch (user input) or fallback to contract.contractInfo
    const lockupPeriod = formData.deadMansSwitch?.lockupPeriod || contract.contractInfo?.lockupPeriod || 31536000;
    const lockupDays = Math.round(lockupPeriod / 86400);
    
    summary += `**Dead Man's Switch:** `;
    summary += `Assets will be locked for ${lockupDays} days. `;
    summary += `After this period of inactivity, beneficiaries can claim their allocated shares.\n\n`;

    summary += `**Distribution:** `;
    const templateType = formData.inheritanceTemplate?.type || '';
    if (templateType.includes('islamic')) {
      summary += `Assets will be distributed according to Islamic inheritance law with fixed shares based on relationships.\n\n`;
    } else if (templateType === 'common-law') {
      summary += `Assets will be distributed according to Common Law principles.\n\n`;
    } else if (templateType === 'civil-law') {
      summary += `Assets will be distributed according to Civil Law with forced heirship rules.\n\n`;
    } else if (templateType.includes('jewish')) {
      summary += `Assets will be distributed according to Jewish inheritance traditions.\n\n`;
    } else if (templateType.includes('christian')) {
      summary += `Assets will be distributed according to Christian inheritance principles.\n\n`;
    } else if (templateType.includes('hindu')) {
      summary += `Assets will be distributed according to Hindu succession law.\n\n`;
    } else {
      summary += `Assets will be distributed to ${formData.beneficiaries?.length || 0} beneficiary(ies).\n\n`;
    }

    return summary;
  };

  if (!contract) return null;

  // --- SUCCESS VIEW (Post-Deployment) ---
  if (deployedAddress) {
    return (
      <div className="wizard-step">
        <div className="step-header">
          <div style={{ 
            width: '64px', height: '64px', 
            background: '#4caf50', borderRadius: '50%', 
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 1.5rem'
          }}>
            <Check size={32} color="white" />
          </div>
          <h2 style={{ color: '#4caf50' }}>Contract Deployed Successfully!</h2>
          <p>Your inheritance contract is now live on the blockchain.</p>
        </div>

        <div className="card" style={{ marginBottom: '2rem', border: '1px solid #4caf50', background: 'rgba(76, 175, 80, 0.1)' }}>
          <h3 style={{ marginBottom: '1rem', color: '#4caf50' }}>Contract Address</h3>
          <div style={{
            background: 'var(--color-surface)',
            padding: '1rem',
            borderRadius: '8px',
            fontFamily: 'monospace',
            fontSize: '1.1rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            wordBreak: 'break-all'
          }}>
            {deployedAddress}
            <button 
              onClick={() => {navigator.clipboard.writeText(deployedAddress)}} 
              style={{ background: 'none', border: 'none', color: 'var(--color-text)', cursor: 'pointer' }}
              title="Copy Address"
            >
              <Copy size={18} />
            </button>
          </div>

          <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'center' }}>
            <button
              className="btn btn-secondary"
              onClick={() => generateLegalWrapper(formData, deployedAddress)}
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', justifyContent: 'center' }}
            >
              <FileText size={16} />
              Download Final Legal PDF (Activated)
            </button>
          </div>
        </div>

        <div className="card" style={{ marginBottom: '2rem' }}>
          <h3>Next Steps</h3>
          <ol style={{ marginLeft: '1.5rem', lineHeight: '1.8', marginTop: '1rem' }}>
            <li><strong>Fund Your Contract:</strong> Send the assets (ETH, Tokens, NFTs) you wish to bequeath to the contract address above.</li>
            <li><strong>Share Details (Optional):</strong> Inform your beneficiaries about the contract address, or rely on the platform notifications if enabled.</li>
            <li><strong>Stay Active:</strong> Interact with the contract occasionally to reset the Dead Man's Switch timer.</li>
          </ol>
        </div>

        <div className="button-group">
          <button 
            className="btn btn-primary" 
            onClick={() => navigate('/estate')}
            style={{ width: '100%' }}
          >
            Go to Estate Dashboard
          </button>
        </div>
      </div>
    );
  }

  // --- DEPLOYMENT VIEW (Review & Action) ---
  return (
    <div className="wizard-step">
      <div className="step-header">
        <h2>Review & Deploy</h2>
        <p>Your smart contract has been generated. Review the details and deploy it to the blockchain.</p>
      </div>

      <div className="contract-review-grid" style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }}>
        
        {/* Left/Top: Summary & Analysis */}
        <div>
          {/* Trail of Bits Security Audit Card */}
          {contract.securityReport && (
            <div className="card" style={{ 
              marginBottom: '1.5rem', 
              borderLeft: `4px solid ${
                contract.securityReport.summary.securityScore >= 80 ? '#4caf50' : 
                contract.securityReport.summary.securityScore >= 60 ? '#ffc107' : 
                '#ff4444'
              }`,
              background: 'linear-gradient(145deg, var(--color-surface) 0%, rgba(76, 175, 80, 0.03) 100%)'
            }}>
              <h3 style={{ 
                marginBottom: '1rem', 
                display: 'flex', 
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Shield size={20} color="#4caf50" />
                  Security Audit
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ 
                    fontSize: '0.8rem', 
                    padding: '0.2rem 0.6rem', 
                    borderRadius: '4px',
                    background: 'rgba(76, 175, 80, 0.1)',
                    color: '#4caf50',
                    border: '1px solid rgba(76, 175, 80, 0.3)'
                  }}>
                    Audited by Trail of Bits Agent Skills
                  </span>
                  <span style={{ 
                    fontSize: '1rem', 
                    padding: '0.3rem 0.8rem', 
                    borderRadius: '12px',
                    background: contract.securityReport.summary.securityScore >= 80 ? 
                      'rgba(76, 175, 80, 0.2)' : 
                      contract.securityReport.summary.securityScore >= 60 ? 
                      'rgba(255, 193, 7, 0.2)' : 
                      'rgba(255, 68, 68, 0.2)',
                    color: contract.securityReport.summary.securityScore >= 80 ? 
                      '#4caf50' : 
                      contract.securityReport.summary.securityScore >= 60 ? 
                      '#ffc107' : 
                      '#ff4444',
                    fontWeight: 'bold'
                  }}>
                    {contract.securityReport.summary.securityScore}/100
                  </span>
                </div>
              </h3>
              
              {/* Security Metrics */}
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(4, 1fr)', 
                gap: '1rem', 
                marginBottom: '1rem',
                fontSize: '0.85rem'
              }}>
                <div style={{ 
                  padding: '0.5rem',
                  background: contract.securityReport.summary.criticalIssues > 0 ? 
                    'rgba(255, 68, 68, 0.1)' : 'rgba(76, 175, 80, 0.1)',
                  borderRadius: '4px',
                  textAlign: 'center'
                }}>
                  <div style={{ 
                    color: contract.securityReport.summary.criticalIssues > 0 ? '#ff4444' : '#4caf50',
                    fontWeight: 'bold',
                    fontSize: '1.2rem'
                  }}>
                    {contract.securityReport.summary.criticalIssues}
                  </div>
                  <div style={{ opacity: 0.7, marginTop: '0.2rem' }}>Critical</div>
                </div>
                
                <div style={{ 
                  padding: '0.5rem',
                  background: contract.securityReport.summary.highIssues > 0 ? 
                    'rgba(255, 152, 0, 0.1)' : 'rgba(76, 175, 80, 0.1)',
                  borderRadius: '4px',
                  textAlign: 'center'
                }}>
                  <div style={{ 
                    color: contract.securityReport.summary.highIssues > 0 ? '#ff9800' : '#4caf50',
                    fontWeight: 'bold',
                    fontSize: '1.2rem'
                  }}>
                    {contract.securityReport.summary.highIssues}
                  </div>
                  <div style={{ opacity: 0.7, marginTop: '0.2rem' }}>High</div>
                </div>
                
                <div style={{ 
                  padding: '0.5rem',
                  background: contract.securityReport.summary.mediumIssues > 0 ? 
                    'rgba(255, 193, 7, 0.1)' : 'rgba(76, 175, 80, 0.1)',
                  borderRadius: '4px',
                  textAlign: 'center'
                }}>
                  <div style={{ 
                    color: contract.securityReport.summary.mediumIssues > 0 ? '#ffc107' : '#4caf50',
                    fontWeight: 'bold',
                    fontSize: '1.2rem'
                  }}>
                    {contract.securityReport.summary.mediumIssues}
                  </div>
                  <div style={{ opacity: 0.7, marginTop: '0.2rem' }}>Medium</div>
                </div>
                
                <div style={{ 
                  padding: '0.5rem',
                  background: 'rgba(33, 150, 243, 0.1)',
                  borderRadius: '4px',
                  textAlign: 'center'
                }}>
                  <div style={{ 
                    color: '#2196f3',
                    fontWeight: 'bold',
                    fontSize: '1.2rem'
                  }}>
                    {contract.securityReport.summary.lowIssues}
                  </div>
                  <div style={{ opacity: 0.7, marginTop: '0.2rem' }}>Low</div>
                </div>
              </div>
              
              {/* Entry Points Analysis */}
              {contract.contractInfo?.security?.entryPoints && (
                <div style={{ 
                  marginBottom: '1rem',
                  padding: '0.8rem',
                  background: 'var(--color-surface)',
                  borderRadius: '6px'
                }}>
                  <h4 style={{ fontSize: '0.9rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Info size={16} />
                    Entry Point Analysis
                  </h4>
                  <div style={{ display: 'flex', gap: '2rem', fontSize: '0.85rem' }}>
                    <div>State-Changing: <strong>{contract.contractInfo.security.entryPoints.stateChanging}</strong></div>
                    <div>Privileged: <strong>{contract.contractInfo.security.entryPoints.privileged}</strong></div>
                    <div>External: <strong>{contract.contractInfo.security.entryPoints.external}</strong></div>
                  </div>
                </div>
              )}
              
              {/* Security Recommendations */}
              {contract.contractInfo?.security?.recommendations && 
               contract.contractInfo.security.recommendations.length > 0 && (
                <div>
                  <h4 style={{ fontSize: '0.9rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <AlertCircle size={16} />
                    Top Recommendations
                  </h4>
                  <ul style={{ marginLeft: '1.5rem', fontSize: '0.85rem', opacity: 0.9 }}>
                    {contract.contractInfo.security.recommendations.map((rec, idx) => (
                      <li key={idx} style={{ marginBottom: '0.3rem' }}>
                        <span style={{ 
                          color: rec.priority === 'CRITICAL' ? '#ff4444' : 
                                rec.priority === 'HIGH' ? '#ff9800' : 
                                rec.priority === 'MEDIUM' ? '#ffc107' : '#2196f3',
                          fontWeight: 'bold'
                        }}>
                          [{rec.priority}]
                        </span> {rec.action}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              
              {/* Compliance Status */}
              {contract.contractInfo?.security?.compliance && (
                <div style={{ 
                  marginTop: '1rem',
                  padding: '0.5rem 0.8rem',
                  background: contract.contractInfo.security.compliance.isCompliant ? 
                    'rgba(76, 175, 80, 0.1)' : 'rgba(255, 193, 7, 0.1)',
                  borderRadius: '4px',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  {contract.contractInfo.security.compliance.isCompliant ? 
                    <CheckCircle size={16} color="#4caf50" /> : 
                    <AlertCircle size={16} color="#ffc107" />
                  }
                  Specification Compliance: {' '}
                  {contract.contractInfo.security.compliance.isCompliant ? 
                    'All requirements met' : 
                    `Missing: ${contract.contractInfo.security.compliance.missing.join(', ')}`
                  }
                </div>
              )}
            </div>
          )}
          
          {/* Legacy Analysis Card (if no security report) */}
          {!contract.securityReport && contract.analysis && (
            <div className="card" style={{ marginBottom: '1.5rem', borderLeft: `4px solid ${contract.analysis.summary.riskLevel === 'low' ? '#4caf50' : '#ffc107'}` }}>
              <h3 style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between' }}>
                Security Analysis
                <span style={{ 
                  fontSize: '0.9rem', 
                  padding: '0.2rem 0.8rem', 
                  borderRadius: '12px',
                  background: contract.analysis.summary.riskLevel === 'low' ? 'rgba(76, 175, 80, 0.2)' : 'rgba(255, 193, 7, 0.2)',
                  color: contract.analysis.summary.riskLevel === 'low' ? '#4caf50' : '#ffc107'
                }}>
                  {contract.analysis.riskScore} / 100
                </span>
              </h3>
              
              <div style={{ display: 'flex', gap: '2rem', fontSize: '0.9rem' }}>
                <div>Issues: <strong>{contract.analysis.summary.totalIssues}</strong></div>
                <div>Warnings: <strong>{contract.analysis.summary.totalWarnings}</strong></div>
              </div>
              
              {contract.analysis.issues.length > 0 && (
                 <div style={{ marginTop: '0.5rem', color: '#ff4444', fontSize: '0.85rem' }}>
                   {contract.analysis.issues.length} issues detected. Review code carefully.
                 </div>
              )}
            </div>
          )}

          {/* Plain English Summary */}
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem', color: '#cfb53b' }}>Contract Summary</h3>
            <div className="summary-text" style={{ whiteSpace: 'pre-line', lineHeight: '1.6', fontSize: '0.95rem', opacity: 0.9 }}>
              {getPlainEnglishSummary()}
            </div>
          </div>
          
          {/* Code Preview Toggle */}
          <div 
            className="card" 
            style={{ marginBottom: '1.5rem', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            onClick={() => setShowCode(!showCode)}
          >
             <h3 style={{ margin: 0, fontSize: '1rem' }}>View Source Code</h3>
             {showCode ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
          </div>
          
          {showCode && (
            <div style={{ marginBottom: '1.5rem' }}>
               <ContractPreview contractCode={contract.contractCode} language={contract.contractInfo?.language?.toLowerCase()} />
            </div>
          )}
        </div>

        {/* Right/Bottom: Deployment Actions */}
        <div className="deployment-actions-container">
          <div className="card" style={{ 
            background: 'linear-gradient(145deg, var(--color-surface) 0%, rgba(207, 181, 59, 0.05) 100%)',
            border: '1px solid rgba(207, 181, 59, 0.2)'
          }}>
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Rocket size={20} color="#cfb53b" />
              Deploy Contract
            </h3>

            {/* Network Selection */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>Select Network</label>
              <select 
                value={network} 
                onChange={(e) => setNetwork(e.target.value)}
                style={{ 
                  width: '100%', 
                  padding: '0.8rem', 
                  borderRadius: '4px',
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-text)'
                }}
              >
                {formData.blockchain === 'solana' ? (
                  <>
                    <option value="devnet">Solana Devnet (Recommended for testing)</option>
                    <option value="testnet">Solana Testnet</option>
                    <option value="mainnet">Solana Mainnet</option>
                  </>
                ) : (
                  <>
                    <option value="sepolia">Sepolia Testnet (Recommended for testing)</option>
                    <option value="base-sepolia">Base Sepolia Testnet</option>
                    <option value="mainnet">Ethereum Mainnet</option>
                    <option value="base">Base Mainnet</option>
                    <option value="polygon">Polygon Mainnet</option>
                    <option value="arbitrum">Arbitrum One</option>
                  </>
                )}
              </select>
            </div>

            {/* Payment Method */}
            <div style={{ marginBottom: '1.5rem' }}>
               <PaymentMethodSelector 
                  gasEstimate={gasQuote?.ethCost?.toFixed(4) || "0.005"} 
                  gasEstimateUSD={gasQuote?.totalUSD || 15.00} 
                  onSelect={setPaymentMethod}
                  blockchain={formData.blockchain}
               />
            </div>

            {/* Error Message */}
            {deployError && (
              <div className="error-box" style={{ 
                padding: '1rem', 
                background: 'rgba(255, 68, 68, 0.1)', 
                border: '1px solid #ff4444', 
                borderRadius: '6px',
                marginBottom: '1.5rem',
                color: '#ff4444',
                fontSize: '0.9rem'
              }}>
                <AlertTriangle size={16} style={{ display: 'inline', marginRight: '0.5rem', verticalAlign: 'text-bottom' }} />
                {deployError}
              </div>
            )}

            {/* Stripe Payment Form Modal/Inline */}
            {showStripe ? (
                <div style={{ marginBottom: '1.5rem' }}>
                    <StripePayment 
                        amount={gasQuote?.totalUSD || 15.00}
                        email={formData.beneficiaries[0]?.email || "user@example.com"} // Ideally ask for user email
                        metadata={{ network, contractType: 'inheritance' }}
                        onSuccess={handleStripeSuccess}
                        onCancel={() => setShowStripe(false)}
                    />
                </div>
            ) : (
                /* Deploy Button */
                <button 
                  className="btn btn-primary" 
                  onClick={handleDeployClick}
                  disabled={isDeploying || isLoadingQuote}
                  style={{ width: '100%', padding: '1rem', fontSize: '1.1rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}
                >
                  {isDeploying ? (
                    <>
                      <Loader size={20} className="animate-spin" /> Deploying...
                    </>
                  ) : (
                    <>
                      <Rocket size={20} /> {paymentMethod === 'stripe' ? 'Pay & Deploy' : 'Deploy Now'}
                    </>
                  )}
                </button>
            )}
            
            {!showStripe && (
                <p style={{ marginTop: '1rem', fontSize: '0.8rem', opacity: 0.6, textAlign: 'center' }}>
                  By deploying, you accept the network gas fees and terms of service.
                </p>
            )}

            {/* Save Draft Button */}
            {onSaveDraft && (
              <button 
                className="btn btn-secondary" 
                onClick={onSaveDraft}
                disabled={isSaving || isDeploying}
                style={{ 
                  width: '100%', 
                  marginTop: '1rem',
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  gap: '0.5rem' 
                }}
              >
                <Save size={18} />
                {isSaving ? 'Saving...' : 'Save Draft & Continue Later'}
              </button>
            )}
          </div>
        </div>

      </div>

      <div className="button-group" style={{ marginTop: '2rem' }}>
        <button className="btn btn-secondary" onClick={onBack} disabled={isDeploying}>
          ← Back to Edit
        </button>
      </div>
    </div>
  );
}

export default ContractReview;
