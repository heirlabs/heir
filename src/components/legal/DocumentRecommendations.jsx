import React, { useState, useMemo, useCallback } from 'react';
import { 
  CheckCircle, Clock, ChevronDown, ChevronUp,
  FileText, Plus, Star, Target, Upload
} from 'lucide-react';
import { 
  LIFE_STAGES, 
  DOCUMENT_CATEGORIES, 
  getDocumentsByLifeStage,
  getHighPriorityDocuments,
  getRecommendedCategories
} from '../../data/lifeStageDocuments';

const DOCUMENT_STATUS = {
  COMPLETED: 'completed',
  AVAILABLE: 'available',
  NOT_AVAILABLE: 'not-available'
};

function DocumentRecommendations({ 
  selectedStage, 
  userDocuments = [], 
  onCreateDocument,
  className = '' 
}) {
  const [expandedCategories, setExpandedCategories] = useState({});
  const [showAllDocuments, setShowAllDocuments] = useState(false);

  const stageData = useMemo(() => LIFE_STAGES[selectedStage], [selectedStage]);
  const stageDocuments = useMemo(() => getDocumentsByLifeStage(selectedStage), [selectedStage]);
  const highPriorityDocs = useMemo(() => getHighPriorityDocuments(selectedStage), [selectedStage]);
  const recommendedCategories = useMemo(() => getRecommendedCategories(selectedStage), [selectedStage]);

  const toggleCategory = useCallback((categoryKey) => {
    setExpandedCategories(prev => ({
      ...prev,
      [categoryKey]: !prev[categoryKey]
    }));
  }, []);

  const getDocumentStatus = useCallback((docKey, doc) => {
    const userDoc = userDocuments.find(ud => ud && ud.type === doc.type);
    
    if (userDoc) {
      return {
        status: DOCUMENT_STATUS.COMPLETED,
        color: '#4caf50',
        icon: CheckCircle,
        label: 'Completed'
      };
    }
    
    if (doc.implementedInHEIR && doc.uploadOnly) {
      return {
        status: DOCUMENT_STATUS.AVAILABLE,
        color: '#2196f3',
        icon: Upload,
        label: 'Upload',
        uploadOnly: true
      };
    }

    if (doc.implementedInHEIR) {
      return {
        status: DOCUMENT_STATUS.AVAILABLE,
        color: '#cfb53b',
        icon: Plus,
        label: 'Create Now'
      };
    }
    
    return {
      status: DOCUMENT_STATUS.NOT_AVAILABLE,
      color: '#666',
      icon: Clock,
      label: 'Coming Soon'
    };
  }, [userDocuments]);

  const { stats, groupedDocuments } = useMemo(() => {
    const totalDocs = stageDocuments.length;
    const completedDocs = stageDocuments.filter(([, doc]) => 
      userDocuments.find(ud => ud && ud.type === doc.type)
    ).length;
    const highPriorityTotal = highPriorityDocs.length;
    const highPriorityCompleted = highPriorityDocs.filter(([, doc]) => 
      userDocuments.find(ud => ud && ud.type === doc.type)
    ).length;

    const stats = {
      overall: totalDocs ? Math.round((completedDocs / totalDocs) * 100) : 0,
      highPriority: highPriorityTotal ? 
        Math.round((highPriorityCompleted / highPriorityTotal) * 100) : 100,
      completed: completedDocs,
      total: totalDocs,
      highPriorityCompleted,
      highPriorityTotal
    };

    // Group documents by category
    const grouped = {};
    stageDocuments.forEach(([docKey, doc]) => {
      if (!grouped[doc.category]) {
        grouped[doc.category] = [];
      }
      grouped[doc.category].push([docKey, doc]);
    });

    return { stats, groupedDocuments: grouped };
  }, [stageDocuments, highPriorityDocs, userDocuments]);

  if (!selectedStage || !stageData) {
    return (
      <div className={className} style={{
        background: 'rgba(255,255,255,0.03)',
        borderRadius: '12px',
        padding: '2rem',
        textAlign: 'center'
      }}>
        <FileText size={48} color="rgba(255,255,255,0.2)" style={{ marginBottom: '1rem' }} />
        <h3 style={{ marginBottom: '0.5rem', color: 'var(--color-text)' }}>Select Your Life Stage</h3>
        <p style={{ opacity: 0.5, color: 'var(--color-text)' }}>
          Choose your current life stage to see personalized document recommendations
        </p>
      </div>
    );
  }

  return (
    <div className={className}>
      {/* Progress Overview */}
      <div style={{
        background: `linear-gradient(135deg, ${stageData.color}15 0%, ${stageData.color}05 100%)`,
        border: `1px solid ${stageData.color}30`,
        borderRadius: '12px',
        padding: '1.5rem',
        marginBottom: '1.5rem'
      }}>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'flex-start',
          marginBottom: '1rem'
        }}>
          <div>
            <h3 style={{ 
              fontSize: '1.25rem',
              marginBottom: '0.5rem',
              color: 'var(--color-text)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <Target color={stageData.color} size={20} />
              {stageData.label} Progress
            </h3>
            <p style={{ opacity: 0.7, color: 'var(--color-text)', fontSize: '0.9rem' }}>
              {stageData.description}
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ 
              fontSize: '2rem', 
              fontWeight: 'bold', 
              color: stageData.color 
            }}>
              {stats.overall}%
            </div>
            <div style={{ 
              fontSize: '0.8rem', 
              opacity: 0.6,
              color: 'var(--color-text)'
            }}>
              {stats.completed} of {stats.total} complete
            </div>
          </div>
        </div>

        {/* Progress Bars */}
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ marginBottom: '0.5rem' }}>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              fontSize: '0.85rem',
              color: 'var(--color-text)',
              marginBottom: '0.25rem'
            }}>
              <span>Overall Progress</span>
              <span>{stats.overall}%</span>
            </div>
            <div style={{
            height: '6px',
            background: 'var(--color-surface)',
              borderRadius: '3px',
              overflow: 'hidden'
            }}>
              <div style={{
                height: '100%',
                width: `${stats.overall}%`,
                background: `linear-gradient(90deg, ${stageData.color} 0%, ${stageData.color}80 100%)`,
                transition: 'width 0.5s ease'
              }} />
            </div>
          </div>

          <div>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              fontSize: '0.85rem',
              color: 'var(--color-text)',
              marginBottom: '0.25rem'
            }}>
              <span>High Priority Documents</span>
              <span>{stats.highPriority}%</span>
            </div>
            <div style={{
            height: '6px',
            background: 'var(--color-surface)',
              borderRadius: '3px',
              overflow: 'hidden'
            }}>
              <div style={{
                height: '100%',
                width: `${stats.highPriority}%`,
                background: `linear-gradient(90deg, #ff9800 0%, #f57c00 100%)`,
                transition: 'width 0.5s ease'
              }} />
            </div>
          </div>
        </div>
      </div>

      {/* High Priority Documents */}
      {stats.highPriority < 100 && (
        <div style={{
          background: 'rgba(255, 152, 0, 0.05)',
          border: '1px solid rgba(255, 152, 0, 0.2)',
          borderRadius: '12px',
          padding: '1.25rem',
          marginBottom: '1.5rem'
        }}>
          <h4 style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: '1rem',
            color: 'var(--color-text)',
            fontSize: '1.1rem'
          }}>
            <Star color="#ff9800" size={18} />
            High Priority Documents
          </h4>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {highPriorityDocs
              .filter(([, doc]) => !userDocuments.find(ud => ud && ud.type === doc.type))
              .slice(0, 3)
              .map(([docKey, doc]) => {
                const status = getDocumentStatus(docKey, doc);
                const StatusIcon = status.icon;
                
                return (
                  <div key={docKey} style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.75rem',
                    background: 'var(--color-surface)',
                    borderRadius: '8px',
                    border: '1px solid var(--color-border)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{
                        padding: '0.5rem',
                        background: `${doc.color}20`,
                        borderRadius: '6px'
                      }}>
                        <span style={{ fontSize: '0.875rem' }}>{doc.icon}</span>
                      </div>
                      <div>
                        <div style={{ 
                          fontWeight: '600', 
                          color: 'var(--color-text)',
                          fontSize: '0.9rem'
                        }}>
                          {doc.name}
                        </div>
                        <div style={{ 
                          fontSize: '0.8rem', 
                          opacity: 0.6,
                          color: 'var(--color-text)'
                        }}>
                          {doc.whenNeeded ? doc.whenNeeded.split(',')[0] : ''}
                        </div>
                      </div>
                    </div>
                    
                    {status.status === 'available' ? (
                      <button
                        onClick={() => onCreateDocument?.(doc.type)}
                        style={{
                          background: status.uploadOnly
                            ? 'linear-gradient(135deg, #2196f3 0%, #1976d2 100%)'
                            : 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
                          color: status.uploadOnly ? 'white' : 'black',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '0.5rem 0.75rem',
                          fontSize: '0.8rem',
                          fontWeight: '600',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.35rem'
                        }}
                      >
                        {status.uploadOnly ? <Upload size={14} /> : <Plus size={14} />}
                        {status.uploadOnly ? 'Upload' : 'Create'}
                      </button>
                    ) : (
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        color: status.color,
                        fontSize: '0.8rem'
                      }}>
                        <StatusIcon size={14} />
                        {status.label}
                      </div>
                    )}
                  </div>
                );
              })
            }
          </div>
        </div>
      )}

      {/* Document Categories */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {(showAllDocuments 
          ? Object.keys(groupedDocuments)
          : recommendedCategories
        ).map(categoryKey => {
          const category = DOCUMENT_CATEGORIES[categoryKey];
          const categoryDocs = groupedDocuments[categoryKey] || [];
          const isExpanded = expandedCategories[categoryKey] || false;
          const completedInCategory = categoryDocs.filter(([, doc]) => 
            userDocuments.find(ud => ud && ud.type === doc.type)
          ).length;
          
          if (categoryDocs.length === 0) return null;
          
          return (
            <div key={categoryKey} style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '12px',
              overflow: 'hidden'
            }}>
              {/* Category Header */}
              <div
                onClick={() => toggleCategory(categoryKey)}
                style={{
                  padding: '1rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: isExpanded ? 'var(--color-surface)' : 'transparent'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{
                    width: '4px',
                    height: '20px',
                    background: category.color,
                    borderRadius: '2px'
                  }} />
                  <div>
                    <div style={{ 
                      fontWeight: '600', 
                      color: 'var(--color-text)',
                      fontSize: '1rem'
                    }}>
                      {category.label}
                    </div>
                    <div style={{ 
                      fontSize: '0.85rem', 
                      opacity: 0.6,
                      color: 'var(--color-text)'
                    }}>
                      {completedInCategory} of {categoryDocs.length} complete
                    </div>
                  </div>
                </div>
                
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '0.5rem',
                  color: 'var(--color-text-muted)'
                }}>
                  <div style={{ fontSize: '0.8rem' }}>
                    {Math.round((completedInCategory / categoryDocs.length) * 100)}%
                  </div>
                  {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </div>
              </div>
              
              {/* Category Documents */}
              {isExpanded && (
                <div style={{ padding: '0 1rem 1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {categoryDocs.map(([docKey, doc]) => {
                      const status = getDocumentStatus(docKey, doc);
                      const StatusIcon = status.icon;
                      const isCompleted = status.status === 'completed';
                      
                      return (
                        <div key={docKey} style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.875rem',
                          background: isCompleted ? 'rgba(76, 175, 80, 0.05)' : 'var(--color-surface)',
                          border: isCompleted ? '1px solid rgba(76, 175, 80, 0.2)' : '1px solid var(--color-border)',
                          borderRadius: '8px'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', flex: 1 }}>
                            <div style={{
                              padding: '0.5rem',
                              background: `${doc.color}20`,
                              borderRadius: '6px',
                              flexShrink: 0
                            }}>
                              <span style={{ fontSize: '0.875rem' }}>{doc.icon}</span>
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ 
                                fontWeight: '600', 
                                color: 'var(--color-text)',
                                fontSize: '0.95rem',
                                marginBottom: '0.25rem'
                              }}>
                                {doc.name}
                                {doc.priority === 'high' && (
                                  <Star size={12} color="#ff9800" style={{ marginLeft: '0.5rem' }} />
                                )}
                              </div>
                              <div style={{ 
                                fontSize: '0.8rem', 
                                opacity: 0.6,
                                color: 'var(--color-text)',
                                lineHeight: '1.4',
                                marginBottom: '0.25rem'
                              }}>
                                {doc.description}
                              </div>
                              <div style={{
                                fontSize: '0.75rem',
                                color: doc.color,
                                fontWeight: '500'
                              }}>
                                Renewal: {doc.renewalPeriod}
                              </div>
                            </div>
                          </div>
                          
                          <div style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            gap: '0.75rem',
                            flexShrink: 0
                          }}>
                            {status.status === 'available' && (
                              <button
                                onClick={() => onCreateDocument?.(doc.type)}
                                style={{
                                  background: status.uploadOnly
                                    ? 'linear-gradient(135deg, #2196f3 0%, #1976d2 100%)'
                                    : 'linear-gradient(135deg, #cfb53b 0%, #a08c2c 100%)',
                                  color: status.uploadOnly ? 'white' : 'black',
                                  border: 'none',
                                  borderRadius: '6px',
                                  padding: '0.5rem 0.75rem',
                                  fontSize: '0.8rem',
                                  fontWeight: '600',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.35rem'
                                }}
                              >
                                {status.uploadOnly ? <Upload size={14} /> : <Plus size={14} />}
                                {status.uploadOnly ? 'Upload' : 'Create'}
                              </button>
                            )}
                            
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              color: status.color,
                              fontSize: '0.8rem',
                              fontWeight: '500'
                            }}>
                              <StatusIcon size={14} />
                              {status.label}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Show All Documents Toggle */}
      {Object.keys(groupedDocuments).length > recommendedCategories.length && (
        <div style={{ marginTop: '1rem', textAlign: 'center' }}>
          <button
            onClick={() => setShowAllDocuments(!showAllDocuments)}
            style={{
              background: 'transparent',
              border: '1px solid var(--color-border)',
              borderRadius: '8px',
              padding: '0.75rem 1rem',
              color: 'var(--color-text-muted)',
              cursor: 'pointer',
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              margin: '0 auto'
            }}
          >
            {showAllDocuments ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            {showAllDocuments ? 'Show Less' : 'Show All Documents'}
          </button>
        </div>
      )}
    </div>
  );
}

export default DocumentRecommendations;