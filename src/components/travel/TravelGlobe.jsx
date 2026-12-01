import React, { useRef, useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';

export default function TravelGlobe({ trips = [], showThumbnails = true }) {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const rendererRef = useRef(null);
  const globeRef = useRef(null);
  const frameRef = useRef(null);
  const [selectedTrip, setSelectedTrip] = useState(null);

  const visitedLocations = useMemo(() => 
    trips.filter(t => t.latitude && t.longitude).map(t => ({
      lat: t.latitude,
      lng: t.longitude,
      name: t.destination,
      photos: t.photo_urls || [],
      ...t
    })), [trips]
  );

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Scene setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.z = 2.5;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Globe geometry - realistic Earth
    const globeGeometry = new THREE.SphereGeometry(1, 128, 128);
    
    // Create realistic landmass pattern using procedural approach
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    
    // Ocean (dark grey)
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Continents (lighter grey) - simplified landmasses
    ctx.fillStyle = '#2d2d2d';
    
    // Africa
    ctx.beginPath();
    ctx.ellipse(1100, 550, 200, 280, 0.2, 0, Math.PI * 2);
    ctx.fill();
    
    // Europe
    ctx.beginPath();
    ctx.ellipse(1100, 400, 140, 100, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Asia
    ctx.beginPath();
    ctx.ellipse(1450, 450, 350, 250, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // North America
    ctx.beginPath();
    ctx.ellipse(400, 400, 200, 250, -0.3, 0, Math.PI * 2);
    ctx.fill();
    
    // South America
    ctx.beginPath();
    ctx.ellipse(550, 700, 120, 220, 0.2, 0, Math.PI * 2);
    ctx.fill();
    
    // Australia
    ctx.beginPath();
    ctx.ellipse(1650, 750, 140, 100, 0, 0, Math.PI * 2);
    ctx.fill();
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    
    const globeMaterial = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: false
    });
    
    const globe = new THREE.Mesh(globeGeometry, globeMaterial);
    scene.add(globe);
    globeRef.current = globe;

    // Wireframe overlay for detail
    const wireframeGeometry = new THREE.SphereGeometry(1.003, 64, 64);
    const wireframeMaterial = new THREE.MeshBasicMaterial({
      color: 0x444444,
      wireframe: true,
      transparent: true,
      opacity: 0.15,
    });
    const wireframe = new THREE.Mesh(wireframeGeometry, wireframeMaterial);
    globe.add(wireframe);

    // Add visited location markers
    const addMarker = (location) => {
      const phi = (90 - location.lat) * (Math.PI / 180);
      const theta = (location.lng + 180) * (Math.PI / 180);

      const x = -(Math.sin(phi) * Math.cos(theta));
      const y = Math.cos(phi);
      const z = Math.sin(phi) * Math.sin(theta);

      const markerGeometry = new THREE.SphereGeometry(0.025, 16, 16);
      const markerMaterial = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      const marker = new THREE.Mesh(markerGeometry, markerMaterial);
      marker.position.set(x, y, z);
      marker.userData = { location };
      globe.add(marker);

      // Add glow effect
      const glowGeometry = new THREE.SphereGeometry(0.04, 16, 16);
      const glowMaterial = new THREE.MeshBasicMaterial({ 
        color: 0xf97316, 
        transparent: true, 
        opacity: 0.4 
      });
      const glow = new THREE.Mesh(glowGeometry, glowMaterial);
      glow.position.set(x, y, z);
      globe.add(glow);
    };

    visitedLocations.forEach(loc => addMarker(loc));

    // Animation
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      globe.rotation.y += 0.002;
      renderer.render(scene, camera);
    };
    animate();

    // Handle resize
    const handleResize = () => {
      const newWidth = container.clientWidth;
      const newHeight = container.clientHeight;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      if (rendererRef.current && container.contains(rendererRef.current.domElement)) {
        container.removeChild(rendererRef.current.domElement);
      }
      renderer.dispose();
    };
  }, [visitedLocations]);

  return (
    <div 
      ref={containerRef} 
      className="w-full h-[400px] rounded-2xl overflow-hidden bg-[#0a0a0a]"
    />
  );
}