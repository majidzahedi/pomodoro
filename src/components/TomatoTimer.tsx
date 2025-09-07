import React, { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import { Mesh, Group } from "three";

interface BallHalfProps {
  position: [number, number, number];
  rotation: [number, number, number];
  progress: number;
  isTop: boolean;
  timeLeft: number;
  totalTime: number;
}

function BallHalf({
  position,
  rotation,
  progress,
  isTop,
  timeLeft,
  totalTime,
}: BallHalfProps) {
  const groupRef = useRef<Group>(null);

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

  const ballColor = isTop ? "#666" : "#444";
  const innerColor = "#ddd";

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, "0")}:${remainingSeconds.toString().padStart(2, "0")}`;
  };

  return (
    <group ref={groupRef} position={position} rotation={rotation}>
      <mesh>
        <sphereGeometry
          args={[2, 32, 16, 0, Math.PI * 2, 0, isTop ? Math.PI / 2 : -Math.PI]}
        />
        <meshStandardMaterial color={ballColor} />
      </mesh>

      <mesh
        position={[0, isTop ? -0.02 : 0.02, 0]}
        rotation={isTop ? [Math.PI, 0, 0] : [0, 0, 0]}
      >
        <circleGeometry args={[2, 32]} />
        <meshStandardMaterial color={innerColor} />
      </mesh>

      {isTop && (
        <>
          <mesh position={[0, -0.01, 0]} rotation={[Math.PI, 0, 0]}>
            <ringGeometry args={[0, 2 * progress, 32]} />
            <meshStandardMaterial color="#333" transparent opacity={0.7} />
          </mesh>
          <Text
            position={[0, -0.05, 0]}
            rotation={[Math.PI, 0, 0]}
            fontSize={0.3}
            color="#333"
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
          color="#333"
          anchorX="center"
          anchorY="middle"
        >
          {formatTime(timeLeft)}
        </Text>
      )}
    </group>
  );
}

interface TomatoTimerProps {
  timeLeft: number;
  totalTime: number;
}

export function TomatoTimer({ timeLeft, totalTime }: TomatoTimerProps) {
  const progress = 1 - timeLeft / totalTime;

  return (
    <div style={{ 
      height: "300px", 
      width: "100%", 
      maxWidth: "400px",
      aspectRatio: "1",
    }}>
      <Canvas camera={{ position: [0, 0, 8] }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[10, 10, 10]} intensity={1} />

        <BallHalf
          position={[0, 1, 0]}
          rotation={[0, 0, 0]}
          progress={progress}
          isTop={true}
          timeLeft={timeLeft}
          totalTime={totalTime}
        />
        <BallHalf
          position={[0, 1, 0]}
          rotation={[Math.PI, 0, 0]}
          progress={progress}
          isTop={false}
          timeLeft={timeLeft}
          totalTime={totalTime}
        />
      </Canvas>
    </div>
  );
}

