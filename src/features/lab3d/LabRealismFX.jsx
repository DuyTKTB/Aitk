/* ============================================================
   LabRealismFX.jsx — HỆ THỐNG ĐỒ HỌA CHẤT LỎNG, ÁNH SÁNG STUDIO &
   HIỆU ỨNG PHẢN ỨNG HÓA HỌC CHÂN THỰC (WebGL / R3F v3)
   - LabStudioEnvironment: IBL tự re-bake khi đổi chế độ sáng/tối/cyber
   - RealisticLiquid: không xung đột double-transmission, hình nón bình
     tam giác biến thiên mượt không tạo lại buffer, sôi bọt khi >=80°C,
     vẩn đục kết tủa (turbidity), phân lớp este hóa (topLayer), quầng chuẩn độ
   - RealisticPourEffect: chai nghiêng + dòng parabol + bọt bắn + gợn sóng
   - PrecipitateVFX: tinh thể kết tủa lơ lửng + lắng đáy chuẩn baseY
   - GasPlumeVFX: khói NO2 nâu đỏ, SO2 xám trắng, H2S vàng lục, O2, hơi nóng
   - SilverMirrorVFX: lớp gương bạc kim loại phản chiếu phủ thành bình (Tollens)
   - CarbonSnakeVFX: cột than đen xốp dâng trào (Đường + H2SO4 đặc)
   - SodiumFizzVFX: mẩu Natri chạy trên mặt nước + tia lửa cam (Tủ hút an toàn)
   ============================================================ */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';

/* ---------- 1. MÔI TRƯỜNG PHẢN CHIẾU STUDIO (TỰ RE-BAKE KHI ĐỔI LIGHTMODE) ---------- */
export function LabStudioEnvironment({ lightMode = 'day' }) {
  const isDark = lightMode === 'dark';
  const isCyber = lightMode === 'cyber';
  const topIntensity = isDark ? 0.35 : isCyber ? 1.35 : 2.3;
  const sideIntensity = isDark ? 0.28 : isCyber ? 1.15 : 1.75;

  return (
    <Environment key={lightMode} resolution={256} frames={1}>
      <Lightformer
        form="rect"
        intensity={topIntensity}
        color={isCyber ? '#dbeafe' : '#ffffff'}
        position={[0, 5, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[9, 3.2, 1]}
      />
      <Lightformer
        form="rect"
        intensity={topIntensity * 0.85}
        color="#f8fafc"
        position={[0, 4.5, -3]}
        rotation={[Math.PI / 2.4, 0, 0]}
        scale={[8, 1.8, 1]}
      />
      <Lightformer
        form="rect"
        intensity={sideIntensity}
        color={isCyber ? '#60a5fa' : '#e0f2fe'}
        position={[-6, 2.2, 1.5]}
        rotation={[0, Math.PI / 2, 0]}
        scale={[5, 3.2, 1]}
      />
      <Lightformer
        form="rect"
        intensity={sideIntensity * 0.9}
        color={isCyber ? '#a78bfa' : '#fef3c7'}
        position={[6, 2.2, 1.5]}
        rotation={[0, -Math.PI / 2, 0]}
        scale={[5, 3.2, 1]}
      />
      <Lightformer
        form="ring"
        intensity={isDark ? 0.45 : 1.25}
        color="#e0f2fe"
        position={[0, 2.2, -5.5]}
        scale={[4.5, 4.5, 1]}
      />
      <Lightformer
        form="rect"
        intensity={isDark ? 0.12 : 0.45}
        color="#cbd5e1"
        position={[0, -3, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[10, 10, 1]}
      />
    </Environment>
  );
}

/* ---------- 2. CHẤT LỎNG CHÂN THỰC (KHÔNG XUNG ĐỘT TRANSMISSION, HỖ TRỢ SÔI / ĐỤC / PHÂN LỚP) ---------- */
export function RealisticLiquid({
  radiusBottom = 0.075,
  radiusTopAtMax = null,
  maxH = 0.22,
  baseY = 0.014,
  fill = 0,
  color = '#dbeafe',
  bubbles = false,
  gasType = null,
  stir = false,
  pouring = false,
  reactionFx = null,
  temp = 25,
  turbidity = null,
  topLayer = null,
}) {
  const groupRef = useRef();
  const bodyRef = useRef();
  const bodyMatRef = useRef();
  const surfaceRef = useRef();
  const surfaceMatRef = useRef();
  const rimRef = useRef();
  const foamRef = useRef();
  const swirlRef = useRef();
  const titrationRef = useRef();
  const bubblesRef = useRef();
  const turbidRef = useRef();
  const topLayerRef = useRef();

  const currentFillRef = useRef(Math.max(0.01, fill));
  const currentColorRef = useRef(new THREE.Color(color || '#dbeafe'));
  const targetColor = useMemo(() => new THREE.Color(color || '#dbeafe'), [color]);

  const isConical = radiusTopAtMax != null && Math.abs(radiusTopAtMax - radiusBottom) > 0.004;
  const rBottom = radiusBottom * 0.94;
  const rTopMax = (radiusTopAtMax ?? radiusBottom) * 0.94;

  // Geometry đơn vị tái sử dụng 1 lần duy nhất (với bình nón cập nhật đỉnh mượt theo mực nước, không tạo lại buffer)
  const { bodyGeo, baseCoords } = useMemo(() => {
    const g = new THREE.CylinderGeometry(1, 1, 1, 36, 1, false);
    const pos = g.attributes.position;
    const coords = new Float32Array(pos.array.length);
    coords.set(pos.array);
    return { bodyGeo: g, baseCoords: coords };
  }, []);
  useEffect(() => () => bodyGeo.dispose(), [bodyGeo]);

  const seeds = useMemo(() => Array.from({ length: 24 }, (_, i) => ({
    a: (i / 24) * Math.PI * 2 + (i % 3) * 0.41,
    r: (0.14 + ((i * 37) % 100) / 130) * Math.min(rBottom, rTopMax) * 0.85,
    t: i / 24,
    spd: 0.85 + (i % 5) * 0.25,
    sz: 0.65 + (i % 4) * 0.24,
  })), [rBottom, rTopMax]);

  const foamSeeds = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    const rr = 0.32 + (i % 3) * 0.22;
    return { x: Math.cos(a) * rr, z: Math.sin(a) * rr, s: 0.7 + (i % 4) * 0.24 };
  }), []);

  const isBoiling = temp >= 80;
  const bubbleBaseSize = gasType === 'CO2' || gasType === 'O2' ? 0.0066 : isBoiling ? 0.006 : gasType === 'H2' ? 0.0046 : 0.0054;
  const isClearWater = ['#eef6fc', '#dfe9f3', '#f3f7fb', '#eef4fa', '#f4f7fa', '#f5f8fa', '#f8fafc', '#f2f6fb', '#f1f5f9'].includes(color);

  useFrame((state, dt) => {
    const step = Math.min(dt, 0.06);
    const t = state.clock.elapsedTime;

    // 1. Mực nước dâng / hạ mượt mà
    const targetF = Math.max(0, Math.min(1, fill));
    currentFillRef.current = THREE.MathUtils.lerp(currentFillRef.current, targetF, Math.min(1, step * 5.4));
    const f = Math.max(0.015, currentFillRef.current);
    const h = f * maxH;
    const rTop = isConical ? THREE.MathUtils.lerp(rBottom, rTopMax, f) : rBottom;

    // Cập nhật bán kính hình trụ/hình nón mượt trực tiếp trên vertex buffer
    const posAttr = bodyGeo.attributes.position;
    const arr = posAttr.array;
    for (let i = 0; i < arr.length; i += 3) {
      const y0 = baseCoords[i + 1];
      const rad = y0 > 0 ? rTop : rBottom;
      arr[i] = baseCoords[i] * rad;
      arr[i + 2] = baseCoords[i + 2] * rad;
    }
    posAttr.needsUpdate = true;

    // 2. Pha màu khuếch tán mượt
    currentColorRef.current.lerp(targetColor, Math.min(1, step * 3.5));
    if (bodyMatRef.current) bodyMatRef.current.color.copy(currentColorRef.current);
    if (surfaceMatRef.current) surfaceMatRef.current.color.copy(currentColorRef.current);

    if (bodyRef.current) {
      bodyRef.current.position.y = baseY + h / 2;
      bodyRef.current.scale.set(1, Math.max(0.016, h), 1);
    }
    if (surfaceRef.current) {
      surfaceRef.current.position.y = baseY + h + 0.001;
      const waveAmp = pouring ? 0.065 : isBoiling ? 0.036 : stir ? 0.045 : 0.006;
      const waveFreq = pouring ? 16 : isBoiling ? 14 : stir ? 11 : 1.8;
      surfaceRef.current.rotation.set(-Math.PI / 2 + Math.sin(t * waveFreq) * waveAmp, 0, Math.cos(t * (waveFreq - 2)) * waveAmp);
      const scaleR = rTop / rBottom;
      surfaceRef.current.scale.set(scaleR, scaleR, 1);
    }
    if (rimRef.current) {
      rimRef.current.position.y = baseY + h + 0.002;
      const scaleR = rTop / rBottom;
      rimRef.current.scale.set(scaleR, scaleR, 1);
    }
    if (groupRef.current && stir) {
      groupRef.current.rotation.y += step * 5.8;
    }

    // 3. Lớp phân tầng chất lỏng không tan (Etyl axetat nổi trên mặt nước)
    if (topLayerRef.current) {
      topLayerRef.current.visible = Boolean(topLayer && fill > 0.04);
      if (topLayer && fill > 0.04) {
        const layerH = Math.min(0.022, h * 0.22);
        topLayerRef.current.position.y = baseY + h - layerH * 0.35;
        const sc = rTop / rBottom;
        topLayerRef.current.scale.set(sc * 0.985, layerH, sc * 0.985);
      }
    }

    // 4. Hiệu ứng vẩn đục (Turbidity) khi mới xuất hiện kết tủa trắng / vàng
    if (turbidRef.current) {
      const age = turbidity?.startedAt ? (Date.now() - turbidity.startedAt) / 1000 : 99;
      const activeTurbid = Boolean(turbidity && age < 8);
      turbidRef.current.visible = activeTurbid;
      if (activeTurbid) {
        const fade = age < 1.2 ? age / 1.2 : Math.max(0.18, 1 - (age - 1.2) / 9);
        turbidRef.current.position.y = baseY + h * 0.48;
        const sc = (rTop + rBottom) / (2 * rBottom) * 0.94;
        turbidRef.current.scale.set(sc, Math.max(0.015, h * 0.92), sc);
        if (turbidRef.current.material) turbidRef.current.material.opacity = fade * 0.42;
      }
    }

    // 5. Bọt khí sủi / bọt sôi
    const showBubbles = Boolean(bubbles || gasType || isBoiling);
    if (bubblesRef.current) {
      bubblesRef.current.visible = showBubbles;
      if (showBubbles) {
        const speedBoost = gasType === 'O2' ? 2.45 : gasType === 'CO2' ? 1.7 : gasType === 'H2' ? 1.95 : isBoiling ? 1.85 : 1.1;
        for (let i = 0; i < seeds.length; i++) {
          const m = bubblesRef.current.children[i];
          if (!m) continue;
          const s = seeds[i];
          s.t += step * s.spd * speedBoost;
          if (s.t > 1) s.t = 0;
          const y = baseY + 0.006 + s.t * Math.max(0.02, h - 0.008);
          const radialLimit = isConical ? THREE.MathUtils.lerp(1, rTop / rBottom, s.t) : 1;
          const wobble = Math.sin(t * 8 + i) * 0.0035;
          m.position.set(
            Math.cos(s.a) * s.r * radialLimit + wobble,
            y,
            Math.sin(s.a) * s.r * radialLimit - wobble
          );
          m.scale.setScalar(s.sz * (0.45 + s.t * 0.85));
        }
      }
    }

    // 6. Lớp bọt bề mặt khi sủi khí / sôi / đang rót
    if (foamRef.current) {
      const showFoam = Boolean(gasType || pouring || isBoiling);
      foamRef.current.visible = showFoam;
      if (showFoam) {
        foamRef.current.position.y = baseY + h + 0.004;
        const foamScale = (rTop / rBottom) * (gasType === 'O2' ? 1.18 : 0.96);
        foamRef.current.scale.set(foamScale, gasType === 'O2' ? 1.5 : 0.92, foamScale);
        foamRef.current.rotation.y = t * 1.5;
      }
    }

    // 7. Quầng màu chuẩn độ tại mặt thoáng khi nhỏ giọt từ Burette
    if (titrationRef.current) {
      const isTit = reactionFx?.kind === 'titration';
      const age = isTit && reactionFx?.ts ? (Date.now() - reactionFx.ts) / 1000 : 99;
      if (age < 1.8) {
        titrationRef.current.visible = true;
        const p = age / 1.8;
        titrationRef.current.position.y = baseY + h - 0.008 - p * 0.024;
        const sc = (0.2 + p * 0.72) * (rTop / rBottom);
        titrationRef.current.scale.set(sc, 0.25 + p * 0.4, sc);
        if (titrationRef.current.material) titrationRef.current.material.opacity = (1 - p) * 0.78;
      } else {
        titrationRef.current.visible = false;
      }
    }

    // 8. Đám mây màu khuếch tán khi có phản ứng mới
    if (swirlRef.current) {
      const age = reactionFx?.ts && reactionFx?.kind !== 'titration' ? (Date.now() - reactionFx.ts) / 1000 : 99;
      if (age < 2.6) {
        swirlRef.current.visible = true;
        const p = age / 2.6;
        swirlRef.current.position.y = baseY + h * (0.35 + p * 0.35);
        swirlRef.current.rotation.y = t * 3.8;
        const sc = (0.35 + p * 0.82) * (rTop / rBottom);
        swirlRef.current.scale.set(sc, 0.5 + p * 0.65, sc);
        if (swirlRef.current.material) swirlRef.current.material.opacity = (1 - p) * 0.58;
      } else {
        swirlRef.current.visible = false;
      }
    }
  });

  if (fill <= 0.001) return null;

  const bubbleColor = gasType === 'NO2' ? '#b45309'
    : gasType === 'H2S' ? '#d9f99d'
    : gasType === 'SO2' ? '#cbd5e1'
    : gasType === 'O2' ? '#e0f2fe'
    : '#ffffff';

  return (
    <group ref={groupRef}>
      {/* Khối chất lỏng bóng trong suốt (KHÔNG dùng transmission để hiển thị rõ qua thành kính) */}
      <mesh ref={bodyRef} geometry={bodyGeo} position={[0, baseY + (fill * maxH) / 2, 0]} scale={[1, Math.max(0.016, fill * maxH), 1]}>
        <meshPhysicalMaterial
          ref={bodyMatRef}
          color={color}
          transparent
          opacity={isClearWater ? 0.46 : 0.84}
          roughness={0.07}
          metalness={0.02}
          clearcoat={1}
          clearcoatRoughness={0.05}
          ior={1.333}
          envMapIntensity={1.35}
          depthWrite={false}
        />
      </mesh>

      {/* Lớp vẩn đục lơ lửng khi tạo kết tủa mịn (BaSO4, AgCl, CaCO3, S) */}
      <mesh ref={turbidRef} visible={false}>
        <cylinderGeometry args={[rBottom * 0.94, rBottom * 0.94, 1, 24]} />
        <meshStandardMaterial
          color={turbidity?.color || '#f8fafc'}
          transparent
          opacity={0.35}
          roughness={0.92}
          depthWrite={false}
        />
      </mesh>

      {/* Lớp chất lỏng nhẹ nổi phía trên (Este Etyl axetat tách lớp) */}
      <mesh ref={topLayerRef} visible={false}>
        <cylinderGeometry args={[rBottom, rBottom, 1, 32]} />
        <meshPhysicalMaterial
          color={topLayer?.color || '#fef08a'}
          transparent
          opacity={0.86}
          roughness={0.08}
          clearcoat={1}
        />
      </mesh>

      {/* Mặt thoáng nước */}
      <mesh ref={surfaceRef} position={[0, baseY + fill * maxH + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[rBottom, 36]} />
        <meshPhysicalMaterial
          ref={surfaceMatRef}
          color={color}
          transparent
          opacity={isClearWater ? 0.56 : 0.9}
          roughness={0.04}
          metalness={0.04}
          clearcoat={1}
          clearcoatRoughness={0.02}
          envMapIntensity={1.75}
        />
      </mesh>

      {/* Viền lõm mao dẫn (Meniscus) */}
      <mesh ref={rimRef} position={[0, baseY + fill * maxH + 0.002, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[rBottom * 0.985, 0.002, 8, 36]} />
        <meshStandardMaterial color="#ffffff" emissive="#e0f2fe" emissiveIntensity={0.45} transparent opacity={0.68} />
      </mesh>

      {/* Bọt khí sủi / sôi (không dùng transmission -> siêu mượt & rõ nét) */}
      <group ref={bubblesRef} visible={false}>
        {seeds.map((_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[bubbleBaseSize, 8, 8]} />
            <meshStandardMaterial
              color={bubbleColor}
              emissive={bubbleColor}
              emissiveIntensity={0.28}
              roughness={0.12}
              transparent
              opacity={0.85}
            />
          </mesh>
        ))}
      </group>

      {/* Lớp bọt bề mặt */}
      <group ref={foamRef} visible={false}>
        {foamSeeds.map((fs, i) => (
          <mesh key={i} position={[fs.x * rBottom * 0.72, 0, fs.z * rBottom * 0.72]}>
            <sphereGeometry args={[0.0085 * fs.s, 8, 8]} />
            <meshStandardMaterial
              color={gasType === 'NO2' ? '#d97706' : '#f8fafc'}
              roughness={0.35}
              transparent
              opacity={0.78}
            />
          </mesh>
        ))}
      </group>

      {/* Quầng màu chuẩn độ Burette */}
      <mesh ref={titrationRef} visible={false}>
        <sphereGeometry args={[rBottom * 0.75, 16, 12]} />
        <meshStandardMaterial
          color={reactionFx?.color || '#ec4899'}
          emissive={reactionFx?.color || '#ec4899'}
          emissiveIntensity={0.75}
          transparent
          opacity={0.7}
          depthWrite={false}
        />
      </mesh>

      {/* Đám mây khuếch tán khi phản ứng vừa kích hoạt */}
      <mesh ref={swirlRef} visible={false}>
        <torusKnotGeometry args={[rBottom * 0.4, rBottom * 0.13, 32, 8, 2, 3]} />
        <meshStandardMaterial
          color={reactionFx?.color || color}
          emissive={reactionFx?.color || color}
          emissiveIntensity={0.65}
          transparent
          opacity={0.55}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/* ---------- 3. HIỆU ỨNG RÓT NƯỚC CHUẨN VẬT LÝ ---------- */
export function RealisticPourEffect({
  active = false,
  color = '#cfe3f2',
  topY = 0.27,
  surfaceY = 0.08,
  vesselRadius = 0.075,
}) {
  const bottleRef = useRef();
  const streamMatRef = useRef();
  const splashRef = useRef();
  const ripple1Ref = useRef();
  const ripple2Ref = useRef();
  const elapsedRef = useRef(0);

  const streamGeo = useMemo(() => {
    const startX = vesselRadius + 0.07;
    const startY = topY + 0.085;
    const endY = Math.max(0.03, Math.min(topY - 0.02, surfaceY));
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(startX, startY, 0),
      new THREE.Vector3(startX * 0.56, startY - 0.015, 0),
      new THREE.Vector3(startX * 0.2, (startY + endY) * 0.55, 0),
      new THREE.Vector3(0.004, endY, 0),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.0052, 10, false);
  }, [topY, surfaceY, vesselRadius]);

  useEffect(() => () => streamGeo.dispose(), [streamGeo]);

  const drops = useMemo(() => Array.from({ length: 14 }, (_, i) => ({
    a: (i / 14) * Math.PI * 2 + 0.2,
    spd: 0.85 + (i % 4) * 0.25,
    phase: i / 14,
    reach: 0.02 + (i % 3) * 0.011,
  })), []);

  useFrame((state, dt) => {
    if (!active) {
      elapsedRef.current = 0;
      return;
    }
    elapsedRef.current += dt;
    const t = state.clock.elapsedTime;

    if (bottleRef.current) {
      const tilt = Math.min(1, elapsedRef.current * 4.5);
      bottleRef.current.rotation.z = THREE.MathUtils.lerp(0.15, 1.88, tilt) + Math.sin(t * 7) * 0.025;
      bottleRef.current.position.y = topY + 0.145 - tilt * 0.025;
    }

    if (streamMatRef.current) {
      streamMatRef.current.opacity = 0.74 + Math.sin(t * 28) * 0.12;
    }

    const impactY = Math.max(0.03, Math.min(topY - 0.02, surfaceY));
    if (splashRef.current) {
      for (let i = 0; i < drops.length; i++) {
        const m = splashRef.current.children[i];
        if (!m) continue;
        const d = drops[i];
        const p = (t * 2.8 * d.spd + d.phase) % 1;
        const r = p * d.reach;
        const dy = Math.sin(p * Math.PI) * 0.03;
        m.position.set(Math.cos(d.a) * r, impactY + dy, Math.sin(d.a) * r);
        m.scale.setScalar((1 - p * 0.7) * 0.9);
      }
    }

    if (ripple1Ref.current) {
      const p1 = (t * 2.1) % 1;
      ripple1Ref.current.position.y = impactY + 0.002;
      ripple1Ref.current.scale.setScalar(0.18 + p1 * 0.82);
      ripple1Ref.current.material.opacity = (1 - p1) * 0.72;
    }
    if (ripple2Ref.current) {
      const p2 = (t * 2.1 + 0.5) % 1;
      ripple2Ref.current.position.y = impactY + 0.002;
      ripple2Ref.current.scale.setScalar(0.18 + p2 * 0.82);
      ripple2Ref.current.material.opacity = (1 - p2) * 0.72;
    }
  });

  if (!active) return null;

  return (
    <group>
      <group ref={bottleRef} position={[vesselRadius + 0.115, topY + 0.14, 0]}>
        <mesh>
          <cylinderGeometry args={[0.032, 0.034, 0.11, 18]} />
          <meshPhysicalMaterial color="#e2eef8" transparent opacity={0.34} roughness={0.05} clearcoat={1} envMapIntensity={1.6} />
        </mesh>
        <mesh position={[0, -0.01, 0]}>
          <cylinderGeometry args={[0.027, 0.029, 0.072, 16]} />
          <meshPhysicalMaterial color={color} transparent opacity={0.85} roughness={0.08} />
        </mesh>
        <mesh position={[0, 0.068, 0]}>
          <cylinderGeometry args={[0.013, 0.019, 0.036, 14]} />
          <meshPhysicalMaterial color="#e2eef8" transparent opacity={0.44} roughness={0.06} />
        </mesh>
      </group>

      <mesh geometry={streamGeo}>
        <meshPhysicalMaterial
          ref={streamMatRef}
          color={color}
          emissive={color}
          emissiveIntensity={0.14}
          transparent
          opacity={0.8}
          roughness={0.05}
          clearcoat={1}
        />
      </mesh>

      <group ref={splashRef}>
        {drops.map((_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.0042, 8, 8]} />
            <meshStandardMaterial color={color} transparent opacity={0.88} roughness={0.1} />
          </mesh>
        ))}
      </group>

      <mesh ref={ripple1Ref} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[vesselRadius * 0.7, 0.0022, 8, 32]} />
        <meshStandardMaterial color="#ffffff" emissive="#e0f2fe" emissiveIntensity={0.45} transparent opacity={0.65} />
      </mesh>
      <mesh ref={ripple2Ref} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[vesselRadius * 0.7, 0.002, 8, 32]} />
        <meshStandardMaterial color="#ffffff" emissive="#e0f2fe" emissiveIntensity={0.45} transparent opacity={0.65} />
      </mesh>
    </group>
  );
}

/* ---------- 4. KẾT TỦA RƠI XOÁY LẤP LÁNH & ĐÁY LẮNG CHUẨN BASEY ---------- */
export function PrecipitateVFX({
  radius = 0.075,
  color = '#f8fafc',
  formula = '',
  index = 0,
  liquidHeight = 0.14,
  baseY = 0.015,
}) {
  const flakesRef = useRef();
  const isGoldenRain = formula === 'PbI2';
  const isMetallic = formula === 'Cu' || formula === 'Ag';

  const flakes = useMemo(() => Array.from({ length: isGoldenRain ? 34 : 20 }, (_, i) => ({
    a: (i / 24) * Math.PI * 2 + (i % 5) * 0.37,
    r: (0.1 + ((i * 29) % 100) / 120) * radius * 0.78,
    t: i / (isGoldenRain ? 34 : 20),
    spd: isGoldenRain ? 0.18 + (i % 4) * 0.05 : 0.24 + (i % 4) * 0.06,
    sz: Math.min(radius * 0.14, isGoldenRain ? 0.0055 : 0.0064),
  })), [radius, isGoldenRain]);

  useFrame((state, dt) => {
    if (!flakesRef.current) return;
    const t = state.clock.elapsedTime;
    const maxY = Math.max(0.04, liquidHeight);
    for (let i = 0; i < flakes.length; i++) {
      const m = flakesRef.current.children[i];
      if (!m) continue;
      const fl = flakes[i];
      fl.t = (fl.t + dt * fl.spd) % 1;
      const y = baseY + 0.006 + (1 - fl.t) * maxY;
      const swirlA = fl.a + t * (isGoldenRain ? 0.85 : 0.45);
      m.position.set(Math.cos(swirlA) * fl.r, y, Math.sin(swirlA) * fl.r);
      m.rotation.set(t * 2 + i, t * 1.5, i);
    }
  });

  return (
    <group>
      <group ref={flakesRef}>
        {flakes.map((fl, i) => (
          <mesh key={i}>
            {isGoldenRain ? (
              <cylinderGeometry args={[fl.sz, fl.sz, 0.0014, 6]} />
            ) : (
              <dodecahedronGeometry args={[fl.sz, 0]} />
            )}
            <meshStandardMaterial
              color={color}
              emissive={isGoldenRain ? '#facc15' : '#000000'}
              emissiveIntensity={isGoldenRain ? 0.45 : 0}
              metalness={isGoldenRain || isMetallic ? 0.88 : 0.08}
              roughness={isGoldenRain || isMetallic ? 0.16 : 0.78}
              transparent
              opacity={0.92}
            />
          </mesh>
        ))}
      </group>

      <mesh position={[0, baseY + index * 0.008, 0]} scale={[1, 0.24, 1]}>
        <sphereGeometry args={[radius * 0.88, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color={color}
          metalness={isGoldenRain || isMetallic ? 0.8 : 0.04}
          roughness={isGoldenRain || isMetallic ? 0.24 : 0.9}
          transparent
          opacity={0.95}
        />
      </mesh>
    </group>
  );
}

/* ---------- 5. KHÓI KHÍ PHẢN ỨNG (NO2, SO2, H2S, O2, H2, HƠI NƯỚC NÓNG) ---------- */
export function GasPlumeVFX({ active = false, topY = 0.27, radius = 0.055, gasType = null }) {
  const ref = useRef();
  const puffs = useMemo(() => Array.from({ length: 12 }, (_, i) => ({
    x: (Math.sin(i * 7.3) * 0.5) * radius,
    z: (Math.cos(i * 5.9) * 0.5) * radius,
    t: i / 12,
    spd: 0.48 + (i % 4) * 0.12,
  })), [radius]);

  useFrame((state, dt) => {
    if (!active || !ref.current) return;
    const time = state.clock.elapsedTime;
    for (let i = 0; i < puffs.length; i++) {
      const m = ref.current.children[i];
      if (!m) continue;
      puffs[i].t = (puffs[i].t + dt * puffs[i].spd) % 1;
      const p = puffs[i].t;
      m.position.set(
        puffs[i].x * (1 + p * 1.4) + Math.sin(time * 2.5 + i) * 0.012,
        topY + p * 0.25,
        puffs[i].z * (1 + p * 1.4) + Math.cos(time * 2.1 + i) * 0.012
      );
      m.scale.setScalar(0.55 + p * 1.65);
      m.material.opacity = (1 - p) * (gasType === 'NO2' ? 0.52 : gasType === 'SO2' ? 0.4 : 0.28);
    }
  });

  if (!active) return null;
  const plumeColor = gasType === 'NO2' ? '#b45309'
    : gasType === 'H2S' ? '#bef264'
    : gasType === 'SO2' ? '#cbd5e1'
    : gasType === 'O2' ? '#e0f2fe'
    : '#f1f5f9';

  return (
    <group ref={ref}>
      {puffs.map((_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[Math.min(0.024, radius * 0.55), 10, 10]} />
          <meshStandardMaterial color={plumeColor} transparent opacity={0.3} depthWrite={false} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- 6. HIỆU ỨNG TRÁNG GƯƠNG BẠC (SILVER MIRROR — TOLLENS) ---------- */
export function SilverMirrorVFX({ active = false, radiusBottom = 0.075, radiusTop = null, height = 0.13, baseY = 0.016 }) {
  const matRef = useRef();
  const rTop = radiusTop ?? radiusBottom;

  useFrame((_, dt) => {
    if (!matRef.current) return;
    const targetOp = active ? 0.88 : 0;
    matRef.current.opacity = THREE.MathUtils.lerp(matRef.current.opacity, targetOp, Math.min(1, dt * 1.8));
  });

  if (!active) return null;

  return (
    <mesh position={[0, baseY + height / 2, 0]}>
      <cylinderGeometry args={[rTop * 0.965, radiusBottom * 0.965, height, 32, 1, true]} />
      <meshStandardMaterial
        ref={matRef}
        color="#f1f5f9"
        metalness={0.97}
        roughness={0.06}
        envMapIntensity={2.3}
        transparent
        opacity={0.1}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

/* ---------- 7. HIỆU ỨNG RẮN ĐEN CACBON (SUCROSE + H2SO4 ĐẶC) ---------- */
export function CarbonSnakeVFX({ active = false, baseY = 0.02, radius = 0.05 }) {
  const grpRef = useRef();
  const growRef = useRef(0.05);

  const segments = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    const p = i / 13;
    return {
      x: Math.sin(p * 3.8) * radius * 0.32,
      y: p * 0.28,
      z: Math.cos(p * 3.2) * radius * 0.25,
      r: radius * (0.68 - p * 0.26),
    };
  }), [radius]);

  useFrame((_, dt) => {
    if (!active || !grpRef.current) {
      growRef.current = 0.05;
      return;
    }
    growRef.current = Math.min(1, growRef.current + dt * 0.34);
    grpRef.current.scale.set(1, growRef.current, 1);
  });

  if (!active) return null;

  return (
    <group ref={grpRef} position={[0, baseY, 0]} scale={[1, 0.05, 1]}>
      {segments.map((s, idx) => (
        <mesh key={idx} position={[s.x, s.y, s.z]} castShadow>
          <dodecahedronGeometry args={[s.r, 1]} />
          <meshStandardMaterial color="#18181b" roughness={0.95} metalness={0.05} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- 8. HIỆU ỨNG NATRI CHẠY TRÊN MẶT NƯỚC + TIA LỬA (TỦ HÚT AN TOÀN) ---------- */
export function SodiumFizzVFX({ active = false, surfaceY = 0.09, radius = 0.065 }) {
  const beadRef = useRef();
  const sparksRef = useRef();

  const sparks = useMemo(() => Array.from({ length: 12 }, (_, i) => ({
    a: (i / 12) * Math.PI * 2,
    spd: 1.5 + (i % 4) * 0.55,
    phase: i / 12,
  })), []);

  useFrame((state) => {
    if (!active) return;
    const t = state.clock.elapsedTime;
    const bx = Math.sin(t * 4.3) * radius * 0.58;
    const bz = Math.cos(t * 3.7) * radius * 0.58;
    if (beadRef.current) {
      beadRef.current.position.set(bx, surfaceY + 0.005, bz);
    }
    if (sparksRef.current) {
      for (let i = 0; i < sparks.length; i++) {
        const m = sparksRef.current.children[i];
        if (!m) continue;
        const s = sparks[i];
        const p = (t * s.spd + s.phase) % 1;
        const reach = p * 0.042;
        const dy = Math.sin(p * Math.PI) * 0.055;
        m.position.set(bx + Math.cos(s.a + t) * reach, surfaceY + 0.008 + dy, bz + Math.sin(s.a + t) * reach);
        m.scale.setScalar((1 - p) * 1.1);
      }
    }
  });

  if (!active) return null;

  return (
    <group>
      <mesh ref={beadRef} position={[0, surfaceY + 0.005, 0]}>
        <sphereGeometry args={[0.0085, 14, 14]} />
        <meshStandardMaterial color="#e2e8f0" emissive="#fb923c" emissiveIntensity={1.6} metalness={0.85} roughness={0.18} />
      </mesh>
      <group ref={sparksRef}>
        {sparks.map((_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.0032, 6, 6]} />
            <meshStandardMaterial color="#fef08a" emissive="#f97316" emissiveIntensity={3.2} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
