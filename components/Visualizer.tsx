import React, { useEffect, useRef } from 'react';
import { ConnectionState } from '../types';

interface VisualizerProps {
  state: ConnectionState;
}

const Visualizer: React.FC<VisualizerProps> = ({ state }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    const animate = () => {
      time += 0.05;
      const width = canvas.width;
      const height = canvas.height;
      const centerY = height / 2;

      ctx.clearRect(0, 0, width, height);

      // Only animate if connected or connecting
      if (state === ConnectionState.DISCONNECTED || state === ConnectionState.ERROR) {
        // Draw flat line
        ctx.beginPath();
        ctx.moveTo(0, centerY);
        ctx.lineTo(width, centerY);
        ctx.strokeStyle = '#374151'; // gray-700
        ctx.lineWidth = 2;
        ctx.stroke();
        return;
      }

      ctx.beginPath();
      ctx.moveTo(0, centerY);

      // Simple sine wave simulation for visual feedback
      // In a real app with AnalyserNode, we would map frequency data here
      const amplitude = state === ConnectionState.CONNECTED ? 30 : 5;
      const frequency = state === ConnectionState.CONNECTED ? 0.02 : 0.01;
      const speed = state === ConnectionState.CONNECTED ? 4 : 2;

      for (let x = 0; x < width; x++) {
        const y = centerY + Math.sin(x * frequency + time * speed) * amplitude * Math.sin(x / width * Math.PI); 
        ctx.lineTo(x, y);
      }

      ctx.strokeStyle = state === ConnectionState.CONNECTED ? '#3b82f6' : '#fbbf24'; // Blue or Amber
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [state]);

  return (
    <canvas 
      ref={canvasRef} 
      width={400} 
      height={100} 
      className="w-full h-24 rounded-lg bg-gray-900 border border-gray-800"
    />
  );
};

export default Visualizer;