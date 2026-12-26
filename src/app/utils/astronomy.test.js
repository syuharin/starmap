import { calculateMoonPosition, calculatePosition } from './astronomy';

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
    const { debug } = calculatePosition(ra, dec, new Date(date));

    expect(Math.abs(debug.altitude - altitude)).toBeLessThan(0.01);
    expect(Math.abs(debug.azimuth - azimuth)).toBeLessThan(0.01);
  });

  test('2000年の天の北極は、真北の緯度と同じ高度に見える', () => {
    const { debug, position } = calculatePosition(0, 90, new Date('2000-01-01T12:00:00Z'));

    expect(debug.altitude).toBeCloseTo(35.6762, 4);
    expect(position.x).toBeCloseTo(0, 3);
    expect(position.z).toBeLessThan(0);
  });

  test('3D座標は北が-Z、東が+X、天頂が+Yで、指定した半径の球面上にある', () => {
    // 高度58.066度、方位角72.152度（北東寄りの東）
    const { position } = calculatePosition(279.23, 38.78, new Date('2026-07-01T12:00:00Z'), 110);

    expect(position.length()).toBeCloseTo(110, 6);
    expect(position.x).toBeCloseTo(55.38, 0);
    expect(position.y).toBeCloseTo(93.35, 0);
    expect(position.z).toBeCloseTo(-17.83, 0);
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
    const { debug } = calculateMoonPosition(new Date(date));

    expect(Math.abs(debug.altitude - altitude)).toBeLessThan(0.1);
    expect(Math.abs(debug.azimuth - azimuth)).toBeLessThan(0.2);
  });
});
