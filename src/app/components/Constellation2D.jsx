import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

// 2Dキャンバスで星を描画するコンポーネント
const Star2D = ({ position, magnitude, name }) => {
  const canvasRef = useRef(null);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const size = Math.max(2, 8 - magnitude * 1.5);
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(position.x + canvas.width/2, -position.y + canvas.height/2, size, 0, Math.PI * 2);
    ctx.fill();
    
    if (name) {
      ctx.fillStyle = 'white';
      ctx.font = '12px Arial';
      ctx.fillText(name, position.x + canvas.width/2 + size + 2, -position.y + canvas.height/2);
    }
  }, [position, magnitude, name]);
  
  return <canvas ref={canvasRef} width={900} height={600} style={{ position: 'absolute', top: 0, left: 0 }} />;
};

// 2Dモードの星座表示コンポーネント（WebGLが使えない環境用）
export const Constellation2D = ({ constellationData }) => {
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', backgroundColor: 'black' }}>
      {constellationData.constellations.map(constellation =>
        constellation.stars.map(star => {
          const scale = 200;
          const position = {
            x: Math.cos(THREE.MathUtils.degToRad(star.right_ascension)) * scale,
            y: Math.sin(THREE.MathUtils.degToRad(star.declination)) * scale
          };

          return (
            <Star2D
              key={star.name}
              position={position}
              magnitude={star.magnitude}
              name={star.name}
            />
          );
        })
      )}
    </div>
  );
};
