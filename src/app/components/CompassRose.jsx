import React from 'react'; // Reactインポートを復元
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { MovingLine } from './MovingLine';
import { MOON_RADIUS } from './Moon';
import { calculateObjectPosition, moveDownOnSky } from '../utils/astronomy';

// 検索された星のラベルを、星の位置からどれだけ上に離すか（px）
export const FOCUS_LABEL_GAP = 8;

// 拡大しても重ならないよう、月と流星群の印は上端をラベルの基準にする（距離100での中心から上端までの長さ）
const TOP_OFFSETS = { moon: MOON_RADIUS, meteorShower: 2.2 };

export const getFocusLabelPosition = (object, selectedDate, location) =>
  moveDownOnSky(calculateObjectPosition(object, selectedDate, location).position, -(TOP_OFFSETS[object.type] ?? 0));

// 黄色い線の先が天体に重ならないよう、天体の端から空ける長さ（距離100での長さ）
const LINE_GAP = 1;

// 方位点の生成関数
const createDirectionPoint = (angle, radius) => {
  const phi = THREE.MathUtils.degToRad(angle);
  return new THREE.Vector3(
    radius * Math.sin(phi),
    0,
    -radius * Math.cos(phi)
  );
};

// 方位角から方角の文字列を取得する関数
const getDirectionLabel = (azimuth) => {
  // 方位角を0-360度の範囲に正規化
  const normalizedAzimuth = (azimuth + 360) % 360;
  
  // 方角の範囲（22.5度ずつ）
  if (normalizedAzimuth >= 337.5 || normalizedAzimuth < 22.5) return '北';
  if (normalizedAzimuth >= 22.5 && normalizedAzimuth < 67.5) return '北東';
  if (normalizedAzimuth >= 67.5 && normalizedAzimuth < 112.5) return '東';
  if (normalizedAzimuth >= 112.5 && normalizedAzimuth < 157.5) return '南東';
  if (normalizedAzimuth >= 157.5 && normalizedAzimuth < 202.5) return '南';
  if (normalizedAzimuth >= 202.5 && normalizedAzimuth < 247.5) return '南西';
  if (normalizedAzimuth >= 247.5 && normalizedAzimuth < 292.5) return '西';
  if (normalizedAzimuth >= 292.5 && normalizedAzimuth < 337.5) return '北西';
  
  return '不明'; // 念のため
};

// 方位表示コンポーネント
// 時間の早送り中に毎フレーム作り直さないよう、memo で囲む
export const CompassRose = React.memo(function CompassRose({ radius = 110, visible = true, focusedObject = null, selectedDate = null, location, focusLabelRef }) {
  if (!visible) return null;

  // 主要方位のデータ
  const cardinalDirections = [
    { angle: 0, label: '北' },
    { angle: 90, label: '東' },
    { angle: 180, label: '南' },
    { angle: 270, label: '西' }
  ];

  // 中間方位のデータ
  const intermediateDirections = [
    { angle: 45, label: '北東' },
    { angle: 135, label: '南東' },
    { angle: 225, label: '南西' },
    { angle: 315, label: '北西' }
  ];

  // 検索された星座の方位角と高度を計算
  let arrowTarget = null;
  let altitudeLineTarget = null;
  let objectAltitude = null;
  let objectAzimuth = null;
  let objectName = null;
  
  if (focusedObject && selectedDate) {
    const result = calculateObjectPosition(focusedObject, selectedDate, location, radius);
    objectName = focusedObject.name_jp || focusedObject.name;
    objectAltitude = result.debug.altitude;
    // 星座は範囲の中心を指す。それ以外は、矢印は天体の下側、補助線は地平線に近い側で止める
    const gap = focusedObject.type === 'constellation'
      ? 0
      : ((TOP_OFFSETS[focusedObject.type] ?? 0) + LINE_GAP) * radius / 100;
    arrowTarget = moveDownOnSky(result.position, gap);
    altitudeLineTarget = moveDownOnSky(result.position, objectAltitude >= 0 ? gap : -gap);
    objectAzimuth = result.debug.azimuth;
  }

  return (
    <group>
      {/* 方位円 */}
      <Line
        points={[...Array(37)].map((_, i) => createDirectionPoint(i * 10, radius))}
        color="white"
        lineWidth={1}
        opacity={0.3}
        transparent
        closed
      />

      {/* 主要方位のラベルと線 */}
      {cardinalDirections.map(({ angle, label }) => {
        const point = createDirectionPoint(angle, radius);
        const innerPoint = createDirectionPoint(angle, radius * 0.9);
        
        return (
          <group key={label}>
            <Line
              points={[innerPoint, point]}
              color="white"
              lineWidth={2}
              opacity={0.5}
              transparent
            />
            <Html position={[point.x * 1.1, 0, point.z * 1.1]} style={{ pointerEvents: 'none' }}>
              <div style={{
                color: 'white',
                fontSize: '14px',
                fontWeight: 'bold',
                textShadow: '2px 2px 2px rgba(0,0,0,0.5)'
              }}>
                {label}
              </div>
            </Html>
          </group>
        );
      })}

      {/* 中間方位のラベルと線 */}
      {intermediateDirections.map(({ angle, label }) => {
        const point = createDirectionPoint(angle, radius);
        const innerPoint = createDirectionPoint(angle, radius * 0.95);
        
        return (
          <group key={label}>
            <Line
              points={[innerPoint, point]}
              color="white"
              lineWidth={1}
              opacity={0.3}
              transparent
            />
            <Html position={[point.x * 1.1, 0, point.z * 1.1]} style={{ pointerEvents: 'none' }}>
              <div style={{
                color: 'white',
                fontSize: '12px',
                opacity: 0.7,
                textShadow: '2px 2px 2px rgba(0,0,0,0.5)'
              }}>
                {label}
              </div>
            </Html>
          </group>
        );
      })}

      {/* 検索された星座の方向を示す矢印 */}
      {arrowTarget && (
        <group>
          {/* 原点から星座の実際の3D位置へ向かう矢印 */}
          <MovingLine
            points={[
              new THREE.Vector3(0, 0, 0),
              new THREE.Vector3(
                arrowTarget.x * 0.9,
                arrowTarget.y * 0.9,
                arrowTarget.z * 0.9
              )
            ]}
            color="#ffcc00" // 黄色で目立たせる
            lineWidth={3}
            opacity={0.8}
            transparent
          />
          
          {/* 矢印の先端（3D空間で適切に表示） */}
          <MovingLine
            points={[
              new THREE.Vector3(
                arrowTarget.x * 0.85,
                arrowTarget.y * 0.85,
                arrowTarget.z * 0.85
              ),
              new THREE.Vector3(
                arrowTarget.x * 0.9,
                arrowTarget.y * 0.9,
                arrowTarget.z * 0.9
              ),
              new THREE.Vector3(
                arrowTarget.x * 0.85 + arrowTarget.z * 0.03,
                arrowTarget.y * 0.85,
                arrowTarget.z * 0.85 - arrowTarget.x * 0.03
              )
            ]}
            color="#ffcc00"
            lineWidth={3}
            opacity={0.8}
            transparent
          />
          
          {/* 星座名と方位情報のラベル */}
          <Html
            position={getFocusLabelPosition(focusedObject, selectedDate, location).multiplyScalar(0.7)}
            style={{ pointerEvents: 'none' }}
          >
            <div ref={focusLabelRef} style={{
              // 星・惑星・月・流星群の名前は下側に出るため、重ならないよう上に置く
              transform: focusedObject.type === 'constellation'
                ? 'none'
                : `translate(-50%, calc(-100% - ${FOCUS_LABEL_GAP}px))`,
              color: '#ffcc00',
              fontSize: '14px',
              fontWeight: 'bold',
              textShadow: '2px 2px 2px rgba(0,0,0,0.8)',
              backgroundColor: 'rgba(0,0,0,0.5)',
              padding: '3px 6px',
              borderRadius: '4px',
              whiteSpace: 'nowrap'
            }}>
              {objectName} {getDirectionLabel(objectAzimuth)}{' '}
              {objectAltitude >= 0 
                ? `高度 ${Math.round(objectAltitude)}°` 
                : '地平線下'}
            </div>
          </Html>
          
          {/* 高度を示す補助線（垂直方向の投影） */}
          <MovingLine
            points={[
              new THREE.Vector3(
                altitudeLineTarget.x * 0.9,
                0,
                altitudeLineTarget.z * 0.9
              ),
              new THREE.Vector3(
                altitudeLineTarget.x * 0.9,
                altitudeLineTarget.y * 0.9,
                altitudeLineTarget.z * 0.9
              )
            ]}
            color="#ffcc00"
            lineWidth={2}
            opacity={0.5}
            transparent
            dashed={true}
          />
        </group>
      )}
    </group>
  );
});
