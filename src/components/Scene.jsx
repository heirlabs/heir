import React, { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Float, useScroll, MeshTransmissionMaterial } from '@react-three/drei';
import * as THREE from 'three';

const Shard = ({ position, color }) => {
    return (
        <Float speed={2} rotationIntensity={1} floatIntensity={1}>
            <mesh position={position}>
                <octahedronGeometry args={[0.3, 0]} />
                <meshStandardMaterial
                    color={color}
                    emissive={color}
                    emissiveIntensity={0.5}
                    roughness={0.2}
                    metalness={0.8}
                />
            </mesh>
        </Float>
    );
};

const Block = ({ color }) => {
    const mesh = useRef();

    useFrame((state) => {
        if (mesh.current) {
            mesh.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.2) * 0.1;
            mesh.current.rotation.y += 0.005;
        }
    });

    return (
        <Float speed={2} rotationIntensity={0.2} floatIntensity={0.5}>
            <mesh ref={mesh}>
                <boxGeometry args={[1.5, 1.5, 1.5]} />
                <MeshTransmissionMaterial
                    backside
                    samples={4}
                    thickness={0.5}
                    chromaticAberration={0.1}
                    anisotropy={0.1}
                    distortion={0.1}
                    distortionScale={0.1}
                    temporalDistortion={0.1}
                    color={color}
                    roughness={0.1}
                    metalness={0.1}
                />
            </mesh>
        </Float>
    );
};

const BlockchainStrand = () => {
    const blocks = Array.from({ length: 10 });
    return (
        <group position={[0, -3, 0]} rotation={[0, 0, Math.PI / 4]}>
            {blocks.map((_, i) => (
                <mesh key={i} position={[i * 1.2 - 5, 0, 0]}>
                    <boxGeometry args={[0.8, 0.8, 0.8]} />
                    <meshStandardMaterial wireframe color="#444" />
                </mesh>
            ))}
        </group>
    );
};

const Scene = ({ mode }) => {
    const groupRef = useRef();
    const scroll = useScroll();
    const { camera } = useThree();

    // Configuration for each mode with Premium Colors
    const config = useMemo(() => {
        switch (mode) {
            case 'islamic': return { color: '#10B981', count: 8, layout: 'circle' }; // Emerald
            case 'jewish': return { color: '#3B82F6', count: 6, layout: 'star' };   // Blue
            case 'civil': return { color: '#EF4444', count: 4, layout: 'grid' };    // Red
            case 'common': return { color: '#8B5CF6', count: 12, layout: 'random' }; // Purple
            case 'hindu': return { color: '#F59E0B', count: 5, layout: 'cluster' }; // Amber
            case 'chinese': return { color: '#EC4899', count: 6, layout: 'balance' }; // Pink
            case 'japanese': return { color: '#DC2626', count: 3, layout: 'vertical' }; // Red-600
            case 'african': return { color: '#D97706', count: 9, layout: 'circle' }; // Amber-600
            case 'indigenous': return { color: '#059669', count: 7, layout: 'web' }; // Emerald-600
            case 'christian': return { color: '#7C3AED', count: 12, layout: 'cross' }; // Violet-600
            default: return { color: '#d4af37', count: 5, layout: 'random' }; // Secular (Gold)
        }
    }, [mode]);

    const shards = useMemo(() => {
        return Array.from({ length: config.count }).map((_, i) => {
            let pos = [0, 0, 0];
            const radius = 2.5;

            if (config.layout === 'circle') {
                const angle = (i / config.count) * Math.PI * 2;
                pos = [Math.cos(angle) * radius, Math.sin(angle) * radius, 0];
            } else if (config.layout === 'grid') {
                pos = [(i % 2) * 2 - 1, Math.floor(i / 2) * 2 - 1, 0];
            } else if (config.layout === 'star') {
                const angle = (i / config.count) * Math.PI * 2;
                const r = i % 2 === 0 ? radius : radius * 0.5;
                pos = [Math.cos(angle) * r, Math.sin(angle) * r, 0];
            } else if (config.layout === 'cluster') {
                pos = [(Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2];
            } else if (config.layout === 'balance') {
                pos = [Math.cos(i) * 2, Math.sin(i) * 0.5, 0];
            } else if (config.layout === 'vertical') {
                pos = [0, (i - 1) * 1.5, 0];
            } else if (config.layout === 'web') {
                pos = [Math.cos(i * 137.5) * radius, Math.sin(i * 137.5) * radius, (i % 2) * 0.5];
            } else if (config.layout === 'cross') {
                if (i < 4) pos = [0, i - 1.5, 0]; // Vertical
                else pos = [(i - 6) * 0.8, 0.5, 0]; // Horizontal
            } else {
                pos = [(Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 2];
            }
            return pos;
        });
    }, [config]);

    useFrame((state, delta) => {
        // Continuous rotation
        if (groupRef.current) {
            groupRef.current.rotation.y += delta * 0.1;
        }

        // Scroll-based animations
        // r1: Scroll offset (0 to 1)
        const r1 = scroll.range(0, 1);

        // Camera movement
        // Start at [0, 0, 10], move closer and rotate
        const targetZ = 10 - (r1 * 5);
        const targetY = r1 * -2;

        camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, 0.1);
        camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, 0.1);

        // Rotate group faster based on scroll
        if (groupRef.current) {
            groupRef.current.rotation.x = r1 * 0.5;
        }
    });

    return (
        <>
            <ambientLight intensity={0.5} />
            <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} intensity={1} castShadow />
            <pointLight position={[-10, -10, -10]} intensity={0.5} color={config.color} />

            <group ref={groupRef}>
                {/* Central Vault with Glass Material */}
                <Block color={config.color} />

                {/* Floating Shards */}
                {shards.map((pos, i) => (
                    <Shard key={i} position={pos} color={config.color} />
                ))}

                {/* Blockchain Metaphor */}
                <BlockchainStrand />
            </group>
        </>
    );
};

export default Scene;
