import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { calculatePosition } from '../utils/astronomy';

// OrbitControlsは注視点の周りを回るため、注視点を原点に置き、
// カメラをごくわずかに離すことで「原点から見回す」視点を実現する
export const VIEW_DISTANCE = 0.1;
const MIN_FOV = 20;
const MAX_FOV = 90;

const getTouchDistance = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

// ホイール・ピンチ操作で視野角を変更するコンポーネント
export const FovZoom = () => {
  const { camera, gl } = useThree();

  useEffect(() => {
    const setFov = (fov) => {
      camera.fov = THREE.MathUtils.clamp(fov, MIN_FOV, MAX_FOV);
      camera.updateProjectionMatrix();
    };

    const handleWheel = (event) => {
      event.preventDefault();
      setFov(camera.fov + event.deltaY * 0.05);
    };

    let pinchDistance = null;

    // 指の本数が変わるたびに、ピンチの基準となる指の間隔を取り直す
    const handleTouchChange = ({ targetTouches }) => {
      pinchDistance = targetTouches.length === 2 ? getTouchDistance(targetTouches) : null;
    };

    const handleTouchMove = ({ targetTouches }) => {
      if (!pinchDistance) return;
      const distance = getTouchDistance(targetTouches);
      if (!distance) return;
      // 画面上の星の間隔が指の間隔と同じ比率で変わるようにする
      const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
      setFov(2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(halfFov) * pinchDistance / distance)));
      pinchDistance = distance;
    };

    const element = gl.domElement;
    element.addEventListener('wheel', handleWheel, { passive: false });
    element.addEventListener('touchstart', handleTouchChange, { passive: true });
    element.addEventListener('touchmove', handleTouchMove, { passive: true });
    element.addEventListener('touchend', handleTouchChange);
    element.addEventListener('touchcancel', handleTouchChange);
    return () => {
      element.removeEventListener('wheel', handleWheel);
      element.removeEventListener('touchstart', handleTouchChange);
      element.removeEventListener('touchmove', handleTouchMove);
      element.removeEventListener('touchend', handleTouchChange);
      element.removeEventListener('touchcancel', handleTouchChange);
    };
  }, [camera, gl]);

  return null;
};

const FOCUS_DURATION = 0.5; // フォーカス時の回転にかける秒数

// 視線方向を設定する（注視点が原点なので、カメラは視線の反対側に置く）
const setViewDirection = (camera, controls, azimuth, altitude) => {
  camera.position.set(
    -VIEW_DISTANCE * Math.sin(azimuth) * Math.cos(altitude),
    -VIEW_DISTANCE * Math.sin(altitude),
    VIEW_DISTANCE * Math.cos(azimuth) * Math.cos(altitude)
  );
  controls.update();
};

// カメラコントロールコンポーネント
export const CameraController = ({ focusedObject, selectedDate }) => {
  const { camera, controls } = useThree();
  const isInitialized = useRef(false);
  const transition = useRef(null);
  const previousFocus = useRef(null);

  // 初期視点の設定（北向き・仰角17度）
  useEffect(() => {
    if (!controls || isInitialized.current) return;
    setViewDirection(camera, controls, 0, THREE.MathUtils.degToRad(17));
    isInitialized.current = true;
  }, [camera, controls]);

  // ユーザーが操作を始めたらフォーカスの回転を中断する
  useEffect(() => {
    if (!controls) return;
    const cancelTransition = () => {
      transition.current = null;
    };
    controls.addEventListener('start', cancelTransition);
    return () => controls.removeEventListener('start', cancelTransition);
  }, [controls]);

  // 選択された天体への回転を開始する
  // 時間の早送り・巻き戻し中は空の動きが見えるよう、日時が変わっただけでは回転しない
  useEffect(() => {
    const previous = previousFocus.current;
    previousFocus.current = { focusedObject, controls };
    if (previous?.focusedObject === focusedObject && previous.controls === controls) return;

    transition.current = null;
    if (!focusedObject || !controls) return;

    const isStar = focusedObject.type === 'star';
    const { debug } = calculatePosition(
      isStar ? focusedObject.right_ascension : focusedObject.right_ascension_center,
      isStar ? focusedObject.declination : focusedObject.declination_center,
      selectedDate
    );

    const direction = camera.getWorldDirection(new THREE.Vector3());
    const fromAzimuth = Math.atan2(direction.x, -direction.z);
    const azimuthDelta = THREE.MathUtils.degToRad(debug.azimuth) - fromAzimuth;

    transition.current = {
      elapsed: 0,
      fromAzimuth,
      // 近い側に回るよう -π〜π に正規化する
      azimuthDelta: Math.atan2(Math.sin(azimuthDelta), Math.cos(azimuthDelta)),
      fromAltitude: Math.asin(THREE.MathUtils.clamp(direction.y, -1, 1)),
      toAltitude: THREE.MathUtils.degToRad(debug.altitude)
    };
  }, [focusedObject, selectedDate, camera, controls]);

  useFrame((_, delta) => {
    const current = transition.current;
    if (!current) return;

    current.elapsed += delta;
    const progress = THREE.MathUtils.smoothstep(current.elapsed, 0, FOCUS_DURATION);
    setViewDirection(
      camera,
      controls,
      current.fromAzimuth + current.azimuthDelta * progress,
      THREE.MathUtils.lerp(current.fromAltitude, current.toAltitude, progress)
    );
    if (progress >= 1) transition.current = null;
  });

  return null;
};
