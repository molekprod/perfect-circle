/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw, Trophy, MousePointer2, Share2 } from 'lucide-react';

interface Point {
  x: number;
  y: number;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [points, setPoints] = useState<Point[]>([]);
  const [score, setScore] = useState<number | null>(null);
  const [bestScore, setBestScore] = useState<number>(0);
  const [feedback, setFeedback] = useState<string>('');

  // Initialize canvas size
  useEffect(() => {
    const updateCanvasSize = () => {
      if (containerRef.current && canvasRef.current) {
        const { width, height } = containerRef.current.getBoundingClientRect();
        canvasRef.current.width = width;
        canvasRef.current.height = height;
      }
    };

    updateCanvasSize();
    window.addEventListener('resize', updateCanvasSize);
    return () => window.removeEventListener('resize', updateCanvasSize);
  }, []);

  const calculateScore = (pts: Point[]) => {
    if (pts.length < 10) return 0;

    // 1. Calculate centroid
    const sumX = pts.reduce((acc, p) => acc + p.x, 0);
    const sumY = pts.reduce((acc, p) => acc + p.y, 0);
    const centerX = sumX / pts.length;
    const centerY = sumY / pts.length;

    // 2. Calculate distances from center
    const distances = pts.map(p => {
      const dx = p.x - centerX;
      const dy = p.y - centerY;
      return Math.sqrt(dx * dx + dy * dy);
    });

    // 3. Calculate average radius
    const avgRadius = distances.reduce((acc, d) => acc + d, 0) / distances.length;

    // 4. Calculate variance (how much points deviate from a perfect circle)
    const variance = distances.reduce((acc, d) => acc + Math.pow(d - avgRadius, 2), 0) / distances.length;
    const stdDev = Math.sqrt(variance);

    // 5. Check closure (start vs end)
    const start = pts[0];
    const end = pts[pts.length - 1];
    const closureDist = Math.sqrt(Math.pow(start.x - end.x, 2) + Math.pow(start.y - end.y, 2));
    
    // Normalize score
    // stdDev / avgRadius is a good measure of circularity
    // closureDist / avgRadius is a good measure of how well it's closed
    const circularityScore = Math.max(0, 100 - (stdDev / avgRadius) * 250);
    const closureScore = Math.max(0, 100 - (closureDist / avgRadius) * 100);
    
    // Final weighted score
    const finalScore = (circularityScore * 0.8) + (closureScore * 0.2);
    
    return Math.round(finalScore * 10) / 10;
  };

  const getFeedback = (s: number) => {
    const tier1 = [
      "Is that a circle or a topographical map of a potato?",
      "I've seen straighter lines in a bowl of spaghetti.",
      "Are you drawing with your elbow? Or maybe your chin?",
      "That's not a circle, that's a cry for help.",
      "My 4-year-old cousin draws better circles during a tantrum.",
      "You missed the point... and the circle... and basically everything.",
      "Did you sneeze halfway through, or is this just who you are?",
      "If disappointment was a shape, it would look exactly like that.",
      "I didn't know it was possible to fail this hard at geometry.",
      "Please tell me you were blindfolded. Please."
    ];
    const tier2 = [
      "It's... unique. In a 'failed art project' kind of way.",
      "Almost a circle. In the same way a brick is almost a ball.",
      "Keep it up and you might reach 'mediocre' by next year.",
      "This is what happens when you try, but don't try hard enough.",
      "It has character. Mostly the character of a flat tire.",
      "I've seen circles. This... is a polygon with self-esteem issues.",
      "You're getting there. 'There' being a retirement home for bad artists.",
      "A for effort. F for actual execution.",
      "It's round-ish. Like a squashed tomato.",
      "You call that a curve? I call that a series of unfortunate events."
    ];
    const tier3 = [
      "Not bad. For a human I guess.",
      "Almost impressive. Almost.",
      "You probably think you're Leonardo da Vinci now, don't you?",
      "A bit wobbly, but I'll let it slide because I'm feeling generous.",
      "I've seen robots do better, but you're cute for a carbon-based lifeform.",
      "Finally, something that doesn't make my pixels hurt.",
      "It's good. Too bad it took you a hundred tries to get here.",
      "Close enough to perfect to be annoying.",
      "Don't get too excited. It's just a circle, not a personality.",
      "Wow. You're actually slightly useful at drawing loops. Congrats?"
    ];

    if (s <= 33.33) {
      return tier1[Math.floor(Math.random() * tier1.length)];
    } else if (s <= 66.66) {
      return tier2[Math.floor(Math.random() * tier2.length)];
    } else {
      return tier3[Math.floor(Math.random() * tier3.length)];
    }
  };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw the current line
    if (points.length > 1) {
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      ctx.strokeStyle = '#141414';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }
      ctx.stroke();
    }

    // If score is calculated, draw the "perfect" center and average radius for comparison
    if (score !== null && points.length > 0) {
      const sumX = points.reduce((acc, p) => acc + p.x, 0);
      const sumY = points.reduce((acc, p) => acc + p.y, 0);
      const centerX = sumX / points.length;
      const centerY = sumY / points.length;

      const distances = points.map(p => Math.sqrt(Math.pow(p.x - centerX, 2) + Math.pow(p.y - centerY, 2)));
      const avgRadius = distances.reduce((acc, d) => acc + d, 0) / distances.length;

      ctx.beginPath();
      ctx.arc(centerX, centerY, avgRadius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(20, 20, 20, 0.1)';
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(centerX, centerY, 3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(20, 20, 20, 0.3)';
      ctx.fill();
    }
  }, [points, score]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    if (score !== null) {
      setScore(null);
      setPoints([]);
    }
    setIsDrawing(true);
    const point = getPoint(e);
    setPoints([point]);
  };

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const point = getPoint(e);
    setPoints(prev => [...prev, point]);
  };

  const handleEnd = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    
    if (points.length > 20) {
      const finalScore = calculateScore(points);
      setScore(finalScore);
      setFeedback(getFeedback(finalScore));
      if (finalScore > bestScore) {
        setBestScore(finalScore);
      }
    } else {
      setPoints([]);
    }
  };

  const getPoint = (e: React.MouseEvent | React.TouchEvent): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    
    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const reset = () => {
    setPoints([]);
    setScore(null);
    setFeedback('');
  };

  const handleShare = async () => {
    if (score === null) return;
    
    const text = `I just drew a ${score}% perfect circle on Perfect Circle! ${feedback} Can you beat me?`;
    const url = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Perfect Circle Challenge',
          text: text,
          url: url,
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      // Fallback: Twitter/X intent
      const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
      window.open(shareUrl, '_blank');
    }
  };

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans overflow-hidden flex flex-col">
      {/* Header */}
      <header className="p-6 flex justify-between items-center border-b border-[#141414]/10">
        <div>
          <h1 className="text-2xl font-bold tracking-tighter uppercase italic font-serif">Perfect Circle</h1>
          <p className="text-xs opacity-50 uppercase tracking-widest">Precision Challenge</p>
        </div>
        <div className="flex gap-8">
          <div className="text-right">
            <p className="text-[10px] uppercase opacity-50 tracking-wider">Best Score</p>
            <p className="text-xl font-mono font-bold">{bestScore}%</p>
          </div>
        </div>
      </header>

      {/* Main Game Area */}
      <main className="flex-1 relative flex items-center justify-center p-4">
        <div 
          ref={containerRef}
          className="w-full max-w-4xl aspect-square bg-white rounded-3xl shadow-2xl relative overflow-hidden cursor-crosshair touch-none"
          onMouseDown={handleStart}
          onMouseMove={handleMove}
          onMouseUp={handleEnd}
          onMouseLeave={handleEnd}
          onTouchStart={handleStart}
          onTouchMove={handleMove}
          onTouchEnd={handleEnd}
        >
          <canvas 
            ref={canvasRef}
            className="absolute inset-0 w-full h-full"
          />

          {/* Instructions Overlay */}
          <AnimatePresence>
            {!isDrawing && points.length === 0 && score === null && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
              >
                <div className="bg-[#141414] text-white p-6 rounded-full mb-4 animate-bounce">
                  <MousePointer2 size={32} />
                </div>
                <p className="text-lg font-medium opacity-60">Click and drag to draw a circle</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Score Overlay */}
          <AnimatePresence>
            {score !== null && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center p-4 z-10 pointer-events-none"
              >
                <div className="bg-white/90 backdrop-blur-md p-6 sm:p-12 rounded-[32px] sm:rounded-[40px] border border-[#141414]/5 shadow-2xl flex flex-col items-center pointer-events-auto max-w-[90%] sm:max-w-md w-full text-center">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", damping: 12 }}
                    className="mb-2"
                  >
                    <Trophy className="text-yellow-500 w-10 h-10 sm:w-12 sm:h-12" />
                  </motion.div>
                  <h2 className="text-5xl sm:text-7xl font-mono font-black mb-2 leading-none">{score}%</h2>
                  <p className="text-base sm:text-lg font-serif italic opacity-70 mb-6 sm:mb-8 line-clamp-3">{feedback}</p>
                  
                  <div className="flex flex-col sm:flex-row gap-3 w-full">
                    <button 
                      onClick={reset}
                      className="flex-1 flex items-center justify-center gap-2 bg-[#141414] text-white px-6 py-4 rounded-full font-bold hover:scale-105 transition-transform active:scale-95 text-sm sm:text-base"
                    >
                      <RotateCcw size={18} />
                      Try Again
                    </button>
                    <button 
                      onClick={handleShare}
                      className="flex-1 flex items-center justify-center gap-2 bg-white text-[#141414] border-2 border-[#141414] px-6 py-4 rounded-full font-bold hover:scale-105 transition-transform active:scale-95 text-sm sm:text-base"
                    >
                      <Share2 size={18} />
                      Share
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Floating Stats */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-4">
          {isDrawing && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#141414] text-white px-6 py-2 rounded-full text-sm font-mono"
            >
              Drawing... {points.length} pts
            </motion.div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="p-6 border-t border-[#141414]/10 flex justify-between items-center bg-white/50 backdrop-blur-sm">
        <div className="flex gap-4">
          <div className="h-1 w-12 bg-[#141414] rounded-full" />
          <div className="h-1 w-8 bg-[#141414]/20 rounded-full" />
          <div className="h-1 w-4 bg-[#141414]/20 rounded-full" />
        </div>
        <p className="text-[10px] uppercase tracking-widest opacity-40">
          Built for Precision & Elegance
        </p>
      </footer>
    </div>
  );
}
