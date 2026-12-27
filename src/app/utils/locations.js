// 観測地点として選べる都市（緯度・経度は度、北緯と東経が正）
export const CITIES = [
  { name: '札幌', latitude: 43.0621, longitude: 141.3544 },
  { name: '仙台', latitude: 38.2682, longitude: 140.8694 },
  { name: '東京', latitude: 35.6762, longitude: 139.6503 },
  { name: '名古屋', latitude: 35.1815, longitude: 136.9066 },
  { name: '大阪', latitude: 34.6937, longitude: 135.5023 },
  { name: '広島', latitude: 34.3853, longitude: 132.4553 },
  { name: '福岡', latitude: 33.5902, longitude: 130.4017 },
  { name: '那覇', latitude: 26.2124, longitude: 127.6809 },
];

export const DEFAULT_LOCATION = CITIES.find(({ name }) => name === '東京');
