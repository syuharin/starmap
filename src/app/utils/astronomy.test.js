import { calculatePosition } from './astronomy';

// 期待値は Skyfield で計算した東京（北緯35.6762度、東経139.6503度）での方位角・高度。
// 歳差・大気差を含まない計算式そのものを検証するため、赤経・赤緯は観測日の座標として扱っている。
const cases = [
  // [名前, 赤経, 赤緯, 日時(UTC), 高度, 方位角]
  ['ベガ（東の空）', 279.23, 38.78, '2026-07-01T12:00:00Z', 58.237, 72.235],
  ['ベガ（西の空）', 279.23, 38.78, '2026-07-01T18:00:00Z', 50.391, 289.987],
  ['ベガ（地平線下）', 279.23, 38.78, '2026-01-01T12:00:00Z', -7.518, 330.746],
  ['ベテルギウス（南東の空）', 88.79, 7.41, '2026-01-01T12:00:00Z', 51.866, 131.103],
  ['ドゥベー（北東の空）', 165.93, 61.75, '2026-01-01T12:00:00Z', 24.42, 30.12],
  ['アンタレス（南の空）', 247.35, -26.43, '2026-07-01T12:00:00Z', 27.42, 171.787],
  ['ベテルギウス（2000年）', 88.79, 7.41, '2000-01-01T12:00:00Z', 51.437, 130.23],
];

describe('calculatePosition', () => {
  test.each(cases)('%s の方位角・高度が Skyfield と一致する', (_, ra, dec, date, altitude, azimuth) => {
    const { debug } = calculatePosition(ra, dec, new Date(date));

    expect(Math.abs(debug.altitude - altitude)).toBeLessThan(0.05);
    expect(Math.abs(debug.azimuth - azimuth)).toBeLessThan(0.05);
  });

  test('天の北極は、真北の緯度と同じ高度に見える', () => {
    const { debug, position } = calculatePosition(0, 90, new Date('2026-01-01T12:00:00Z'));

    expect(debug.altitude).toBeCloseTo(35.6762, 4);
    expect(position.x).toBeCloseTo(0, 3);
    expect(position.z).toBeLessThan(0);
  });

  test('3D座標は北が-Z、東が+X、天頂が+Yで、指定した半径の球面上にある', () => {
    // 高度58.237度、方位角72.235度（北東寄りの東）
    const { position } = calculatePosition(279.23, 38.78, new Date('2026-07-01T12:00:00Z'), 110);

    expect(position.length()).toBeCloseTo(110, 6);
    expect(position.x).toBeCloseTo(55.15, 0);
    expect(position.y).toBeCloseTo(93.53, 0);
    expect(position.z).toBeCloseTo(-17.67, 0);
  });
});
