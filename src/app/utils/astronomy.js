import * as THREE from 'three';

const getJulianDate = (date) => 2440587.5 + date.valueOf() / 86400000; // ユリウス日
const getJulianCenturies = (date) => (getJulianDate(date) - 2451545.0) / 36525.0; // 2000年1月1日12時からのユリウス世紀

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

// 観測日の赤経・赤緯から方位角・高度を計算し、3D座標に変換する
// location は観測地点（latitude が緯度、longitude が経度）
// parallax は地平視差（度）。月のように近い天体は、地表から見ると地心から見るより低く見える
const toHorizontalPosition = (rightAscension, declination, selectedDate, location, radius, parallax = 0) => {
  // LST（地方恒星時）の計算
  const jd = getJulianDate(selectedDate);
  const t = getJulianCenturies(selectedDate);
  // グリニッジ平均恒星時 (GMST) を度で計算
  const gmst = (280.46061837 + 360.98564736629 * (jd - 2451545.0) +
              0.000387933 * t * t - t * t * t / 38710000.0) % 360;
  // 地方恒星時 (LST) = GMST + 経度 (度)
  const lst = (gmst + location.longitude) % 360;

  // 時角の計算
  const ha = lst - rightAscension;
  
  // 方位角・高度の計算
  const decRad = THREE.MathUtils.degToRad(declination);
  const latitudeRad = THREE.MathUtils.degToRad(location.latitude);
  const hourAngleRad = THREE.MathUtils.degToRad(ha);
  
  // 高度の計算
  const sinAlt = Math.sin(decRad) * Math.sin(latitudeRad) +
                Math.cos(decRad) * Math.cos(latitudeRad) * Math.cos(hourAngleRad);
  const geocentricAltitude = Math.asin(sinAlt);
  
  // 方位角の計算
  const cosA = (Math.sin(decRad) - Math.sin(geocentricAltitude) * Math.sin(latitudeRad)) /
              (Math.cos(geocentricAltitude) * Math.cos(latitudeRad));
  // Clamp cosA to prevent Math.acos returning NaN
  const clampedCosA = Math.max(-1, Math.min(1, cosA));
  const azimuth = Math.sin(hourAngleRad) > 0 ? 
                 2 * Math.PI - Math.acos(clampedCosA) : Math.acos(clampedCosA);
  
  const altitude = Math.atan2(
    sinAlt - Math.sin(THREE.MathUtils.degToRad(parallax)),
    Math.cos(geocentricAltitude)
  );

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

// 赤経・赤緯（J2000.0）から方位角・高度を計算し、3D座標に変換する
export const calculatePosition = (rightAscension, declination, selectedDate, location, radius = 100) => {
  const current = applyPrecession(rightAscension, declination, getJulianCenturies(selectedDate));
  return toHorizontalPosition(current.rightAscension, current.declination, selectedDate, location, radius);
};

// 月の方位角・高度を計算し、3D座標に変換する
// 係数は Jean Meeus "Astronomical Algorithms" 第47章の主要な項（単位は度、距離は km）
export const calculateMoonPosition = (selectedDate, location, radius = 100) => {
  const t = getJulianCenturies(selectedDate);
  const sin = (degrees) => Math.sin(THREE.MathUtils.degToRad(degrees));
  const cos = (degrees) => Math.cos(THREE.MathUtils.degToRad(degrees));

  const l = 218.3164477 + 481267.88123421 * t - 0.0015786 * t * t; // 月の平均黄経
  const d = 297.8501921 + 445267.1114034 * t - 0.0018819 * t * t;  // 月と太陽の平均離角
  const m = 357.5291092 + 35999.0502909 * t - 0.0001536 * t * t;   // 太陽の平均近点角
  const n = 134.9633964 + 477198.8675055 * t + 0.0087414 * t * t;  // 月の平均近点角
  const f = 93.2720950 + 483202.0175233 * t - 0.0036539 * t * t;   // 月の昇交点からの平均角距離

  const longitude = l +
    6.288774 * sin(n) + 1.274027 * sin(2 * d - n) + 0.658314 * sin(2 * d) + 0.213618 * sin(2 * n) -
    0.185116 * sin(m) - 0.114332 * sin(2 * f) + 0.058793 * sin(2 * d - 2 * n) + 0.057066 * sin(2 * d - m - n) +
    0.053322 * sin(2 * d + n) + 0.045758 * sin(2 * d - m) - 0.040923 * sin(m - n) - 0.034720 * sin(d) -
    0.030383 * sin(m + n) + 0.015327 * sin(2 * d - 2 * f);
  const latitude =
    5.128122 * sin(f) + 0.280602 * sin(n + f) + 0.277693 * sin(n - f) + 0.173237 * sin(2 * d - f) +
    0.055413 * sin(2 * d - n + f) + 0.046271 * sin(2 * d - n - f) + 0.032573 * sin(2 * d + f) + 0.017198 * sin(2 * n + f);
  const distance = 385000.56 -
    20905.355 * cos(n) - 3699.111 * cos(2 * d - n) - 2955.968 * cos(2 * d) - 569.925 * cos(2 * n);

  // 黄道座標から赤道座標に変換
  const obliquity = 23.4392911 - 0.0130042 * t;
  const rightAscension = Math.atan2(
    sin(longitude) * cos(latitude) * cos(obliquity) - sin(latitude) * sin(obliquity),
    cos(longitude) * cos(latitude)
  );
  const declination = Math.asin(sin(latitude) * cos(obliquity) + cos(latitude) * sin(obliquity) * sin(longitude));
  const parallax = Math.asin(6378.14 / distance); // 6378.14 は地球の赤道半径（km）

  return toHorizontalPosition(
    THREE.MathUtils.radToDeg(rightAscension),
    THREE.MathUtils.radToDeg(declination),
    selectedDate,
    location,
    radius,
    THREE.MathUtils.radToDeg(parallax)
  );
};

// 軌道要素は [軌道長半径（天文単位）, 離心率, 軌道傾斜角, 平均黄経, 近日点黄経, 昇交点黄経]（角度は度）で、
// elements が2000年1月1日12時の値、rates が1ユリウス世紀あたりの変化量（黄道座標、J2000.0）
// 出典: JPL "Approximate Positions of the Planets" Table 1
const EARTH = {
  elements: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0],
  rates: [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
};

// magnitude は明るさの目安（実際は時期によって変わる）
export const PLANETS = [
  {
    name: 'Mercury', name_jp: '水星', magnitude: 0, color: '#d9d2ca',
    elements: [0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593],
    rates: [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  },
  {
    name: 'Venus', name_jp: '金星', magnitude: -4.4, color: '#fff3d0',
    elements: [0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255],
    rates: [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418],
  },
  {
    name: 'Mars', name_jp: '火星', magnitude: 0, color: '#ff8a5c',
    elements: [1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
    rates: [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  },
  {
    name: 'Jupiter', name_jp: '木星', magnitude: -2.5, color: '#ffd9a8',
    elements: [5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909],
    rates: [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  },
  {
    name: 'Saturn', name_jp: '土星', magnitude: 0.5, color: '#f0d890',
    elements: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448],
    rates: [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  },
];

// 太陽から見た惑星の位置（黄道座標、J2000.0、天文単位）
const getHeliocentricPosition = ({ elements, rates }, t) => {
  const [a, e, inclination, meanLongitude, perihelion, node] = elements.map((value, i) => value + rates[i] * t);
  const meanAnomaly = THREE.MathUtils.degToRad(meanLongitude - perihelion);

  // ケプラー方程式をニュートン法で解き、離心近点角を求める
  let anomaly = meanAnomaly;
  for (let i = 0; i < 5; i++) {
    anomaly -= (anomaly - e * Math.sin(anomaly) - meanAnomaly) / (1 - e * Math.cos(anomaly));
  }

  return new THREE.Vector3(a * (Math.cos(anomaly) - e), a * Math.sqrt(1 - e * e) * Math.sin(anomaly), 0)
    .applyAxisAngle(new THREE.Vector3(0, 0, 1), THREE.MathUtils.degToRad(perihelion - node))
    .applyAxisAngle(new THREE.Vector3(1, 0, 0), THREE.MathUtils.degToRad(inclination))
    .applyAxisAngle(new THREE.Vector3(0, 0, 1), THREE.MathUtils.degToRad(node));
};

// 惑星の方位角・高度を計算し、3D座標に変換する（光が届くまでの時間と視差は、影響が小さいため省略）
export const calculatePlanetPosition = (planet, selectedDate, location, radius = 100) => {
  const t = getJulianCenturies(selectedDate);
  const { x, y, z } = getHeliocentricPosition(planet, t)
    .sub(getHeliocentricPosition(EARTH, t))
    .applyAxisAngle(new THREE.Vector3(1, 0, 0), THREE.MathUtils.degToRad(23.43928)); // 赤道座標に変換

  return calculatePosition(
    THREE.MathUtils.radToDeg(Math.atan2(y, x)),
    THREE.MathUtils.radToDeg(Math.atan2(z, Math.hypot(x, y))),
    selectedDate,
    location,
    radius
  );
};

// 検索で選択された天体（星・星座・惑星・月・流星群）の方位角・高度を計算し、3D座標に変換する
export const calculateObjectPosition = (object, selectedDate, location, radius = 100) => {
  if (object.type === 'moon') return calculateMoonPosition(selectedDate, location, radius);
  if (object.type === 'planet') return calculatePlanetPosition(object, selectedDate, location, radius);
  const isConstellation = object.type === 'constellation';
  return calculatePosition(
    isConstellation ? object.right_ascension_center : object.right_ascension,
    isConstellation ? object.declination_center : object.declination,
    selectedDate,
    location,
    radius
  );
};

// 天球上の位置を、地平線に向かって distance だけ下にずらす
export const moveDownOnSky = (position, distance) => {
  const direction = position.clone().normalize();
  const down = new THREE.Vector3(0, -1, 0).addScaledVector(direction, direction.y).normalize();
  return position.clone().addScaledVector(down, distance);
};

// 太陽の黄経（観測日の春分点が基準、度）。係数は同書の第25章
const getSolarLongitudeOfDate = (t) => {
  const anomaly = THREE.MathUtils.degToRad(357.52911 + 35999.05029 * t); // 太陽の平均近点角
  return 280.46646 + 36000.76983 * t +
    (1.914602 - 0.004817 * t) * Math.sin(anomaly) + 0.019993 * Math.sin(2 * anomaly);
};

// 太陽の黄経（J2000.0、0〜360度）。流星群の時期の計算に使う
export const getSolarLongitude = (date) => {
  const t = getJulianCenturies(date);
  return THREE.MathUtils.euclideanModulo(getSolarLongitudeOfDate(t) - 1.39697 * t, 360); // 歳差を差し引く
};

// 太陽の方位角・高度を計算し、3D座標に変換する（視差は小さいため省略）
export const calculateSunPosition = (selectedDate, location, radius = 100) => {
  const t = getJulianCenturies(selectedDate);
  const longitude = THREE.MathUtils.degToRad(getSolarLongitudeOfDate(t));
  const obliquity = THREE.MathUtils.degToRad(23.4392911 - 0.0130042 * t);

  return toHorizontalPosition(
    THREE.MathUtils.radToDeg(Math.atan2(Math.sin(longitude) * Math.cos(obliquity), Math.cos(longitude))),
    THREE.MathUtils.radToDeg(Math.asin(Math.sin(longitude) * Math.sin(obliquity))),
    selectedDate,
    location,
    radius
  );
};
