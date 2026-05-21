import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  Download, FileText, Shield, DollarSign, Clock, 
  AlertCircle, CheckCircle, TrendingUp, Users, 
  Target, Briefcase, Calendar, ChevronRight,
  Printer, Share2, Mail, Copy, ExternalLink
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { API } from '../config';

function FounderResults() {
  const location = useLocation();
  const navigate = useNavigate();
  const { formData, recommendations, documents, timeline, nextSteps } = location.state || {};
  
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!formData || !recommendations) {
      navigate('/founder');
    }
  }, [formData, recommendations, navigate]);

  if (!formData || !recommendations) {
    return null;
  }

  const generateComprehensivePDF = () => {
    setIsGeneratingPDF(true);
    
    const pdf = new jsPDF('p', 'mm', 'a4');
    let yPosition = 20;
    const lineHeight = 7;
    const pageWidth = pdf.internal.pageSize.width;
    const pageHeight = pdf.internal.pageSize.height;
    const margin = 20;
    const contentWidth = pageWidth - 2 * margin;

    // Helper function to add new page if needed
    const checkPageBreak = (requiredHeight = 30) => {
      if (yPosition + requiredHeight > pageHeight - 20) {
        pdf.addPage();
        yPosition = 20;
      }
    };

    // Title Page
    pdf.setFontSize(24);
    pdf.setFont('helvetica', 'bold');
    pdf.text('FOUNDER ESTATE PLANNING', pageWidth / 2, yPosition, { align: 'center' });
    
    yPosition += 15;
    pdf.setFontSize(18);
    pdf.setFont('helvetica', 'normal');
    pdf.text('Comprehensive Tax Optimization Strategy', pageWidth / 2, yPosition, { align: 'center' });
    
    yPosition += 20;
    pdf.setFontSize(14);
    pdf.text(`Prepared for: ${formData.founderName || 'Founder'}`, pageWidth / 2, yPosition, { align: 'center' });
    yPosition += lineHeight;
    pdf.text(`Company: ${formData.companyName || 'N/A'}`, pageWidth / 2, yPosition, { align: 'center' });
    yPosition += lineHeight;
    pdf.setFontSize(12);
    pdf.text(`Date: ${new Date().toLocaleDateString()}`, pageWidth / 2, yPosition, { align: 'center' });
    
    // Executive Summary Box
    yPosition += 20;
    pdf.setDrawColor(207, 181, 59);
    pdf.setFillColor(207, 181, 59, 0.1);
    pdf.rect(margin, yPosition, contentWidth, 50, 'FD');
    
    yPosition += 10;
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    pdf.text('EXECUTIVE SUMMARY', pageWidth / 2, yPosition, { align: 'center' });
    
    yPosition += 10;
    pdf.setFontSize(11);
    pdf.setFont('helvetica', 'normal');
    const taxSavings = (recommendations.totalEstimatedSavings / 1000000).toFixed(1);
    pdf.text(`Potential Tax Savings: $${taxSavings}M`, margin + 10, yPosition);
    yPosition += lineHeight;
    pdf.text(`Implementation Cost: $${(recommendations.implementationCost / 1000).toFixed(0)}K`, margin + 10, yPosition);
    yPosition += lineHeight;
    pdf.text(`ROI: ${recommendations.roi.toFixed(1)}x`, margin + 10, yPosition);

    // New Page - Company Overview
    pdf.addPage();
    yPosition = 20;
    
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.text('1. COMPANY & FOUNDER OVERVIEW', margin, yPosition);
    yPosition += 12;
    
    pdf.setFontSize(11);
    pdf.setFont('helvetica', 'normal');
    
    const companyDetails = [
      `Company Name: ${formData.companyName}`,
      `Stage: ${formData.companyStage?.toUpperCase()}`,
      `Current Valuation: $${(formData.currentValuation / 1000000).toFixed(1)}M`,
      `Projected Exit Valuation: $${(formData.projectedExitValuation / 1000000).toFixed(0)}M`,
      `Founder Equity: ${formData.equityPercentage}%`,
      `Stock Grant Date: ${formData.stockGrantDate || 'N/A'}`,
      `Raised Funding: ${formData.hasRaisedFunding ? 'Yes' : 'No'}`,
      `Marital Status: ${formData.maritalStatus || 'Not specified'}`,
      `Children: ${formData.hasChildren ? formData.numberOfChildren : 'None'}`
    ];

    companyDetails.forEach(detail => {
      pdf.text(detail, margin, yPosition);
      yPosition += lineHeight;
    });

    // QSBS Analysis
    yPosition += 10;
    checkPageBreak(60);
    
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.text('2. QSBS ELIGIBILITY ANALYSIS', margin, yPosition);
    yPosition += 12;
    
    pdf.setFontSize(11);
    pdf.setFont('helvetica', 'normal');
    
    const qsbs = recommendations.qsbsStatus;
    if (qsbs.isEligible) {
      pdf.setTextColor(76, 175, 80);
      pdf.text('✓ QSBS ELIGIBLE', margin, yPosition);
      pdf.setTextColor(0);
      yPosition += lineHeight;
      pdf.text(`Potential Exemption: $${(qsbs.benefits.exemptionAmount / 1000000).toFixed(1)}M`, margin, yPosition);
      yPosition += lineHeight;
      pdf.text(`Tax Savings: $${(qsbs.benefits.potentialSavings / 1000000).toFixed(1)}M`, margin, yPosition);
      yPosition += lineHeight;
      
      if (qsbs.timeline.daysRemaining > 0) {
        pdf.text(`Days until 5-year holding period: ${qsbs.timeline.daysRemaining}`, margin, yPosition);
        yPosition += lineHeight;
      }
    } else {
      pdf.setTextColor(244, 67, 54);
      pdf.text('✗ NOT QSBS ELIGIBLE', margin, yPosition);
      pdf.setTextColor(0);
      yPosition += lineHeight;
      qsbs.reasons.forEach(reason => {
        pdf.text(`• ${reason}`, margin + 5, yPosition);
        yPosition += lineHeight;
      });
    }

    // Trust Strategies
    pdf.addPage();
    yPosition = 20;
    
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.text('3. RECOMMENDED TRUST STRATEGIES', margin, yPosition);
    yPosition += 12;

    recommendations.trustStrategies.forEach((strategy, index) => {
      checkPageBreak(80);
      
      // Strategy header
      pdf.setFontSize(13);
      pdf.setFont('helvetica', 'bold');
      pdf.text(`${index + 1}. ${strategy.name} (${strategy.type})`, margin, yPosition);
      yPosition += lineHeight;
      
      // Priority badge
      const priorityColor = {
        'CRITICAL': [244, 67, 54],
        'HIGH': [255, 152, 0],
        'MEDIUM': [33, 150, 243],
        'LOW': [158, 158, 158]
      };
      
      if (priorityColor[strategy.priority]) {
        pdf.setTextColor(...priorityColor[strategy.priority]);
        pdf.text(`Priority: ${strategy.priority}`, margin, yPosition);
        pdf.setTextColor(0);
        yPosition += lineHeight;
      }
      
      pdf.setFontSize(11);
      pdf.setFont('helvetica', 'normal');
      
      // Strategy details
      pdf.text(`Timing: ${strategy.timing}`, margin, yPosition);
      yPosition += lineHeight;
      pdf.text(`Estimated Savings: $${(strategy.estimatedSavings / 1000000).toFixed(1)}M`, margin, yPosition);
      yPosition += lineHeight;
      pdf.text(`Implementation Cost: $${(strategy.cost / 1000).toFixed(0)}K`, margin, yPosition);
      yPosition += lineHeight;
      pdf.text(`Complexity: ${strategy.complexity}`, margin, yPosition);
      yPosition += lineHeight + 3;
      
      // Description
      pdf.setFont('helvetica', 'italic');
      const descLines = pdf.splitTextToSize(strategy.description, contentWidth);
      descLines.forEach(line => {
        pdf.text(line, margin, yPosition);
        yPosition += lineHeight;
      });
      pdf.setFont('helvetica', 'normal');
      yPosition += 3;
      
      // Benefits
      pdf.text('Benefits:', margin, yPosition);
      yPosition += lineHeight;
      strategy.benefits.forEach(benefit => {
        const benefitLines = pdf.splitTextToSize(`• ${benefit}`, contentWidth - 5);
        benefitLines.forEach(line => {
          pdf.text(line, margin + 5, yPosition);
          yPosition += lineHeight;
        });
      });
      
      yPosition += 10;
    });

    // Critical Timing Windows
    if (recommendations.timingWindows && recommendations.timingWindows.length > 0) {
      pdf.addPage();
      yPosition = 20;
      
      pdf.setFontSize(16);
      pdf.setFont('helvetica', 'bold');
      pdf.text('4. CRITICAL TIMING WINDOWS', margin, yPosition);
      yPosition += 12;
      
      recommendations.timingWindows.forEach(window => {
        checkPageBreak(50);
        
        pdf.setFontSize(12);
        pdf.setFont('helvetica', 'bold');
        
        if (window.urgency === 'CRITICAL') {
          pdf.setTextColor(244, 67, 54);
        }
        pdf.text(`${window.action}`, margin, yPosition);
        pdf.setTextColor(0);
        yPosition += lineHeight;
        
        pdf.setFontSize(11);
        pdf.setFont('helvetica', 'normal');
        pdf.text(`Deadline: ${new Date(window.deadline).toLocaleDateString()}`, margin, yPosition);
        yPosition += lineHeight;
        pdf.text(`Days Remaining: ${window.daysRemaining}`, margin, yPosition);
        yPosition += lineHeight;
        pdf.text(`Cost: $${(window.cost / 1000).toFixed(0)}K`, margin, yPosition);
        yPosition += lineHeight;
        
        pdf.setFont('helvetica', 'italic');
        const consequenceLines = pdf.splitTextToSize(`Consequence: ${window.consequence}`, contentWidth);
        consequenceLines.forEach(line => {
          pdf.text(line, margin, yPosition);
          yPosition += lineHeight;
        });
        pdf.setFont('helvetica', 'normal');
        
        yPosition += 10;
      });
    }

    // Implementation Timeline
    if (timeline && timeline.length > 0) {
      pdf.addPage();
      yPosition = 20;
      
      pdf.setFontSize(16);
      pdf.setFont('helvetica', 'bold');
      pdf.text('5. IMPLEMENTATION TIMELINE', margin, yPosition);
      yPosition += 12;
      
      timeline.forEach((item, index) => {
        checkPageBreak(30);
        
        pdf.setFontSize(11);
        pdf.setFont('helvetica', 'normal');
        
        const date = new Date(item.date).toLocaleDateString();
        pdf.text(`${index + 1}. ${date}: ${item.action}`, margin, yPosition);
        yPosition += lineHeight;
        pdf.text(`   Cost: $${(item.cost / 1000).toFixed(0)}K | Priority: ${item.priority}`, margin, yPosition);
        yPosition += lineHeight + 3;
      });
    }

    // Next Steps
    if (nextSteps && nextSteps.length > 0) {
      checkPageBreak(80);
      if (yPosition > pageHeight - 80) {
        pdf.addPage();
        yPosition = 20;
      }
      
      pdf.setFontSize(16);
      pdf.setFont('helvetica', 'bold');
      pdf.text('6. IMMEDIATE NEXT STEPS', margin, yPosition);
      yPosition += 12;
      
      nextSteps.forEach((step, index) => {
        pdf.setFontSize(11);
        pdf.setFont('helvetica', 'normal');
        pdf.text(`${index + 1}. ${step.action}`, margin, yPosition);
        yPosition += lineHeight;
        pdf.text(`   Timeframe: ${step.timeframe} | Responsible: ${step.responsible}`, margin, yPosition);
        yPosition += lineHeight + 3;
      });
    }

    // Disclaimer
    pdf.addPage();
    yPosition = 20;
    
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.text('IMPORTANT DISCLAIMERS', margin, yPosition);
    yPosition += 12;
    
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'normal');
    
    const disclaimers = [
      'This estate planning analysis is for informational purposes only and does not constitute legal, tax, or financial advice.',
      'Tax laws are complex and subject to change. The strategies outlined here are based on current tax law as of 2025.',
      'You should consult with qualified estate planning attorneys, CPAs, and financial advisors before implementing any strategies.',
      'The tax savings estimates are approximations based on the information provided and may vary significantly based on actual circumstances.',
      'QSBS eligibility and benefits depend on meeting specific requirements that must be verified by qualified professionals.',
      'Trust structures have legal and tax implications that vary by jurisdiction and personal circumstances.',
      'This document is confidential and proprietary. Do not distribute without authorization.'
    ];
    
    disclaimers.forEach(disclaimer => {
      const lines = pdf.splitTextToSize(disclaimer, contentWidth);
      lines.forEach(line => {
        checkPageBreak(10);
        pdf.text(line, margin, yPosition);
        yPosition += lineHeight;
      });
      yPosition += 3;
    });

    // Footer
    yPosition = pageHeight - 15;
    pdf.setFontSize(9);
    pdf.text(`Generated by HEIR.ES | ${new Date().toISOString()}`, pageWidth / 2, yPosition, { align: 'center' });

    // Save the PDF
    const filename = `${formData.founderName?.replace(/\s+/g, '_') || 'founder'}_estate_plan_${new Date().getTime()}.pdf`;
    pdf.save(filename);
    
    setIsGeneratingPDF(false);
  };

  const generateShareableLink = async () => {
    try {
      const sessionId = sessionStorage.getItem('founder_session_id');
      if (!sessionId) {
        alert('No session found. Please save your plan first.');
        return;
      }

      const shareUrl = `${window.location.origin}/founder/view/${sessionId}`;
      setShareUrl(shareUrl);
    } catch (error) {
      console.error('Error generating shareable link:', error);
    }
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const emailResults = () => {
    const subject = encodeURIComponent('Your Founder Estate Planning Results');
    const body = encodeURIComponent(`
Hello ${formData.founderName || 'Founder'},

Your comprehensive founder estate planning analysis is ready.

Key Highlights:
- Potential Tax Savings: $${(recommendations.totalEstimatedSavings / 1000000).toFixed(1)}M
- QSBS Eligible: ${recommendations.qsbsStatus.isEligible ? 'Yes' : 'No'}
- Recommended Strategies: ${recommendations.trustStrategies.length}
- Critical Deadlines: ${recommendations.timingWindows.filter(w => w.urgency === 'CRITICAL').length}

Please download the attached PDF for your complete estate plan.

Best regards,
HEIR.ES Team
    `);
    
    window.location.href = `mailto:${formData.founderEmail || ''}?subject=${subject}&body=${body}`;
  };

  const totalSavings = recommendations.totalEstimatedSavings;
  const implementationCost = recommendations.implementationCost;
  const roi = recommendations.roi;
  const criticalWindows = recommendations.timingWindows.filter(w => w.urgency === 'CRITICAL');

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--color-bg)',
      color: 'var(--color-text)',
      fontFamily: 'Inter, sans-serif'
    }}>
      {/* Header */}
      <header style={{
        padding: '2rem',
        background: 'var(--glass-surface)',
        backdropFilter: 'blur(10px)',
        borderBottom: '1px solid var(--color-border)'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '2rem' }}>
            <div>
              <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
                Your Founder Estate Plan is Ready
              </h1>
              <p style={{ opacity: 0.7, fontSize: '1.1rem' }}>
                {formData.founderName} | {formData.companyName}
              </p>
            </div>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <button
                onClick={generateComprehensivePDF}
                disabled={isGeneratingPDF}
                style={{
                  background: '#cfb53b',
                  color: 'black',
                  border: 'none',
                  padding: '0.75rem 1.5rem',
                  borderRadius: '25px',
                  fontWeight: 'bold',
                  cursor: isGeneratingPDF ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                {isGeneratingPDF ? (
                  <>Generating...</>
                ) : (
                  <>
                    <Download size={18} />
                    Download PDF
                  </>
                )}
              </button>
              <button
                onClick={emailResults}
                style={{
                  background: 'transparent',
                  color: 'var(--color-text)',
                  border: '1px solid var(--color-border)',
                  padding: '0.75rem 1.5rem',
                  borderRadius: '25px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                <Mail size={18} />
                Email Results
              </button>
              <button
                onClick={generateShareableLink}
                style={{
                  background: 'transparent',
                  color: 'var(--color-text)',
                  border: '1px solid var(--color-border)',
                  padding: '0.75rem 1.5rem',
                  borderRadius: '25px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                <Share2 size={18} />
                Share
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Key Metrics */}
      <section style={{ padding: '3rem 2rem', background: 'var(--color-surface)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '2rem' }}>
            <MetricCard
              icon={<DollarSign />}
              label="Potential Tax Savings"
              value={`$${(totalSavings / 1000000).toFixed(1)}M`}
              color="#4caf50"
            />
            <MetricCard
              icon={<Target />}
              label="Implementation Cost"
              value={`$${(implementationCost / 1000).toFixed(0)}K`}
              color="#2196f3"
            />
            <MetricCard
              icon={<TrendingUp />}
              label="Return on Investment"
              value={`${roi.toFixed(1)}x`}
              color="#ff9800"
            />
            <MetricCard
              icon={<AlertCircle />}
              label="Critical Actions"
              value={criticalWindows.length}
              color="#f44336"
            />
          </div>
        </div>
      </section>

      {/* QSBS Status */}
      {recommendations.qsbsStatus && (
        <section style={{ padding: '3rem 2rem' }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            <h2 style={{ marginBottom: '2rem' }}>QSBS Eligibility</h2>
            <QSBSStatusCard qsbs={recommendations.qsbsStatus} />
          </div>
        </section>
      )}

      {/* Critical Windows */}
      {criticalWindows.length > 0 && (
        <section style={{ padding: '3rem 2rem', background: 'rgba(244, 67, 54, 0.05)' }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
            <h2 style={{ marginBottom: '2rem', color: '#f44336' }}>
              ⚠️ Critical Time-Sensitive Actions
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {criticalWindows.map((window, index) => (
                <WindowCard key={index} window={window} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Trust Strategies */}
      <section style={{ padding: '3rem 2rem' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <h2 style={{ marginBottom: '2rem' }}>Recommended Trust Strategies</h2>
          <div style={{ display: 'grid', gap: '1.5rem' }}>
            {recommendations.trustStrategies.map((strategy, index) => (
              <StrategyCard key={index} strategy={strategy} />
            ))}
          </div>
        </div>
      </section>

      {/* Share Modal */}
      {shareUrl && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'var(--color-surface)',
            padding: '2rem',
            borderRadius: '16px',
            maxWidth: '500px',
            width: '90%'
          }}>
            <h3 style={{ marginBottom: '1rem' }}>Share Your Estate Plan</h3>
            <div style={{
              display: 'flex',
              gap: '0.5rem',
              marginBottom: '1rem'
            }}>
              <input
                type="text"
                value={shareUrl}
                readOnly
                style={{
                  flex: 1,
                  padding: '0.5rem',
                  background: 'var(--color-bg)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '6px',
                  color: 'var(--color-text)'
                }}
              />
              <button
                onClick={copyShareLink}
                style={{
                  padding: '0.5rem 1rem',
                  background: copied ? '#4caf50' : '#cfb53b',
                  color: 'black',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                {copied ? <CheckCircle size={18} /> : <Copy size={18} />}
              </button>
            </div>
            <button
              onClick={() => setShareUrl('')}
              style={{
                width: '100%',
                padding: '0.75rem',
                background: 'transparent',
                color: 'var(--color-text)',
                border: '1px solid var(--color-border)',
                borderRadius: '6px',
                cursor: 'pointer'
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Component helpers
const MetricCard = ({ icon, label, value, color }) => (
  <div style={{
    background: 'var(--color-surface-strong)',
    padding: '1.5rem',
    borderRadius: '12px',
    border: '1px solid var(--color-border)'
  }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
      <div style={{ color }}>{icon}</div>
      <span style={{ opacity: 0.7, fontSize: '0.9rem' }}>{label}</span>
    </div>
    <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color }}>{value}</div>
  </div>
);

const QSBSStatusCard = ({ qsbs }) => (
  <div style={{
    background: qsbs.isEligible ? 'rgba(76, 175, 80, 0.1)' : 'rgba(244, 67, 54, 0.1)',
    border: `1px solid ${qsbs.isEligible ? 'rgba(76, 175, 80, 0.3)' : 'rgba(244, 67, 54, 0.3)'}`,
    borderRadius: '12px',
    padding: '1.5rem'
  }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
      {qsbs.isEligible ? (
        <CheckCircle size={24} color="#4caf50" />
      ) : (
        <AlertCircle size={24} color="#f44336" />
      )}
      <h3 style={{ margin: 0 }}>
        {qsbs.isEligible ? 'QSBS Eligible' : 'Not QSBS Eligible'}
      </h3>
    </div>
    {qsbs.isEligible ? (
      <div>
        <p>Exemption Amount: ${(qsbs.benefits.exemptionAmount / 1000000).toFixed(1)}M</p>
        <p>Potential Tax Savings: ${(qsbs.benefits.potentialSavings / 1000000).toFixed(1)}M</p>
        {qsbs.timeline.daysRemaining > 0 && (
          <p>Days until 5-year holding: {qsbs.timeline.daysRemaining}</p>
        )}
      </div>
    ) : (
      <ul style={{ margin: 0, paddingLeft: '1.5rem' }}>
        {qsbs.reasons.map((reason, i) => (
          <li key={i}>{reason}</li>
        ))}
      </ul>
    )}
  </div>
);

const WindowCard = ({ window }) => (
  <div style={{
    background: 'var(--color-surface)',
    border: '1px solid rgba(244, 67, 54, 0.3)',
    borderRadius: '12px',
    padding: '1.5rem'
  }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '0.5rem' }}>
      <h3 style={{ margin: 0 }}>{window.action}</h3>
      <span style={{
        background: 'rgba(244, 67, 54, 0.2)',
        color: '#f44336',
        padding: '0.25rem 0.75rem',
        borderRadius: '12px',
        fontSize: '0.85rem',
        fontWeight: 'bold'
      }}>
        {window.daysRemaining} days
      </span>
    </div>
    <p style={{ opacity: 0.8, marginBottom: '0.5rem' }}>{window.consequence}</p>
    <div style={{ display: 'flex', gap: '2rem', fontSize: '0.9rem', opacity: 0.6 }}>
      <span>Deadline: {new Date(window.deadline).toLocaleDateString()}</span>
      <span>Cost: ${(window.cost / 1000).toFixed(0)}K</span>
    </div>
  </div>
);

const StrategyCard = ({ strategy }) => (
  <div style={{
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '1.5rem'
  }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
      <div>
        <h3 style={{ margin: '0 0 0.5rem 0' }}>{strategy.name}</h3>
        <span style={{
          background: strategy.priority === 'HIGH' ? 'rgba(255, 152, 0, 0.2)' : 'rgba(33, 150, 243, 0.2)',
          color: strategy.priority === 'HIGH' ? '#ff9800' : '#2196f3',
          padding: '0.25rem 0.75rem',
          borderRadius: '12px',
          fontSize: '0.85rem'
        }}>
          {strategy.priority} Priority
        </span>
      </div>
      <div style={{ textAlign: 'right' }}>
        <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#4caf50' }}>
          ${(strategy.estimatedSavings / 1000000).toFixed(1)}M
        </div>
        <div style={{ fontSize: '0.85rem', opacity: 0.6 }}>potential savings</div>
      </div>
    </div>
    <p style={{ marginBottom: '1rem', opacity: 0.8 }}>{strategy.description}</p>
    <div style={{ display: 'flex', gap: '2rem', fontSize: '0.9rem', opacity: 0.6 }}>
      <span>Timing: {strategy.timing}</span>
      <span>Cost: ${(strategy.cost / 1000).toFixed(0)}K</span>
      <span>Complexity: {strategy.complexity}</span>
    </div>
  </div>
);

export default FounderResults;