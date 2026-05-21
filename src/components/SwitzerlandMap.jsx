import React, { useState, useEffect, useMemo } from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import { motion } from 'framer-motion';

const SwitzerlandMap = ({ onSelectCanton, onBack }) => {
    const [geography, setGeography] = useState([]);
    const [hoveredCanton, setHoveredCanton] = useState(null);

    useEffect(() => {
        // Fetch Switzerland Cantons TopoJSON from Highcharts
        fetch('https://code.highcharts.com/mapdata/countries/ch/ch-all.topo.json')
            .then(response => response.json())
            .then(topojsonData => {
                // Highcharts uses 'default' as the object key
                const cantons = feature(topojsonData, topojsonData.objects.default).features;
                setGeography(cantons);
            })
            .catch(err => console.error("Failed to load Swiss Atlas", err));
    }, []);

    const pathGenerator = useMemo(() => {
        if (geography.length === 0) return null;

        // Create a GeoJSON FeatureCollection for fitting
        const featureCollection = { type: 'FeatureCollection', features: geography };

        // Use geoMercator and fitSize to automatically scale and center
        const projection = geoMercator().fitSize([800, 500], featureCollection);

        return geoPath().projection(projection);
    }, [geography]);

    return (
        <div style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            position: 'relative',
            background: 'var(--color-bg)'
        }}>
            <button
                onClick={onBack}
                style={{
                    position: 'absolute',
                    top: '40px',
                    left: '40px',
                    background: 'none',
                    border: '1px solid var(--color-border)',
                    color: 'var(--color-text)',
                    padding: '0.5rem 1rem',
                    cursor: 'pointer',
                    zIndex: 10,
                    borderRadius: '4px'
                }}
            >
                ← Back to Globe
            </button>

            <div style={{ position: 'relative', width: '800px', height: '500px' }}>
                <h2 style={{
                    textAlign: 'center',
                    color: '#cfb53b',
                    marginBottom: '1rem',
                    fontSize: '2rem'
                }}>Select Canton</h2>

                <svg width="800" height="500" viewBox="0 0 800 500">
                    <g>
                        {geography.map((geo, i) => {
                            const cantonName = geo.properties.name || geo.properties['woe-name']; // Highcharts uses 'name'
                            const isHovered = hoveredCanton === cantonName;

                            if (!pathGenerator) return null;

                            return (
                                <motion.path
                                    key={i}
                                    d={pathGenerator(geo)}
                                    fill={isHovered ? '#cfb53b' : '#333'}
                                    stroke="#000"
                                    strokeWidth={0.5}
                                    style={{ cursor: 'pointer' }}
                                    onClick={() => onSelectCanton(cantonName)}
                                    onMouseEnter={() => setHoveredCanton(cantonName)}
                                    onMouseLeave={() => setHoveredCanton(null)}
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ duration: 0.5 }}
                                />
                            );
                        })}
                    </g>
                </svg>

                {hoveredCanton && (
                    <div style={{
                        position: 'absolute',
                        top: '50px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        background: 'rgba(0,0,0,0.8)',
                        color: '#cfb53b',
                        padding: '0.5rem 1rem',
                        borderRadius: '4px',
                        pointerEvents: 'none'
                    }}>
                        {hoveredCanton}
                    </div>
                )}
            </div>
        </div>
    );
};

export default SwitzerlandMap;
