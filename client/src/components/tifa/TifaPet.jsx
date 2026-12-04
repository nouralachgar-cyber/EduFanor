import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../context/ThemeContext';
import { useTifaState } from './useTifaState';
import { XCircle } from '../icons';

const isWebGLAvailable = () => {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch (e) {
    return false;
  }
};

const TifaPet = ({ reduceMotion, isAr }) => {
  const { t } = useTranslation();
  const { isDark } = useTheme();
  const { state, setState, level, accessories } = useTifaState({ reduceMotion });
  const wrapperRef = useRef(null);
  const canvasContainerRef = useRef(null);
  const [showPanel, setShowPanel] = useState(false);
  const [reduceMotionState, setReduceMotionState] = useState(reduceMotion);
  const animateRef = useRef(null);

  const [webGLAvailable, setWebGLAvailable] = useState(() => isWebGLAvailable());

  useEffect(() => {
    let renderer;

    const container = canvasContainerRef.current;
    if (!container) return;

    if (reduceMotionState) {
      if (renderer?.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      if (animateRef.current) {
        cancelAnimationFrame(animateRef.current);
        animateRef.current = null;
      }
      return;
    }

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
      });
      renderer.setClearColor(0x000000, 0);
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      container.appendChild(renderer.domElement);
    } catch (error) {
      console.error('TifaPet: WebGLRenderer creation failed:', error);
      if (renderer?.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      animateRef.current = null;
      return;
    }

    const scene = new THREE.Scene();

    const aspect = container.clientWidth / container.clientHeight;
    const camera = new THREE.PerspectiveCamera(50, aspect, 0.1, 100);
    camera.position.set(0, 1.5, 3);
    camera.lookAt(0, 0, 0);

    const ambientLight = new THREE.AmbientLight(isDark ? '#BFA2DB' : '#FDF8FD', 0.5);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(isDark ? '#F0D9FF' : '#FDF8FD', 0.8);
    dirLight.position.set(3, 5, 4);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const bodyColor = isDark ? '#635985' : '#A89BC4';
    const bellyColor = isDark ? '#7D6FA0' : '#C9BBE0';
    const gillColor = isDark ? '#443C68' : '#6F5DA0';
    const eyeColor = isDark ? '#18122B' : '#2C2541';
    const highlightColor = isDark ? '#F3F1F5' : '#FDF8FD';

    // Body
    const bodyGeometry = new THREE.SphereGeometry(1.1, 32, 32);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: bodyColor,
      roughness: 0.5,
      metalness: 0.05,
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 0.1;
    body.castShadow = true;
    body.receiveShadow = true;
    scene.add(body);

    // Belly
    const bellyGeometry = new THREE.SphereGeometry(1.05, 32, 32);
    const bellyMaterial = new THREE.MeshStandardMaterial({
      color: bellyColor,
      roughness: 0.7,
      metalness: 0.02,
    });
    const belly = new THREE.Mesh(bellyGeometry, bellyMaterial);
    belly.position.y = -0.15;
    belly.castShadow = true;
    scene.add(belly);

    // Head
    const headGeometry = new THREE.SphereGeometry(0.7, 32, 32);
    const headMaterial = new THREE.MeshStandardMaterial({
      color: bodyColor,
      roughness: 0.5,
      metalness: 0.05,
    });
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.position.y = 0.4;
    head.castShadow = true;
    scene.add(head);

    // Eyes
    const leftEyeGeometry = new THREE.SphereGeometry(0.12, 16, 16);
    const leftEyeMaterial = new THREE.MeshStandardMaterial({
      color: eyeColor,
      emissive: new THREE.Color(eyeColor),
      emissiveIntensity: 0.3,
    });
    const leftEye = new THREE.Mesh(leftEyeGeometry, leftEyeMaterial);
    leftEye.position.set(-0.15, 0.25, 0.3);
    scene.add(leftEye);

    const rightEyeGeometry = new THREE.SphereGeometry(0.12, 16, 16);
    const rightEyeMaterial = new THREE.MeshStandardMaterial({
      color: eyeColor,
      emissive: new THREE.Color(eyeColor),
      emissiveIntensity: 0.3,
    });
    const rightEye = new THREE.Mesh(rightEyeGeometry, rightEyeMaterial);
    rightEye.position.set(0.15, 0.25, 0.3);
    scene.add(rightEye);

    // Eye highlights
    const highlightGeometry = new THREE.SphereGeometry(0.06, 8, 8);
    const highlightMaterial = new THREE.MeshStandardMaterial({
      color: highlightColor,
      transparent: true,
      opacity: 0.8,
    });
    const leftHighlight = new THREE.Mesh(highlightGeometry, highlightMaterial);
    leftHighlight.position.set(-0.15, 0.28, 0.38);
    scene.add(leftHighlight);
    const rightHighlight = new THREE.Mesh(highlightGeometry, highlightMaterial);
    rightHighlight.position.set(0.15, 0.28, 0.38);
    scene.add(rightHighlight);

    // Gills (flower-like frills) — using THREE.Shape correctly
    const gillCount = 4;
    for (let i = 0; i < gillCount; i++) {
      const angle = (i / gillCount) * Math.PI * 2;
      const gillRadius = 0.25 + i * 0.05;

      const gillShape = new THREE.Shape();
      gillShape.moveTo(0, 0);
      for (let j = 0; j <= 8; j++) {
        const subAngle = (j / 8) * Math.PI;
        const x = Math.sin(subAngle) * Math.cos(angle) * gillRadius;
        const y = -0.3 + Math.cos(subAngle) * 0.1;
        const z = Math.cos(subAngle) * Math.sin(angle) * gillRadius;
        gillShape.lineTo(x, y);
      }
      const gillExtrude = new THREE.ShapeGeometry(gillShape, {
        depth: 0.08,
        bevelEnabled: false,
      });
      const gillMaterial = new THREE.MeshStandardMaterial({
        color: gillColor,
        roughness: 0.3,
        metalness: 0.0,
      });
      const gill = new THREE.Mesh(gillExtrude, gillMaterial);
      gill.name = `gill-left-${i + 1}`;
      gill.position.x = Math.cos(angle) * 0.6;
      gill.position.y = -0.25;
      gill.position.z = Math.sin(angle) * 0.6;
      gill.castShadow = true;
      scene.add(gill);
    }

    // Mouth
    const mouthGeometry = new THREE.PlaneGeometry(0.2, 0.1, 8, 8);
    const mouthMaterial = new THREE.MeshStandardMaterial({
      color: isDark ? '#2C2541' : '#563054',
    });
    const mouth = new THREE.Mesh(mouthGeometry, mouthMaterial);
    mouth.position.set(0, 0.05, 0.35);
    mouth.rotation.x = -0.3;
    mouth.castShadow = true;
    scene.add(mouth);

    // Arms
    for (let side = -1; side <= 1; side += 2) {
      const armGeometry = new THREE.CylinderGeometry(0.04, 0.06, 0.3, 8);
      const armMaterial = new THREE.MeshStandardMaterial({
        color: bodyColor,
        roughness: 0.5,
      });
      const arm = new THREE.Mesh(armGeometry, armMaterial);
      arm.position.set(side * 0.4, 0.05, 0.1);
      arm.rotation.z = side * 0.3;
      arm.castShadow = true;
      scene.add(arm);
    }

    // Feet
    for (let side = -1; side <= 1; side += 2) {
      const footGeometry = new THREE.BoxGeometry(0.15, 0.05, 0.2);
      const footMaterial = new THREE.MeshStandardMaterial({
        color: bodyColor,
        roughness: 0.5,
      });
      const foot = new THREE.Mesh(footGeometry, footMaterial);
      foot.position.set(side * 0.2, -0.55, 0.15);
      foot.rotation.z = side * 0.2;
      foot.castShadow = true;
      scene.add(foot);
    }

    // Animation loop
    let then = performance.now();

    const animate = () => {
      const now = performance.now();
      const delta = (now - then) / 1000;
      then = now;

      if (bodyRef.current) {
        bodyRef.current.position.y = 0.1 + Math.sin(now * 0.5) * 0.03;
      }
      if (headRef.current) {
        headRef.current.position.y = 0.4 + Math.sin(now * 0.3) * 0.02;
      }

      gillRefs.current.forEach(gill => {
        if (gill && gill.name && gill.name.startsWith('gill')) {
          gill.rotation.y = Math.sin(now * 0.2) * 0.1;
        }
      });

      const blinkInterval = 3000;
      const isBlinking = (now % blinkInterval) > blinkInterval - 200;
      if (isBlinking) {
        if (leftEyeRef.current) leftEyeRef.current.scale.set(0.6, 0.6, 0.6);
        if (rightEyeRef.current) rightEyeRef.current.scale.set(0.6, 0.6, 0.6);
      } else {
        if (leftEyeRef.current) leftEyeRef.current.scale.set(1, 1, 1);
        if (rightEyeRef.current) rightEyeRef.current.scale.set(1, 1, 1);
      }

      renderer?.render(scene, camera);
      animateRef.current = requestAnimationFrame(animate);
    };

    animateRef.current = requestAnimationFrame(animate);

    const handleClick = () => {
      setShowPanel(!showPanel);
      if (state === 'resting') {
        setState('happy');
      }
    };

    const handleResize = () => {
      if (!container) return;
      const aspect = container.clientWidth / container.clientHeight;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer?.setSize(container.clientWidth, container.clientHeight);
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    container.addEventListener('click', handleClick);

    const cleanup = () => {
      if (animateRef.current) cancelAnimationFrame(animateRef.current);
      animateRef.current = null;
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('click', handleClick);
      if (renderer?.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      if (bodyRef.current) {
        bodyRef.current.geometry.dispose();
        bodyRef.current.material.dispose();
      }
      if (headRef.current) {
        headRef.current.geometry.dispose();
        headRef.current.material.dispose();
      }
      gillRefs.current.forEach(gill => {
        if (gill) {
          gill.geometry.dispose();
          gill.material.dispose();
        }
      });
      gillRefs.current = [];
      if (renderer) renderer.dispose();
      if (scene) {
        scene.traverse((child) => {
          if (child.isMesh) {
            child.geometry.dispose();
            child.material.dispose();
          }
        });
      }
      bodyRef.current = null;
      headRef.current = null;
      leftEyeRef.current = null;
      rightEyeRef.current = null;
      gillRefs.current = [];
    };

    return cleanup;
  }, []);

  const bodyRef = useRef(null);
  const headRef = useRef(null);
  const leftEyeRef = useRef(null);
  const rightEyeRef = useRef(null);
  const gillRefs = useRef([]);

  return (
    <div
      ref={wrapperRef}
      className="absolute top-6 left-1/2 -translate-x-1/2 mb-6 flex h-[220px] w-full items-center justify-center rounded-full border border-line bg-surface/80 p-2 backdrop-blur-sm"
      onClick={() => setShowPanel(!showPanel)}
    >
      <div className="text-[10px] font-bold uppercase tracking-[0.15em] text-ink-soft mb-2">
        {isAr ? 'تيفا' : 'TIFA'}
      </div>
      <div ref={canvasContainerRef} className="min-h-[220px] min-w-[220px]" style={{ position: 'relative' }}>
      </div>
    </div>
  );
};

export default TifaPet;