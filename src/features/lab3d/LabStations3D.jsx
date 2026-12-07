/* ============================================================
   LabStations3D.jsx — CÁC TRẠM THÍ NGHIỆM 3D LOGIC VẬT LÝ & CHẤT LƯỢNG CAO (v3)
   1. BuretteStation — Đế sứ trắng chuẩn độ đặt dưới bình + trụ + kẹp + van PTFE
   2. MagneticStirrerPlate — Sửa đúng trục xoay con cá khuấy từ (group Y -> capsule Z)
   3. FlameTestBurner — Đèn Bunsen + Kiềng 3 chân lưới tản nhiệt + Dây gas + Phổ 8 ion
   4. ElectrolysisStation — Mạch electron khép kín 2 dây + mạ đồng bền + tỷ lệ bọt 2:1
   5. MoleculeHologramStation — Hỗ trợ nối đơn, nối đôi, nối ba (C2H2) & Xoắn kép DNA
   6. OpticsPhysicsStation — Tia khúc xạ neo đúng tâm lăng kính + chấm laser + reset con lắc
   7. MicroscopeProp — Kính hiển vi quang học 3D chi tiết
   ============================================================ */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { ELECTROLYTES, FLAME_IONS, MOLECULES_3D } from './engine.js';

/* ---------- 1. TRẠM CHUẨN ĐỘ BURETTE 50 mL ---------- */
export function BuretteStation({
  position = [0.88, 0.48, -0.3],
  levelMl = 50,
  titrantColor = '#f4f7fa',
  titrantLabel = 'NaOH',
  dripping = false,
  onDrip,
  onHoverTip,
}) {
  const dropRef = useRef();
  const fill = Math.max(0.02, Math.min(1, levelMl / 50));

  useFrame((state) => {
    if (!dropRef.current) return;
    if (!dripping) {
      dropRef.current.visible = false;
      return;
    }
    dropRef.current.visible = true;
    const t = (state.clock.elapsedTime * 3.8) % 1;
    dropRef.current.position.y = 0.388 - t * 0.2;
    const s = 0.8 + Math.sin(t * Math.PI) * 0.35;
    dropRef.current.scale.set(0.85, s * 1.25, 0.85);
  });

  return (
    <group position={position}>
      {/* Đế sứ trắng chuẩn độ (cao 0.022m -> bình tam giác đặt ngay trên ở y = 0.502) */}
      <mesh position={[0, 0.011, -0.02]} castShadow receiveShadow>
        <boxGeometry args={[0.28, 0.022, 0.3]} />
        <meshPhysicalMaterial color="#f8fafc" roughness={0.18} clearcoat={0.65} />
      </mesh>
      <mesh position={[0, 0.002, -0.02]}>
        <boxGeometry args={[0.29, 0.005, 0.31]} />
        <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.032, -0.135]}>
        <cylinderGeometry args={[0.022, 0.026, 0.024, 16]} />
        <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.49, -0.135]} castShadow>
        <cylinderGeometry args={[0.0085, 0.0085, 0.92, 14]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.16} />
      </mesh>
      <mesh position={[0, 0.68, -0.068]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0065, 0.0065, 0.135, 10]} />
        <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.68, -0.135]}>
        <boxGeometry args={[0.026, 0.032, 0.03]} />
        <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.68, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.019, 0.0045, 8, 20]} />
        <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.28} />
      </mesh>

      {/* Thân ống thủy tinh burette 50 mL (không dùng transmission để thấy rõ cột dung dịch) */}
      <mesh position={[0, 0.66, 0]} castShadow>
        <cylinderGeometry args={[0.0145, 0.0145, 0.46, 22, 1, true]} />
        <meshPhysicalMaterial color="#f0f9ff" transparent opacity={0.28} roughness={0.04} clearcoat={1} envMapIntensity={1.6} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {[-0.17, -0.085, 0, 0.085, 0.17].map((dy, idx) => (
        <mesh key={idx} position={[0, 0.66 + dy, 0.015]}>
          <boxGeometry args={[0.013, 0.0022, 0.001]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
        </mesh>
      ))}
      {levelMl > 0 && (
        <mesh position={[0, 0.44 + (fill * 0.42) / 2, 0]}>
          <cylinderGeometry args={[0.012, 0.012, fill * 0.42, 16]} />
          <meshPhysicalMaterial color={titrantColor} transparent opacity={0.84} roughness={0.08} />
        </mesh>
      )}
      <mesh position={[0, 0.405, 0]}>
        <cylinderGeometry args={[0.011, 0.0032, 0.048, 14]} />
        <meshPhysicalMaterial color="#e2eef8" transparent opacity={0.55} />
      </mesh>

      {/* Khóa van PTFE tương tác */}
      <group
        position={[0, 0.432, 0]}
        onClick={(e) => { e.stopPropagation(); onDrip?.(); }}
        onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; onHoverTip?.(`Van Burette (${titrantLabel}) — bấm để nhỏ giọt`); }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; onHoverTip?.(null); }}
      >
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.0075, 0.0075, 0.036, 12]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.3} />
        </mesh>
        <mesh position={[0.022, 0, 0]} rotation={[dripping ? 0 : Math.PI / 2, 0, 0]}>
          <boxGeometry args={[0.011, 0.032, 0.008]} />
          <meshStandardMaterial color={dripping ? '#22c55e' : '#3b82f6'} emissive={dripping ? '#16a34a' : '#2563eb'} emissiveIntensity={0.55} />
        </mesh>
      </group>

      <mesh ref={dropRef} position={[0, 0.32, 0]} visible={false}>
        <sphereGeometry args={[0.0068, 12, 12]} />
        <meshPhysicalMaterial color={titrantColor} emissive={titrantColor} emissiveIntensity={0.25} roughness={0.06} />
      </mesh>
    </group>
  );
}

/* ---------- 2. MÁY KHUẤY TỪ GIA NHIỆT (SỬA ĐÚNG TRỤC XOAY CON CÁ KHUẤY TỪ) ---------- */
export function MagneticStirrerPlate({
  position = [-0.46, 0.48, -0.32],
  stirring = false,
  temp = 25,
  showBar = true,
  onToggleStir,
  onHoverTip,
}) {
  const barGroupRef = useRef();
  useFrame((_, dt) => {
    if (barGroupRef.current && stirring) {
      barGroupRef.current.rotation.y += dt * 18;
    }
  });
  const hot = temp > 40;
  return (
    <group
      position={position}
      onClick={(e) => { e.stopPropagation(); onToggleStir?.(); }}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; onHoverTip?.('Máy khuấy từ 600 RPM — bấm để bật/tắt'); }}
      onPointerOut={() => { document.body.style.cursor = 'auto'; onHoverTip?.(null); }}
    >
      <mesh position={[0, 0.021, 0.01]} castShadow receiveShadow>
        <boxGeometry args={[0.25, 0.042, 0.27]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.22} roughness={0.34} />
      </mesh>
      <mesh position={[0, 0.02, 0.146]} rotation={[-0.22, 0, 0]}>
        <boxGeometry args={[0.23, 0.036, 0.016]} />
        <meshStandardMaterial color="#0f172a" roughness={0.38} metalness={0.25} />
      </mesh>
      <mesh position={[-0.075, 0.02, 0.158]} rotation={[Math.PI / 2 - 0.22, 0, 0]}>
        <cylinderGeometry args={[0.011, 0.012, 0.014, 16]} />
        <meshStandardMaterial color="#3b82f6" metalness={0.4} roughness={0.3} />
      </mesh>
      <mesh position={[0.075, 0.02, 0.158]} rotation={[Math.PI / 2 - 0.22, 0, 0]}>
        <cylinderGeometry args={[0.011, 0.012, 0.014, 16]} />
        <meshStandardMaterial color="#f97316" metalness={0.4} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.045, 0]} receiveShadow>
        <cylinderGeometry args={[0.102, 0.106, 0.006, 32]} />
        <meshPhysicalMaterial
          color={hot ? '#fb923c' : '#f8fafc'}
          emissive={hot ? '#ea580c' : '#000000'}
          emissiveIntensity={hot ? 0.55 : 0}
          roughness={0.18}
          clearcoat={0.8}
        />
      </mesh>
      {/* Con cá khuấy từ đặt trong group xoay quanh trục Y -> quay ngang thật sự trong đáy cốc! */}
      {showBar && (
        <group ref={barGroupRef} position={[0, 0.064, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.0055, 0.032, 6, 12]} />
            <meshStandardMaterial color="#ffffff" roughness={0.2} />
          </mesh>
        </group>
      )}
      <mesh position={[-0.042, 0.022, 0.156]}>
        <sphereGeometry args={[0.0045, 10, 10]} />
        <meshStandardMaterial color={stirring ? '#22c55e' : '#64748b'} emissive={stirring ? '#22c55e' : '#000'} emissiveIntensity={1.8} />
      </mesh>
      <Text position={[0.008, 0.022, 0.157]} fontSize={0.014} color={stirring ? '#4ade80' : '#38bdf8'} anchorX="center">
        {stirring ? '600 RPM' : `${Math.round(temp)}°C`}
      </Text>
    </group>
  );
}

/* ---------- 3. ĐÈN BUNSEN + KIỀNG 3 CHÂN + ỐNG GAS + PHỔ NGỌN LỬA 8 ION ---------- */
export function FlameTestBurner({
  lit,
  flameIon = 'default',
  position = [1.48, 0.48, -0.34],
  onToggle,
  onHoverTip,
}) {
  const flameRef = useRef();
  const ionData = useMemo(() => FLAME_IONS.find((f) => f.id === flameIon) || FLAME_IONS[0], [flameIon]);

  const gasHoseGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.035, -0.025),
      new THREE.Vector3(-0.04, 0.014, -0.14),
      new THREE.Vector3(0.02, 0.012, -0.28),
      new THREE.Vector3(0.02, 0.06, -0.36),
    ]);
    return new THREE.TubeGeometry(curve, 20, 0.0065, 10, false);
  }, []);
  useEffect(() => () => gasHoseGeo.dispose(), [gasHoseGeo]);

  useFrame((state) => {
    if (!lit || !flameRef.current) return;
    const t = state.clock.elapsedTime;
    flameRef.current.scale.y = 1 + Math.sin(t * 21) * 0.14 + Math.cos(t * 31) * 0.06;
    flameRef.current.scale.x = 1 + Math.cos(t * 17) * 0.06;
    flameRef.current.rotation.z = Math.sin(t * 13) * 0.05;
  });

  return (
    <group
      position={position}
      onClick={(e) => { e.stopPropagation(); onToggle?.(); }}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; onHoverTip?.(lit ? 'Đèn Bunsen (Đang bật) — bấm để tắt' : 'Đèn Bunsen — bấm để bật gia nhiệt'); }}
      onPointerOut={() => { document.body.style.cursor = 'auto'; onHoverTip?.(null); }}
    >
      <mesh position={[0, 0.014, 0]} castShadow>
        <cylinderGeometry args={[0.052, 0.066, 0.028, 24]} />
        <meshStandardMaterial color="#1e293b" metalness={0.72} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.082, 0]} castShadow>
        <cylinderGeometry args={[0.013, 0.015, 0.115, 18]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.16} />
      </mesh>
      <mesh position={[0, 0.042, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.022, 18]} />
        <meshStandardMaterial color="#d97706" metalness={0.82} roughness={0.24} />
      </mesh>

      <mesh geometry={gasHoseGeo}>
        <meshStandardMaterial color="#ea580c" roughness={0.68} />
      </mesh>
      <group position={[0.02, 0.04, -0.36]}>
        <mesh>
          <cylinderGeometry args={[0.018, 0.022, 0.08, 14]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.045, 0]}>
          <boxGeometry args={[0.046, 0.012, 0.012]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.35} />
        </mesh>
      </group>

      {flameIon === 'default' && (
        <group>
          <mesh position={[0, 0.195, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.092, 0.0055, 8, 28]} />
            <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.199, 0]}>
            <boxGeometry args={[0.165, 0.004, 0.165]} />
            <meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.202, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.046, 20]} />
            <meshStandardMaterial color={lit ? '#fed7aa' : '#e2e8f0'} emissive={lit ? '#fb923c' : '#000'} emissiveIntensity={lit ? 0.85 : 0} />
          </mesh>
          {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, idx) => (
            <mesh
              key={idx}
              position={[Math.cos(ang) * 0.098, 0.098, Math.sin(ang) * 0.098]}
              rotation={[Math.sin(ang) * 0.1, 0, -Math.cos(ang) * 0.1]}
            >
              <cylinderGeometry args={[0.0045, 0.0045, 0.202, 8]} />
              <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.35} />
            </mesh>
          ))}
        </group>
      )}

      {flameIon !== 'default' && (
        <group position={[0.115, 0.18, 0]} rotation={[0, 0, -0.18]}>
          <mesh position={[0.055, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.0055, 0.0055, 0.11, 10]} />
            <meshStandardMaterial color="#1e293b" roughness={0.55} />
          </mesh>
          <mesh position={[-0.055, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.0018, 0.0018, 0.115, 8]} />
            <meshStandardMaterial color="#f1f5f9" metalness={0.95} roughness={0.12} />
          </mesh>
          <mesh position={[-0.115, 0, 0]}>
            <torusGeometry args={[0.008, 0.002, 8, 16]} />
            <meshStandardMaterial color={ionData.outer} emissive={ionData.outer} emissiveIntensity={lit ? 2.4 : 0.25} />
          </mesh>
        </group>
      )}

      {lit && (
        <group ref={flameRef} position={[0, 0.182, 0]}>
          <mesh position={[0, 0.02, 0]}>
            <coneGeometry args={[0.026, 0.12, 18]} />
            <meshStandardMaterial color={ionData.outer} emissive={ionData.outer} emissiveIntensity={2.8} transparent opacity={0.86} />
          </mesh>
          <mesh position={[0, -0.008, 0]}>
            <coneGeometry args={[0.014, 0.06, 14]} />
            <meshStandardMaterial color={ionData.inner} emissive={ionData.inner} emissiveIntensity={3.2} transparent opacity={0.94} />
          </mesh>
          <pointLight position={[0, 0.09, 0]} color={ionData.light} intensity={2.4} distance={2.5} />
        </group>
      )}
    </group>
  );
}

/* ---------- 4. TRẠM ĐIỆN PHÂN 3D (MẠCH ELECTRON KHÉP KÍN + MẠ ĐỒNG BỀN + TỶ LỆ BỌT 2:1) ---------- */
export function ElectrolysisStation({
  position = [-3.3, 0.48, 0.35],
  rotation = [0, Math.PI / 2, 0],
  electrolyteId = 'CuSO4',
  voltage = 0,
  onSelectStation,
  onHoverTip,
}) {
  const data = ELECTROLYTES[electrolyteId] || ELECTROLYTES.CuSO4;
  const currentA = voltage > 0 ? voltage / data.resistance : 0;
  const active = voltage > 0.5;
  const cathodeBubblesRef = useRef();
  const anodeBubblesRef = useRef();
  const electronBlackRef = useRef();
  const electronRedRef = useRef();
  const platingRef = useRef();
  const platingMatRef = useRef();
  const platedAmountRef = useRef(0);

  // Reset lớp mạ đồng khi đổi dung dịch điện phân
  useEffect(() => {
    platedAmountRef.current = 0;
    if (platingRef.current) platingRef.current.scale.set(1, 1, 1);
  }, [electrolyteId]);

  const { redWireGeo, blackWireGeo, blackCurve, redCurve } = useMemo(() => {
    const cRed = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.44, 0.055, 0.13),
      new THREE.Vector3(-0.44, 0.24, 0.16),
      new THREE.Vector3(-0.18, 0.39, 0.06),
      new THREE.Vector3(0.15, 0.36, 0),
      new THREE.Vector3(0.15, 0.325, 0),
    ]);
    const cBlack = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.28, 0.055, 0.13),
      new THREE.Vector3(-0.26, 0.26, 0.17),
      new THREE.Vector3(0.05, 0.42, 0.08),
      new THREE.Vector3(0.35, 0.37, 0),
      new THREE.Vector3(0.35, 0.325, 0),
    ]);
    return {
      redWireGeo: new THREE.TubeGeometry(cRed, 28, 0.005, 8, false),
      blackWireGeo: new THREE.TubeGeometry(cBlack, 28, 0.005, 8, false),
      blackCurve: cBlack,
      redCurve: cRed,
    };
  }, []);
  useEffect(() => () => { redWireGeo.dispose(); blackWireGeo.dispose(); }, [redWireGeo, blackWireGeo]);

  const anodeSeeds = useMemo(
    () => Array.from({ length: 14 }, (_, i) => ({
      x: (Math.sin(i * 12.7) * 0.5) * 0.032,
      z: (Math.cos(i * 9.3) * 0.5) * 0.032,
      phase: (i / 14) * Math.PI * 2,
      speed: 0.45 + (i % 5) * 0.14,
    })),
    []
  );
  // Tỷ lệ bọt H2 gấp đôi O2 khi điện phân H2O (28 vs 14 bọt)
  const cathodeSeeds = useMemo(
    () => Array.from({ length: 28 }, (_, i) => ({
      x: (Math.sin(i * 17.3) * 0.5) * 0.038,
      z: (Math.cos(i * 11.9) * 0.5) * 0.038,
      phase: (i / 28) * Math.PI * 2,
      speed: 0.55 + (i % 5) * 0.15,
    })),
    []
  );

  const copperColor = useMemo(() => new THREE.Color('#c26938'), []);
  const graphiteColor = useMemo(() => new THREE.Color('#475569'), []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const rate = Math.min(2.6, 0.4 + currentA * 1.15);

    if (anodeBubblesRef.current) {
      anodeBubblesRef.current.visible = active && Boolean(data.anodeGas);
      if (active && data.anodeGas) {
        anodeBubblesRef.current.children.forEach((m, i) => {
          const s = anodeSeeds[i];
          const p = (t * s.speed * rate + s.phase) % 1;
          m.position.set(s.x, 0.04 + p * 0.21, s.z);
        });
      }
    }
    if (cathodeBubblesRef.current) {
      const showCount = data.cathodeBubbleRatio === 2 ? 28 : 14;
      cathodeBubblesRef.current.visible = active && Boolean(data.cathodeGas);
      if (active && data.cathodeGas) {
        cathodeBubblesRef.current.children.forEach((m, i) => {
          m.visible = i < showCount;
          if (!m.visible) return;
          const s = cathodeSeeds[i];
          const p = (t * s.speed * rate * 1.2 + s.phase) % 1;
          m.position.set(s.x, 0.04 + p * 0.21, s.z);
        });
      }
    }

    // Dòng electron khép kín: cực âm (−) -> Catot (dây đen), Anot -> cực dương (+) (dây đỏ)
    const eSpeed = 0.35 + currentA * 0.45;
    if (electronBlackRef.current) {
      electronBlackRef.current.visible = active;
      if (active) {
        electronBlackRef.current.children.forEach((m, i) => {
          const p = (t * eSpeed + i / 7) % 1;
          m.position.copy(blackCurve.getPoint(p));
        });
      }
    }
    if (electronRedRef.current) {
      electronRedRef.current.visible = active;
      if (active) {
        electronRedRef.current.children.forEach((m, i) => {
          const p = 1 - ((t * eSpeed + i / 7) % 1);
          m.position.copy(redCurve.getPoint(p));
        });
      }
    }

    // Lớp đồng mạ tích lũy dần và GIỮ NGUYÊN kể cả khi hạ điện áp về 0V!
    if (active && data.platesCopper) {
      platedAmountRef.current = Math.min(1, platedAmountRef.current + dt * (0.08 + currentA * 0.12));
    }
    if (platingRef.current && platingMatRef.current) {
      const sc = 1 + platedAmountRef.current * 0.58;
      platingRef.current.scale.set(sc, 1, sc);
      platingMatRef.current.color.lerpColors(graphiteColor, copperColor, platedAmountRef.current);
      platingMatRef.current.metalness = 0.45 + platedAmountRef.current * 0.45;
    }
  });

  return (
    <group
      position={position}
      rotation={rotation}
      onClick={(e) => { e.stopPropagation(); onSelectStation?.(); }}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; onHoverTip?.('Trạm Điện phân DC 0–12V — bấm để phóng to'); }}
      onPointerOut={() => { document.body.style.cursor = 'auto'; onHoverTip?.(null); }}
    >
      <mesh position={[0, -0.025, 0]} receiveShadow castShadow>
        <boxGeometry args={[1.36, 0.05, 0.7]} />
        <meshStandardMaterial color="#182230" roughness={0.22} metalness={0.18} />
      </mesh>
      <mesh position={[0, -0.265, 0]} receiveShadow>
        <boxGeometry args={[1.24, 0.43, 0.6]} />
        <meshStandardMaterial color="#334155" roughness={0.62} />
      </mesh>

      {/* Bộ nguồn DC */}
      <group position={[-0.36, 0.11, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.34, 0.22, 0.24]} />
          <meshStandardMaterial color="#0f172a" roughness={0.36} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.04, 0.121]}>
          <planeGeometry args={[0.26, 0.085]} />
          <meshStandardMaterial color="#020617" />
        </mesh>
        <Text position={[-0.06, 0.042, 0.123]} fontSize={0.028} color="#38bdf8" anchorX="center">
          {`${voltage.toFixed(1)}V`}
        </Text>
        <Text position={[0.065, 0.042, 0.123]} fontSize={0.028} color="#4ade80" anchorX="center">
          {`${currentA.toFixed(2)}A`}
        </Text>
        <mesh position={[-0.08, -0.055, 0.128]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.024, 14]} />
          <meshStandardMaterial color="#ef4444" emissive={active ? '#dc2626' : '#000'} emissiveIntensity={0.65} />
        </mesh>
        <mesh position={[0.08, -0.055, 0.128]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.024, 14]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
      </group>

      <mesh geometry={redWireGeo} castShadow>
        <meshStandardMaterial color="#ef4444" roughness={0.42} />
      </mesh>
      <mesh geometry={blackWireGeo} castShadow>
        <meshStandardMaterial color="#1e293b" roughness={0.42} />
      </mesh>
      <group ref={electronBlackRef} visible={false}>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.0095, 10, 10]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={2.6} />
          </mesh>
        ))}
      </group>
      <group ref={electronRedRef} visible={false}>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.0095, 10, 10]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={2.6} />
          </mesh>
        ))}
      </group>

      {/* Bể điện phân */}
      <group position={[0.25, 0, 0]}>
        <mesh position={[0, 0.15, 0]} castShadow>
          <boxGeometry args={[0.42, 0.3, 0.26]} />
          <meshPhysicalMaterial color="#f0f9ff" transparent opacity={0.24} roughness={0.04} clearcoat={1} envMapIntensity={1.6} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.115, 0]}>
          <boxGeometry args={[0.39, 0.21, 0.23]} />
          <meshPhysicalMaterial color={data.color} transparent opacity={0.62} roughness={0.08} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0.305, 0]}>
          <boxGeometry args={[0.44, 0.012, 0.04]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} />
        </mesh>

        {/* Anot (+) */}
        <group position={[-0.1, 0, 0]}>
          <mesh position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.3, 14]} />
            <meshStandardMaterial color="#334155" metalness={0.45} roughness={0.45} />
          </mesh>
          <group ref={anodeBubblesRef} visible={false}>
            {anodeSeeds.map((_, i) => (
              <mesh key={i}>
                <sphereGeometry args={[0.0062, 8, 8]} />
                <meshStandardMaterial color={data.anodeGas || '#fff'} emissive={data.anodeGas || '#fff'} emissiveIntensity={0.4} transparent opacity={0.85} />
              </mesh>
            ))}
          </group>
        </group>

        {/* Catot (−) có mạ đồng bền vững */}
        <group position={[0.1, 0, 0]}>
          <mesh ref={platingRef} position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.3, 14]} />
            <meshStandardMaterial ref={platingMatRef} color="#475569" metalness={0.45} roughness={0.28} />
          </mesh>
          <group ref={cathodeBubblesRef} visible={false}>
            {cathodeSeeds.map((_, i) => (
              <mesh key={i}>
                <sphereGeometry args={[0.0062, 8, 8]} />
                <meshStandardMaterial color={data.cathodeGas || '#fff'} transparent opacity={0.85} />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
}

/* ---------- 5. BỆ HOLOGRAM PHÂN TỬ 3D VSEPR (HỖ TRỢ NỐI ĐƠN / ĐÔI / BA) & DNA ---------- */
function BondCylinder({ a, b, order = 1 }) {
  const { mid, quat, len } = useMemo(() => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va);
    const length = dir.length();
    const midpoint = va.clone().add(vb).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return { mid: midpoint, quat: q, len: length };
  }, [a, b]);

  if (order === 3) {
    return (
      <group position={mid} quaternion={quat}>
        {[-0.044, 0, 0.044].map((ox, i) => (
          <mesh key={i} position={[ox, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.018, len, 10]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.38} roughness={0.28} />
          </mesh>
        ))}
      </group>
    );
  }
  if (order === 2) {
    return (
      <group position={mid} quaternion={quat}>
        <mesh position={[0.032, 0, 0]}>
          <cylinderGeometry args={[0.024, 0.024, len, 10]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.35} roughness={0.3} />
        </mesh>
        <mesh position={[-0.032, 0, 0]}>
          <cylinderGeometry args={[0.024, 0.024, len, 10]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.35} roughness={0.3} />
        </mesh>
      </group>
    );
  }
  return (
    <mesh position={mid} quaternion={quat}>
      <cylinderGeometry args={[0.03, 0.03, len, 10]} />
      <meshStandardMaterial color="#cbd5e1" metalness={0.35} roughness={0.3} />
    </mesh>
  );
}

function DNAHelix3D() {
  const pairs = useMemo(() => Array.from({ length: 16 }, (_, i) => {
    const t = (i / 15) * Math.PI * 2.8;
    const y = (i - 7.5) * 0.11;
    const r = 0.36;
    const a = [Math.cos(t) * r, y, Math.sin(t) * r];
    const b = [-Math.cos(t) * r, y, -Math.sin(t) * r];
    const palette = [['#38bdf8', '#f59e0b'], ['#22c55e', '#f43f5e']][i % 2];
    return { a, b, c1: palette[0], c2: palette[1] };
  }), []);

  return (
    <group scale={0.58}>
      {pairs.map((p, i) => (
        <group key={i}>
          <mesh position={p.a}>
            <sphereGeometry args={[0.075, 16, 16]} />
            <meshPhysicalMaterial color="#60a5fa" emissive="#2563eb" emissiveIntensity={0.45} roughness={0.18} clearcoat={0.8} />
          </mesh>
          <mesh position={p.b}>
            <sphereGeometry args={[0.075, 16, 16]} />
            <meshPhysicalMaterial color="#a855f7" emissive="#7c3aed" emissiveIntensity={0.45} roughness={0.18} clearcoat={0.8} />
          </mesh>
          <BondCylinder a={p.a} b={[0, p.a[1], 0]} />
          <BondCylinder a={[0, p.b[1], 0]} b={p.b} />
          <mesh position={[p.a[0] * 0.45, p.a[1], p.a[2] * 0.45]}>
            <sphereGeometry args={[0.052, 12, 12]} />
            <meshStandardMaterial color={p.c1} emissive={p.c1} emissiveIntensity={0.4} />
          </mesh>
          <mesh position={[p.b[0] * 0.45, p.b[1], p.b[2] * 0.45]}>
            <sphereGeometry args={[0.052, 12, 12]} />
            <meshStandardMaterial color={p.c2} emissive={p.c2} emissiveIntensity={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function MoleculeHologramStation({
  position = [3.3, 0.48, 0.35],
  rotation = [0, -Math.PI / 2, 0],
  moleculeId = 'H2O',
  spaceFill = false,
  onSelectStation,
  onHoverTip,
}) {
  const molRef = useRef();
  const mol = useMemo(() => MOLECULES_3D.find((m) => m.id === moleculeId) || MOLECULES_3D[0], [moleculeId]);

  useFrame((state) => {
    if (!molRef.current) return;
    molRef.current.rotation.y = state.clock.elapsedTime * 0.55;
    molRef.current.position.y = 0.48 + Math.sin(state.clock.elapsedTime * 1.6) * 0.025;
  });

  return (
    <group
      position={position}
      rotation={rotation}
      onClick={(e) => { e.stopPropagation(); onSelectStation?.(); }}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; onHoverTip?.(`Bệ Hologram Phân tử (${mol.formula}) — bấm để phóng to`); }}
      onPointerOut={() => { document.body.style.cursor = 'auto'; onHoverTip?.(null); }}
    >
      <mesh position={[0, -0.025, 0]} receiveShadow castShadow>
        <boxGeometry args={[1.36, 0.05, 0.7]} />
        <meshStandardMaterial color="#182230" roughness={0.22} metalness={0.18} />
      </mesh>
      <mesh position={[0, -0.265, 0]} receiveShadow>
        <boxGeometry args={[1.24, 0.43, 0.6]} />
        <meshStandardMaterial color="#334155" roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.035, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.32, 0.07, 36]} />
        <meshStandardMaterial color="#0f172a" metalness={0.78} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.072, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.23, 0.0085, 10, 36]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={2.2} />
      </mesh>
      <pointLight position={[0, 0.35, 0]} color="#38bdf8" intensity={1.0} distance={2.2} />

      <group ref={molRef} position={[0, 0.48, 0]} scale={0.36}>
        {mol.isDNA ? (
          <DNAHelix3D />
        ) : (
          <>
            {mol.atoms.map((a, i) => (
              <mesh key={i} position={a.pos} castShadow>
                <sphereGeometry args={[a.r * (spaceFill ? 1.85 : 1), 24, 24]} />
                <meshPhysicalMaterial color={a.color} roughness={0.15} metalness={0.1} clearcoat={0.8} />
              </mesh>
            ))}
            {!spaceFill && mol.bonds.map(([i, j, ord], idx) => (
              <BondCylinder key={idx} a={mol.atoms[i].pos} b={mol.atoms[j].pos} order={ord} />
            ))}
          </>
        )}
      </group>
    </group>
  );
}

/* ---------- 6. TRẠM QUANG HỌC LASER–LĂNG KÍNH (NEO ĐÚNG TÂM) & CON LẮC ĐƠN ---------- */
const RAINBOW_RAYS = [
  { color: '#ef4444', angle: 0.14, dz: -0.015 },
  { color: '#f97316', angle: 0.09, dz: -0.01 },
  { color: '#eab308', angle: 0.045, dz: -0.005 },
  { color: '#22c55e', angle: 0, dz: 0 },
  { color: '#06b6d4', angle: -0.045, dz: 0.005 },
  { color: '#3b82f6', angle: -0.095, dz: 0.01 },
  { color: '#8b5cf6', angle: -0.145, dz: 0.015 },
];

export function OpticsPhysicsStation({
  position = [0, 0.48, -2.55],
  laserMode = 'white',
  prismAngle = 0,
  pendulumLength = 0.42,
  gravity = 9.81,
  pendulumRunning = true,
  pendulumResetSeq = 0,
  onSelectStation,
  onHoverTip,
}) {
  const stringRef = useRef();
  const bobRef = useRef();
  const stateRef = useRef({ theta: 0.52, omega: 0 });

  useEffect(() => {
    stateRef.current = { theta: 0.52, omega: 0 };
  }, [pendulumResetSeq]);

  useFrame((_, dt) => {
    if (!stringRef.current || !bobRef.current) return;
    const step = Math.min(dt, 0.05);
    if (pendulumRunning) {
      const L = Math.max(0.22, pendulumLength);
      const alpha = -(gravity / (L * 2.2)) * Math.sin(stateRef.current.theta);
      stateRef.current.omega += alpha * step;
      stateRef.current.omega *= 0.9996;
      stateRef.current.theta += stateRef.current.omega * step;
    }
    const th = stateRef.current.theta;
    stringRef.current.rotation.z = th;
    bobRef.current.position.set(
      Math.sin(th) * pendulumLength,
      0.56 - Math.cos(th) * pendulumLength,
      0
    );
  });

  const singleRayColor = laserMode === 'red' ? '#ef4444' : laserMode === 'green' ? '#22c55e' : '#3b82f6';
  const singleAngle = laserMode === 'red' ? 0.13 : laserMode === 'green' ? 0 : -0.14;
  const angleRad = (prismAngle * Math.PI) / 180;
  const prismX = 0.02;
  const beamY = 0.132;
  const screenX = 0.58;
  const dxScreen = screenX - prismX;

  return (
    <group
      position={position}
      onClick={(e) => { e.stopPropagation(); onSelectStation?.(); }}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; onHoverTip?.('Trạm Quang học Lăng kính & Con lắc đơn — bấm để phóng to'); }}
      onPointerOut={() => { document.body.style.cursor = 'auto'; onHoverTip?.(null); }}
    >
      <mesh position={[0, -0.025, 0]} receiveShadow castShadow>
        <boxGeometry args={[2.56, 0.05, 0.74]} />
        <meshStandardMaterial color="#182230" roughness={0.22} metalness={0.18} />
      </mesh>
      <mesh position={[0, -0.265, 0]} receiveShadow>
        <boxGeometry args={[2.4, 0.43, 0.62]} />
        <meshStandardMaterial color="#334155" roughness={0.62} />
      </mesh>

      {/* --- BÀN QUANG HỌC LASER & LĂNG KÍNH TÁN SẮC --- */}
      <group position={[-0.45, 0, 0]}>
        <mesh position={[0, 0.015, 0]}>
          <boxGeometry args={[1.34, 0.03, 0.11]} />
          <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.25} />
        </mesh>
        <group position={[-0.56, beamY, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.032, 0.036, 0.16, 18]} />
            <meshStandardMaterial color="#0f172a" metalness={0.68} roughness={0.28} />
          </mesh>
          <mesh position={[0, -0.064, 0]}>
            <cylinderGeometry args={[0.012, 0.016, 0.115, 12]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} />
          </mesh>
        </group>

        {/* Tia tới đi thẳng vào tâm lăng kính */}
        <mesh position={[-0.27, beamY, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.005, 0.005, 0.56, 8]} />
          <meshStandardMaterial
            color={laserMode === 'white' ? '#ffffff' : singleRayColor}
            emissive={laserMode === 'white' ? '#f8fafc' : singleRayColor}
            emissiveIntensity={3.2}
          />
        </mesh>

        {/* Đế xoay & Lăng kính thủy tinh đặt khít lên đế (không hở đáy) */}
        <mesh position={[prismX, 0.036, 0]}>
          <cylinderGeometry args={[0.105, 0.11, 0.012, 28]} />
          <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.3} />
        </mesh>
        <group position={[prismX, beamY, 0]} rotation={[0, angleRad, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.092, 0.092, 0.18, 3]} />
            <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.42} roughness={0.03} clearcoat={1} envMapIntensity={2.0} />
          </mesh>
        </group>

        {/* Các tia khúc xạ neo chính xác tại tâm lăng kính (prismX, beamY) */}
        {laserMode === 'white' ? (
          RAINBOW_RAYS.map((r, idx) => {
            const totalAng = r.angle - angleRad * 0.24;
            const len = dxScreen / Math.max(0.7, Math.cos(totalAng));
            const hitY = beamY + Math.tan(totalAng) * dxScreen;
            const clampedY = Math.max(0.055, Math.min(0.31, hitY));
            return (
              <group key={idx}>
                <group position={[prismX, beamY, r.dz]} rotation={[0, 0, totalAng]}>
                  <mesh position={[len / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.004, 0.004, len, 8]} />
                    <meshStandardMaterial color={r.color} emissive={r.color} emissiveIntensity={3.0} />
                  </mesh>
                </group>
                <mesh position={[screenX - 0.01, clampedY, r.dz]}>
                  <boxGeometry args={[0.008, 0.022, 0.09]} />
                  <meshStandardMaterial color={r.color} emissive={r.color} emissiveIntensity={2.5} />
                </mesh>
              </group>
            );
          })
        ) : (
          (() => {
            const totalAng = singleAngle - angleRad * 0.24;
            const len = dxScreen / Math.max(0.7, Math.cos(totalAng));
            const hitY = Math.max(0.055, Math.min(0.31, beamY + Math.tan(totalAng) * dxScreen));
            return (
              <group>
                <group position={[prismX, beamY, 0]} rotation={[0, 0, totalAng]}>
                  <mesh position={[len / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.005, 0.005, len, 8]} />
                    <meshStandardMaterial color={singleRayColor} emissive={singleRayColor} emissiveIntensity={3.2} />
                  </mesh>
                </group>
                {/* Chấm sáng laser đơn sắc rõ nét trên màn chắn */}
                <mesh position={[screenX - 0.01, hitY, 0]} rotation={[0, -Math.PI / 2, 0]}>
                  <circleGeometry args={[0.018, 20]} />
                  <meshStandardMaterial color={singleRayColor} emissive={singleRayColor} emissiveIntensity={3.2} />
                </mesh>
              </group>
            );
          })()
        )}

        <mesh position={[screenX, 0.18, 0]}>
          <boxGeometry args={[0.018, 0.28, 0.24]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.85} />
        </mesh>
      </group>

      {/* --- CON LẮC ĐƠN VẬT LÝ 3D --- */}
      <group position={[0.78, 0, 0]}>
        <mesh position={[0, 0.015, 0]}>
          <boxGeometry args={[0.28, 0.03, 0.2]} />
          <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.35} />
        </mesh>
        <mesh position={[-0.1, 0.3, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.56, 14]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0.56, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.008, 0.008, 0.24, 14]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.18} />
        </mesh>

        <group ref={stringRef} position={[0, 0.56, 0]}>
          <mesh position={[0, -pendulumLength / 2, 0]}>
            <cylinderGeometry args={[0.003, 0.003, pendulumLength, 8]} />
            <meshStandardMaterial color="#e2e8f0" />
          </mesh>
        </group>

        <mesh ref={bobRef} position={[0, 0.56 - pendulumLength, 0]} castShadow>
          <sphereGeometry args={[0.036, 22, 22]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.9} roughness={0.15} />
        </mesh>
      </group>
    </group>
  );
}

/* ---------- 7. KÍNH HIỂN VI QUANG HỌC 3D ---------- */
export function MicroscopeProp({ position = [1.98, 0.48, -0.32], onOpen, onHoverTip }) {
  return (
    <group
      position={position}
      rotation={[0, -0.4, 0]}
      onClick={(e) => { e.stopPropagation(); onOpen?.(); }}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; onHoverTip?.('Kính hiển vi quang học — bấm để soi mẫu vật'); }}
      onPointerOut={() => { document.body.style.cursor = 'auto'; onHoverTip?.(null); }}
    >
      <mesh position={[0, 0.018, 0]} castShadow>
        <boxGeometry args={[0.16, 0.036, 0.22]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.28} metalness={0.22} />
      </mesh>
      <mesh position={[0, 0.04, 0.03]}>
        <cylinderGeometry args={[0.022, 0.024, 0.012, 18]} />
        <meshStandardMaterial color="#fef9c3" emissive="#fef08a" emissiveIntensity={2.0} />
      </mesh>
      <mesh position={[0, 0.145, -0.065]} rotation={[0.18, 0, 0]} castShadow>
        <boxGeometry args={[0.036, 0.23, 0.038]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.3} metalness={0.18} />
      </mesh>
      <mesh position={[0, 0.11, 0.025]}>
        <boxGeometry args={[0.13, 0.012, 0.12]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.12, 0.025]}>
        <boxGeometry args={[0.085, 0.004, 0.032]} />
        <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.7} />
      </mesh>
      <mesh position={[0, 0.195, 0.025]}>
        <cylinderGeometry args={[0.032, 0.032, 0.018, 18]} />
        <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.165, 0.025]}>
        <cylinderGeometry args={[0.008, 0.006, 0.048, 12]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.15} />
      </mesh>
      <mesh position={[0, 0.275, -0.015]} rotation={[0.52, 0, 0]} castShadow>
        <cylinderGeometry args={[0.018, 0.02, 0.14, 18]} />
        <meshStandardMaterial color="#0f172a" metalness={0.55} roughness={0.3} />
      </mesh>
    </group>
  );
}
