import React, { useState, useEffect } from 'react';
import { Camera, Eye, Zap, ShieldAlert, Cpu } from 'lucide-react';

export default function AICameraFeed({ currentTarget, isZapping, fusionScore, cnnScore, ndviScore }) {
  const [viewMode, setViewMode] = useState('rgb'); // 'rgb' or 'nir'
  const [zapActive, setZapActive] = useState(false);

  // Sync zapping state with hardware simulation trigger
  useEffect(() => {
    if (isZapping) {
      setZapActive(true);
      const timer = setTimeout(() => setZapActive(false), 800);
      return () => clearTimeout(timer);
    }
  }, [isZapping, currentTarget]);

  return (
    <div className="glass-panel p-6 flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Camera className="w-5 h-5 text-emerald-400" />
          <h2 className="text-lg font-semibold tracking-wider text-slate-100 uppercase">AI Target Camera</h2>
        </div>
        <div className="flex bg-slate-800/80 p-0.5 rounded-lg border border-slate-700">
          <button
            onClick={() => setViewMode('rgb')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
              viewMode === 'rgb'
                ? 'bg-emerald-500 text-slate-900 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            RGB Feed
          </button>
          <button
            onClick={() => setViewMode('nir')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
              viewMode === 'nir'
                ? 'bg-rose-500 text-slate-900 shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            NDVI (NIR)
          </button>
        </div>
      </div>

      {/* Screen Container */}
      <div className="relative flex-grow min-h-[260px] rounded-xl overflow-hidden border border-slate-800 bg-slate-950 flex items-center justify-center">
        {/* Mock Live Feed Images */}
        <img
          src={currentTarget.type === 'WEED' ? '/congress_weed.png' : '/tomato_crop.png'}
          alt="Weeder Feed"
          className="absolute inset-0 w-full h-full object-cover select-none transition-all duration-500"
          style={{
            filter: viewMode === 'nir' 
              ? 'invert(0.1) sepia(0.8) saturate(6) hue-rotate(310deg) contrast(1.3)' 
              : 'none'
          }}
        />

        {/* Scan lines */}
        <div className={`absolute inset-0 pointer-events-none scan-line ${viewMode === 'nir' ? 'scan-line-nir' : ''}`} />

        {/* Bounding Box Overlays */}
        {currentTarget.type !== 'SOIL' && (
          <div
            className={`absolute border-2 rounded-lg transition-all duration-300 pointer-events-none flex flex-col justify-between p-2`}
            style={{
              width: '60%',
              height: '60%',
              borderColor: currentTarget.type === 'WEED' ? '#ef4444' : '#22c55e',
              boxShadow: currentTarget.type === 'WEED' 
                ? '0 0 15px rgba(239, 68, 68, 0.4)' 
                : '0 0 15px rgba(34, 197, 94, 0.4)',
              background: currentTarget.type === 'WEED'
                ? 'rgba(239, 68, 68, 0.05)'
                : 'rgba(34, 197, 94, 0.05)'
            }}
          >
            {/* Corner Bracket Accents (CSS custom border styled) */}
            <div className="absolute -top-1 -left-1 w-3 h-3 border-t-4 border-l-4 rounded-tl" style={{ borderColor: currentTarget.type === 'WEED' ? '#ef4444' : '#22c55e' }} />
            <div className="absolute -top-1 -right-1 w-3 h-3 border-t-4 border-r-4 rounded-tr" style={{ borderColor: currentTarget.type === 'WEED' ? '#ef4444' : '#22c55e' }} />
            <div className="absolute -bottom-1 -left-1 w-3 h-3 border-b-4 border-l-4 rounded-bl" style={{ borderColor: currentTarget.type === 'WEED' ? '#ef4444' : '#22c55e' }} />
            <div className="absolute -bottom-1 -right-1 w-3 h-3 border-b-4 border-r-4 rounded-br" style={{ borderColor: currentTarget.type === 'WEED' ? '#ef4444' : '#22c55e' }} />

            {/* Label inside bounding box */}
            <div 
              className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider self-start shadow-md text-white"
              style={{ backgroundColor: currentTarget.type === 'WEED' ? '#ef4444' : '#22c55e' }}
            >
              {currentTarget.type === 'WEED' ? 'WEED: Parthenium' : 'CROP: Tomato'}
            </div>
            
            <div className="self-end text-xs font-bold text-white bg-slate-900/80 px-1.5 py-0.5 rounded">
              Conf: {(cnnScore * 100).toFixed(1)}%
            </div>
          </div>
        )}

        {/* Laser Zap Actuator Animation */}
        {isZapping && zapActive && currentTarget.type === 'WEED' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
            {/* The vertical laser beam */}
            <div className="absolute w-1.5 h-full bg-red-500 laser-beam glow-red" />
            {/* Horizontal sweep laser beam crossing at target center */}
            <div className="absolute h-1.5 w-full bg-red-500 laser-beam glow-red" style={{ animationDelay: '0.1s' }} />
            
            {/* Plasma Spark Impact */}
            <div className="relative w-16 h-16 rounded-full bg-white flex items-center justify-center animate-ping">
              <div className="w-8 h-8 rounded-full bg-red-500 shadow-lg glow-red" />
            </div>
            <div className="absolute px-3 py-1 bg-red-600 text-white font-bold rounded-lg text-xs uppercase tracking-widest animate-bounce">
              ⚡ ACTUATING LASER ZAP ⚡
            </div>
          </div>
        )}

        {/* Low Light / Night Vision Simulation Mode Grid Overlay */}
        <div className="absolute inset-0 opacity-15 pointer-events-none bg-[radial-gradient(transparent_50%,rgba(0,0,0,0.8))] bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_4px,3px_100%]" />
      </div>

      {/* Target Statistics Bar */}
      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="bg-slate-900/60 border border-slate-800/80 p-2.5 rounded-lg text-center">
          <div className="text-[10px] text-slate-400 uppercase font-semibold">Vision Score</div>
          <div className={`text-base font-bold ${currentTarget.type === 'WEED' ? 'text-rose-400' : 'text-emerald-400'}`}>
            {(cnnScore).toFixed(2)}
          </div>
        </div>
        <div className="bg-slate-900/60 border border-slate-800/80 p-2.5 rounded-lg text-center">
          <div className="text-[10px] text-slate-400 uppercase font-semibold">NDVI Signature</div>
          <div className={`text-base font-bold ${ndviScore > 0.7 ? 'text-emerald-400' : 'text-amber-400'}`}>
            {(ndviScore).toFixed(2)}
          </div>
        </div>
        <div className="bg-slate-900/60 border border-slate-800/80 p-2.5 rounded-lg text-center">
          <div className="text-[10px] text-slate-400 uppercase font-semibold">Fused Decision</div>
          <div className={`text-base font-bold ${fusionScore >= 0.85 ? 'text-rose-500' : fusionScore <= 0.60 ? 'text-emerald-400' : 'text-amber-400'}`}>
            {fusionScore >= 0.85 ? 'ZAP' : fusionScore <= 0.60 ? 'SAFE' : 'LOG'}
          </div>
        </div>
      </div>
    </div>
  );
}
