import * as THREE from 'three';
import { PLANETS, calculateMoonPosition, calculatePlanetPosition, calculatePosition, calculateSunPosition } from './astronomy';
import { DEFAULT_LOCATION } from './locations';

// 期待値は Skyfield で計算した東京（北緯35.6762度、東経139.6503度）での方位角・高度。
// 赤経・赤緯は J2000.0 の値。歳差と章動を含み、大気差・光行差・固有運動は含まない。
const cases = [
  // [名前, 赤経, 赤緯, 日時(UTC), 高度, 方位角]
  ['ベガ（東の空）', 279.23, 38.78, '2026-07-01T12:00:00Z', 58.066, 72.152],
  ['ベガ（西の空）', 279.23, 38.78, '2026-07-01T18:00:00Z', 50.567, 289.966],
  ['ベガ（地平線下）', 279.23, 38.78, '2026-01-01T12:00:00Z', -7.412, 330.609],
  ['ベテルギウス（南東の空）', 88.79, 7.41, '2026-01-01T12:00:00Z', 51.653, 130.652],
  ['ドゥベー（北東の空）', 165.93, 61.75, '2026-01-01T12:00:00Z', 24.183, 30.146],
  ['アンタレス（南の空）', 247.35, -26.43, '2026-07-01T12:00:00Z', 27.313, 171.386],
  ['ベテルギウス（2000年）', 88.79, 7.41, '2000-01-01T12:00:00Z', 51.437, 130.234],
  ['ベガ（100年前）', 279.23, 38.78, '1926-07-01T12:00:00Z', 58.107, 72.324],
  ['ベテルギウス（100年後）', 88.79, 7.41, '2126-01-01T12:00:00Z', 50.669, 128.729],
];

describe('calculatePosition', () => {
  test.each(cases)('%s の方位角・高度が Skyfield と一致する', (_, ra, dec, date, altitude, azimuth) => {
    const { debug } = calculatePosition(ra, dec, new Date(date), DEFAULT_LOCATION);

    expect(Math.abs(debug.altitude - altitude)).toBeLessThan(0.01);
    expect(Math.abs(debug.azimuth - azimuth)).toBeLessThan(0.01);
  });

  test('2000年の天の北極は、真北の緯度と同じ高度に見える', () => {
    const { debug, position } = calculatePosition(0, 90, new Date('2000-01-01T12:00:00Z'), DEFAULT_LOCATION);

    expect(debug.altitude).toBeCloseTo(35.6762, 4);
    expect(position.x).toBeCloseTo(0, 3);
    expect(position.z).toBeLessThan(0);
  });

  test('3D座標は北が-Z、東が+X、天頂が+Yで、指定した半径の球面上にある', () => {
    // 高度58.066度、方位角72.152度（北東寄りの東）
    const { position } = calculatePosition(279.23, 38.78, new Date('2026-07-01T12:00:00Z'), DEFAULT_LOCATION, 110);

    expect(position.length()).toBeCloseTo(110, 6);
    expect(position.x).toBeCloseTo(55.38, 0);
    expect(position.y).toBeCloseTo(93.35, 0);
    expect(position.z).toBeCloseTo(-17.83, 0);
  });
});

describe('観測地点', () => {
  // 期待値は Skyfield で計算した、2026年12月26日21時（日本時間）のベテルギウスと月の高度・方位角
  test.each([
    ['札幌', 43.0621, 141.3544, [44.192, 131.469], [22.269, 85.168]],
    ['那覇', 26.2124, 127.6809, [42.039, 104.491], [7.884, 73.122]],
    ['ニューヨーク（西経）', 40.7128, -74.006, [-11.267, 290.183], [27.056, 271.696]],
    ['シドニー（南緯）', -33.8688, 151.2093, [43.336, 32.116], [7.103, 60.555]],
  ])('%s での方位角・高度が Skyfield と一致する', (_, latitude, longitude, star, moon) => {
    const date = new Date('2026-12-26T12:00:00Z');
    const starResult = calculatePosition(88.79, 7.41, date, { latitude, longitude }).debug;
    const moonResult = calculateMoonPosition(date, { latitude, longitude }).debug;

    expect(Math.abs(starResult.altitude - star[0])).toBeLessThan(0.02);
    expect(Math.abs(starResult.azimuth - star[1])).toBeLessThan(0.02);
    expect(Math.abs(moonResult.altitude - moon[0])).toBeLessThan(0.1);
    expect(Math.abs(moonResult.azimuth - moon[1])).toBeLessThan(0.2);
  });
});

describe('calculateMoonPosition', () => {
  // 期待値は Skyfield（NASA の天体暦 DE440s）で計算した東京での月の高度・方位角。大気差は含まない。
  test.each([
    ['2026-12-26T12:00:00Z', 20.064, 81.166],
    ['2026-12-26T18:00:00Z', 69.851, 206.98],
    ['2026-06-30T12:00:00Z', 12.477, 137.088],
    ['1926-07-01T12:00:00Z', -28.104, 77.654],
    ['2126-01-01T12:00:00Z', 29.933, 251.676],
  ])('%s の月の高度・方位角が Skyfield と一致する', (date, altitude, azimuth) => {
    const { debug } = calculateMoonPosition(new Date(date), DEFAULT_LOCATION);

    expect(Math.abs(debug.altitude - altitude)).toBeLessThan(0.1);
    expect(Math.abs(debug.azimuth - azimuth)).toBeLessThan(0.2);
  });
});

describe('calculatePlanetPosition', () => {
  // 期待値は月と同じ方法で計算した東京での惑星の高度・方位角
  test.each([
    ['Mercury', '1926-07-01T12:00:00Z', -5.007, 299.809],
    ['Mercury', '2026-12-26T18:00:00Z', -43.327, 91.793],
    ['Mercury', '2126-01-01T12:00:00Z', -49.639, 273.09],
    ['Venus', '1926-07-01T12:00:00Z', -35.285, 356.563],
    ['Venus', '2026-12-26T18:00:00Z', -1.815, 106.107],
    ['Venus', '2126-01-01T12:00:00Z', -70.613, 337.852],
    ['Mars', '1926-07-01T12:00:00Z', -32.087, 59.963],
    ['Mars', '2026-12-26T18:00:00Z', 60.922, 143.816],
    ['Mars', '2126-01-01T12:00:00Z', -9.166, 259.636],
    ['Jupiter', '1926-07-01T12:00:00Z', -8.554, 100.498],
    ['Jupiter', '2026-12-26T18:00:00Z', 67.441, 168.89],
    ['Jupiter', '2126-01-01T12:00:00Z', -69.926, 306.483],
    ['Saturn', '1926-07-01T12:00:00Z', 37.885, 192.745],
    ['Saturn', '2026-12-26T18:00:00Z', -35.362, 302.325],
    ['Saturn', '2126-01-01T12:00:00Z', -6.858, 74.68],
  ])('%s の %s の方向が Skyfield と一致する', (name, date, altitude, azimuth) => {
    const planet = PLANETS.find(candidate => candidate.name === name);
    const { position } = calculatePlanetPosition(planet, new Date(date), DEFAULT_LOCATION);
    const expected = new THREE.Vector3(0, 0, -1)
      .applyAxisAngle(new THREE.Vector3(1, 0, 0), THREE.MathUtils.degToRad(altitude))
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(-azimuth));

    // 簡易な計算式のため、木星と土星は誤差が大きい（1926〜2126年で最大0.5度）
    const tolerance = ['Jupiter', 'Saturn'].includes(name) ? 0.5 : 0.1;
    expect(THREE.MathUtils.radToDeg(position.angleTo(expected))).toBeLessThan(tolerance);
  });
});

describe('calculateSunPosition', () => {
  // 期待値は月と同じ方法で計算した東京での太陽の高度・方位角
  test.each([
    ['2026-12-26T03:00:00Z', 30.797, 184.876],
    ['2026-06-30T06:00:00Z', 46.216, 267.179],
    ['2126-01-01T00:00:00Z', 19.591, 140.047],
  ])('%s の太陽の高度・方位角が Skyfield と一致する', (date, altitude, azimuth) => {
    const { debug } = calculateSunPosition(new Date(date), DEFAULT_LOCATION);

    expect(Math.abs(debug.altitude - altitude)).toBeLessThan(0.05);
    expect(Math.abs(debug.azimuth - azimuth)).toBeLessThan(0.05);
  });

  test('月と太陽の方向から求めた、月の光っている割合が Skyfield と一致する', () => {
    const getIlluminatedFraction = (date) => {
      const moon = calculateMoonPosition(date, DEFAULT_LOCATION).position.normalize();
      const sun = calculateSunPosition(date, DEFAULT_LOCATION).position.normalize();
      return (1 - moon.dot(sun)) / 2;
    };

    expect(getIlluminatedFraction(new Date('2026-12-17T12:00:00Z'))).toBeCloseTo(0.522, 2); // 上弦
    expect(getIlluminatedFraction(new Date('2026-12-24T14:00:00Z'))).toBeCloseTo(0.995, 2); // 満月
    expect(getIlluminatedFraction(new Date('2027-01-04T20:00:00Z'))).toBeCloseTo(0.078, 2); // 新月前の細い月
  });
});
