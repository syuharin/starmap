import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FOCUS_LABEL_GAP, getFocusLabelPosition } from './CompassRose';
import { getMeteorShowerLabelPosition } from './MeteorShower';
import { getMoonLabelPosition } from './Moon';
import { PLANETS, calculatePlanetPosition, calculatePosition } from '../utils/astronomy';
import { findVisibleLabels } from '../utils/labels';

const projected = new THREE.Vector3();

// 重なる星名のうち、選択中の星・惑星、月、流星群、明るい星・惑星の順に名前を優先して表示するコンポーネント
// 検索された天体のラベル（focusLabelRef）は常に表示し、それに重なる星名を隠す
export const StarLabelVisibility = ({ constellations, selectedDate, location, focusedObject, meteorShower, labelElements, focusLabelRef }) => {
  const stars = useMemo(() => {
    const isFocused = (star) => ['star', 'planet'].includes(focusedObject?.type) && focusedObject.name === star.name;
    const moon = { name: '月', magnitude: -12.7, position: getMoonLabelPosition(selectedDate, location) };
    const planets = PLANETS.map(planet => ({
      name: planet.name,
      magnitude: planet.magnitude,
      position: calculatePlanetPosition(planet, selectedDate, location).position
    }));
    const showers = meteorShower
      ? [{ name: meteorShower.name, magnitude: -10, position: getMeteorShowerLabelPosition(meteorShower, selectedDate, location) }]
      : [];
    return constellations
      .flatMap(constellation => constellation.stars)
      .map(star => ({
        name: star.name,
        magnitude: star.magnitude,
        position: calculatePosition(star.right_ascension, star.declination, selectedDate, location).position
      }))
      .concat(moon, planets, showers)
      .sort((a, b) => isFocused(b) - isFocused(a) || a.magnitude - b.magnitude);
  }, [constellations, selectedDate, location, focusedObject, meteorShower]);

  const focusPosition = useMemo(
    () => focusedObject && getFocusLabelPosition(focusedObject, selectedDate, location),
    [focusedObject, selectedDate, location]
  );

  useFrame(({ camera, size }) => {
    camera.updateMatrixWorld();

    const labels = [];
    // 天体の画面上の位置を基準に、ラベルの矩形を追加する（カメラの後ろにあるものは対象外）
    const addLabel = (element, position, getOffset) => {
      projected.copy(position).project(camera);
      if (!element || projected.z > 1) return;
      const width = element.offsetWidth;
      const height = element.offsetHeight;
      const offset = getOffset(width, height);
      labels.push({
        element,
        x: (projected.x + 1) / 2 * size.width + offset.x,
        y: (1 - projected.y) / 2 * size.height + offset.y,
        width,
        height
      });
    };

    if (focusPosition) {
      addLabel(focusLabelRef.current, focusPosition, (width, height) => (
        focusedObject.type === 'constellation'
          ? { x: 0, y: 0 }
          : { x: -width / 2, y: -height - FOCUS_LABEL_GAP }
      ));
    }
    for (const { name, position } of stars) {
      addLabel(labelElements.current.get(name), position, () => ({ x: 0, y: 0 }));
    }

    findVisibleLabels(labels).forEach((visible, i) => {
      labels[i].element.style.visibility = visible ? 'visible' : 'hidden';
    });
  });

  return null;
};
