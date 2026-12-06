import React, { useEffect, useRef } from 'react';
import { getMoodVisual } from '../utils/moodTheme';

interface MoodVisualizerProps {
  mood?: string | null;
  energyScore?: number;
  tempo?: number;
  isPlaying: boolean;
  analyserNode: AnalyserNode | null;
  className?: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

function drawHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  const topCurveHeight = size * 0.3;
  ctx.moveTo(x, y + topCurveHeight);
  ctx.bezierCurveTo(x, y, x - size / 2, y, x - size / 2, y + topCurveHeight);
  ctx.bezierCurveTo(
    x - size / 2,
    y + (size + topCurveHeight) / 2,
    x,
    y + (size + topCurveHeight) / 1.15,
    x,
    y + size
  );
  ctx.bezierCurveTo(
    x,
    y + (size + topCurveHeight) / 1.15,
    x + size / 2,
    y + (size + topCurveHeight) / 2,
    x + size / 2,
    y + topCurveHeight
  );
  ctx.bezierCurveTo(x + size / 2, y, x, y, x, y + topCurveHeight);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export const MoodVisualizer: React.FC<MoodVisualizerProps> = ({
  mood,
  energyScore = 60,
  tempo = 115,
  isPlaying,
  analyserNode,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const phaseRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(300, Math.floor(rect.width * dpr));
      canvas.height = Math.max(200, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const visual = getMoodVisual(mood);
    const particleCount = visual.particleStyle === 'rain' ? 75 : 42;

    if (particlesRef.current.length !== particleCount) {
      const rect = canvas.getBoundingClientRect();
      particlesRef.current = Array.from({ length: particleCount }, () => ({
        x: Math.random() * (rect.width || 800),
        y: Math.random() * (rect.height || 400),
        vx: (Math.random() - 0.5) * 0.8,
        vy:
          visual.particleStyle === 'rain'
            ? 2.2 + Math.random() * 2.5
            : visual.particleStyle === 'orbs' || visual.particleStyle === 'hearts'
            ? -(0.3 + Math.random() * 0.9)
            : (Math.random() - 0.5) * 0.5,
        size:
          visual.particleStyle === 'rain'
            ? 10 + Math.random() * 14
            : 4 + Math.random() * 10,
        alpha: 0.2 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
      }));
    }

    const freqData = analyserNode
      ? new Uint8Array(analyserNode.frequencyBinCount)
      : new Uint8Array(64);

    let rafId = 0;

    const renderFrame = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width || 800;
      const h = rect.height || 400;
      const speedFactor = isPlaying
        ? 0.6 + (energyScore / 100) * 1.1 + (tempo / 140) * 0.4
        : 0.22;

      if (!prefersReducedMotion) {
        phaseRef.current += 0.025 * speedFactor;
      }

      // Extract real Web Audio FFT spectrum when playing, or subtle breathing curve when idle
      let bassAvg = 0;
      let midAvg = 0;
      if (analyserNode && isPlaying) {
        analyserNode.getByteFrequencyData(freqData);
        let bSum = 0;
        let mSum = 0;
        for (let i = 0; i < 12; i++) bSum += freqData[i] || 0;
        for (let i = 12; i < 40; i++) mSum += freqData[i] || 0;
        bassAvg = bSum / (12 * 255);
        midAvg = mSum / (28 * 255);
      } else if (isPlaying) {
        bassAvg = 0.25 + 0.15 * Math.sin(phaseRef.current * 2.2);
        midAvg = 0.2 + 0.12 * Math.cos(phaseRef.current * 1.7);
      } else {
        bassAvg = 0.08;
        midAvg = 0.06;
      }

      ctx.clearRect(0, 0, w, h);

      // Ambient mood gradient backdrop
      const grad = ctx.createRadialGradient(
        w * (0.5 + 0.08 * Math.sin(phaseRef.current * 0.5)),
        h * (0.45 + 0.06 * Math.cos(phaseRef.current * 0.4)),
        20,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * (0.65 + bassAvg * 0.25)
      );
      grad.addColorStop(0, `${visual.primary}38`);
      grad.addColorStop(0.5, `${visual.secondary}22`);
      grad.addColorStop(1, 'rgba(8, 7, 15, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Mood-specific particles
      for (const p of particlesRef.current) {
        if (!prefersReducedMotion) {
          if (visual.particleStyle === 'rain') {
            p.y += p.vy * speedFactor * 1.3;
            p.x -= 0.35 * speedFactor;
          } else if (visual.particleStyle === 'neon') {
            p.x += p.vx * speedFactor * 2.4;
            p.y += p.vy * speedFactor * 2.4;
          } else {
            p.y += p.vy * speedFactor;
            p.x += Math.sin(phaseRef.current + p.phase) * 0.45;
          }

          if (p.y > h + 20) p.y = -20;
          if (p.y < -20) p.y = h + 20;
          if (p.x > w + 20) p.x = -20;
          if (p.x < -20) p.x = w + 20;
        }

        const reactiveAlpha = Math.min(0.9, p.alpha + bassAvg * 0.35);

        if (visual.particleStyle === 'rain') {
          ctx.save();
          ctx.strokeStyle = visual.accent;
          ctx.globalAlpha = reactiveAlpha * 0.55;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 3, p.y + p.size);
          ctx.stroke();
          ctx.restore();
        } else if (visual.particleStyle === 'hearts') {
          drawHeart(ctx, p.x, p.y, p.size * 1.15, visual.primary, reactiveAlpha * 0.65);
        } else {
          ctx.save();
          ctx.globalAlpha = reactiveAlpha * 0.5;
          ctx.fillStyle = p.phase > Math.PI ? visual.primary : visual.accent;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.4 + bassAvg * 0.45), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Layered Harmonic Sound Waves
      const waveLayers = visual.particleStyle === 'neon' ? 3 : 2;
      for (let layer = 0; layer < waveLayers; layer++) {
        ctx.save();
        ctx.beginPath();
        ctx.lineWidth = layer === 0 ? 2.2 : 1.3;
        ctx.strokeStyle = layer === 0 ? visual.primary : layer === 1 ? visual.accent : visual.secondary;
        ctx.globalAlpha = layer === 0 ? 0.85 : 0.45;

        const baseY = h * 0.55;
        const ampBase = (18 + (energyScore / 100) * 34) * (0.45 + bassAvg * 1.4);

        for (let x = 0; x <= w; x += 6) {
          const norm = x / w;
          const binIdx = Math.min(freqData.length - 1, Math.floor(norm * 48));
          const specVal =
            analyserNode && isPlaying
              ? (freqData[binIdx] || 0) / 255
              : 0.25 + 0.2 * Math.sin(norm * 8 + phaseRef.current);

          const envelope = Math.sin(norm * Math.PI);
          const y =
            baseY +
            Math.sin(norm * (6 + layer * 3) + phaseRef.current * (1 + layer * 0.35)) *
              ampBase *
              envelope *
              (0.55 + specVal * 0.9);

          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Bottom Equalizer Frequency Bars
      const barCount = Math.min(48, Math.floor(w / 14));
      const barWidth = Math.max(3, (w - 48) / barCount - 4);
      const startX = (w - barCount * (barWidth + 4)) / 2;

      for (let i = 0; i < barCount; i++) {
        let level = 0;
        if (analyserNode && isPlaying) {
          const bin = Math.min(freqData.length - 1, Math.floor((i / barCount) * 64));
          level = (freqData[bin] || 0) / 255;
        } else if (isPlaying) {
          level =
            0.22 +
            0.55 *
              Math.abs(
                Math.sin(phaseRef.current * 1.8 + i * 0.35) *
                  Math.cos(phaseRef.current * 0.9 - i * 0.2)
              ) *
              (0.5 + energyScore / 160);
        } else {
          level = 0.06 + 0.04 * Math.sin(phaseRef.current + i * 0.4);
        }

        const barH = Math.max(4, level * (h * 0.34));
        const bx = startX + i * (barWidth + 4);
        const by = h - barH - 14;

        const barGrad = ctx.createLinearGradient(bx, by, bx, h - 14);
        barGrad.addColorStop(0, visual.accent);
        barGrad.addColorStop(1, `${visual.primary}66`);
        ctx.fillStyle = barGrad;
        ctx.beginPath();
        ctx.roundRect(bx, by, barWidth, barH, 3);
        ctx.fill();
      }

      // Subtle central pulse ring
      if (isPlaying || midAvg > 0.05) {
        const radius = 38 + bassAvg * 44;
        ctx.save();
        ctx.strokeStyle = visual.primary;
        ctx.globalAlpha = 0.22 + bassAvg * 0.25;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(w / 2, h * 0.38, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [mood, energyScore, tempo, isPlaying, analyserNode]);

  return (
    <canvas
      ref={canvasRef}
      className={`block w-full h-full ${className}`}
      aria-label={`Dynamic ${mood || 'music'} mood visualizer`}
    />
  );
};
