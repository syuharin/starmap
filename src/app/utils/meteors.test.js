import * as THREE from 'three';
import { createMeteor, getActiveMeteorShower, moveOnSky } from './meteors';

describe('getActiveMeteorShower', () => {
  // 日時は IMO の 2027 Meteor Shower Calendar によるピーク
  test.each([
    ['2027-01-04T03:25:00Z', 'しぶんぎ座流星群'],
    ['2027-08-13T08:00:00Z', 'ペルセウス座流星群'],
    ['2027-12-14T15:00:00Z', 'ふたご座流星群'],
  ])('%s は %s のピーク', (date, name) => {
    const shower = getActiveMeteorShower(new Date(date));

    expect(shower.name).toBe(name);
    expect(shower.activity).toBeGreaterThan(0.95);
  });

  test('ピークから離れるほど活発さが下がる', () => {
    const getActivity = (date) => getActiveMeteorShower(new Date(date)).activity;

    expect(getActivity('2026-12-29T12:00:00Z')).toBeLessThan(getActivity('2027-01-02T12:00:00Z'));
    expect(getActivity('2027-01-10T12:00:00Z')).toBeLessThan(getActivity('2027-01-05T12:00:00Z'));
  });

  test.each(['2026-12-26T12:00:00Z', '2027-05-01T12:00:00Z'])('%s は活動中の流星群がない', (date) => {
    expect(getActiveMeteorShower(new Date(date))).toBeNull();
  });
});

describe('createMeteor', () => {
  test('流星は放射点から離れる向きに流れる', () => {
    const radiant = new THREE.Vector3(0.3, 0.8, -0.5).normalize();

    for (let i = 0; i < 100; i++) {
      const { bearing, distance, length } = createMeteor();
      const start = moveOnSky(radiant, distance, bearing);
      const end = moveOnSky(radiant, distance + length, bearing);

      expect(start.length()).toBeCloseTo(1, 6);
      expect(radiant.angleTo(start)).toBeCloseTo(distance, 6);
      expect(radiant.angleTo(end)).toBeCloseTo(distance + length, 6);
    }
  });
});
