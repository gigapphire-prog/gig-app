import React, { useRef, useState, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Sphere, Html } from '@react-three/drei';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';

// Convert lat/lng to 3D sphere coordinates
const latLngToVector3 = (lat, lng, radius = 2) => {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  
  return new THREE.Vector3(x, y, z);
};

// Individual marker component
function Marker({ position, trip, onClick, isHovered, onHover }) {
  const meshRef = useRef();
  const [scale, setScale] = useState(1);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.5;
      const targetScale = isHovered ? 1.4 : 1;
      meshRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
    }
  });

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        onClick={onClick}
        onPointerOver={() => onHover(true)}
        onPointerOut={() => onHover(false)}
      >
        <sphereGeometry args={[0.04, 16, 16]} />
        <meshStandardMaterial
          color="#f97316"
          emissive="#f97316"
          emissiveIntensity={isHovered ? 0.8 : 0.4}
          metalness={0.8}
          roughness={0.2}
        />
      </mesh>
      
      {/* Pulse ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
        <ringGeometry args={[0.05, 0.07, 32]} />
        <meshBasicMaterial
          color="#f97316"
          transparent
          opacity={isHovered ? 0.6 : 0.3}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Hover tooltip */}
      {isHovered && (
        <Html distanceFactor={3} position={[0, 0.15, 0]} style={{ pointerEvents: 'none' }}>
          <div className="bg-[#111] border border-orange-500/30 rounded-xl p-3 shadow-2xl min-w-[200px]">
            <div className="flex items-start gap-3">
              {trip.photo_urls && trip.photo_urls.length > 0 ? (
                <img
                  src={trip.photo_urls[0]}
                  alt={trip.destination}
                  className="w-16 h-16 object-cover rounded-lg"
                />
              ) : (
                <div className="w-16 h-16 bg-orange-500/20 rounded-lg flex items-center justify-center">
                  <span className="text-2xl">📍</span>
                </div>
              )}
              <div>
                <h4 className="text-white font-semibold text-sm mb-1">{trip.destination}</h4>
                <p className="text-gray-400 text-xs">{trip.country}</p>
                <p className="text-orange-400 text-xs mt-1">{trip.days_spent} days</p>
              </div>
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

// Globe component
function Globe({ trips, onMarkerClick }) {
  const globeRef = useRef();
  const [hoveredTrip, setHoveredTrip] = useState(null);

  // Auto-rotation
  useFrame((state, delta) => {
    if (globeRef.current) {
      globeRef.current.rotation.y += delta * 0.05;
    }
  });

  // Convert trips to 3D markers
  const markers = useMemo(() => {
    return trips
      .filter(trip => trip.latitude && trip.longitude)
      .map(trip => ({
        trip,
        position: latLngToVector3(trip.latitude, trip.longitude)
      }));
  }, [trips]);

  return (
    <>
      {/* Main Globe */}
      <group ref={globeRef}>
        <Sphere args={[2, 64, 64]}>
          <meshStandardMaterial
            color="#1a2a3a"
            metalness={0.1}
            roughness={0.8}
            emissive="#0a1929"
            emissiveIntensity={0.2}
          />
        </Sphere>

        {/* Atmosphere glow */}
        <Sphere args={[2.05, 64, 64]}>
          <meshBasicMaterial
            color="#1a4d7a"
            transparent
            opacity={0.15}
            side={THREE.BackSide}
          />
        </Sphere>

        {/* Country borders overlay */}
        <Sphere args={[2.01, 64, 64]}>
          <meshBasicMaterial
            color="#2a3f5f"
            transparent
            opacity={0.1}
            wireframe
          />
        </Sphere>
      </group>

      {/* Markers */}
      {markers.map(({ trip, position }, index) => (
        <Marker
          key={`${trip.id}-${trip.updated_date || trip.created_date}`}
          position={position}
          trip={trip}
          onClick={() => onMarkerClick(trip)}
          isHovered={hoveredTrip?.id === trip.id}
          onHover={(isHovered) => setHoveredTrip(isHovered ? trip : null)}
        />
      ))}

      {/* Lighting */}
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 3, 5]} intensity={1} />
      <pointLight position={[-5, -3, -5]} intensity={0.3} color="#f97316" />
    </>
  );
}

export default function TravelGlobe3D({ trips = [], onMarkerClick, onMapClick }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
      className="w-full h-[600px] rounded-2xl overflow-hidden border border-white/10 relative bg-[#0a0a0a]"
    >
      <Canvas
        camera={{ position: [0, 0, 5], fov: 45 }}
        gl={{ antialias: true, alpha: true }}
        onClick={(e) => {
          // Detect clicks on empty space (not on markers)
          if (e.intersections.length === 0 && onMapClick) {
            // Convert click to approximate lat/lng
            const x = (e.clientX / window.innerWidth) * 2 - 1;
            const y = -(e.clientY / window.innerHeight) * 2 + 1;
            
            // Approximate conversion (simplified)
            const lat = y * 90;
            const lng = x * 180;
            
            onMapClick({ lat, lng });
          }
        }}
      >
        <color attach="background" args={['#0a0a0a']} />
        <Globe trips={trips} onMarkerClick={onMarkerClick} />
        <OrbitControls
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          minDistance={3}
          maxDistance={10}
          autoRotate={false}
          autoRotateSpeed={0.5}
        />
      </Canvas>

      {/* Instructions overlay */}
      <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-sm border border-white/10 rounded-xl px-4 py-2">
        <p className="text-xs text-gray-400">
          <span className="text-orange-400">🖱️</span> Drag to rotate • Scroll to zoom • Click marker for details
        </p>
      </div>

      {/* Trip count badge */}
      <div className="absolute top-4 right-4 bg-orange-500/20 backdrop-blur-sm border border-orange-500/30 rounded-xl px-4 py-2">
        <p className="text-sm font-semibold text-orange-400">
          {trips.filter(t => t.latitude && t.longitude).length} Destinations
        </p>
      </div>
    </motion.div>
  );
}