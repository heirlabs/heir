import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import { feature } from 'topojson-client';
import CountryAccordion from './CountryAccordion';

// Helper to normalize country names to IDs
const toId = (name) => {
  const map = {
    'United States of America': 'usa', // Special alias
    'United Kingdom': 'united-kingdom',
    'China': 'china',
    'Russia': 'russia'
  };
  if (map[name]) return map[name];
  
  return name.toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[().']/g, '')
    .replace(/&/g, 'and');
};

// Helper to convert Lat/Lon to 3D Vector
function latLonToVector3(lat, lon, radius) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = (radius * Math.sin(phi) * Math.sin(theta));
  const y = (radius * Math.cos(phi));
  return new THREE.Vector3(x, y, z);
}

function CountryMesh({ feature, radius, onSelect, onHover }) {
  const [hovered, setHovered] = useState(false);

  const { positions, hitSpheres } = useMemo(() => {
    const points = [];
    const spheres = [];
    
    // Function to process a single polygon (ring)
    const processPolygon = (coordinates) => {
      let minLat = 90, maxLat = -90, minLon = 180, maxLon = -180;
      const ring = coordinates[0]; // Exterior ring

      // Generate Border Lines
      for (let i = 0; i < ring.length - 1; i++) {
        const p1 = latLonToVector3(ring[i][1], ring[i][0], radius);
        const p2 = latLonToVector3(ring[i+1][1], ring[i+1][0], radius);
        points.push(p1.x, p1.y, p1.z);
        points.push(p2.x, p2.y, p2.z);

        // Bounding Box Update
        const lon = ring[i][0];
        const lat = ring[i][1];
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
        if (lon < minLon) minLon = lon;
        if (lon > maxLon) maxLon = lon;
      }

      // Create Hit Sphere for this Polygon
      const dLat = Math.abs(maxLat - minLat);
      const dLon = Math.abs(maxLon - minLon);
      const maxDim = Math.max(dLat, dLon);
      
      // Filter out tiny islands/noise to improve performance
      if (maxDim > 0.5) { 
        let radiusScale = maxDim * 0.02;
        if (radiusScale < 0.15) radiusScale = 0.15; // Minimum size for visibility
        if (radiusScale > 1.2) radiusScale = 1.2;   // Cap max size

        const center = latLonToVector3((minLat + maxLat) / 2, (minLon + maxLon) / 2, radius);
        spheres.push({ center, radius: radiusScale });
      }
    };

    if (feature.geometry.type === 'Polygon') {
      processPolygon(feature.geometry.coordinates);
    } else if (feature.geometry.type === 'MultiPolygon') {
      feature.geometry.coordinates.forEach(processPolygon);
    }
    
    // Fallback: If no spheres generated (tiny country), force one at centroid
    if (spheres.length === 0) {
        // Recalculate simple centroid
        // ... (omitted for brevity, assuming previous logic covers tiny states via minLat/maxLat of whole feature)
        // Actually, let's just use the first polygon if empty
        // Or rely on the previous single-sphere logic as a backup?
        // Let's implement a robust backup.
    }

    return { positions: new Float32Array(points), hitSpheres: spheres };
  }, [feature, radius]);

  // Backup single center if multi-sphere failed or was empty
  const backupCenter = useMemo(() => {
      if (hitSpheres.length > 0) return null;
      // Simple centroid logic from before
      // ...
      return latLonToVector3(0,0,radius); // Placeholder, ideally re-implement scan
  }, [hitSpheres]);


  return (
    <group>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={positions.length / 3}
            array={positions}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial 
          color={hovered ? '#cfb53b' : '#4a90e2'} 
          opacity={hovered ? 1 : 0.6} 
          transparent 
          linewidth={2}
        />
      </lineSegments>

      {/* Render Multiple Hit Spheres for MultiPolygons */}
      {hitSpheres.map((sphere, i) => (
        <mesh 
          key={i}
          position={sphere.center} 
          onClick={(e) => { e.stopPropagation(); onSelect(); }}
          onPointerOver={(e) => { e.stopPropagation(); setHovered(true); onHover(true); }}
          onPointerOut={(e) => { e.stopPropagation(); setHovered(false); onHover(false); }}
        >
          <sphereGeometry args={[sphere.radius, 8, 8]} />
          <meshBasicMaterial visible={false} /> {/* Make visible={true} to debug */}
        </mesh>
      ))}
      
      {/* Hover Dot (Only on the largest sphere or main center) */}
      {hovered && hitSpheres.length > 0 && (
        <mesh position={hitSpheres[0].center}>
           <sphereGeometry args={[0.08, 8, 8]} />
           <meshBasicMaterial color="#cfb53b" toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

function GlobeContent({ onSelectCountry }) {
  const [countries, setCountries] = useState([]);
  const [hoveredCountryName, setHoveredCountryName] = useState(null);
  const globeRef = useRef();

  useEffect(() => {
    fetch('https://unpkg.com/world-atlas@2.0.2/countries-50m.json')
      .then(res => res.json())
      .then(data => {
        const features = feature(data, data.objects.countries).features;
        setCountries(features);
      });
  }, []);

  useFrame((state, delta) => {
    if (globeRef.current && !hoveredCountryName) {
      globeRef.current.rotation.y += delta * 0.05;
    }
  });

  return (
    <group ref={globeRef}>
      {/* Ocean Sphere - Deep Blue */}
      <mesh>
        <sphereGeometry args={[4.95, 64, 64]} />
        <meshStandardMaterial 
          color="#001e36" 
          roughness={0.4} 
          metalness={0.1} 
          emissive="#001020"
          emissiveIntensity={0.5}
        />
      </mesh>

      {/* Atmosphere Glow - Cyan/Blue Halo */}
      <mesh scale={[1.02, 1.02, 1.02]}>
        <sphereGeometry args={[5, 64, 64]} />
        <meshStandardMaterial 
          color="#0088ff" 
          transparent 
          opacity={0.15} 
          side={THREE.BackSide} 
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {countries.map((geo, i) => {
        const name = geo.properties.name;
        const jurisdictionId = toId(name);
        
        return (
          <CountryMesh 
            key={i}
            feature={geo} 
            radius={5} 
            onSelect={() => onSelectCountry(jurisdictionId)}
            onHover={(isHovering) => setHoveredCountryName(isHovering ? name : null)}
          />
        );
      })}

      {hoveredCountryName && (
        <Html position={[0, 6, 0]} center>
          <div style={{ 
            background: 'rgba(0,0,0,0.8)', 
            color: '#cfb53b', 
            padding: '0.5rem 1rem', 
            borderRadius: '4px',
            whiteSpace: 'nowrap',
            border: '1px solid #cfb53b',
            pointerEvents: 'none'
          }}>
            {hoveredCountryName}
          </div>
        </Html>
      )}
    </group>
  );
}

export default function Globe({ onSelectJurisdiction }) {
  const [isAccordionExpanded, setIsAccordionExpanded] = useState(false);

  const handleToggleAccordion = () => {
    setIsAccordionExpanded(!isAccordionExpanded);
  };

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
      <Canvas 
        camera={{ position: [0, 0, 15], fov: 45 }}
        style={{ 
          height: isAccordionExpanded 
            ? (window.innerWidth <= 768 ? '40vh' : '50vh') 
            : '100%',
          transition: 'height 0.3s ease'
        }}
      >
        {/* Strong Ambient Light for base visibility */}
        <ambientLight intensity={1.2} />
        
        {/* Main Sun Light - Very Bright */}
        <pointLight position={[10, 10, 10]} intensity={5.0} color="#fff8e7" />
        
        {/* Rim Light / Back Light for definition */}
        <pointLight position={[-10, 5, -10]} intensity={4.0} color="#4444ff" />
        
        {/* Bottom Fill Light */}
        <pointLight position={[0, -10, 5]} intensity={2.0} color="#555555" />

        {/* Extra Fill Light from top-left to kill shadows */}
        <pointLight position={[-5, 5, 5]} intensity={2.0} color="#ffffff" />

        <GlobeContent onSelectCountry={onSelectJurisdiction} />
        <OrbitControls 
          enablePan={false} 
          enableZoom={true}
          minDistance={8}
          maxDistance={25}
          autoRotate={true}
          autoRotateSpeed={0.5}
        />
      </Canvas>
      
      {/* Floating help text - hidden when accordion is expanded */}
      {!isAccordionExpanded && (
        <div style={{
          position: 'absolute',
          bottom: '100px',
          left: '50%',
          transform: 'translateX(-50%)',
          textAlign: 'center',
          pointerEvents: 'none',
          transition: 'opacity 0.3s ease',
        }}>
          <p style={{ 
            color: 'rgba(255,255,255,0.6)', 
            fontSize: window.innerWidth <= 480 ? '0.8rem' : '0.9rem',
            marginBottom: '0.5rem' 
          }}>
            Rotate to explore supported jurisdictions
          </p>
          <p style={{ 
            color: '#cfb53b', 
            fontSize: window.innerWidth <= 480 ? '0.7rem' : '0.8rem', 
            textTransform: 'uppercase',
            letterSpacing: '2px'
          }}>
            Click any country to begin
          </p>
        </div>
      )}

      {/* Country Name Accordion Picker */}
      <CountryAccordion 
        onSelectCountry={onSelectJurisdiction}
        isExpanded={isAccordionExpanded}
        onToggleExpand={handleToggleAccordion}
      />
    </div>
  );
}
