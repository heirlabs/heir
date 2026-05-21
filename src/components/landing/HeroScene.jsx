import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Points, PointMaterial, Float } from '@react-three/drei';
import * as THREE from 'three';
import { useTheme } from '../../providers/ThemeProvider';

function CustomSparkles({ theme, count = 100, ...props }) {
  const ref = useRef();
  
  const sparklePositions = useMemo(() => {
    const positions = [];
    for (let i = 0; i < count; i++) {
      positions.push(
        (Math.random() - 0.5) * 30,
        (Math.random() - 0.5) * 20,
        (Math.random() - 0.5) * 30
      );
    }
    return new Float32Array(positions);
  }, [count]);
  
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = state.clock.elapsedTime * 0.05;
    }
  });
  
  const sparkleColor = theme === 'dark' ? '#ffffff' : '#000000';
  
  return (
    <Points ref={ref} positions={sparklePositions} stride={3} {...props}>
      <PointMaterial
        transparent
        color={sparkleColor}
        size={3}
        sizeAttenuation={true}
        depthWrite={false}
        opacity={theme === 'dark' ? 0.6 : 0.8}
      />
    </Points>
  );
}

function DNAStrand({ theme, ...props }) {
  const ref = useRef();
  
  // Generate DNA Helix Points
  const points = useMemo(() => {
    const temp = [];
    const count = 200; // Pairs
    const radius = 2;
    const height = 10;
    
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const angle = t * Math.PI * 8; // 4 turns
      const y = (t - 0.5) * height;
      
      // Strand 1
      const x1 = Math.cos(angle) * radius;
      const z1 = Math.sin(angle) * radius;
      temp.push(x1, y, z1);
      
      // Strand 2
      const x2 = Math.cos(angle + Math.PI) * radius;
      const z2 = Math.sin(angle + Math.PI) * radius;
      temp.push(x2, y, z2);
      
      // Connecting Rungs (random density)
      if (i % 3 === 0) {
        const steps = 10;
        for (let j = 1; j < steps; j++) {
          const lerp = j / steps;
          temp.push(
            x1 + (x2 - x1) * lerp,
            y,
            z1 + (z2 - z1) * lerp
          );
        }
      }
    }
    return new Float32Array(temp);
  }, []);

  useFrame((state, delta) => {
    ref.current.rotation.y += delta * 0.2;
    ref.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
  });

  // Theme-aware DNA strand color - A38871 for both light and dark modes
  const strandColor = '#A38871';

  return (
    <group {...props}>
      <Points ref={ref} positions={points} stride={3} frustumCulled={false}>
        <PointMaterial
          transparent
          color={strandColor}
          size={0.08}
          sizeAttenuation={true}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </Points>
    </group>
  );
}

export default function HeroScene() {
  const { theme } = useTheme();
  
  // Theme-aware colors
  const backgroundColor = theme === 'dark' ? '#050505' : '#f2f2f7';
  const fogColor = theme === 'dark' ? '#050505' : '#f2f2f7';
  const pointLight1Color = theme === 'dark' ? '#4a90e2' : '#2980b9';
  const pointLight2Color = theme === 'dark' ? '#cfb53b' : '#9a7c15';
  
  return (
    <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 0 }}>
      <Canvas camera={{ position: [0, 0, 10], fov: 45 }}>
        <color attach="background" args={[backgroundColor]} />
        
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1} color={pointLight1Color} />
        <pointLight position={[-10, -10, -10]} intensity={0.5} color={pointLight2Color} />

        <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
          <DNAStrand theme={theme} position={[3, 0, 0]} rotation={[0, 0, Math.PI / 6]} />
        </Float>

        
        {/* Background fog for depth */}
        <fog attach="fog" args={[fogColor, 5, 25]} />
      </Canvas>
    </div>
  );
}

