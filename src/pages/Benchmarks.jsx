import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Points, PointMaterial } from '@react-three/drei';
import * as random from 'maath/random/dist/maath-random.esm';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { CheckCircle, XCircle, TrendingUp, Award, Target, Brain, Printer } from 'lucide-react';
import {
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip
} from 'recharts';

// --- 3D Background Component ---
function Stars(props) {
    const ref = useRef();
    const [sphere] = useState(() => random.inSphere(new Float32Array(5000), { radius: 1.5 }));

    useFrame((state, delta) => {
        ref.current.rotation.x -= delta / 10;
        ref.current.rotation.y -= delta / 15;
    });

    return (
        <group rotation={[0, 0, Math.PI / 4]}>
            <Points ref={ref} positions={sphere} stride={3} frustumCulled={false} {...props}>
                <PointMaterial
                    transparent
                    color="#d4af37"
                    size={0.002}
                    sizeAttenuation={true}
                    depthWrite={false}
                />
            </Points>
        </group>
    );
}

function Background() {
    return (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 0, background: 'var(--color-bg)' }}>
            <Canvas camera={{ position: [0, 0, 1] }}>
                <Stars />
            </Canvas>
        </div>
    );
}

// Benchmark data
const benchmarkResults = [
    {
        id: 'morbi-v0211-soa-p',
        name: 'Morbi v0.2.11',
        exam: 'SOA Exam P',
        date: '2026-02-15',
        overallScore: 97.8,
        correct: 29,
        total: 30,
        passed: true,
        passingScore: 71,
        topics: [
            { name: 'General Probability', correct: 8, total: 8, score: 100 },
            { name: 'Univariate Random Variables', correct: 8, total: 8, score: 100 },
            { name: 'Multivariate Random Variables', correct: 13, total: 14, score: 92.8 }
        ],
        baseModel: 'Mistral-Small-Instruct-2409 (22B)',
        trainingMethod: 'QLoRA (r=64, alpha=128)',
        trainingQuestions: 1540,
        hfRepo: 'h3ir/morbi-v0211-soa-p'
    },
    {
        id: 'morbi-v0210-cfa-l2',
        name: 'Morbi v0.2.10',
        exam: 'CFA Level 2',
        date: '2026-02-06',
        overallScore: 91.78,
        correct: 201,
        total: 219,
        passed: true,
        passingScore: 90,
        topics: [
            { name: 'Ethics', correct: 15, total: 15, score: 100 },
            { name: 'Corporate Issuers', correct: 23, total: 23, score: 100 },
            { name: 'Alternative Investments', correct: 13, total: 13, score: 100 },
            { name: 'Economics', correct: 15, total: 15, score: 100 },
            { name: 'Financial Statement Analysis', correct: 30, total: 32, score: 93.8 },
            { name: 'Quantitative Methods', correct: 25, total: 27, score: 92.6 },
            { name: 'Fixed Income', correct: 23, total: 25, score: 92.0 },
            { name: 'Portfolio Management', correct: 24, total: 28, score: 85.7 },
            { name: 'Equity Investments', correct: 19, total: 23, score: 82.6 },
            { name: 'Derivatives', correct: 14, total: 18, score: 77.8 },
        ],
        baseModel: 'Mistral-Small-Instruct-2409 (22B)',
        trainingMethod: 'QLoRA (r=64, alpha=128)',
        trainingQuestions: 6084,
        hfRepo: 'h3ir/morbi-v0210-cfa-l2'
    },
    {
        id: 'morbi-v029-cpa-reg',
        name: 'Morbi v0.2.9',
        exam: 'CPA REG',
        date: '2026-02-06',
        overallScore: 100.0,
        correct: 71,
        total: 71,
        passed: true,
        passingScore: 75,
        topics: [
            { name: 'Entity Tax', correct: 19, total: 19, score: 100 },
            { name: 'Business Law', correct: 18, total: 18, score: 100 },
            { name: 'Individual Tax', correct: 12, total: 12, score: 100 },
            { name: 'Property Tax', correct: 12, total: 12, score: 100 },
            { name: 'Ethics', correct: 10, total: 10, score: 100 },
        ],
        baseModel: 'Mistral-Small-Instruct-2409 (22B)',
        trainingMethod: 'QLoRA (r=64, alpha=128)',
        trainingQuestions: 465,
        hfRepo: 'h3ir/morbi-v029-cpa-reg'
    },
    {
        id: 'morbi-v028-cpa-aud',
        name: 'Morbi v0.2.8',
        exam: 'CPA AUD',
        date: '2026-02-05',
        overallScore: 100.0,
        correct: 100,
        total: 100,
        passed: true,
        passingScore: 75,
        topics: [
            { name: 'Internal Control', correct: 23, total: 23, score: 100 },
            { name: 'Audit Reports', correct: 10, total: 10, score: 100 },
            { name: 'Attestation', correct: 12, total: 12, score: 100 },
            { name: 'Planning & Risk', correct: 12, total: 12, score: 100 },
            { name: 'Sampling', correct: 4, total: 4, score: 100 },
            { name: 'Audit Evidence', correct: 16, total: 16, score: 100 },
            { name: 'Ethics & Independence', correct: 16, total: 16, score: 100 },
            { name: 'Reviews & Compilations', correct: 7, total: 7, score: 100 },
        ],
        baseModel: 'Mistral-Small-Instruct-2409 (22B)',
        trainingMethod: 'QLoRA (r=64, alpha=128)',
        trainingQuestions: 657,
        hfRepo: 'h3ir/morbi-v028-cpa-aud'
    },
    {
        id: 'morbi-v027-cpa-far',
        name: 'Morbi v0.2.7',
        exam: 'CPA FAR',
        date: '2026-02-03',
        overallScore: 96.97,
        correct: 96,
        total: 99,
        passed: true,
        passingScore: 75,
        topics: [
            { name: 'PP&E', correct: 23, total: 23, score: 100 },
            { name: 'Pensions', correct: 13, total: 13, score: 100 },
            { name: 'Liabilities', correct: 7, total: 7, score: 100 },
            { name: 'Investments', correct: 12, total: 12, score: 100 },
            { name: 'Intangibles', correct: 4, total: 4, score: 100 },
            { name: 'Conceptual Framework', correct: 8, total: 8, score: 100 },
            { name: 'EPS', correct: 5, total: 5, score: 100 },
            { name: 'Equity', correct: 5, total: 5, score: 100 },
            { name: 'Cash & Receivables', correct: 13, total: 15, score: 86.7 },
            { name: 'Inventory', correct: 6, total: 7, score: 85.7 },
        ],
        baseModel: 'Mistral-Small-Instruct-2409 (22B)',
        trainingMethod: 'QLoRA (r=64, alpha=128)',
        trainingQuestions: 652,
        hfRepo: 'h3ir/morbi-v027-cpa-far'
    },
    {
        id: 'morbi-v026-cpa-bar',
        name: 'Morbi v0.2.6',
        exam: 'CPA BAR',
        date: '2026-01-28',
        overallScore: 92.95,
        correct: 224,
        total: 241,
        passed: true,
        passingScore: 75,
        topics: [
            { name: 'Not-for-Profit', correct: 36, total: 36, score: 100 },
            { name: 'Income Taxes', correct: 10, total: 10, score: 100 },
            { name: 'Stock Compensation', correct: 10, total: 10, score: 100 },
            { name: 'Prospective Information', correct: 5, total: 5, score: 100 },
            { name: 'Interim Reporting', correct: 1, total: 1, score: 100 },
            { name: 'Business Combinations', correct: 21, total: 22, score: 95.5 },
            { name: 'Derivatives', correct: 38, total: 40, score: 95 },
            { name: 'Revenue Recognition', correct: 17, total: 18, score: 94.4 },
            { name: 'Leases', correct: 14, total: 15, score: 93.3 },
            { name: 'Government', correct: 43, total: 47, score: 91.5 },
            { name: 'Segment Reporting', correct: 2, total: 2, score: 100 },
            { name: 'Financial Analysis', correct: 27, total: 35, score: 77.1 },
        ],
        baseModel: 'Mistral-Small-Instruct-2409 (22B)',
        trainingMethod: 'QLoRA (r=64, alpha=128)',
        trainingQuestions: 1597,
        hfRepo: 'h3ir/morbi-v026-cpa-bar'
    },
    {
        id: 'morbi-v025-cpa-bar',
        name: 'Morbi v0.2.5',
        exam: 'CPA BAR',
        date: '2026-01-25',
        overallScore: 84.5,
        correct: 131,
        total: 155,
        passed: true,
        passingScore: 75,
        topics: [
            { name: 'Income Taxes', correct: 16, total: 17, score: 94.1 },
            { name: 'Revenue Recognition', correct: 14, total: 15, score: 93.3 },
            { name: 'Leases', correct: 11, total: 11, score: 100 },
            { name: 'Interim Reporting', correct: 3, total: 3, score: 100 },
            { name: 'Segment Reporting', correct: 1, total: 1, score: 100 },
            { name: 'Business Combinations', correct: 27, total: 31, score: 87.1 },
            { name: 'Prospective Information', correct: 6, total: 7, score: 85.7 },
            { name: 'Stock Compensation', correct: 11, total: 13, score: 84.6 },
            { name: 'Financial Analysis', correct: 27, total: 33, score: 81.8 },
            { name: 'Derivatives', correct: 10, total: 14, score: 71.4 },
            { name: 'Not-for-Profit', correct: 2, total: 3, score: 66.7 },
            { name: 'Government', correct: 3, total: 7, score: 42.9 },
        ],
        baseModel: 'Mistral-Small-Instruct-2409 (22B)',
        trainingMethod: 'QLoRA (r=64, alpha=128)',
        trainingQuestions: 1030,
        hfRepo: 'h3ir/morbi-v025-cpa-bar',
        notes: 'Initial CPA BAR attempt - weak on Government/NFP'
    },
    {
        id: 'morbi-v024-cfa-l1',
        name: 'Morbi v0.2.4',
        exam: 'CFA Level 1',
        date: '2026-01-24',
        overallScore: 99.375,
        correct: 318,
        total: 320,
        passed: true,
        passingScore: 70,
        topics: [
            { name: 'Derivatives', correct: 14, total: 14, score: 100 },
            { name: 'Fixed Income', correct: 37, total: 37, score: 100 },
            { name: 'Equity Investments', correct: 44, total: 44, score: 100 },
            { name: 'Alternative Investments', correct: 32, total: 32, score: 100 },
            { name: 'Financial Statement Analysis', correct: 39, total: 39, score: 100 },
            { name: 'Portfolio Management', correct: 27, total: 27, score: 100 },
            { name: 'Corporate Issuers', correct: 24, total: 24, score: 100 },
            { name: 'Economics', correct: 16, total: 16, score: 100 },
            { name: 'Quantitative Methods', correct: 24, total: 25, score: 96 },
            { name: 'Ethics', correct: 61, total: 62, score: 98.4 },
        ],
        baseModel: 'Mistral-Small-Instruct-2409 (22B)',
        trainingMethod: 'QLoRA (r=64, alpha=128)',
        trainingQuestions: 2126,
        hfRepo: 'h3ir/morbi-v024-cfa-l1'
    },
    {
        id: 'morbi-v023-cfa-l1',
        name: 'Morbi v0.2.3',
        exam: 'CFA Level 1',
        date: '2026-01-23',
        overallScore: 27.7,
        correct: 89,
        total: 320,
        passed: false,
        passingScore: 70,
        topics: [],
        baseModel: 'Mistral-Small-Instruct-2409 (22B)',
        trainingMethod: 'QLoRA (r=64, alpha=128)',
        trainingQuestions: 307,
        hfRepo: 'h3ir/morbi-v023-cfa-l1',
        notes: 'Initial attempt with limited training data'
    }
];

// Upcoming exams to train on
const upcomingExams = [
    { name: 'CFA Level 4', status: 'next', target: '90+', model: 'v0.2.12' },
    { name: 'CFA Level 3', status: 'planned', target: '90+', model: 'v0.2.11' },
];

function formatChartDate(dateString) {
    // Treat as a date-only value to keep consistent labels
    const d = new Date(`${dateString}T00:00:00Z`);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function Benchmarks() {
    const [selectedResult, setSelectedResult] = useState(benchmarkResults[0]);
    const scoreChartData = useMemo(() => (
        [...benchmarkResults]
            .slice()
            .sort((a, b) => new Date(a.date) - new Date(b.date))
            .map((r) => ({
                id: r.id,
                date: r.date,
                label: `${r.exam} • ${formatChartDate(r.date)}`,
                exam: r.exam,
                model: r.name,
                score: r.overallScore,
                passingScore: r.passingScore,
                passed: r.passed
            }))
    ), []);

    const handlePrintChart = () => {
        window.print();
    };

    return (
        <div style={{ position: 'relative', minHeight: '100vh', color: 'var(--color-text)' }}>
            <style>{`
                @media print {
                    body * { visibility: hidden !important; }
                    #benchmark-print-area, #benchmark-print-area * { visibility: visible !important; }
                    #benchmark-print-area {
                        position: absolute !important;
                        left: 0 !important;
                        top: 0 !important;
                        width: 100% !important;
                        padding: 24px !important;
                        background: #fff !important;
                        color: #000 !important;
                    }
                    .no-print { display: none !important; }
                    #benchmark-print-area a { color: #000 !important; }
                }
            `}</style>
            <Background />

            <div style={{
                position: 'relative',
                zIndex: 1,
                maxWidth: '1200px',
                margin: '0 auto',
                padding: 'clamp(20px, 5vw, 60px) clamp(20px, 5vw, 40px)',
            }}>
                <header style={{
                    marginBottom: '40px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '20px'
                }}>
                    <Link to="/" style={{
                        color: '#d4af37',
                        textDecoration: 'none',
                        fontSize: '14px',
                        textTransform: 'uppercase',
                        letterSpacing: '2px',
                        border: '1px solid rgba(212, 175, 55, 0.3)',
                        padding: '8px 16px',
                        borderRadius: '20px',
                        background: 'rgba(0,0,0,0.5)',
                        backdropFilter: 'blur(4px)'
                    }}>
                        ← Return Home
                    </Link>
                    
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        style={{ textAlign: 'center' }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '8px' }}>
                            <Brain size={32} color="#d4af37" />
                            <h1 style={{ 
                                fontSize: 'clamp(2rem, 5vw, 3.5rem)', 
                                fontWeight: 700, 
                                margin: 0,
                                background: 'linear-gradient(135deg, #d4af37 0%, #f4e4bc 50%, #d4af37 100%)',
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent'
                            }}>
                                Morbi Benchmarks
                            </h1>
                        </div>
                        <p style={{ opacity: 0.7, fontSize: '1.1rem', maxWidth: '600px', margin: '0 auto' }}>
                            Professional exam performance tracking for the Morbi AI financial advisor model
                        </p>
                    </motion.div>
                </header>

                {/* Summary Stats */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.2 }}
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: '20px',
                        marginBottom: '40px'
                    }}
                >
                    <div style={statCardStyle}>
                        <Award size={28} color="#d4af37" />
                        <div style={{ fontSize: '2.5rem', fontWeight: 700, color: '#d4af37' }}>6</div>
                        <div style={{ opacity: 0.7 }}>Exams Passed</div>
                    </div>
                    <div style={statCardStyle}>
                        <Target size={28} color="#22c55e" />
                        <div style={{ fontSize: '2.5rem', fontWeight: 700, color: '#22c55e' }}>100%</div>
                        <div style={{ opacity: 0.7 }}>Best Score</div>
                    </div>
                    <div style={statCardStyle}>
                        <TrendingUp size={28} color="#3b82f6" />
                        <div style={{ fontSize: '2.5rem', fontWeight: 700, color: '#3b82f6' }}>1</div>
                        <div style={{ opacity: 0.7 }}>Exams Planned</div>
                    </div>
                </motion.div>

                {/* Benchmark Chart */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.25 }}
                    style={{ ...cardStyle, marginBottom: '40px' }}
                    className="benchmark-print-card"
                >
                    <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
                        <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <TrendingUp size={24} color="#3b82f6" />
                            Benchmark Chart
                        </h2>
                        <button
                            onClick={handlePrintChart}
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '8px',
                                background: 'rgba(212, 175, 55, 0.2)',
                                color: '#d4af37',
                                border: '1px solid rgba(212, 175, 55, 0.3)',
                                padding: '8px 14px',
                                borderRadius: '10px',
                                cursor: 'pointer',
                                fontWeight: 600
                            }}
                        >
                            <Printer size={16} />
                            Print chart
                        </button>
                    </div>

                    <div id="benchmark-print-area">
                        <div style={{ marginBottom: '12px' }}>
                            <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>Morbi Benchmarks</div>
                            <div style={{ opacity: 0.7, fontSize: '0.9rem' }}>Overall score vs passing score</div>
                        </div>

                        <div style={{ width: '100%', height: 320 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={scoreChartData} margin={{ top: 10, right: 20, left: 0, bottom: 30 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(212, 175, 55, 0.15)" vertical={false} />
                                    <XAxis
                                        dataKey="label"
                                        interval={0}
                                        angle={-12}
                                        textAnchor="end"
                                        height={60}
                                        tick={{ fontSize: 11, fill: 'currentColor' }}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <YAxis
                                        domain={[0, 100]}
                                        tick={{ fontSize: 12, fill: 'currentColor' }}
                                        tickFormatter={(v) => `${v}%`}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <Tooltip
                                        content={({ active, payload }) => {
                                            if (!active || !payload?.length) return null;
                                            const p = payload[0]?.payload;
                                            if (!p) return null;
                                            return (
                                                <div style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: '10px', padding: '10px' }}>
                                                    <div style={{ fontWeight: 700, marginBottom: '6px' }}>{p.exam}</div>
                                                    <div style={{ fontSize: '0.85rem', opacity: 0.7, marginBottom: '8px' }}>{p.date} • {p.model}</div>
                                                    <div style={{ display: 'grid', gap: '4px', fontSize: '0.9rem' }}>
                                                        <div><strong>Score:</strong> {p.score.toFixed(1)}%</div>
                                                        <div><strong>Passing:</strong> {p.passingScore}%</div>
                                                    </div>
                                                </div>
                                            );
                                        }}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="passingScore"
                                        name="Passing score"
                                        stroke="rgba(212, 175, 55, 0.6)"
                                        strokeWidth={2}
                                        strokeDasharray="6 4"
                                        dot={false}
                                        activeDot={false}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="score"
                                        name="Score"
                                        stroke="#d4af37"
                                        strokeWidth={3}
                                        dot={(props) => {
                                            const { cx, cy, payload } = props;
                                            if (cx == null || cy == null) return null;
                                            const fill = payload?.passed ? '#22c55e' : '#ef4444';
                                            return <circle cx={cx} cy={cy} r={4} fill={fill} stroke="#000" strokeWidth={1} />;
                                        }}
                                        activeDot={{ r: 6 }}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </motion.div>

                {/* Results Table */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.3 }}
                    style={cardStyle}
                >
                    <h2 style={{ marginTop: 0, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <CheckCircle size={24} color="#22c55e" />
                        Benchmark Results
                    </h2>
                    
                    <div style={{ overflowX: 'auto' }}>
                        <table style={tableStyle}>
                            <thead>
                                <tr>
                                    <th style={thStyle}>Model</th>
                                    <th style={thStyle}>Exam</th>
                                    <th style={thStyle}>Date</th>
                                    <th style={thStyle}>Score</th>
                                    <th style={thStyle}>Result</th>
                                    <th style={thStyle}>Details</th>
                                </tr>
                            </thead>
                            <tbody>
                                {benchmarkResults.map((result) => (
                                    <tr key={result.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                                        <td style={tdStyle}>
                                            <div style={{ fontWeight: 600 }}>{result.name}</div>
                                            <div style={{ fontSize: '0.8rem', opacity: 0.6 }}>{result.hfRepo}</div>
                                        </td>
                                        <td style={tdStyle}>{result.exam}</td>
                                        <td style={tdStyle}>{result.date}</td>
                                        <td style={tdStyle}>
                                            <span style={{ 
                                                fontWeight: 700, 
                                                fontSize: '1.1rem',
                                                color: result.passed ? '#22c55e' : '#ef4444'
                                            }}>
                                                {result.overallScore.toFixed(1)}%
                                            </span>
                                            <div style={{ fontSize: '0.8rem', opacity: 0.6 }}>
                                                {result.correct}/{result.total}
                                            </div>
                                        </td>
                                        <td style={tdStyle}>
                                            {result.passed ? (
                                                <span style={{ 
                                                    display: 'inline-flex', 
                                                    alignItems: 'center', 
                                                    gap: '6px',
                                                    background: 'rgba(34, 197, 94, 0.2)',
                                                    color: '#22c55e',
                                                    padding: '4px 12px',
                                                    borderRadius: '20px',
                                                    fontSize: '0.9rem',
                                                    fontWeight: 600
                                                }}>
                                                    <CheckCircle size={16} /> PASSED
                                                </span>
                                            ) : (
                                                <span style={{ 
                                                    display: 'inline-flex', 
                                                    alignItems: 'center', 
                                                    gap: '6px',
                                                    background: 'rgba(239, 68, 68, 0.2)',
                                                    color: '#ef4444',
                                                    padding: '4px 12px',
                                                    borderRadius: '20px',
                                                    fontSize: '0.9rem',
                                                    fontWeight: 600
                                                }}>
                                                    <XCircle size={16} /> FAILED
                                                </span>
                                            )}
                                        </td>
                                        <td style={tdStyle}>
                                            <button
                                                onClick={() => setSelectedResult(result)}
                                                style={{
                                                    background: selectedResult.id === result.id ? '#d4af37' : 'rgba(212, 175, 55, 0.2)',
                                                    color: selectedResult.id === result.id ? '#000' : '#d4af37',
                                                    border: 'none',
                                                    padding: '6px 16px',
                                                    borderRadius: '6px',
                                                    cursor: 'pointer',
                                                    fontWeight: 500,
                                                    transition: 'all 0.2s'
                                                }}
                                            >
                                                View
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </motion.div>

                {/* Detailed Results */}
                {selectedResult.topics.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.4 }}
                        style={{ ...cardStyle, marginTop: '20px' }}
                    >
                        <h2 style={{ marginTop: 0, marginBottom: '20px' }}>
                            {selectedResult.name} - {selectedResult.exam} Breakdown
                        </h2>
                        
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
                            {selectedResult.topics.map((topic) => (
                                <div key={topic.name} style={{
                                    background: 'var(--color-surface)',
                                    borderRadius: '8px',
                                    padding: '16px',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center'
                                }}>
                                    <div>
                                        <div style={{ fontWeight: 500 }}>{topic.name}</div>
                                        <div style={{ fontSize: '0.85rem', opacity: 0.6 }}>{topic.correct}/{topic.total} correct</div>
                                    </div>
                                    <div style={{ 
                                        fontSize: '1.2rem', 
                                        fontWeight: 700,
                                        color: topic.score === 100 ? '#22c55e' : topic.score >= 90 ? '#d4af37' : '#ef4444'
                                    }}>
                                        {topic.score.toFixed(topic.score % 1 === 0 ? 0 : 1)}%
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div style={{ marginTop: '20px', padding: '16px', background: 'rgba(212, 175, 55, 0.1)', borderRadius: '8px' }}>
                            <h4 style={{ margin: '0 0 10px 0', color: '#d4af37' }}>Training Details</h4>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', fontSize: '0.9rem' }}>
                                <div><strong>Base Model:</strong> {selectedResult.baseModel}</div>
                                <div><strong>Method:</strong> {selectedResult.trainingMethod}</div>
                                <div><strong>Training Questions:</strong> {selectedResult.trainingQuestions.toLocaleString()}</div>
                                <div><strong>HF Repo:</strong> <a href={`https://huggingface.co/${selectedResult.hfRepo}`} target="_blank" rel="noopener noreferrer" style={{ color: '#d4af37' }}>{selectedResult.hfRepo}</a></div>
                            </div>
                        </div>
                    </motion.div>
                )}

                {/* Upcoming Exams */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.5 }}
                    style={{ ...cardStyle, marginTop: '20px' }}
                >
                    <h2 style={{ marginTop: 0, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Target size={24} color="#3b82f6" />
                        Upcoming Exams
                    </h2>
                    
                    <div style={{ display: 'grid', gap: '12px' }}>
                        {upcomingExams.map((exam, idx) => (
                            <div key={idx} style={{
                                background: exam.status === 'training' ? 'rgba(34, 197, 94, 0.15)' : exam.status === 'next' ? 'rgba(212, 175, 55, 0.15)' : 'var(--color-surface)',
                                borderRadius: '8px',
                                padding: '16px',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                border: exam.status === 'training' ? '1px solid rgba(34, 197, 94, 0.3)' : exam.status === 'next' ? '1px solid rgba(212, 175, 55, 0.3)' : 'none'
                            }}>
                                <div>
                                    <div style={{ fontWeight: 500, display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        {exam.name}
                                        {exam.status === 'training' && (
                                            <span style={{
                                                background: '#22c55e',
                                                color: '#000',
                                                fontSize: '0.7rem',
                                                padding: '2px 8px',
                                                borderRadius: '10px',
                                                fontWeight: 700,
                                                animation: 'pulse 2s infinite'
                                            }}>
                                                TRAINING {exam.model}
                                            </span>
                                        )}
                                        {exam.status === 'next' && (
                                            <span style={{
                                                background: '#d4af37',
                                                color: '#000',
                                                fontSize: '0.7rem',
                                                padding: '2px 8px',
                                                borderRadius: '10px',
                                                fontWeight: 700
                                            }}>
                                                NEXT
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <div style={{ opacity: 0.7 }}>Target: {exam.target}</div>
                            </div>
                        ))}
                    </div>
                </motion.div>

                <footer style={{
                    marginTop: '60px',
                    textAlign: 'center',
                    opacity: 0.5,
                    fontSize: '0.9rem'
                }}>
                    <p>Morbi is trained on curated professional exam content. Results are from held-out benchmark sets.</p>
                    <p>Last updated: February 6, 2026</p>
                </footer>
            </div>
        </div>
    );
}

// Styles
const cardStyle = {
    background: 'var(--color-surface)',
    backdropFilter: 'blur(10px)',
    borderRadius: '16px',
    padding: '24px',
    border: '1px solid var(--color-border)'
};

const statCardStyle = {
    ...cardStyle,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '8px',
    textAlign: 'center'
};

const tableStyle = {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '0.95rem'
};

const thStyle = {
    textAlign: 'left',
    padding: '12px 16px',
    borderBottom: '2px solid rgba(212, 175, 55, 0.3)',
    color: '#d4af37',
    fontWeight: 600
};

const tdStyle = {
    padding: '16px',
    verticalAlign: 'middle'
};
