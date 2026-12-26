import React, { useLayoutEffect, useRef, useState } from 'react';
import { Line } from '@react-three/drei';

// 日時に応じて動く線を表示するコンポーネント。points（Vector3 の配列）の数は変えられない
// drei の Line は points が変わるたびにシェーダーごと作り直して重いため、座標だけを書き換える
export const MovingLine = ({ points, segments = false, dashed = false, ...props }) => {
  const line = useRef(null);
  const [initialPoints] = useState(points);

  useLayoutEffect(() => {
    const { geometry } = line.current;
    const buffer = geometry.attributes.instanceStart.data; // 線分ごとの始点と終点
    const ends = segments ? points : points.slice(1).flatMap((point, i) => [points[i], point]);
    ends.forEach((point, i) => point.toArray(buffer.array, i * 3));
    buffer.needsUpdate = true;
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    if (dashed) line.current.computeLineDistances();
  }, [points, segments, dashed]);

  return <Line ref={line} points={initialPoints} segments={segments} dashed={dashed} {...props} />;
};
