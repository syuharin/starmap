import * as THREE from 'three';

// 歳差（地球の自転軸の向きの変化）を反映し、2000年元期（J2000.0）の赤経・赤緯を観測日の値に変換する
// t は2000年1月1日12時からのユリウス世紀。係数は IAU 1976 の歳差式（単位は秒角）
const applyPrecession = (rightAscension, declination, t) => {
  const zeta = THREE.MathUtils.degToRad((2306.2181 * t + 0.30188 * t * t + 0.017998 * t * t * t) / 3600);
  const z = THREE.MathUtils.degToRad((2306.2181 * t + 1.09468 * t * t + 0.018203 * t * t * t) / 3600);
  const theta = THREE.MathUtils.degToRad((2004.3109 * t - 0.42665 * t * t - 0.041833 * t * t * t) / 3600);

  const ra = THREE.MathUtils.degToRad(rightAscension) + zeta;
  const dec = THREE.MathUtils.degToRad(declination);
  const a = Math.cos(dec) * Math.sin(ra);
  const b = Math.cos(theta) * Math.cos(dec) * Math.cos(ra) - Math.sin(theta) * Math.sin(dec);
  const c = Math.sin(theta) * Math.cos(dec) * Math.cos(ra) + Math.cos(theta) * Math.sin(dec);

  return {
    rightAscension: THREE.MathUtils.radToDeg(Math.atan2(a, b) + z),
    declination: THREE.MathUtils.radToDeg(Math.atan2(c, Math.hypot(a, b)))
  };
};

// 赤経・赤緯（J2000.0）から方位角・高度を計算し、3D座標に変換する
export const calculatePosition = (rightAscension, declination, selectedDate, radius = 100) => {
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
  const current = applyPrecession(rightAscension, declination, t);
  const ha = lst - current.rightAscension;
  
  // 方位角・高度の計算
  const decRad = THREE.MathUtils.degToRad(current.declination);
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
