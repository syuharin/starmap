import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { MovingLine } from './MovingLine';
import { calculatePosition, moveDownOnSky } from '../utils/astronomy';
import { createMeteor, moveOnSky } from '../utils/meteors';

const COLOR = '#9fd8ff';
const RADIUS = 100;
const MAX_METEORS = 16;
// 実際の数（多くても1分に1個ほど）では流星群だと伝わりにくいため、大幅に増やしている
const PEAK_RATE = 5; // 放射点が天頂にあるときの、ピーク時の1秒あたりの数（空全体）
const TAIL_LENGTH = THREE.MathUtils.degToRad(12);
const HIDDEN_POINTS = Array(MAX_METEORS * 2).fill([0, 0, 0]);
const HIDDEN_COLORS = Array(MAX_METEORS * 2).fill([0, 0, 0]);
const RAY_COUNT = 8;

const getRadiant = ({ right_ascension, declination }, selectedDate, location) =>
  calculatePosition(right_ascension, declination, selectedDate, location, RADIUS).position;

// 放射点の印の下にラベルを置く
export const getMeteorShowerLabelPosition = (shower, selectedDate, location) =>
  moveDownOnSky(getRadiant(shower, selectedDate, location), 3);

// 放射点から四方へ流れる流星
const Meteors = ({ radiant, activity }) => {
  const line = useRef(null);
  const meteors = useRef([]);

  useFrame((_, delta) => {
    // 放射点が低いほど数が減り、地平線の下にあるときは流れない
    const rate = PEAK_RATE * activity * Math.max(radiant.y, 0);
    if (meteors.current.length < MAX_METEORS && Math.random() < rate * delta) {
      meteors.current.push(createMeteor());
    }

    const positions = [];
    const colors = [];
    meteors.current = meteors.current.filter((meteor) => {
      meteor.age += delta;
      return meteor.age < meteor.duration;
    });
    for (const { bearing, distance, length, duration, age } of meteors.current) {
      const progress = age / duration;
      const head = moveOnSky(radiant, distance + length * progress, bearing);
      const tail = moveOnSky(radiant, distance + Math.max(length * progress - TAIL_LENGTH, 0), bearing);
      if (head.y < 0) continue; // 地平線の下には流さない
      const brightness = Math.sin(Math.PI * progress);
      positions.push(...tail.multiplyScalar(RADIUS).toArray(), ...head.multiplyScalar(RADIUS).toArray());
      colors.push(0, 0, 0, brightness, brightness, brightness);
    }
    while (positions.length < MAX_METEORS * 6) {
      positions.push(0, 0, 0);
      colors.push(0, 0, 0);
    }
    const { instanceStart, instanceColorStart } = line.current.geometry.attributes;
    instanceStart.data.set(positions).needsUpdate = true;
    instanceColorStart.data.set(colors).needsUpdate = true;
  });

  return (
    <Line
      ref={line}
      segments
      points={HIDDEN_POINTS}
      vertexColors={HIDDEN_COLORS}
      color={COLOR}
      lineWidth={2.5}
      transparent
      blending={THREE.AdditiveBlending}
      depthWrite={false}
      frustumCulled={false}
    />
  );
};

// 流星群の名前、放射点の印、流星を表示するコンポーネント
export const MeteorShower = ({ shower, selectedDate, location, labelRef }) => {
  const position = getRadiant(shower, selectedDate, location);
  const radiant = position.clone().normalize();
  const rays = Array.from({ length: RAY_COUNT }, (_, i) => i * 2 * Math.PI / RAY_COUNT).flatMap(bearing => [
    moveOnSky(radiant, 0.008, bearing).multiplyScalar(RADIUS),
    moveOnSky(radiant, 0.022, bearing).multiplyScalar(RADIUS)
  ]);

  return (
    <>
      <MovingLine segments points={rays} color={COLOR} lineWidth={1.5} />
      <Meteors radiant={radiant} activity={shower.activity} />
      <Html
        position={getMeteorShowerLabelPosition(shower, selectedDate, location)}
        zIndexRange={[100, 0]}
        style={{ pointerEvents: 'none' }}
      >
        <div ref={labelRef} style={{ color: COLOR, fontSize: '12px', whiteSpace: 'nowrap' }}>
          {shower.name}
        </div>
      </Html>
    </>
  );
};
