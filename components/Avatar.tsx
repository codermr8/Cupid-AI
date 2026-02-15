'use client';

import React, { useEffect, useRef } from 'react';
import { useGLTF, useAnimations } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface AvatarProps {
  isTalking: boolean;
  emotion: string;
}

const ANIMASYON_SURELERI: Record<string, { start: number; end: number }> = {
  idle: { start: 3.20, end: 8.20 },
  listen: { start: 12.26, end: 23.73 },
  surprise: { start: 24.60, end: 28.46 },
  smile: { start: 32.66, end: 36.26 },
  think_smile: { start: 51.23, end: 58.53 },
  wink: { start: 65.00, end: 67.40 },
  flirt: { start: 69.06, end: 72.06 },
  laugh: { start: 104.73, end: 114.63 },
  talk_body: { start: 131.53, end: 140.06 },
  big_surprise: { start: 140.00, end: 143.33 },
  smile_teeth: { start: 143.26, end: 148.00 },
  oooo: { start: 168.16, end: 173.46 },
};

export default function Avatar({ isTalking, emotion }: AvatarProps) {
  const { scene, animations } = useGLTF('/Cupidai6.glb') as any; 
  const { actions, names } = useAnimations(animations, scene);
  const meshesRef = useRef<THREE.Mesh[]>([]);

  useEffect(() => {
    if (names.length > 0) {
      const mainAnimName = names[0]; 
      const action = actions[mainAnimName];
      if (action) action.play(); 
    }
  }, [actions, names]);

  useFrame(() => {
    if (names.length > 0) {
      const mainAnimName = names[0];
      const action = actions[mainAnimName];
      if (action) {
        const { start, end } = ANIMASYON_SURELERI[emotion] || ANIMASYON_SURELERI['idle'];
        
        if (action.time >= end || action.time < start) {
          action.time = start;
        }
      }
    }
  });

  useEffect(() => {
    const meshes: THREE.Mesh[] = [];
    scene.traverse((child: any) => {
      if (child.isMesh && child.morphTargetDictionary) meshes.push(child);
    });
    meshesRef.current = meshes;
  }, [scene]);

  useFrame((state) => {
    if (meshesRef.current.length === 0) return;
    const time = state.clock.elapsedTime;

    meshesRef.current.forEach((mesh) => {
      const dict = mesh.morphTargetDictionary;
      const influences = mesh.morphTargetInfluences;
      if (!dict || !influences) return;

      const jawIndex = dict['jawOpen'] !== undefined ? dict['jawOpen'] : dict['mouthOpen'];
      const smileIndex = dict['mouthSmile'];

      if (isTalking) {
        const mouthOpenAmount = (Math.sin(time * 20) + 1) / 2 * 0.6; 
        if (jawIndex !== undefined) influences[jawIndex] = mouthOpenAmount; 
        if (smileIndex !== undefined) influences[smileIndex] = 0.4;
      } else {
        if (jawIndex !== undefined) influences[jawIndex] = 0;
        if (smileIndex !== undefined) influences[smileIndex] = 0;
      }
    });
  });

  return (
    <primitive 
      object={scene} 
      position={[0, -2.6, 0]} 
      scale={1.8} 
    />
  );
}