import * as THREE from 'three';
import { getSolarLongitude } from './astronomy.js';

// 活動期間とピークは太陽黄経（J2000.0、度）、放射点はピーク時の赤経・赤緯（J2000.0）
// 出典: IMO（国際流星機構）2027 Meteor Shower Calendar
export const METEOR_SHOWERS = [
  { name: 'しぶんぎ座流星群', start: 276, peak: 283.15, end: 292, right_ascension: 230, declination: 49 },
  { name: 'ペルセウス座流星群', start: 114, peak: 140, end: 151, right_ascension: 48, declination: 58 },
  { name: 'ふたご座流星群', start: 252, peak: 262.2, end: 269, right_ascension: 112, declination: 33 },
];

// 指定した日時に活動中の流星群と、ピークを1とした活発さ（0〜1）を返す。活動中のものがなければ null
export const getActiveMeteorShower = (date) => {
  const longitude = getSolarLongitude(date);
  const shower = METEOR_SHOWERS.find(({ start, end }) => longitude >= start && longitude <= end);
  if (!shower) return null;

  const { start, peak, end } = shower;
  const closeness = longitude < peak
    ? (longitude - start) / (peak - start)
    : (end - longitude) / (end - peak);
  return { ...shower, activity: closeness ** 2 };
};

// 天球上の方向 origin から、向き bearing（ラジアン）へ角度 distance（ラジアン）だけ離れた方向を返す
export const moveOnSky = (origin, distance, bearing) => {
  const side = new THREE.Vector3(0, 1, 0).cross(origin).normalize();
  const up = origin.clone().cross(side);
  return origin.clone().multiplyScalar(Math.cos(distance))
    .addScaledVector(side, Math.sin(distance) * Math.cos(bearing))
    .addScaledVector(up, Math.sin(distance) * Math.sin(bearing));
};

const MIN_DISTANCE = THREE.MathUtils.degToRad(8);
const MAX_DISTANCE = THREE.MathUtils.degToRad(90);
const MAX_LENGTH = THREE.MathUtils.degToRad(30);

// 放射点から外へ向かう流星を1つ作る。放射点から離れているほど、長い経路を流れる
export const createMeteor = (random = Math.random) => {
  const distance = MIN_DISTANCE + (MAX_DISTANCE - MIN_DISTANCE) * random();
  return {
    bearing: random() * Math.PI * 2,
    distance,
    length: MAX_LENGTH * Math.sin(distance) * (0.5 + 0.5 * random()),
    duration: 0.5 + 0.5 * random(), // 秒
    age: 0,
  };
};
