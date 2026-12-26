import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { calculatePosition } from '../utils/astronomy';
import { findVisibleLabels } from '../utils/labels';

const projected = new THREE.Vector3();

// 重なる星名のうち、選択中の星と明るい星の名前を優先して表示するコンポーネント
export const StarLabelVisibility = ({ constellations, selectedDate, focusedObject, labelElements }) => {
  const stars = useMemo(() => {
    const isFocused = (star) => focusedObject?.type === 'star' && focusedObject.name === star.name;
    return constellations
      .flatMap(constellation => constellation.stars)
      .sort((a, b) => isFocused(b) - isFocused(a) || a.magnitude - b.magnitude)
      .map(star => ({
        name: star.name,
        position: calculatePosition(star.right_ascension, star.declination, selectedDate).position
      }));
  }, [constellations, selectedDate, focusedObject]);

  useFrame(({ camera, size }) => {
    camera.updateMatrixWorld();

    const labels = [];
    for (const { name, position } of stars) {
      const element = labelElements.current.get(name);
      projected.copy(position).project(camera);
      if (!element || projected.z > 1) continue; // カメラの後ろの星は対象外
      labels.push({
        element,
        x: (projected.x + 1) / 2 * size.width,
        y: (1 - projected.y) / 2 * size.height,
        width: element.offsetWidth,
        height: element.offsetHeight
      });
    }

    findVisibleLabels(labels).forEach((visible, i) => {
      labels[i].element.style.visibility = visible ? 'visible' : 'hidden';
    });
  });

  return null;
};
