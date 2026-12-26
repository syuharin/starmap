import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FOCUS_LABEL_GAP } from './CompassRose';
import { getMeteorShowerLabelPosition } from './MeteorShower';
import { getMoonLabelPosition } from './Moon';
import { calculatePosition } from '../utils/astronomy';
import { findVisibleLabels } from '../utils/labels';

const projected = new THREE.Vector3();

// 重なる星名のうち、選択中の星、月、流星群、明るい星の順に名前を優先して表示するコンポーネント
// 検索された天体のラベル（focusLabelRef）は常に表示し、それに重なる星名を隠す
export const StarLabelVisibility = ({ constellations, selectedDate, focusedObject, meteorShower, labelElements, focusLabelRef }) => {
  const stars = useMemo(() => {
    const isFocused = (star) => focusedObject?.type === 'star' && focusedObject.name === star.name;
    const moon = { name: '月', magnitude: -12.7, position: getMoonLabelPosition(selectedDate) };
    const showers = meteorShower
      ? [{ name: meteorShower.name, magnitude: -10, position: getMeteorShowerLabelPosition(meteorShower, selectedDate) }]
      : [];
    return constellations
      .flatMap(constellation => constellation.stars)
      .map(star => ({
        name: star.name,
        magnitude: star.magnitude,
        position: calculatePosition(star.right_ascension, star.declination, selectedDate).position
      }))
      .concat(moon, showers)
      .sort((a, b) => isFocused(b) - isFocused(a) || a.magnitude - b.magnitude);
  }, [constellations, selectedDate, focusedObject, meteorShower]);

  const focusPosition = useMemo(() => {
    if (!focusedObject) return null;
    const isStar = focusedObject.type === 'star';
    return calculatePosition(
      isStar ? focusedObject.right_ascension : focusedObject.right_ascension_center,
      isStar ? focusedObject.declination : focusedObject.declination_center,
      selectedDate
    ).position;
  }, [focusedObject, selectedDate]);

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
        focusedObject.type === 'star'
          ? { x: -width / 2, y: -height - FOCUS_LABEL_GAP }
          : { x: 0, y: 0 }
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
