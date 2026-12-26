import React, { useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { Line, Html, OrbitControls } from '@react-three/drei';
import { CompassRose } from './CompassRose';
import { AltitudeLines } from './AltitudeLines';
import { CameraController, FovZoom, VIEW_DISTANCE } from './CameraControls';
import { StarLabelVisibility } from './StarLabelVisibility';
import { calculateMoonPosition, calculatePosition } from '../utils/astronomy';

const INITIAL_FOV = 75;
// 二本指の操作はFovZoomがピンチズームとして扱うため、その間は回転させない
const TOUCHES = { ONE: THREE.TOUCH.ROTATE, TWO: null };

// 星を表示するコンポーネント
const Star = ({ position, magnitude, name, labelRef }) => {
  // 等級から星の大きさを計算（等級が小さいほど明るい＝大きく表示）
  const size = Math.max(0.05, 0.2 - magnitude * 0.03);
  
  return (
    <group position={position}>
      <mesh>
        <sphereGeometry args={[size, 32, 32]} />
        <meshBasicMaterial color="white" />
      </mesh>
      {name && (
        <Html zIndexRange={[100, 0]} style={{ pointerEvents: 'none' }}>
          <div ref={labelRef} style={{ color: 'white', fontSize: '12px', whiteSpace: 'nowrap' }}>
            {name}
          </div>
        </Html>
      )}
    </group>
  );
};

// 月を表示するコンポーネント（半径0.45は、距離100で実際の見かけの大きさ約0.5度に相当する）
const Moon = ({ position, labelRef }) => (
  <group position={position}>
    <mesh>
      <sphereGeometry args={[0.45, 32, 32]} />
      <meshBasicMaterial color="#fff4c2" />
    </mesh>
    <Html zIndexRange={[100, 0]} style={{ pointerEvents: 'none' }}>
      <div ref={labelRef} style={{ color: '#fff4c2', fontSize: '12px', whiteSpace: 'nowrap' }}>
        月
      </div>
    </Html>
  </group>
);

// 星座線を表示するコンポーネント
const ConstellationLine = ({ start, end }) => {
  const points = [start, end];
  
  return (
    <Line
      points={points}
      color="white"
      lineWidth={1}
      opacity={0.3}
      transparent
    />
  );
};

// 3Dモードの星座表示コンポーネント
export const Constellation3D = ({ constellationData, selectedDate, showCompass, showAltitude, focusedObject }) => {
  const labelElements = useRef(new Map()); // 星や月の名前 → ラベルのDOM要素
  const focusLabelRef = useRef(null);

  return (
    <Canvas
      camera={{
        position: [0, 0, VIEW_DISTANCE],
        up: [0, 1, 0],          // Y軸を上に設定
        near: 0.01,
        far: 200,
        fov: INITIAL_FOV
      }}
      onCreated={({ gl }) => {
        gl.setClearColor('#000000', 1);
      }}
    >
      <ambientLight intensity={0.1} />
      <group>
        {/* 星座の星を表示 */}
        {constellationData.constellations.map(constellation => 
          constellation.stars.map(star => {
            // 共通の座標計算関数を使用
            const result = calculatePosition(star.right_ascension, star.declination, selectedDate);
            
            return (
              <Star
                key={star.name}
                position={result.position}
                magnitude={star.magnitude}
                labelRef={(element) => { labelElements.current.set(star.name, element); }}
                name={`${star.name_jp || star.name}${star.bayer_designation ? ` (${star.bayer_designation})` : ''}`}
              />
            );
          })
        )}

        {/* 星座線を表示 */}
        {constellationData.constellations.map(constellation => 
          constellation.lines.map(line => {
            // 共通の座標計算関数を使用
            const startResult = calculatePosition(line.star1.right_ascension, line.star1.declination, selectedDate);
            const endResult = calculatePosition(line.star2.right_ascension, line.star2.declination, selectedDate);
            
            // NaNチェックを追加
            if (isNaN(startResult.position.x) || isNaN(startResult.position.y) || isNaN(startResult.position.z) || 
                isNaN(endResult.position.x) || isNaN(endResult.position.y) || isNaN(endResult.position.z)) {
              console.error("NaN detected in line calculation for:", line);
              return null; // NaNが含まれる場合は線を描画しない
            }

            return (
              <ConstellationLine
                key={`${line.star1.name}-${line.star2.name}`}
                start={startResult.position}
                end={endResult.position}
              />
            );
          })
        )}
      </group>
      <Moon
        position={calculateMoonPosition(selectedDate).position}
        labelRef={(element) => { labelElements.current.set('月', element); }}
      />
      <CameraController focusedObject={focusedObject} selectedDate={selectedDate} /> 
      <StarLabelVisibility
        constellations={constellationData.constellations}
        selectedDate={selectedDate}
        focusedObject={focusedObject}
        labelElements={labelElements}
        focusLabelRef={focusLabelRef}
      />
      <CompassRose 
        visible={showCompass} 
        focusedObject={focusedObject} 
        selectedDate={selectedDate} 
        focusLabelRef={focusLabelRef}
      />
      <AltitudeLines visible={showAltitude} />
      <FovZoom />
      {/* OrbitControlsを再度有効化 */}
      <OrbitControls 
        makeDefault            // useThree() の controls から参照できるようにする
        enableZoom={false}     // 距離によるズームは無効化（FovZoomで視野角を変更）
        enablePan={false}      // パンを無効化
        enableRotate={true}    // 回転を有効化
        touches={TOUCHES}
        rotateSpeed={0.4}      // 回転速度
        minDistance={VIEW_DISTANCE}  // カメラを原点付近に固定
        maxDistance={VIEW_DISTANCE}
        minPolarAngle={Math.PI * 0.05}  // 見下ろす側の限界（約-81度）
        maxPolarAngle={Math.PI * 0.999} // 見上げる側の限界（ほぼ天頂）
        target={[0, 0, 0]}     // 回転の中心を方位円の中心に設定
        enableDamping={false}  // 減衰を無効化（カメラの回転を即座に反映させるため）
        dampingFactor={0.05}   // 減衰係数
        reverseOrbit={true}    // 回転方向を反転
      />
    </Canvas>
  );
};
