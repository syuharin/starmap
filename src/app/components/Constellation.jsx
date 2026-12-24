import React, { useEffect, useState, useRef } from 'react';
import { Box, Typography } from '@mui/material'; // Re-add Box and Typography for error/loading states
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Line, Html, OrbitControls } from '@react-three/drei';
import { CompassRose } from './CompassRose';
import { AltitudeLines } from './AltitudeLines'; // Keep even if unused for now, might be needed
import * as THREE from 'three';
import { fetchConstellations } from '../services/starService'; // Updated path again

// 座標計算のためのヘルパー関数
// 赤経・赤緯から方位角・高度を計算し、3D座標に変換する
const calculatePosition = (rightAscension, declination, selectedDate, radius = 100) => {
  // 観測地点の設定（東京）
  const lat = 35.6762;
  const lng = 139.6503;
  
  // LST（地方恒星時）の計算
  const utc = selectedDate.valueOf(); // UTCミリ秒を取得
  const jd = 2440587.5 + utc / 86400000; // ユリウス日
  const t = (jd - 2451545.0) / 36525.0;
  // グリニッジ平均恒星時 (GMST) を度で計算
  const gmst = (280.46061837 + 360.98564736629 * (jd - 2451545.0) +
              0.000387933 * t * t - t * t * t / 38710000.0) % 360;
  // 地方恒星時 (LST) = GMST + 経度 (度)
  const lst = (gmst + lng) % 360; // lng は度単位

  // 時角の計算
  const ha = lst - rightAscension;
  
  // 方位角・高度の計算
  const decRad = THREE.MathUtils.degToRad(declination);
  const latitudeRad = THREE.MathUtils.degToRad(lat);
  const hourAngleRad = THREE.MathUtils.degToRad(ha);
  
  // 高度の計算
  const sinAlt = Math.sin(decRad) * Math.sin(latitudeRad) +
                Math.cos(decRad) * Math.cos(latitudeRad) * Math.cos(hourAngleRad);
  const altitude = Math.asin(sinAlt);
  
  // 方位角の計算
  const cosA = (Math.sin(decRad) - Math.sin(altitude) * Math.sin(latitudeRad)) /
              (Math.cos(altitude) * Math.cos(latitudeRad));
  // Clamp cosA to prevent Math.acos returning NaN
  const clampedCosA = Math.max(-1, Math.min(1, cosA));
  const azimuth = Math.sin(hourAngleRad) > 0 ? 
                 2 * Math.PI - Math.acos(clampedCosA) : Math.acos(clampedCosA);
  
  // 方位角・高度から3D座標に変換（北が-Z、東が+X）
  const position = new THREE.Vector3(
    radius * Math.sin(azimuth) * Math.cos(altitude),
    radius * Math.sin(altitude),
    -radius * Math.cos(azimuth) * Math.cos(altitude)
  );
  
  // デバッグ情報を含むオブジェクトを返す
  return {
    position,
    debug: {
      lst,
      ha,
      altitude: THREE.MathUtils.radToDeg(altitude),
      azimuth: THREE.MathUtils.radToDeg(azimuth)
    }
  };
};

// 星を表示するコンポーネント
const Star = ({ position, magnitude, name }) => {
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
          <div style={{ color: 'white', fontSize: '12px', whiteSpace: 'nowrap' }}>
            {name}
          </div>
        </Html>
      )}
    </group>
  );
};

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

// 2Dキャンバスで星を描画するコンポーネント
const Star2D = ({ position, magnitude, name }) => {
  const canvasRef = useRef(null);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const size = Math.max(2, 8 - magnitude * 1.5);
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(position.x + canvas.width/2, -position.y + canvas.height/2, size, 0, Math.PI * 2);
    ctx.fill();
    
    if (name) {
      ctx.fillStyle = 'white';
      ctx.font = '12px Arial';
      ctx.fillText(name, position.x + canvas.width/2 + size + 2, -position.y + canvas.height/2);
    }
  }, [position, magnitude, name]);
  
  return <canvas ref={canvasRef} width={900} height={600} style={{ position: 'absolute', top: 0, left: 0 }} />;
};

// OrbitControlsは注視点の周りを回るため、注視点を原点に置き、
// カメラをごくわずかに離すことで「原点から見回す」視点を実現する
const VIEW_DISTANCE = 0.1;
const INITIAL_FOV = 75;
const MIN_FOV = 20;
const MAX_FOV = 90;

// ホイール操作で視野角を変更するコンポーネント
const FovZoom = () => {
  const { camera, gl } = useThree();

  useEffect(() => {
    const handleWheel = (event) => {
      event.preventDefault();
      camera.fov = THREE.MathUtils.clamp(camera.fov + event.deltaY * 0.05, MIN_FOV, MAX_FOV);
      camera.updateProjectionMatrix();
    };

    const element = gl.domElement;
    element.addEventListener('wheel', handleWheel, { passive: false });
    return () => element.removeEventListener('wheel', handleWheel);
  }, [camera, gl]);

  return null;
};

const FOCUS_DURATION = 0.5; // フォーカス時の回転にかける秒数

// 視線方向を設定する（注視点が原点なので、カメラは視線の反対側に置く）
const setViewDirection = (camera, controls, azimuth, altitude) => {
  camera.position.set(
    -VIEW_DISTANCE * Math.sin(azimuth) * Math.cos(altitude),
    -VIEW_DISTANCE * Math.sin(altitude),
    VIEW_DISTANCE * Math.cos(azimuth) * Math.cos(altitude)
  );
  controls.update();
};

// カメラコントロールコンポーネント
const CameraController = ({ focusedObject, selectedDate }) => {
  const { camera, controls } = useThree();
  const isInitialized = useRef(false);
  const transition = useRef(null);

  // 初期視点の設定（北向き・仰角17度）
  useEffect(() => {
    if (!controls || isInitialized.current) return;
    setViewDirection(camera, controls, 0, THREE.MathUtils.degToRad(17));
    isInitialized.current = true;
  }, [camera, controls]);

  // ユーザーが操作を始めたらフォーカスの回転を中断する
  useEffect(() => {
    if (!controls) return;
    const cancelTransition = () => {
      transition.current = null;
    };
    controls.addEventListener('start', cancelTransition);
    return () => controls.removeEventListener('start', cancelTransition);
  }, [controls]);

  // 選択された天体への回転を開始する
  useEffect(() => {
    transition.current = null;
    if (!focusedObject || !controls) return;

    const isStar = focusedObject.type === 'star';
    const { debug } = calculatePosition(
      isStar ? focusedObject.right_ascension : focusedObject.right_ascension_center,
      isStar ? focusedObject.declination : focusedObject.declination_center,
      selectedDate
    );

    const direction = camera.getWorldDirection(new THREE.Vector3());
    const fromAzimuth = Math.atan2(direction.x, -direction.z);
    const azimuthDelta = THREE.MathUtils.degToRad(debug.azimuth) - fromAzimuth;

    transition.current = {
      elapsed: 0,
      fromAzimuth,
      // 近い側に回るよう -π〜π に正規化する
      azimuthDelta: Math.atan2(Math.sin(azimuthDelta), Math.cos(azimuthDelta)),
      fromAltitude: Math.asin(THREE.MathUtils.clamp(direction.y, -1, 1)),
      toAltitude: THREE.MathUtils.degToRad(debug.altitude)
    };
  }, [focusedObject, selectedDate, camera, controls]);

  useFrame((_, delta) => {
    const current = transition.current;
    if (!current) return;

    current.elapsed += delta;
    const progress = THREE.MathUtils.smoothstep(current.elapsed, 0, FOCUS_DURATION);
    setViewDirection(
      camera,
      controls,
      current.fromAzimuth + current.azimuthDelta * progress,
      THREE.MathUtils.lerp(current.fromAltitude, current.toAltitude, progress)
    );
    if (progress >= 1) transition.current = null;
  });

  return null;
};

// 3Dモードの星座表示コンポーネント
const Constellation3D = ({ constellationData, selectedDate, showCompass, showAltitude, focusedObject }) => {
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
      <CameraController focusedObject={focusedObject} selectedDate={selectedDate} /> 
      <CompassRose 
        visible={showCompass} 
        focusedObject={focusedObject} 
        selectedDate={selectedDate} 
      />
      <AltitudeLines visible={showAltitude} />
      <FovZoom />
      {/* OrbitControlsを再度有効化 */}
      <OrbitControls 
        makeDefault            // useThree() の controls から参照できるようにする
        enableZoom={false}     // 距離によるズームは無効化（FovZoomで視野角を変更）
        enablePan={false}      // パンを無効化
        enableRotate={true}    // 回転を有効化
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

// 星座全体を表示するコンポーネント
export const Constellation = ({ selectedDate, showCompass, showAltitude, focusedObject }) => {
  const [constellationData, setConstellationData] = useState(null);
  const [error, setError] = useState(null);
  const [use2D, setUse2D] = useState(false);
  // Star, ConstellationLine, Star2D, Constellation3D は内部コンポーネントなので no-unused-vars は無視されるはず

  // WebGLサポートチェック
  useEffect(() => {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) {
      setUse2D(true);
      console.log('WebGLがサポートされていないため、2Dモードで表示します。');
    }
  }, []);

  useEffect(() => {
    const loadConstellationData = async () => {
      try {
        const data = await fetchConstellations(selectedDate);
        setConstellationData(data);
        setError(null);
      } catch (err) {
        console.error('星座データの取得に失敗しました:', err);
        setError(err.message);
      }
    };

    loadConstellationData();
  }, [selectedDate]);

  if (error) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography color="error">
          データの取得に失敗しました: {error}
        </Typography>
      </Box>
    );
  }

  if (!constellationData) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography>データを読み込み中...</Typography>
      </Box>
    );
  }

  if (use2D) {
    return (
      <div style={{ position: 'relative', width: '100%', height: '100%', backgroundColor: 'black' }}>
        {constellationData.constellations.map(constellation =>
          constellation.stars.map(star => {
            const scale = 200;
            const position = {
              x: Math.cos(THREE.MathUtils.degToRad(star.right_ascension)) * scale,
              y: Math.sin(THREE.MathUtils.degToRad(star.declination)) * scale
            };

            return (
              <Star2D
                key={star.name}
                position={position}
                magnitude={star.magnitude}
                name={star.name}
              />
            );
          })
        )}
      </div>
    );
  }

  // Add data-testid for testing
  const containerProps = { 'data-testid': 'constellation-container' };

  if (use2D) {
    return (
      <div style={{ position: 'relative', width: '100%', height: '100%', backgroundColor: 'black' }} {...containerProps}>
        {constellationData.constellations.map(constellation =>
          constellation.stars.map(star => {
            const scale = 200;
            const position = {
              x: Math.cos(THREE.MathUtils.degToRad(star.right_ascension)) * scale,
              y: Math.sin(THREE.MathUtils.degToRad(star.declination)) * scale
            };

            return (
              <Star2D
                key={star.name}
                position={position}
                magnitude={star.magnitude}
                name={star.name}
              />
            );
          })
        )}
      </div>
    );
  }

  // Note: Wrapping Constellation3D in a div to reliably apply data-testid for testing.
  // Add height: 100% to the wrapper div to ensure it fills the parent Box.
  return (
    <div data-testid="constellation-container" style={{ height: '100%' }}>
      <Constellation3D
        constellationData={constellationData}
        selectedDate={selectedDate}
        showCompass={showCompass}
        showAltitude={showAltitude}
        focusedObject={focusedObject}
      />
    </div>
  );
  /* Previous attempt:
  return <Constellation3D
    {...containerProps} // Pass test id props (might need adjustment based on Constellation3D)
    constellationData={constellationData}
    selectedDate={selectedDate}
    showCompass={showCompass}
    showAltitude={showAltitude}
    focusedObject={focusedObject}
  />; */ // Add closing comment tag
};
