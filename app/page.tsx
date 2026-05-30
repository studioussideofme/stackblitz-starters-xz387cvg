'use client';
import { useState, useEffect, useRef } from 'react';

const DEFAULT_MACROS = [
  {
    id: 1,
    name: 'walk',
    type: 'movement',
    code: `// Walk cycle macro
// Smooth anime-quality walking
// Based on: Richard Williams principles

macro walk
  description = "Smooth humanoid walk cycle"
  category = movement

  params
    speed = normal
    sway = gentle
    steps = 4
    style = anime

  keyframes
    t=0.00s  hip_y=0    lean=2   phase=contact
    t=0.08s  hip_y=-4   lean=3   phase=down
    t=0.16s  hip_y=-8   lean=4   phase=low
    t=0.24s  hip_y=-3   lean=3   phase=passing
    t=0.32s  hip_y=0    lean=2   phase=contact
    t=0.40s  hip_y=-4   lean=3   phase=down
    t=0.48s  hip_y=-8   lean=4   phase=low
    t=0.56s  hip_y=-3   lean=3   phase=passing

  physics
    easing = spring
    stiffness = 180
    damping = 12
    follow_through = 0.3s

  loop = true`,
  },
  {
    id: 2,
    name: 'slash',
    type: 'combat',
    code: `// Slash attack macro
// Attack on Titan style sword slash

macro slash
  description = "Diagonal sword slash with trail"
  category = combat

  params
    direction = downward
    speed = fast
    trail = on
    trail_color = #a8d8ea
    intensity = high

  keyframes
    t=0.00s  arm=140  lean=0   trail=0
    t=0.05s  arm=150  lean=5   trail=0
    t=0.10s  arm=80   lean=20  trail=1
    t=0.14s  arm=20   lean=30  trail=0.8
    t=0.18s  arm=-10  lean=25  trail=0.3
    t=0.30s  arm=0    lean=0   trail=0

  physics
    easing = ease_in_out
    anticipation = 0.05s
    follow_through = 0.12s

  triggers
    at=0.10s  effect=speed_lines
    at=0.14s  sound=slash.wav`,
  },
  {
    id: 3,
    name: 'impact',
    type: 'effect',
    code: `// Impact flash macro
// Demon Slayer style hit effect

macro impact
  description = "Screen flash on collision"
  category = effect

  params
    color = #ffffff
    intensity = high
    duration = 0.3s
    shake = on
    shake_strength = 8

  keyframes
    t=0.00s  opacity=0    scale=0.8
    t=0.02s  opacity=1    scale=1.2
    t=0.06s  opacity=0.8  scale=1.0
    t=0.15s  opacity=0.3  scale=1.0
    t=0.30s  opacity=0    scale=1.0

  physics
    easing = ease_out

  triggers
    at=0.00s  camera=shake  strength=8
    at=0.00s  effect=dust_cloud
    at=0.00s  sound=impact.wav`,
  },
  {
    id: 4,
    name: 'run',
    type: 'movement',
    code: `// Run cycle macro
// High speed sprint animation

macro run
  description = "Full sprint run cycle"
  category = movement

  params
    speed = sprint
    lean_forward = 15
    steps = 6
    style = anime

  keyframes
    t=0.00s  hip_y=0    lean=15  arm_swing=40
    t=0.06s  hip_y=-6   lean=17  arm_swing=20
    t=0.12s  hip_y=-10  lean=18  arm_swing=0
    t=0.18s  hip_y=-4   lean=16  arm_swing=-20
    t=0.24s  hip_y=0    lean=15  arm_swing=-40
    t=0.30s  hip_y=-6   lean=17  arm_swing=-20
    t=0.36s  hip_y=-10  lean=18  arm_swing=0
    t=0.42s  hip_y=-4   lean=16  arm_swing=20

  physics
    easing = spring
    stiffness = 220
    damping = 10

  loop = true`,
  },
  {
    id: 5,
    name: 'jump',
    type: 'movement',
    code: `// Jump macro
// Anime style dramatic jump

macro jump
  description = "High arc dramatic jump"
  category = movement

  params
    height = high
    style = anime
    land_impact = hard

  keyframes
    t=0.00s  pos_y=0    squash=1.2  stretch=0.8
    t=0.05s  pos_y=-20  squash=0.8  stretch=1.2
    t=0.15s  pos_y=-80  squash=1.0  stretch=1.1
    t=0.30s  pos_y=-120 squash=1.0  stretch=1.0
    t=0.50s  pos_y=-80  squash=1.0  stretch=1.0
    t=0.65s  pos_y=-20  squash=0.8  stretch=1.3
    t=0.70s  pos_y=0    squash=1.4  stretch=0.7
    t=0.80s  pos_y=0    squash=1.0  stretch=1.0

  physics
    easing = ease_in_out
    gravity = 9.8
    follow_through = 0.1s`,
  },
];

export default function MacroStudio() {
  const [macros, setMacros] = useState(DEFAULT_MACROS);
  const [selected, setSelected] = useState(0);
  const [code, setCode] = useState(DEFAULT_MACROS[0].code);
  const [tab, setTab] = useState('write');
  const [compiled, setCompiled] = useState('');
  const [logs, setLogs] = useState([
    '● Studio ready — select a macro or create your own',
  ]);
  const [newName, setNewName] = useState('');
  const [showNew, setShowNew] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const tRef = useRef(0);

  const log = (msg: string) => setLogs((p) => [...p.slice(-20), '● ' + msg]);

  const compile = (src: string) => {
    const lines = src.split('\n');
    const kfs = lines.filter((l) => l.trim().match(/^t=[\d.]+s/));
    let out =
      '// Compiled by Anigist parser\n// Auto-generated keyframe data\n\n';
    out += 'const keyframes = [\n';
    kfs.forEach((l) => {
      const parts = l.trim().split(/\s+/);
      out +=
        '  { ' +
        parts
          .map((p) => p.replace('=', ": '"))
          .map((p) => (p.endsWith("'") ? p + "'" : p))
          .join(', ') +
        ' },\n';
    });
    out += '];\n\n';
    const stiff = (src.match(/stiffness\s*=\s*(\d+)/) || ['', '180'])[1];
    const damp = (src.match(/damping\s*=\s*(\d+)/) || ['', '12'])[1];
    out += `const physics = {\n  stiffness: ${stiff},\n  damping: ${damp},\n  easing: 'spring'\n};\n\n`;
    out += `// Load in your website:\n`;
    out += `// import { AnigistEngine } from './anigist-engine'\n`;
    out += `// AnigistEngine.runMacro('${macros[selected]?.name}', keyframes, physics)`;
    return out;
  };

  const drawWalk = (
    ctx: CanvasRenderingContext2D,
    t: number,
    w: number,
    h: number
  ) => {
    const cycle = t % 0.56;
    const phase = cycle / 0.56;
    const x = w / 2 + Math.sin(t * 0.8) * (w * 0.25);
    const hipY = h / 2 + Math.sin(phase * Math.PI * 2) * 6;
    const lean = Math.sin(phase * Math.PI * 2) * 4;
    ctx.save();
    ctx.translate(x, hipY);
    ctx.rotate((lean * Math.PI) / 180);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -28, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 10);
    ctx.stroke();
    const legL = Math.sin(phase * Math.PI * 2) * 20;
    const legR = Math.sin(phase * Math.PI * 2 + Math.PI) * 20;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(-8 + legL * 0.3, 30);
    ctx.lineTo(-8 + legL * 0.5, 50);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(8 + legR * 0.3, 30);
    ctx.lineTo(8 + legR * 0.5, 50);
    ctx.stroke();
    const armL = Math.sin(phase * Math.PI * 2 + Math.PI) * 15;
    const armR = Math.sin(phase * Math.PI * 2) * 15;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(-12 + armL * 0.2, -8 + armL * 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(12 + armR * 0.2, -8 + armR * 0.5);
    ctx.stroke();
    ctx.restore();
  };

  const drawRun = (
    ctx: CanvasRenderingContext2D,
    t: number,
    w: number,
    h: number
  ) => {
    const cycle = t % 0.42;
    const phase = cycle / 0.42;
    const x = w / 2 + Math.sin(t * 1.5) * (w * 0.3);
    const hipY = h / 2 + Math.sin(phase * Math.PI * 2) * 8;
    ctx.save();
    ctx.translate(x, hipY);
    ctx.rotate((15 * Math.PI) / 180);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -28, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 10);
    ctx.stroke();
    const legL = Math.sin(phase * Math.PI * 2) * 28;
    const legR = Math.sin(phase * Math.PI * 2 + Math.PI) * 28;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(-8 + legL * 0.4, 28);
    ctx.lineTo(-6 + legL * 0.6, 46);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(8 + legR * 0.4, 28);
    ctx.lineTo(6 + legR * 0.6, 46);
    ctx.stroke();
    const armL = Math.sin(phase * Math.PI * 2 + Math.PI) * 22;
    const armR = Math.sin(phase * Math.PI * 2) * 22;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(-14 + armL * 0.3, -4 + armL * 0.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(14 + armR * 0.3, -4 + armR * 0.4);
    ctx.stroke();
    ctx.restore();
  };

  const drawSlash = (
    ctx: CanvasRenderingContext2D,
    t: number,
    w: number,
    h: number
  ) => {
    const cycle = t % 1.2;
    const phase = Math.min(cycle / 0.3, 1);
    const eased =
      phase < 0.5 ? 2 * phase * phase : -1 + (4 - 2 * phase) * phase;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w / 2, h / 2 - 20);
    ctx.lineTo(w / 2, h / 2 + 20);
    ctx.stroke();
    if (phase > 0.1 && phase < 0.9) {
      const trailOpacity = Math.sin(phase * Math.PI) * 0.9;
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(-Math.PI / 4 + (eased * Math.PI) / 2);
      ctx.strokeStyle = `rgba(168,216,234,${trailOpacity})`;
      ctx.lineWidth = 3 + trailOpacity * 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(70, -10);
      ctx.stroke();
      ctx.strokeStyle = `rgba(168,216,234,${trailOpacity * 0.3})`;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(10, -10);
      ctx.lineTo(65, -10);
      ctx.stroke();
      ctx.restore();
      if (phase > 0.3 && phase < 0.65) {
        const lo = 1 - (phase - 0.3) / 0.35;
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          ctx.strokeStyle = `rgba(168,216,234,${lo * 0.8})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(
            w / 2 + 35 + Math.cos(a) * 6,
            h / 2 - 35 + Math.sin(a) * 6
          );
          ctx.lineTo(
            w / 2 + 35 + Math.cos(a) * 28,
            h / 2 - 35 + Math.sin(a) * 28
          );
          ctx.stroke();
        }
      }
    }
  };

  const drawImpact = (
    ctx: CanvasRenderingContext2D,
    t: number,
    w: number,
    h: number
  ) => {
    const cycle = t % 1.0;
    const phase = Math.min(cycle / 0.3, 1);
    const opacity =
      phase < 0.1 ? phase / 0.1 : phase < 0.5 ? 1 - (phase - 0.1) / 0.4 : 0;
    if (opacity > 0) {
      ctx.fillStyle = `rgba(255,255,255,${opacity * 0.6})`;
      ctx.fillRect(0, 0, w, h);
    }
    const shake = opacity > 0.1 ? (Math.random() - 0.5) * 8 * opacity : 0;
    ctx.save();
    ctx.translate(w / 2 + shake, h / 2 + shake);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.stroke();
    if (opacity > 0.05) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const len = 20 + opacity * 45;
        ctx.strokeStyle = `rgba(255,200,80,${opacity})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 23, Math.sin(a) * 23);
        ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  const drawJump = (
    ctx: CanvasRenderingContext2D,
    t: number,
    w: number,
    h: number
  ) => {
    const cycle = t % 1.2;
    const phase = cycle / 0.8;
    const arc = Math.sin(Math.min(phase, 1) * Math.PI);
    const posY = h / 2 + 20 - arc * 100;
    const squash =
      phase < 0.1
        ? 1.3 - phase * 3
        : phase > 0.85
        ? 1 + (phase - 0.85) * 4
        : 1.0;
    const stretch =
      phase < 0.15
        ? 0.8 + phase * 1.3
        : phase > 0.8
        ? 1 + (phase - 0.8) * 1.5
        : 1.05;
    ctx.save();
    ctx.translate(w / 2, posY);
    ctx.scale(squash, stretch);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -28, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 10);
    ctx.stroke();
    const legAngle = arc > 0.3 ? -20 : 0;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(-10, 30 + legAngle);
    ctx.lineTo(-8, 50 + legAngle * 1.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(10, 30 + legAngle);
    ctx.lineTo(8, 50 + legAngle * 1.5);
    ctx.stroke();
    ctx.restore();
    if (arc < 0.05 || (phase > 0.85 && phase < 0.95)) {
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2 + 30, 30, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const startPreview = (macroName: string) => {
    cancelAnimationFrame(animRef.current);
    tRef.current = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;

    const draw = () => {
      ctx.fillStyle = '#0a0a0f';
      ctx.fillRect(0, 0, w, h);
      // dot grid
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      for (let x = 0; x < w; x += 24)
        for (let y = 0; y < h; y += 24) {
          ctx.beginPath();
          ctx.arc(x, y, 1, 0, Math.PI * 2);
          ctx.fill();
        }
      tRef.current += 0.016;
      const t = tRef.current;
      if (macroName === 'walk') drawWalk(ctx, t, w, h);
      else if (macroName === 'slash') drawSlash(ctx, t, w, h);
      else if (macroName === 'impact') drawImpact(ctx, t, w, h);
      else if (macroName === 'run') drawRun(ctx, t, w, h);
      else if (macroName === 'jump') drawJump(ctx, t, w, h);
      else drawWalk(ctx, t, w, h);
      // label
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.font = '10px monospace';
      ctx.fillText('macro ' + macroName + '  ·  60fps', 10, h - 10);
      ctx.fillText(t.toFixed(2) + 's', w - 40, h - 10);
      animRef.current = requestAnimationFrame(draw);
    };
    draw();
  };

  useEffect(() => {
    const m = macros[selected];
    if (m) {
      setCode(m.code);
      setCompiled(compile(m.code));
      startPreview(m.name);
      log('Loaded: ' + m.name + '.mg');
    }
    return () => cancelAnimationFrame(animRef.current);
  }, [selected]);

  const handleCodeChange = (val: string) => {
    setCode(val);
    const updated = [...macros];
    updated[selected] = { ...updated[selected], code: val };
    setMacros(updated);
    setCompiled(compile(val));
  };

  const addMacro = () => {
    if (!newName.trim()) return;
    const name = newName.trim().toLowerCase();
    const m = {
      id: Date.now(),
      name,
      type: 'custom',
      code: `// ${name} macro\n// Write your animation below\n\nmacro ${name}\n  description = "My ${name} macro"\n  category = custom\n\n  params\n    speed = normal\n    intensity = mid\n\n  keyframes\n    t=0.00s  pos_x=0    pos_y=0    opacity=1\n    t=0.25s  pos_x=50   pos_y=-30  opacity=1\n    t=0.50s  pos_x=100  pos_y=0    opacity=1\n    t=0.75s  pos_x=50   pos_y=30   opacity=1\n    t=1.00s  pos_x=0    pos_y=0    opacity=1\n\n  physics\n    easing = spring\n    stiffness = 180\n    damping = 12\n\n  loop = true`,
    };
    setMacros((p) => [...p, m]);
    setSelected(macros.length);
    setNewName('');
    setShowNew(false);
    log('Created new macro: ' + name + '.mg');
  };

  const saveMacro = () => {
    const blob = new Blob([code], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = macros[selected].name + '.mg';
    a.click();
    log('Saved: ' + macros[selected].name + '.mg');
  };

  const copyCode = () => {
    navigator.clipboard.writeText(code);
    log('Copied to clipboard');
  };

  const typeColors: Record<string, string> = {
    movement: '#7F77DD',
    combat: '#D85A30',
    effect: '#1D9E75',
    custom: '#BA7517',
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0a0a0f',
        color: '#fff',
        fontFamily: "'Segoe UI', sans-serif",
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top bar */}
      <div
        style={{
          height: '48px',
          borderBottom: '1px solid #1a1a2e',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 20px',
          flexShrink: 0,
          background: '#050510',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '20px' }}>∑</span>
          <span style={{ fontSize: '16px', fontWeight: '700' }}>
            <span style={{ color: '#fff' }}>Ani</span>
            <span style={{ color: '#444' }}>gist</span>
          </span>
          <span
            style={{
              fontSize: '11px',
              color: '#555',
              background: '#111',
              border: '1px solid #222',
              borderRadius: '4px',
              padding: '2px 8px',
            }}
          >
            Macro Studio
          </span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={copyCode} style={btnStyle('#1a1a2e', '#888')}>
            Copy
          </button>
          <button onClick={saveMacro} style={btnStyle('#1a1a2e', '#888')}>
            Save .mg
          </button>
          <button
            onClick={() => {
              startPreview(macros[selected]?.name);
              log('Running preview...');
            }}
            style={btnStyle('#ffffff', '#000', true)}
          >
            ▶ Run
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Sidebar */}
        <div
          style={{
            width: '200px',
            borderRight: '1px solid #1a1a2e',
            display: 'flex',
            flexDirection: 'column',
            background: '#050510',
            flexShrink: 0,
          }}
        >
          <div
            style={{
              padding: '10px 12px',
              fontSize: '10px',
              color: '#444',
              textTransform: 'uppercase',
              letterSpacing: '1px',
              borderBottom: '1px solid #1a1a2e',
            }}
          >
            Macro Library — {macros.length} macros
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
            {macros.map((m, i) => (
              <div
                key={m.id}
                onClick={() => setSelected(i)}
                style={{
                  padding: '10px 12px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  marginBottom: '4px',
                  background: selected === i ? '#111' : 'transparent',
                  border: `1px solid ${
                    selected === i ? '#222' : 'transparent'
                  }`,
                  transition: 'all .15s',
                }}
              >
                <div
                  style={{ fontSize: '13px', fontWeight: '600', color: '#fff' }}
                >
                  {m.name}
                </div>
                <div
                  style={{
                    fontSize: '10px',
                    marginTop: '3px',
                    color: typeColors[m.type] || '#555',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                  }}
                >
                  {m.type}
                </div>
              </div>
            ))}
          </div>

          {showNew ? (
            <div style={{ padding: '8px', borderTop: '1px solid #1a1a2e' }}>
              <input
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addMacro()}
                placeholder="macro name..."
                style={{
                  width: '100%',
                  padding: '7px 10px',
                  background: '#111',
                  border: '1px solid #333',
                  borderRadius: '6px',
                  color: '#fff',
                  fontSize: '12px',
                  outline: 'none',
                  marginBottom: '6px',
                }}
              />
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  onClick={addMacro}
                  style={btnStyle('#7F77DD', '#fff', true, '100%')}
                >
                  Create
                </button>
                <button
                  onClick={() => setShowNew(false)}
                  style={btnStyle('#1a1a2e', '#888', false, '40px')}
                >
                  ✕
                </button>
              </div>
            </div>
          ) : (
            <div
              onClick={() => setShowNew(true)}
              style={{
                margin: '8px',
                padding: '8px',
                border: '1px dashed #222',
                borderRadius: '6px',
                textAlign: 'center',
                fontSize: '12px',
                color: '#444',
                cursor: 'pointer',
                transition: 'all .15s',
              }}
            >
              + New macro
            </div>
          )}
        </div>

        {/* Main area */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Tabs */}
          <div
            style={{
              display: 'flex',
              borderBottom: '1px solid #1a1a2e',
              background: '#050510',
            }}
          >
            {['write', 'compiled', 'export'].map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                style={{
                  padding: '10px 20px',
                  background: 'transparent',
                  border: 'none',
                  borderBottom: `2px solid ${
                    tab === t ? '#7F77DD' : 'transparent'
                  }`,
                  color: tab === t ? '#fff' : '#444',
                  fontSize: '13px',
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                  transition: 'all .15s',
                }}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Write tab */}
          {tab === 'write' && (
            <div
              style={{
                flex: 1,
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                overflow: 'hidden',
              }}
            >
              {/* Code editor */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  borderRight: '1px solid #1a1a2e',
                }}
              >
                <div
                  style={{
                    padding: '6px 14px',
                    fontSize: '11px',
                    color: '#444',
                    borderBottom: '1px solid #1a1a2e',
                    display: 'flex',
                    justifyContent: 'space-between',
                    background: '#050510',
                  }}
                >
                  <span style={{ fontFamily: 'monospace' }}>
                    {macros[selected]?.name}.mg
                  </span>
                  <span>{code.split('\n').length} lines</span>
                </div>
                <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: '36px',
                      padding: '14px 6px',
                      background: '#030308',
                      fontFamily: 'monospace',
                      fontSize: '11px',
                      color: '#333',
                      lineHeight: '1.7',
                      textAlign: 'right',
                      userSelect: 'none',
                      borderRight: '1px solid #111',
                    }}
                  >
                    {code.split('\n').map((_, i) => (
                      <div key={i}>{i + 1}</div>
                    ))}
                  </div>
                  <textarea
                    value={code}
                    onChange={(e) => handleCodeChange(e.target.value)}
                    spellCheck={false}
                    onKeyDown={(e) => {
                      if (e.key === 'Tab') {
                        e.preventDefault();
                        const s = e.currentTarget.selectionStart;
                        const newVal =
                          code.substring(0, s) + '  ' + code.substring(s);
                        handleCodeChange(newVal);
                      }
                    }}
                    style={{
                      flex: 1,
                      padding: '14px',
                      background: '#030308',
                      border: 'none',
                      outline: 'none',
                      color: '#ccc',
                      fontFamily: 'monospace',
                      fontSize: '12px',
                      lineHeight: '1.7',
                      resize: 'none',
                    }}
                  />
                </div>
                <div
                  style={{
                    padding: '4px 14px',
                    fontSize: '10px',
                    color: '#333',
                    borderTop: '1px solid #111',
                    background: '#030308',
                    display: 'flex',
                    gap: '12px',
                  }}
                >
                  <span style={{ color: '#2a6' }}>● Ready</span>
                  <span>Anigist Script .mg</span>
                  <span>{code.split('\n').length} lines</span>
                </div>
              </div>

              {/* Preview */}
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <div
                  style={{
                    padding: '6px 14px',
                    fontSize: '11px',
                    color: '#444',
                    borderBottom: '1px solid #1a1a2e',
                    display: 'flex',
                    justifyContent: 'space-between',
                    background: '#050510',
                  }}
                >
                  <span>Live preview</span>
                  <span>60fps · canvas</span>
                </div>
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#030308',
                    position: 'relative',
                  }}
                >
                  <canvas
                    ref={canvasRef}
                    width={320}
                    height={240}
                    style={{ borderRadius: '8px', border: '1px solid #1a1a2e' }}
                  />
                </div>
                {/* Controls */}
                <div
                  style={{
                    padding: '10px 14px',
                    borderTop: '1px solid #1a1a2e',
                    background: '#050510',
                    display: 'flex',
                    gap: '8px',
                    flexWrap: 'wrap',
                  }}
                >
                  {['walk', 'run', 'slash', 'jump', 'impact'].map((name) => (
                    <button
                      key={name}
                      onClick={() => {
                        const idx = macros.findIndex((m) => m.name === name);
                        if (idx >= 0) setSelected(idx);
                        else startPreview(name);
                      }}
                      style={{
                        padding: '4px 10px',
                        background:
                          macros[selected]?.name === name ? '#7F77DD' : '#111',
                        border: '1px solid',
                        borderColor:
                          macros[selected]?.name === name ? '#7F77DD' : '#222',
                        borderRadius: '4px',
                        color:
                          macros[selected]?.name === name ? '#fff' : '#555',
                        fontSize: '11px',
                        cursor: 'pointer',
                      }}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Compiled tab */}
          {tab === 'compiled' && (
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  padding: '6px 14px',
                  fontSize: '11px',
                  color: '#444',
                  borderBottom: '1px solid #1a1a2e',
                  background: '#050510',
                }}
              >
                Compiled output — what Anigist generates from your .mg file
              </div>
              <textarea
                value={compiled}
                readOnly
                style={{
                  flex: 1,
                  padding: '16px',
                  background: '#030308',
                  border: 'none',
                  outline: 'none',
                  color: '#888',
                  fontFamily: 'monospace',
                  fontSize: '12px',
                  lineHeight: '1.7',
                  resize: 'none',
                }}
              />
            </div>
          )}

          {/* Export tab */}
          {tab === 'export' && (
            <div style={{ flex: 1, padding: '24px', overflowY: 'auto' }}>
              <div
                style={{
                  fontSize: '15px',
                  fontWeight: '600',
                  marginBottom: '6px',
                }}
              >
                Export: {macros[selected]?.name}.mg
              </div>
              <div
                style={{
                  fontSize: '13px',
                  color: '#555',
                  marginBottom: '24px',
                }}
              >
                Save your macro and integrate it into your Anigist website
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1fr',
                  gap: '12px',
                  marginBottom: '24px',
                }}
              >
                {[
                  { label: 'Save .mg file', icon: '⬇', action: saveMacro },
                  { label: 'Copy raw code', icon: '⎘', action: copyCode },
                  {
                    label: 'Copy compiled JS',
                    icon: '{ }',
                    action: () => {
                      navigator.clipboard.writeText(compiled);
                      log('Compiled JS copied');
                    },
                  },
                ].map((b) => (
                  <button
                    key={b.label}
                    onClick={b.action}
                    style={{
                      padding: '16px 12px',
                      background: '#111',
                      border: '1px solid #222',
                      borderRadius: '8px',
                      color: '#888',
                      fontSize: '13px',
                      cursor: 'pointer',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: '20px', marginBottom: '6px' }}>
                      {b.icon}
                    </div>
                    {b.label}
                  </button>
                ))}
              </div>

              <div
                style={{
                  fontSize: '12px',
                  color: '#444',
                  marginBottom: '8px',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                }}
              >
                Add to your website (3 steps)
              </div>
              <div
                style={{
                  background: '#111',
                  border: '1px solid #1a1a2e',
                  borderRadius: '8px',
                  padding: '16px',
                  fontFamily: 'monospace',
                  fontSize: '12px',
                  color: '#666',
                  lineHeight: '2',
                }}
              >
                <div>
                  <span style={{ color: '#7F77DD' }}>Step 1</span> — Save as{' '}
                  {macros[selected]?.name}.mg
                </div>
                <div>
                  <span style={{ color: '#7F77DD' }}>Step 2</span> — Put in your
                  project: /public/macros/{macros[selected]?.name}.mg
                </div>
                <div>
                  <span style={{ color: '#7F77DD' }}>Step 3</span> — In editor,
                  user types:
                </div>
                <div style={{ marginLeft: '16px', color: '#ccc' }}>
                  macro {macros[selected]?.name} speed=fast
                </div>
                <div>
                  <span style={{ color: '#7F77DD' }}>Step 4</span> — Anigist
                  engine runs your macro
                </div>
                <div>
                  <span style={{ color: '#7F77DD' }}>Step 5</span> — Canvas
                  renders it at 60fps
                </div>
              </div>
            </div>
          )}

          {/* Log */}
          <div
            style={{
              borderTop: '1px solid #1a1a2e',
              padding: '8px 14px',
              background: '#030308',
              fontFamily: 'monospace',
              fontSize: '11px',
              color: '#444',
              maxHeight: '72px',
              overflowY: 'auto',
            }}
          >
            {logs.map((l, i) => (
              <div
                key={i}
                style={{ color: i === logs.length - 1 ? '#2a6' : '#333' }}
              >
                {l}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function btnStyle(bg: string, color: string, primary = false, width = 'auto') {
  return {
    padding: '6px 14px',
    background: bg,
    border: `1px solid ${primary ? bg : '#333'}`,
    borderRadius: '6px',
    color,
    fontSize: '12px',
    cursor: 'pointer',
    width,
    fontWeight: primary ? '600' : '400',
  } as React.CSSProperties;
}