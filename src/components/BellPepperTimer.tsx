import React, { useRef, Suspense } from 'react';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { Text } from '@react-three/drei';
import { Group } from 'three';

interface BellPepperHalfProps {
  position: [number, number, number];
  rotation: [number, number, number];
  progress: number;
  isTop: boolean;
  timeLeft: number;
  modelPath?: string;
}

function BellPepperHalf({ 
  position, 
  rotation, 
  progress, 
  isTop, 
  timeLeft, 
  modelPath 
}: BellPepperHalfProps) {
  const groupRef = useRef<Group>(null);
  
  // Try to load the GLTF model if path is provided
  let gltf;
  try {
    if (modelPath) {
      gltf = useLoader(GLTFLoader, modelPath);
    }
  } catch (error) {
    console.log('Model not found, using fallback geometry');
  }

  useFrame((state) => {
    if (groupRef.current) {
      const rotationSpeed = progress * 0.02;
      if (isTop) {
        groupRef.current.rotation.y = rotationSpeed;
      } else {
        groupRef.current.rotation.y = -rotationSpeed;
      }
    }
  });

  const pepperColor = isTop ? '#4a7c59' : '#2d4a37';
  const innerColor = '#f0f0f0';

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <group ref={groupRef} position={position} rotation={rotation}>
      {gltf ? (
        // Use imported model
        <primitive 
          object={gltf.scene.clone()} 
          scale={[1, 1, 1]} 
        />
      ) : (
        // Fallback to simple geometry
        <>
          <mesh>
            <sphereGeometry args={[2, 32, 16, 0, Math.PI * 2, 0, isTop ? Math.PI / 2 : Math.PI]} />
            <meshStandardMaterial color={pepperColor} />
          </mesh>
          
          <mesh
            position={[0, isTop ? -0.02 : 0.02, 0]}
            rotation={isTop ? [Math.PI, 0, 0] : [0, 0, 0]}
          >
            <circleGeometry args={[2, 32]} />
            <meshStandardMaterial color={innerColor} />
          </mesh>
        </>
      )}

      {isTop && (
        <>
          <mesh position={[0, -0.01, 0]} rotation={[Math.PI, 0, 0]}>
            <ringGeometry args={[0, 2 * progress, 32]} />
            <meshStandardMaterial color="#1a4123" transparent opacity={0.7} />
          </mesh>
          <Text
            position={[0, -0.05, 0]}
            rotation={[Math.PI, 0, 0]}
            fontSize={0.3}
            color="#1a4123"
            anchorX="center"
            anchorY="middle"
          >
            {Math.round(progress * 100)}%
          </Text>
        </>
      )}

      {!isTop && (
        <Text
          position={[0, 0.05, 0]}
          fontSize={0.4}
          color="#1a4123"
          anchorX="center"
          anchorY="middle"
        >
          {formatTime(timeLeft)}
        </Text>
      )}
    </group>
  );
}

interface BellPepperTimerProps {
  timeLeft: number;
  totalTime: number;
}

function LoadingFallback() {
  return (
    <mesh>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#666" />
    </mesh>
  );
}

export function BellPepperTimer({ timeLeft, totalTime }: BellPepperTimerProps) {
  const progress = 1 - timeLeft / totalTime;

  return (
    <div style={{ height: '600px', width: '600px' }}>
      <Canvas camera={{ position: [0, 0, 8] }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[10, 10, 10]} intensity={1} />
        
        <Suspense fallback={<LoadingFallback />}>
          <BellPepperHalf
            position={[0, 1, 0]}
            rotation={[0, 0, 0]}
            progress={progress}
            isTop={true}
            timeLeft={timeLeft}
            modelPath="/models/bell-pepper.gltf"
          />
          <BellPepperHalf
            position={[0, 1, 0]}
            rotation={[Math.PI, 0, 0]}
            progress={progress}
            isTop={false}
            timeLeft={timeLeft}
            modelPath="/models/bell-pepper.gltf"
          />
        </Suspense>
      </Canvas>
    </div>
  );
}