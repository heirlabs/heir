import React, { useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { motion } from 'framer-motion';
import { TrendingUp } from 'lucide-react';

export default function WealthTransferChart() {
  const [activeIndex, setActiveIndex] = useState(null);

  // $84T Great Wealth Transfer Asset Breakdown
  // Based on Federal Reserve data on Baby Boomer wealth composition
  const data = [
    { 
      name: 'Corporate Equities & Mutual Funds', 
      value: 24.4, 
      percentage: '29%',
      description: 'Stocks, index funds, ETFs, mutual fund shares'
    },
    { 
      name: 'Real Estate', 
      value: 19.3, 
      percentage: '23%',
      description: 'Primary residences, investment properties, land'
    },
    { 
      name: 'Pension & Retirement Accounts', 
      value: 15.7, 
      percentage: '19%',
      description: '401(k)s, IRAs, pension entitlements'
    },
    { 
      name: 'Private Business Assets', 
      value: 7.6, 
      percentage: '9%',
      description: 'Family businesses, partnerships, equity stakes'
    },
    { 
      name: 'Cash & Money Market Funds', 
      value: 5.9, 
      percentage: '7%',
      description: 'Savings accounts, CDs, money market accounts'
    },
    { 
      name: 'Charitable Donations', 
      value: 11.1, 
      percentage: '13%',
      description: 'Expected donations to charities & foundations'
    },
  ];

  // Colors aligned with the project's accent palette
  const COLORS = ['#cfb53b', '#22c55e', '#f59e0b', '#8b5cf6', '#ec4899', '#3b82f6'];

  const onPieEnter = (_, index) => {
    setActiveIndex(index);
  };

  const onPieLeave = () => {
    setActiveIndex(null);
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload;
      return (
        <div style={{
          background: 'var(--color-surface-strong)',
          padding: '1rem',
          borderRadius: '12px',
          border: '1px solid rgba(207, 181, 59, 0.3)',
          maxWidth: '220px',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 10px 40px rgba(0,0,0,0.5)'
        }}>
          <p style={{ fontWeight: '600', marginBottom: '0.5rem', color: 'var(--color-text)' }}>{item.name}</p>
          <p style={{ fontSize: '1.5rem', fontWeight: '700', color: '#cfb53b', marginBottom: '0.25rem' }}>${item.value}T</p>
          <p style={{ fontSize: '0.85rem', opacity: 0.6, marginBottom: '0.5rem' }}>{item.percentage} of total</p>
          <p style={{ fontSize: '0.8rem', opacity: 0.5 }}>{item.description}</p>
        </div>
      );
    }
    return null;
  };

  const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, index }) => {
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    if (percent < 0.08) return null;

    return (
      <text
        x={x}
        y={y}
        fill="white"
        textAnchor="middle"
        dominantBaseline="central"
        style={{ fontWeight: '700', fontSize: '0.85rem' }}
      >
        {data[index].percentage}
      </text>
    );
  };

  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <section style={{ 
      background: 'var(--color-bg)', 
      padding: window.innerWidth <= 768 ? '4rem 1rem' : '6rem 4rem',
      borderTop: '1px solid var(--color-border)',
      borderBottom: '1px solid var(--color-border)'
    }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            <div style={{ 
              display: 'inline-flex', 
              alignItems: 'center', 
              gap: '0.5rem', 
              marginBottom: '1rem',
              background: 'rgba(207, 181, 59, 0.15)',
              padding: '0.5rem 1rem',
              borderRadius: '20px',
              border: '1px solid rgba(207, 181, 59, 0.3)'
            }}>
              <TrendingUp size={16} color="#cfb53b" />
              <span style={{ 
                color: '#cfb53b', 
                fontWeight: '600', 
                fontSize: '0.85rem', 
                textTransform: 'uppercase', 
                letterSpacing: '1px' 
              }}>Asset Breakdown</span>
            </div>
            <h2 style={{ 
              fontSize: window.innerWidth <= 480 ? '1.8rem' : '2.5rem', 
              marginBottom: '0.75rem',
              fontFamily: "'Playfair Display', serif"
            }}>
              The Great Wealth Transfer
            </h2>
            <p style={{ 
              color: '#cfb53b', 
              fontSize: window.innerWidth <= 480 ? '1rem' : '1.2rem', 
              fontWeight: '500' 
            }}>
              $84 Trillion in Assets Changing Hands Through 2045
            </p>
            <p style={{ 
              opacity: 0.5, 
              fontSize: '0.85rem', 
              marginTop: '0.5rem' 
            }}>
              Source: Cerulli Associates, Federal Reserve Data
            </p>
          </div>

          {/* Chart Container */}
          <div style={{
            background: 'var(--color-surface)',
            borderRadius: '24px',
            padding: window.innerWidth <= 480 ? '1.5rem' : '2rem',
            border: '1px solid var(--color-border)',
            backdropFilter: 'blur(20px)'
          }}>
            {/* Pie Chart */}
            <div style={{ height: window.innerWidth <= 480 ? '280px' : '360px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={renderCustomLabel}
                    outerRadius={window.innerWidth <= 480 ? 100 : 140}
                    innerRadius={window.innerWidth <= 480 ? 45 : 60}
                    fill="#8884d8"
                    dataKey="value"
                    onMouseEnter={onPieEnter}
                    onMouseLeave={onPieLeave}
                    animationBegin={0}
                    animationDuration={1000}
                  >
                    {data.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={COLORS[index % COLORS.length]}
                        stroke={activeIndex === index ? '#fff' : 'transparent'}
                        strokeWidth={activeIndex === index ? 3 : 0}
                        style={{
                          filter: activeIndex === index ? 'brightness(1.2)' : 'none',
                          cursor: 'pointer',
                          transition: 'filter 0.2s ease'
                        }}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Total Display */}
            <div style={{ textAlign: 'center', margin: '1.5rem 0' }}>
              <div style={{
                display: 'inline-block',
                background: 'rgba(207, 181, 59, 0.1)',
                borderRadius: '50px',
                padding: '0.75rem 1.5rem',
                border: '1px solid rgba(207, 181, 59, 0.2)'
              }}>
                <span style={{ 
                  fontSize: window.innerWidth <= 480 ? '1.5rem' : '2rem', 
                  fontWeight: '700', 
                  color: 'var(--color-text)' 
                }}>
                  ${total.toFixed(1)}T
                </span>
                <span style={{ 
                  color: '#cfb53b', 
                  marginLeft: '0.5rem', 
                  fontSize: '0.95rem' 
                }}>
                  Total Transfer
                </span>
              </div>
            </div>

            {/* Legend Grid */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: window.innerWidth <= 600 ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)',
              gap: '0.75rem',
              marginTop: '1.5rem'
            }}>
              {data.map((item, index) => (
                <div 
                  key={index}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.75rem',
                    borderRadius: '12px',
                    background: activeIndex === index 
                      ? 'var(--color-surface)' 
                      : 'var(--color-surface)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    border: activeIndex === index 
                      ? '1px solid rgba(207, 181, 59, 0.3)' 
                      : '1px solid transparent'
                  }}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(null)}
                >
                  <div 
                    style={{
                      width: '14px',
                      height: '14px',
                      borderRadius: '50%',
                      flexShrink: 0,
                      backgroundColor: COLORS[index]
                    }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <p style={{ 
                      fontSize: '0.85rem', 
                      fontWeight: '500', 
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}>
                      {item.name}
                    </p>
                    <p style={{ 
                      fontSize: '1.1rem', 
                      fontWeight: '700', 
                      color: '#cfb53b' 
                    }}>
                      ${item.value}T
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Stats */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '1rem',
            marginTop: '2rem'
          }}>
            <div style={{
              background: 'var(--color-surface)',
              borderRadius: '16px',
              padding: window.innerWidth <= 480 ? '1rem' : '1.25rem',
              textAlign: 'center',
              border: '1px solid var(--color-border)'
            }}>
              <p style={{ 
                fontSize: window.innerWidth <= 480 ? '1.25rem' : '1.75rem', 
                fontWeight: '700', 
                color: '#22c55e' 
              }}>
                $72.6T
              </p>
              <p style={{ opacity: 0.6, fontSize: '0.85rem' }}>To Heirs</p>
            </div>
            <div style={{
              background: 'var(--color-surface)',
              borderRadius: '16px',
              padding: window.innerWidth <= 480 ? '1rem' : '1.25rem',
              textAlign: 'center',
              border: '1px solid var(--color-border)'
            }}>
              <p style={{ 
                fontSize: window.innerWidth <= 480 ? '1.25rem' : '1.75rem', 
                fontWeight: '700', 
                color: '#8b5cf6' 
              }}>
                $11.9T
              </p>
              <p style={{ opacity: 0.6, fontSize: '0.85rem' }}>To Charity</p>
            </div>
            <div style={{
              background: 'var(--color-surface)',
              borderRadius: '16px',
              padding: window.innerWidth <= 480 ? '1rem' : '1.25rem',
              textAlign: 'center',
              border: '1px solid var(--color-border)'
            }}>
              <p style={{ 
                fontSize: window.innerWidth <= 480 ? '1.25rem' : '1.75rem', 
                fontWeight: '700', 
                color: '#cfb53b' 
              }}>
                63%
              </p>
              <p style={{ opacity: 0.6, fontSize: '0.85rem' }}>From Baby Boomers</p>
            </div>
          </div>

          {/* Footer Notes */}
          <div style={{ 
            textAlign: 'center', 
            marginTop: '1.5rem', 
            opacity: 0.4, 
            fontSize: '0.8rem',
            lineHeight: '1.6'
          }}>
            <p>Asset allocation based on Federal Reserve wealth composition data for households 60+</p>
            <p>Baby Boomers (born 1946-1964) hold ~52% of all U.S. household wealth</p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
