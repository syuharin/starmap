import React from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { calculateMoonPosition, calculateSunPosition } from '../utils/astronomy';

// 満ち欠けが見えるよう、実際の見かけの大きさ（距離100で半径約0.45）の4倍で表示する
const MOON_RADIUS = 1.8;
const LIT_SIDE = new THREE.Vector3(0, 1, 0); // 半球ジオメトリの向き

// 月と重ならないよう、ラベルは月の下端に置く
export const getMoonLabelPosition = (selectedDate) => {
  const { position, debug } = calculateMoonPosition(selectedDate);
  const altitude = THREE.MathUtils.degToRad(debug.altitude);
  const azimuth = THREE.MathUtils.degToRad(debug.azimuth);
  const down = new THREE.Vector3(
    Math.sin(altitude) * Math.sin(azimuth),
    -Math.cos(altitude),
    -Math.sin(altitude) * Math.cos(azimuth)
  );
  return position.addScaledVector(down, MOON_RADIUS);
};

// 月を表示するコンポーネント。太陽の方を向いた半球だけを光らせて、満ち欠けを表す
export const Moon = ({ selectedDate, labelRef }) => {
  const sunDirection = calculateSunPosition(selectedDate).position.normalize();
  const rotation = new THREE.Quaternion().setFromUnitVectors(LIT_SIDE, sunDirection);

  return (
    <>
      <group position={calculateMoonPosition(selectedDate).position} quaternion={rotation}>
        <mesh>
          <sphereGeometry args={[MOON_RADIUS, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshBasicMaterial color="#fff4c2" />
        </mesh>
        <mesh>
          <sphereGeometry args={[MOON_RADIUS, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshBasicMaterial color="#2b2b30" />
        </mesh>
      </group>
      <Html position={getMoonLabelPosition(selectedDate)} zIndexRange={[100, 0]} style={{ pointerEvents: 'none' }}>
        <div ref={labelRef} style={{ color: '#fff4c2', fontSize: '12px', whiteSpace: 'nowrap' }}>
          月
        </div>
      </Html>
    </>
  );
};
