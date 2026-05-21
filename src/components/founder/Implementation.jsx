import React, { useEffect, useState } from 'react';
import { CheckCircle, FileText, DollarSign, Calendar, Download, Send, Loader, Rocket, Code, Shield, Eye } from 'lucide-react';
import { FounderService } from '../../services/founder';
import { useAccount } from 'wagmi';

const Implementation = ({ formData, updateFormData }) => {
  const [plan, setPlan] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState('summary');
  const [contracts, setContracts] = useState([]);
  const [isGeneratingContracts, setIsGeneratingContracts] = useState(false);
  const [deploymentStatus, setDeploymentStatus] = useState({});
  const { address: walletAddress, isConnected } = useAccount();

  useEffect(() => {
    generatePlan();
  }, []);

  const generatePlan = async () => {
    setIsGenerating(true);
    try {
      const generatedPlan = await FounderService.generateEstatePlan(formData);
      setPlan(generatedPlan);
      updateFormData({ 
        implementationPlan: generatedPlan,
        estimatedTaxSavings: generatedPlan.recommendations.totalEstimatedSavings
      });
    } catch (error) {
      console.error('Failed to generate plan:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadPlan = () => {
    // Generate a text summary of the plan
    const planText = `
FOUNDER ESTATE PLANNING SUMMARY
================================
Generated: ${new Date().toLocaleDateString()}

COMPANY INFORMATION
------------------
Company: ${formData.companyName}
Stage: ${formData.companyStage}
Your Equity: ${formData.equityPercentage}%
Current Valuation: $${(formData.currentValuation / 1000000).toFixed(1)}M
Projected Exit: $${(formData.projectedExitValuation / 1000000).toFixed(1)}M

ESTIMATED TAX SAVINGS
--------------------
Total Potential Savings: $${(plan?.recommendations.totalEstimatedSavings / 1000000).toFixed(1)}M
Implementation Cost: $${(plan?.recommendations.implementationCost / 1000).toFixed(0)}K
ROI: ${plan?.recommendations.roi.toFixed(0)}x

RECOMMENDED STRATEGIES
---------------------
${plan?.recommendations.trustStrategies.map(s => 
  `• ${s.name} - ${s.timing} - Est. Savings: $${(s.estimatedSavings / 1000000).toFixed(1)}M`
).join('\n')}

URGENT ACTIONS
--------------
${plan?.recommendations.timingWindows.filter(w => w.urgency === 'CRITICAL').map(w =>
  `⚠️ ${w.action} - Deadline: ${w.deadline.toLocaleDateString()} (${w.daysRemaining} days)`
).join('\n')}

NEXT STEPS
----------
${plan?.nextSteps.map((step, i) => 
  `${i + 1}. ${step.action} (${step.timeframe})`
).join('\n')}
    `;

    // Create and download file
    const blob = new Blob([planText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `founder-estate-plan-${formData.companyName || 'summary'}-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleEmailPlan = () => {
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  // Generate smart contracts for selected strategies
  const handleGenerateContracts = async () => {
    if (!formData.selectedStrategies || formData.selectedStrategies.length === 0) {
      alert('Please select trust strategies first');
      return;
    }

    setIsGeneratingContracts(true);
    try {
      const generatedContracts = await FounderService.generateTrustContracts(
        formData,
        formData.selectedStrategies
      );
      setContracts(generatedContracts);
      setActiveTab('contracts');
    } catch (error) {
      console.error('Failed to generate contracts:', error);
      alert('Failed to generate contracts. Please try again.');
    } finally {
      setIsGeneratingContracts(false);
    }
  };

  // Deploy contract to blockchain
  const handleDeployContract = async (contract) => {
    if (!isConnected) {
      alert('Please connect your wallet first');
      return;
    }

    setDeploymentStatus(prev => ({
      ...prev,
      [contract.type]: { status: 'deploying', message: 'Deploying to blockchain...' }
    }));

    try {
      const result = await FounderService.deployTrustContract(
        contract,
        walletAddress,
        formData.blockchain || 'ethereum'
      );

      setDeploymentStatus(prev => ({
        ...prev,
        [contract.type]: {
          status: 'deployed',
          message: 'Successfully deployed!',
          address: result.contractAddress,
          txHash: result.transactionHash
        }
      }));
    } catch (error) {
      console.error('Deployment failed:', error);
      setDeploymentStatus(prev => ({
        ...prev,
        [contract.type]: {
          status: 'failed',
          message: 'Deployment failed. Please try again.'
        }
      }));
    }
  };

  // Download contract code
  const handleDownloadContract = (contract) => {
    const blob = new Blob([contract.code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${contract.type}-trust-contract.sol`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (isGenerating) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '4rem'
      }}>
        <Loader size={48} className="spin" style={{ marginBottom: '1rem', color: '#cfb53b' }} />
        <h3>Generating Your Estate Plan...</h3>
        <p style={{ opacity: 0.6 }}>Analyzing strategies and calculating savings</p>
        <style>{`
          .spin { animation: spin 1s linear infinite; }
          @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        `}</style>
      </div>
    );
  }

  if (!plan) return null;

  return (
    <div>
      {/* Tab Navigation */}
      <div style={{
        display: 'flex',
        gap: '1rem',
        marginBottom: '2rem',
        borderBottom: '1px solid var(--color-border)',
        paddingBottom: '1rem'
      }}>
        <button
          onClick={() => setActiveTab('summary')}
          style={{
            background: activeTab === 'summary' ? 'rgba(207, 181, 59, 0.2)' : 'transparent',
            border: 'none',
            color: activeTab === 'summary' ? '#cfb53b' : 'var(--color-text-muted)',
            padding: '0.75rem 1.5rem',
            borderRadius: '8px 8px 0 0',
            cursor: 'pointer',
            fontWeight: activeTab === 'summary' ? 'bold' : 'normal',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}
        >
          <FileText size={18} />
          Summary
        </button>
        <button
          onClick={() => setActiveTab('contracts')}
          style={{
            background: activeTab === 'contracts' ? 'rgba(207, 181, 59, 0.2)' : 'transparent',
            border: 'none',
            color: activeTab === 'contracts' ? '#cfb53b' : 'var(--color-text-muted)',
            padding: '0.75rem 1.5rem',
            borderRadius: '8px 8px 0 0',
            cursor: 'pointer',
            fontWeight: activeTab === 'contracts' ? 'bold' : 'normal',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}
        >
          <Code size={18} />
          Smart Contracts
        </button>
        <button
          onClick={() => setActiveTab('deploy')}
          style={{
            background: activeTab === 'deploy' ? 'rgba(207, 181, 59, 0.2)' : 'transparent',
            border: 'none',
            color: activeTab === 'deploy' ? '#cfb53b' : 'var(--color-text-muted)',
            padding: '0.75rem 1.5rem',
            borderRadius: '8px 8px 0 0',
            cursor: 'pointer',
            fontWeight: activeTab === 'deploy' ? 'bold' : 'normal',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}
        >
          <Rocket size={18} />
          Deploy
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'summary' && (
        <>
      {/* Success Summary */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(76, 175, 80, 0.1), rgba(76, 175, 80, 0.05))',
        border: '1px solid rgba(76, 175, 80, 0.3)',
        borderRadius: '16px',
        padding: '2rem',
        marginBottom: '2rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
          <CheckCircle size={32} color="#4caf50" />
          <div>
            <h2 style={{ margin: 0 }}>Your Estate Plan is Ready!</h2>
            <p style={{ margin: '0.5rem 0 0 0', opacity: 0.8 }}>
              We've identified strategies that could save you{' '}
              <strong style={{ color: '#4caf50', fontSize: '1.2rem' }}>
                ${(plan.recommendations.totalEstimatedSavings / 1000000).toFixed(1)}M
              </strong>{' '}
              in taxes
            </p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '2rem' }}>
          <div>
            <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0 }}>Tax Savings</p>
            <p style={{ fontSize: '1.75rem', fontWeight: 'bold', margin: '0.25rem 0', color: '#4caf50' }}>
              ${(plan.recommendations.totalEstimatedSavings / 1000000).toFixed(1)}M
            </p>
          </div>
          <div>
            <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0 }}>Implementation Cost</p>
            <p style={{ fontSize: '1.75rem', fontWeight: 'bold', margin: '0.25rem 0' }}>
              ${(plan.recommendations.implementationCost / 1000).toFixed(0)}K
            </p>
          </div>
          <div>
            <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: 0 }}>ROI</p>
            <p style={{ fontSize: '1.75rem', fontWeight: 'bold', margin: '0.25rem 0', color: '#cfb53b' }}>
              {plan.recommendations.roi.toFixed(0)}x
            </p>
          </div>
        </div>
      </div>

      {/* Implementation Timeline */}
      <div style={{
        background: 'var(--color-surface)',
        borderRadius: '12px',
        border: '1px solid var(--color-border)',
        padding: '1.5rem',
        marginBottom: '2rem'
      }}>
        <h3 style={{ marginTop: 0, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Calendar size={20} color="#cfb53b" />
          Implementation Timeline
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {plan.timeline.slice(0, 5).map((item, index) => (
            <div key={index} style={{
              display: 'flex',
              gap: '1rem',
              padding: '1rem',
              background: 'var(--color-surface)',
              borderRadius: '8px',
              alignItems: 'center'
            }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: item.priority === 'CRITICAL' ? 'rgba(255, 107, 107, 0.2)' : 'rgba(207, 181, 59, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.9rem',
                fontWeight: 'bold',
                color: item.priority === 'CRITICAL' ? '#ff6b6b' : '#cfb53b'
              }}>
                {index + 1}
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, fontWeight: 'bold' }}>{item.action}</p>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.85rem', opacity: 0.6 }}>
                  {item.date.toLocaleDateString()} • ${item.cost.toLocaleString()}
                </p>
              </div>
              {item.priority === 'CRITICAL' && (
                <span style={{
                  padding: '0.25rem 0.75rem',
                  borderRadius: '12px',
                  background: 'rgba(255, 107, 107, 0.2)',
                  color: '#ff6b6b',
                  fontSize: '0.75rem',
                  fontWeight: 'bold'
                }}>
                  URGENT
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Next Steps */}
      <div style={{
        background: 'var(--color-surface)',
        borderRadius: '12px',
        border: '1px solid var(--color-border)',
        padding: '1.5rem',
        marginBottom: '2rem'
      }}>
        <h3 style={{ marginTop: 0, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <FileText size={20} color="#cfb53b" />
          Your Next Steps
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.75rem' }}>
          {plan.nextSteps.slice(0, 5).map((step, index) => (
            <div key={index} style={{
              display: 'grid',
              gridTemplateColumns: 'auto 1fr auto auto',
              gap: '1rem',
              padding: '0.75rem',
              background: 'var(--color-surface)',
              borderRadius: '8px',
              alignItems: 'center'
            }}>
              <CheckCircle size={16} color="#4caf50" />
              <span>{step.action}</span>
              <span style={{ fontSize: '0.85rem', opacity: 0.6 }}>{step.timeframe}</span>
              <span style={{
                fontSize: '0.75rem',
                padding: '0.25rem 0.5rem',
                borderRadius: '6px',
                background: step.status === 'urgent' ? 'rgba(255, 107, 107, 0.2)' : 'rgba(207, 181, 59, 0.1)',
                color: step.status === 'urgent' ? '#ff6b6b' : '#cfb53b'
              }}>
                {step.responsible}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Document Checklist */}
      <div style={{
        background: 'var(--color-surface)',
        borderRadius: '12px',
        border: '1px solid var(--color-border)',
        padding: '1.5rem',
        marginBottom: '2rem'
      }}>
        <h3 style={{ marginTop: 0, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <FileText size={20} color="#cfb53b" />
          Required Documents
        </h3>
        {plan.documents.map((category, index) => (
          <div key={index} style={{ marginBottom: '1.5rem' }}>
            <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '1rem' }}>{category.category}</h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              {category.items.map((item, i) => (
                <label key={i} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.5rem',
                  background: 'var(--color-surface)',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}>
                  <input
                    type="checkbox"
                    checked={item.status === 'complete'}
                    readOnly
                    style={{ width: '16px', height: '16px' }}
                  />
                  <span style={{ 
                    fontSize: '0.85rem',
                    textDecoration: item.status === 'complete' ? 'line-through' : 'none',
                    opacity: item.status === 'complete' ? 0.5 : 1
                  }}>
                    {item.name}
                  </span>
                  {item.required && (
                    <span style={{ fontSize: '0.7rem', color: '#ff6b6b' }}>*</span>
                  )}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Action Buttons */}
      <div style={{
        display: 'flex',
        gap: '1rem',
        justifyContent: 'center',
        marginTop: '2rem'
      }}>
        <button
          onClick={handleDownloadPlan}
          style={{
            background: '#cfb53b',
            color: 'black',
            border: 'none',
            padding: '1rem 2rem',
            borderRadius: '25px',
            fontWeight: 'bold',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '1rem'
          }}
        >
          <Download size={20} />
          Download Plan
        </button>
        <button
          onClick={handleEmailPlan}
          style={{
            background: 'transparent',
            color: 'var(--color-text)',
            border: '2px solid #cfb53b',
            padding: '1rem 2rem',
            borderRadius: '25px',
            fontWeight: 'bold',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '1rem'
          }}
        >
          <Send size={20} />
          Email to Advisor
        </button>
      </div>

        </>
      )}

      {/* Smart Contracts Tab */}
      {activeTab === 'contracts' && (
        <div>
          {contracts.length === 0 ? (
            <div style={{
              background: 'var(--color-surface)',
              borderRadius: '16px',
              border: '1px solid var(--color-border)',
              padding: '3rem',
              textAlign: 'center'
            }}>
              <Code size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
              <h3>Generate Smart Contracts</h3>
              <p style={{ opacity: 0.7, marginBottom: '2rem', maxWidth: '500px', margin: '1rem auto 2rem' }}>
                Transform your trust strategies into executable smart contracts on the blockchain
              </p>
              <button
                onClick={handleGenerateContracts}
                disabled={isGeneratingContracts || !formData.selectedStrategies?.length}
                style={{
                  background: '#cfb53b',
                  color: 'black',
                  border: 'none',
                  padding: '1rem 2rem',
                  borderRadius: '25px',
                  fontWeight: 'bold',
                  cursor: isGeneratingContracts ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  opacity: isGeneratingContracts ? 0.7 : 1
                }}
              >
                {isGeneratingContracts ? (
                  <>
                    <Loader size={20} className="spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Code size={20} />
                    Generate Contracts
                  </>
                )}
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {contracts.map((contract, index) => (
                <div key={index} style={{
                  background: 'var(--color-surface)',
                  borderRadius: '12px',
                  border: '1px solid var(--color-border)',
                  padding: '1.5rem'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                    <div>
                      <h4 style={{ margin: 0 }}>{contract.type} Trust Contract</h4>
                      <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: '0.5rem 0' }}>
                        Solidity smart contract for blockchain deployment
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => handleDownloadContract(contract)}
                        style={{
                          background: 'transparent',
                          border: '1px solid var(--color-border)',
                          color: 'var(--color-text)',
                          padding: '0.5rem 1rem',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          fontSize: '0.85rem'
                        }}
                      >
                        <Download size={16} />
                        Download
                      </button>
                      <button
                        onClick={() => navigator.clipboard.writeText(contract.code)}
                        style={{
                          background: 'transparent',
                          border: '1px solid var(--color-border)',
                          color: 'var(--color-text)',
                          padding: '0.5rem 1rem',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontSize: '0.85rem'
                        }}
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                  <div style={{
                    background: 'var(--color-surface)',
                    padding: '1rem',
                    borderRadius: '8px',
                    fontFamily: 'monospace',
                    fontSize: '0.8rem',
                    maxHeight: '200px',
                    overflow: 'auto',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-all'
                  }}>
                    {contract.code.substring(0, 500)}...
                  </div>
                  <div style={{
                    marginTop: '1rem',
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '1rem',
                    fontSize: '0.85rem'
                  }}>
                    <div>
                      <span style={{ opacity: 0.6 }}>Estimated Gas: </span>
                      <span style={{ fontWeight: 'bold' }}>{contract.deploymentCost?.toLocaleString()} units</span>
                    </div>
                    <div>
                      <span style={{ opacity: 0.6 }}>Contract Size: </span>
                      <span style={{ fontWeight: 'bold' }}>{(contract.code.length / 1024).toFixed(1)} KB</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Deploy Tab */}
      {activeTab === 'deploy' && (
        <div>
          {contracts.length === 0 ? (
            <div style={{
              background: 'var(--color-surface)',
              borderRadius: '16px',
              border: '1px solid var(--color-border)',
              padding: '3rem',
              textAlign: 'center'
            }}>
              <Rocket size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
              <h3>No Contracts to Deploy</h3>
              <p style={{ opacity: 0.7, marginBottom: '2rem' }}>
                Generate contracts first to deploy them to the blockchain
              </p>
              <button
                onClick={() => setActiveTab('contracts')}
                style={{
                  background: '#cfb53b',
                  color: 'black',
                  border: 'none',
                  padding: '0.75rem 1.5rem',
                  borderRadius: '20px',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                Go to Contracts
              </button>
            </div>
          ) : (
            <div>
              {!isConnected && (
                <div style={{
                  background: 'rgba(255, 100, 100, 0.1)',
                  border: '1px solid rgba(255, 100, 100, 0.3)',
                  borderRadius: '12px',
                  padding: '1rem',
                  marginBottom: '2rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem'
                }}>
                  <Shield size={20} color="#ff6b6b" />
                  <span>Please connect your wallet to deploy contracts</span>
                </div>
              )}
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {contracts.map((contract, index) => {
                  const status = deploymentStatus[contract.type];
                  return (
                    <div key={index} style={{
                      background: 'var(--color-surface)',
                      borderRadius: '12px',
                      border: '1px solid var(--color-border)',
                      padding: '1.5rem'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <div>
                          <h4 style={{ margin: 0 }}>{contract.type} Trust</h4>
                          <p style={{ fontSize: '0.85rem', opacity: 0.6, margin: '0.5rem 0' }}>
                            Ready for deployment to {formData.blockchain || 'Ethereum'}
                          </p>
                        </div>
                        {status?.status === 'deployed' ? (
                          <div style={{
                            background: 'rgba(76, 175, 80, 0.2)',
                            padding: '0.5rem 1rem',
                            borderRadius: '20px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem'
                          }}>
                            <CheckCircle size={16} color="#4caf50" />
                            <span style={{ fontSize: '0.85rem', color: '#4caf50' }}>Deployed</span>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleDeployContract(contract)}
                            disabled={!isConnected || status?.status === 'deploying'}
                            style={{
                              background: status?.status === 'deploying' ? 'var(--color-surface)' : '#cfb53b',
                              color: status?.status === 'deploying' ? 'white' : 'black',
                              border: 'none',
                              padding: '0.75rem 1.5rem',
                              borderRadius: '20px',
                              fontWeight: 'bold',
                              cursor: !isConnected || status?.status === 'deploying' ? 'not-allowed' : 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.5rem'
                            }}
                          >
                            {status?.status === 'deploying' ? (
                              <>
                                <Loader size={16} className="spin" />
                                Deploying...
                              </>
                            ) : (
                              <>
                                <Rocket size={16} />
                                Deploy
                              </>
                            )}
                          </button>
                        )}
                      </div>
                      
                      {status && (
                        <div style={{
                          background: 'var(--color-surface)',
                          padding: '1rem',
                          borderRadius: '8px',
                          marginTop: '1rem'
                        }}>
                          <p style={{ margin: 0, fontSize: '0.85rem' }}>
                            {status.message}
                          </p>
                          {status.address && (
                            <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', fontFamily: 'monospace' }}>
                              <div>Contract: {status.address}</div>
                              <div>Tx: {status.txHash?.substring(0, 20)}...</div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {showSuccess && (
        <div style={{
          position: 'fixed',
          bottom: '2rem',
          right: '2rem',
          background: 'rgba(76, 175, 80, 0.9)',
          color: 'white',
          padding: '1rem 1.5rem',
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
          animation: 'slideIn 0.3s ease-out'
        }}>
          <CheckCircle size={20} />
          Plan sent successfully!
        </div>
      )}

      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
      `}</style>
    </div>
  );
};

export default Implementation;