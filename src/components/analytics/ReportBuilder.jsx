import React, { useState, useMemo, useCallback } from 'react';
import { FileText, Download, Calendar, Clock, Check, ChevronDown, Eye } from 'lucide-react';
import { reportGenerator } from '../../services/analytics/report-generator.js';

const SECTION_OPTIONS = [
  { key: 'summary', label: 'Summary Overview', description: 'High-level metrics summary' },
  { key: 'metrics_table', label: 'Metrics Table', description: 'Detailed metric values and statistics' },
  { key: 'chart_data', label: 'Trend Charts', description: 'Time-series charts with moving averages' },
  { key: 'insights', label: 'AI Insights', description: 'Trend analysis and anomaly detection' },
  { key: 'recommendations', label: 'Recommendations', description: 'Actionable recommendations' },
  { key: 'timeline', label: 'Event Timeline', description: 'Chronological event and anomaly log' },
];

const DATE_RANGES = [
  { key: '7d', label: 'Last 7 Days' },
  { key: '30d', label: 'Last 30 Days' },
  { key: '90d', label: 'Last 90 Days' },
  { key: '1yr', label: 'Last Year' },
];

const FREQUENCIES = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
];

export default function ReportBuilder() {
  const templates = useMemo(() => reportGenerator.getReportTemplates(), []);

  const [selectedTemplate, setSelectedTemplate] = useState('executive_summary');
  const [selectedSections, setSelectedSections] = useState(['summary', 'metrics_table', 'insights', 'recommendations']);
  const [dateRange, setDateRange] = useState('30d');
  const [reportTitle, setReportTitle] = useState('');
  const [generatedReport, setGeneratedReport] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [scheduleFrequency, setScheduleFrequency] = useState('weekly');
  const [previewMode, setPreviewMode] = useState(false);

  const handleTemplateChange = (templateId) => {
    setSelectedTemplate(templateId);
    const t = templates.find(tmpl => tmpl.id === templateId);
    if (t && t.sections.length > 0) {
      setSelectedSections([...t.sections]);
      setDateRange(t.defaultDateRange);
    }
  };

  const toggleSection = (key) => {
    setSelectedSections(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const handleGenerate = useCallback(async () => {
    setGenerating(true);
    const report = await reportGenerator.generateReport({
      template: selectedTemplate,
      sections: selectedSections,
      dateRange,
      title: reportTitle || templates.find(t => t.id === selectedTemplate)?.name || 'Custom Report',
    });
    setGeneratedReport(report);
    setGenerating(false);
    setPreviewMode(true);
  }, [selectedTemplate, selectedSections, dateRange, reportTitle, templates]);

  const handleExport = (format) => {
    if (!generatedReport) return;
    const content = reportGenerator.exportReport(generatedReport, format);
    const blob = new Blob([content], { type: format === 'json' ? 'application/json' : 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${generatedReport.title.replace(/\s+/g, '-').toLowerCase()}.${format === 'json' ? 'json' : format === 'csv' ? 'csv' : 'txt'}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSchedule = () => {
    reportGenerator.scheduleReport(
      {
        template: selectedTemplate,
        sections: selectedSections,
        dateRange,
        title: reportTitle || templates.find(t => t.id === selectedTemplate)?.name,
      },
      { frequency: scheduleFrequency }
    );
    setShowSchedule(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'grid', gridTemplateColumns: previewMode ? '1fr 1fr' : '1fr', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)', padding: 16 }}>
            <div style={{ fontSize: 14, color: '#9ca3af', fontWeight: 500, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <FileText size={14} />
              Report Template
            </div>
            <div style={{ position: 'relative' }}>
              <select
                value={selectedTemplate}
                onChange={e => handleTemplateChange(e.target.value)}
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: 8,
                  background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
                  color: '#f3f4f6', fontSize: 14, appearance: 'none', cursor: 'pointer',
                  WebkitAppearance: 'none',
                }}
              >
                {templates.map(t => (
                  <option key={t.id} value={t.id} style={{ background: '#1f2937' }}>{t.name}</option>
                ))}
              </select>
              <ChevronDown size={14} color="#6b7280" style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            </div>
            <div style={{ fontSize: 12, color: '#6b7280', marginTop: 6 }}>
              {templates.find(t => t.id === selectedTemplate)?.description}
            </div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)', padding: 16 }}>
            <div style={{ fontSize: 14, color: '#9ca3af', fontWeight: 500, marginBottom: 12 }}>Report Title</div>
            <input
              type="text"
              value={reportTitle}
              onChange={e => setReportTitle(e.target.value)}
              placeholder={templates.find(t => t.id === selectedTemplate)?.name || 'Custom Report'}
              style={{
                width: '100%', padding: '10px 14px', borderRadius: 8,
                background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
                color: '#f3f4f6', fontSize: 14, outline: 'none',
              }}
            />
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)', padding: 16 }}>
            <div style={{ fontSize: 14, color: '#9ca3af', fontWeight: 500, marginBottom: 12 }}>Sections</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {SECTION_OPTIONS.map(s => (
                <label
                  key={s.key}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px',
                    borderRadius: 8, cursor: 'pointer',
                    background: selectedSections.includes(s.key) ? 'rgba(139,92,246,0.08)' : 'transparent',
                    border: `1px solid ${selectedSections.includes(s.key) ? 'rgba(139,92,246,0.2)' : 'transparent'}`,
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{
                    width: 18, height: 18, borderRadius: 4,
                    border: `1.5px solid ${selectedSections.includes(s.key) ? '#8b5cf6' : 'rgba(255,255,255,0.15)'}`,
                    background: selectedSections.includes(s.key) ? '#8b5cf6' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {selectedSections.includes(s.key) && <Check size={12} color="white" />}
                  </div>
                  <input type="checkbox" checked={selectedSections.includes(s.key)} onChange={() => toggleSection(s.key)} style={{ display: 'none' }} />
                  <div>
                    <div style={{ fontSize: 13, color: '#d1d5db', fontWeight: 500 }}>{s.label}</div>
                    <div style={{ fontSize: 11, color: '#6b7280' }}>{s.description}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)', padding: 16 }}>
            <div style={{ fontSize: 14, color: '#9ca3af', fontWeight: 500, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Calendar size={14} />
              Date Range
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {DATE_RANGES.map(r => (
                <button
                  key={r.key}
                  onClick={() => setDateRange(r.key)}
                  style={{
                    padding: '8px 14px', borderRadius: 8, fontSize: 13, cursor: 'pointer',
                    border: `1px solid ${dateRange === r.key ? 'rgba(59,130,246,0.4)' : 'rgba(255,255,255,0.08)'}`,
                    background: dateRange === r.key ? 'rgba(59,130,246,0.1)' : 'transparent',
                    color: dateRange === r.key ? '#60a5fa' : '#9ca3af',
                  }}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              onClick={handleGenerate}
              disabled={generating || selectedSections.length === 0}
              style={{
                flex: 1, padding: '12px 20px', borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: 'pointer',
                background: generating ? 'rgba(139,92,246,0.3)' : 'linear-gradient(135deg, #8b5cf6, #6366f1)',
                border: 'none', color: 'white', minWidth: 140,
                opacity: selectedSections.length === 0 ? 0.4 : 1,
              }}
            >
              {generating ? 'Generating...' : 'Generate Report'}
            </button>

            {generatedReport && (
              <>
                <button onClick={() => handleExport('json')} style={{
                  padding: '12px 16px', borderRadius: 10, fontSize: 13, cursor: 'pointer',
                  background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.3)', color: '#60a5fa',
                  display: 'flex', alignItems: 'center', gap: 6,
                }}>
                  <Download size={14} /> JSON
                </button>
                <button onClick={() => handleExport('csv')} style={{
                  padding: '12px 16px', borderRadius: 10, fontSize: 13, cursor: 'pointer',
                  background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', color: '#22c55e',
                  display: 'flex', alignItems: 'center', gap: 6,
                }}>
                  <Download size={14} /> CSV
                </button>
              </>
            )}

            <button
              onClick={() => setShowSchedule(!showSchedule)}
              style={{
                padding: '12px 16px', borderRadius: 10, fontSize: 13, cursor: 'pointer',
                background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', color: '#f59e0b',
                display: 'flex', alignItems: 'center', gap: 6,
              }}
            >
              <Clock size={14} /> Schedule
            </button>
          </div>

          {showSchedule && (
            <div style={{
              background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid rgba(245,158,11,0.2)',
              padding: 16, display: 'flex', flexDirection: 'column', gap: 12,
            }}>
              <div style={{ fontSize: 14, color: '#f59e0b', fontWeight: 500 }}>Schedule Recurring Report</div>
              <div style={{ display: 'flex', gap: 8 }}>
                {FREQUENCIES.map(f => (
                  <button
                    key={f.key}
                    onClick={() => setScheduleFrequency(f.key)}
                    style={{
                      padding: '8px 16px', borderRadius: 8, fontSize: 13, cursor: 'pointer',
                      border: `1px solid ${scheduleFrequency === f.key ? 'rgba(245,158,11,0.4)' : 'rgba(255,255,255,0.08)'}`,
                      background: scheduleFrequency === f.key ? 'rgba(245,158,11,0.1)' : 'transparent',
                      color: scheduleFrequency === f.key ? '#fbbf24' : '#9ca3af',
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <button
                onClick={handleSchedule}
                style={{
                  padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer',
                  background: 'rgba(245,158,11,0.2)', border: '1px solid rgba(245,158,11,0.4)', color: '#fbbf24',
                }}
              >
                Confirm Schedule
              </button>
            </div>
          )}
        </div>

        {previewMode && generatedReport && (
          <div style={{
            background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)',
            padding: 20, maxHeight: 700, overflowY: 'auto',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Eye size={14} color="#9ca3af" />
                <span style={{ fontSize: 14, color: '#9ca3af', fontWeight: 500 }}>Preview</span>
              </div>
              <button onClick={() => setPreviewMode(false)} style={{
                background: 'transparent', border: 'none', color: '#6b7280', cursor: 'pointer', fontSize: 12,
              }}>
                Close
              </button>
            </div>

            <h3 style={{ fontSize: 18, fontWeight: 700, color: '#f3f4f6', marginBottom: 4 }}>{generatedReport.title}</h3>
            <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 16 }}>
              Generated {new Date(generatedReport.generatedAt).toLocaleString()} | Range: {generatedReport.dateRange}
            </div>

            {generatedReport.sections.map((section, i) => (
              <div key={i} style={{ marginBottom: 20 }}>
                <h4 style={{ fontSize: 15, fontWeight: 600, color: '#d1d5db', marginBottom: 8, paddingBottom: 6, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  {section.title}
                </h4>

                {section.type === 'summary' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {Object.entries(section.data).filter(([k]) => k !== 'categories' && k !== 'insightSummary').map(([k, v]) => (
                      <div key={k} style={{ fontSize: 13, display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                        <span style={{ color: '#6b7280' }}>{k.replace(/([A-Z])/g, ' $1').trim()}</span>
                        <span style={{ color: '#d1d5db', fontWeight: 500 }}>{typeof v === 'number' ? v.toLocaleString() : String(v)}</span>
                      </div>
                    ))}
                    {section.data.insightSummary && (
                      <div style={{ gridColumn: '1/-1', fontSize: 13, color: '#9ca3af', marginTop: 8, fontStyle: 'italic', lineHeight: 1.5 }}>
                        {section.data.insightSummary}
                      </div>
                    )}
                  </div>
                )}

                {section.type === 'metrics_table' && section.data.rows && (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                          {['Metric', 'Value', 'Category', 'Growth'].map(h => (
                            <th key={h} style={{ textAlign: 'left', padding: '6px 8px', color: '#6b7280', fontWeight: 500 }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {section.data.rows.slice(0, 20).map((row, j) => (
                          <tr key={j} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                            <td style={{ padding: '6px 8px', color: '#d1d5db' }}>{row.name}</td>
                            <td style={{ padding: '6px 8px', color: '#f3f4f6', fontWeight: 500 }}>{typeof row.currentValue === 'number' ? row.currentValue.toLocaleString(undefined, { maximumFractionDigits: 2 }) : row.currentValue}</td>
                            <td style={{ padding: '6px 8px', color: '#9ca3af' }}>{row.category}</td>
                            <td style={{ padding: '6px 8px', color: row.growth?.totalGrowth > 0 ? '#22c55e' : row.growth?.totalGrowth < 0 ? '#ef4444' : '#6b7280', fontWeight: 500 }}>
                              {row.growth ? `${row.growth.totalGrowth.toFixed(1)}%` : '--'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {section.data.count > 20 && (
                      <div style={{ fontSize: 12, color: '#6b7280', marginTop: 6 }}>Showing 20 of {section.data.count} metrics</div>
                    )}
                  </div>
                )}

                {section.type === 'recommendations' && section.data.recommendations && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {section.data.recommendations.map((rec, j) => (
                      <div key={j} style={{ padding: '8px 10px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', fontSize: 12 }}>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                          <span style={{
                            fontSize: 10, fontWeight: 600, textTransform: 'uppercase', padding: '1px 5px', borderRadius: 3,
                            background: rec.impact === 'high' ? 'rgba(239,68,68,0.1)' : rec.impact === 'medium' ? 'rgba(245,158,11,0.1)' : 'rgba(34,197,94,0.1)',
                            color: rec.impact === 'high' ? '#ef4444' : rec.impact === 'medium' ? '#f59e0b' : '#22c55e',
                          }}>
                            {rec.impact}
                          </span>
                          <span style={{ color: '#d1d5db', fontWeight: 500 }}>{rec.title}</span>
                        </div>
                        <div style={{ color: '#9ca3af' }}>{rec.description}</div>
                      </div>
                    ))}
                  </div>
                )}

                {section.type === 'insights' && (
                  <div style={{ fontSize: 13, color: '#9ca3af', lineHeight: 1.5 }}>
                    {section.data.summary}
                    {section.data.anomalyCount > 0 && (
                      <span style={{ color: '#f59e0b' }}> ({section.data.anomalyCount} anomalies detected)</span>
                    )}
                  </div>
                )}

                {section.type === 'timeline' && section.data.events && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {section.data.events.slice(0, 10).map((evt, j) => (
                      <div key={j} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 12 }}>
                        <div style={{
                          width: 6, height: 6, borderRadius: '50%', flexShrink: 0,
                          background: evt.severity === 'high' ? '#ef4444' : evt.severity === 'medium' ? '#f59e0b' : '#6b7280',
                        }} />
                        <span style={{ color: '#6b7280', minWidth: 100 }}>{evt.timestamp ? new Date(evt.timestamp).toLocaleDateString() : '--'}</span>
                        <span style={{ color: '#d1d5db' }}>{evt.metric}</span>
                        <span style={{ color: '#9ca3af' }}>{evt.direction}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
