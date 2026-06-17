import React, { useEffect, useState } from 'react';
import { Cpu, Sliders, Database, ArrowRight, Check, AlertTriangle, Flame } from 'lucide-react';

export default function FusionEngine({ 
  cnnScore, 
  ndviScore, 
  spatialScore, 
  vocScore, 
  tempHumScore,
  weights, 
  setWeights, 
  fusionScore,
  uncertainLogs,
  clearLogs
}) {
  const { w1, w2, w3, w4, w5 } = weights;
  const sumWeights = w1 + w2 + w3 + w4 + w5;

  const handleSliderChange = (param, value) => {
    setWeights(prev => ({
      ...prev,
      [param]: parseFloat(value)
    }));
  };

  // Determine active decision state based on score boundaries
  const getDecisionState = () => {
    if (fusionScore >= 0.85) {
      return {
        label: 'CUT (ZAP TARGET)',
        color: 'text-red-400 bg-red-950/40 border-red-500/30',
        glow: 'glow-red',
        icon: <Flame className="w-5 h-5 text-red-500 animate-pulse" />,
        action: 'Actuator zapper active. Dispatching laser.'
      };
    } else if (fusionScore <= 0.60) {
      return {
        label: 'PROTECT (SAFE)',
        color: 'text-emerald-400 bg-emerald-950/40 border-emerald-500/30',
        glow: 'glow-green',
        icon: <Check className="w-5 h-5 text-emerald-500" />,
        action: 'Crop protection verified. No zapping.'
      };
    } else {
      return {
        label: 'LOG & SKIP (UNCERTAIN)',
        color: 'text-amber-400 bg-amber-950/40 border-amber-500/30',
        glow: 'glow-amber',
        icon: <AlertTriangle className="w-5 h-5 text-amber-500 animate-bounce" />,
        action: 'Uncertain boundary. Logging sensor array for annotation.'
      };
    }
  };

  const decision = getDecisionState();

  return (
    <div className="glass-panel p-6 flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-indigo-400" />
          <h2 className="text-lg font-semibold tracking-wider text-slate-100 uppercase">AgriNex Fusion Engine</h2>
        </div>
        <span className="text-[10px] text-indigo-300 font-bold px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20">
          ALGORITHM: COV-NDVI-GPS-VOC
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch flex-grow">
        
        {/* Left Side: Formula & Weight Sliders */}
        <div className="flex flex-col gap-4">
          <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-900 text-xs">
            <div className="text-slate-400 font-semibold mb-1 text-[10px] uppercase">Decision Boundary Formula</div>
            <div className="text-slate-200 overflow-x-auto whitespace-nowrap font-mono py-1">
              Final Score = (w₁·CNN + w₂·NDVI + w₃·Spatial + w₄·VOC + w₅·Env) / ∑w
            </div>
            <div className="text-[10px] text-slate-500 mt-1">
              Active Sum of Weights: {sumWeights.toFixed(2)} (Values normalized automatically)
            </div>
          </div>

          {/* Sliders Container */}
          <div className="flex flex-col gap-3">
            {/* CNN Weight Slider */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-300 font-medium">w₁: CNN Vision (RGB)</span>
                <span className="text-indigo-400 font-bold">{w1.toFixed(2)}</span>
              </div>
              <input 
                type="range" min="0" max="1" step="0.05" value={w1}
                onChange={(e) => handleSliderChange('w1', e.target.value)}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
            </div>

            {/* NDVI Weight Slider */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-300 font-medium">w₂: NDVI Spectral (NIR)</span>
                <span className="text-indigo-400 font-bold">{w2.toFixed(2)}</span>
              </div>
              <input 
                type="range" min="0" max="1" step="0.05" value={w2}
                onChange={(e) => handleSliderChange('w2', e.target.value)}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
            </div>

            {/* Spatial Row Weight Slider */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-300 font-medium">w₃: GPS Row Centerline</span>
                <span className="text-indigo-400 font-bold">{w3.toFixed(2)}</span>
              </div>
              <input 
                type="range" min="0" max="1" step="0.05" value={w3}
                onChange={(e) => handleSliderChange('w3', e.target.value)}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
            </div>

            {/* VOC Weight Slider */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-300 font-medium">w₄: VOC Fingerprint</span>
                <span className="text-indigo-400 font-bold">{w4.toFixed(2)}</span>
              </div>
              <input 
                type="range" min="0" max="1" step="0.05" value={w4}
                onChange={(e) => handleSliderChange('w4', e.target.value)}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
            </div>

            {/* Temp/Humidity Weight Slider */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-300 font-medium">w₅: Ambient Temp/Hum</span>
                <span className="text-indigo-400 font-bold">{w5.toFixed(2)}</span>
              </div>
              <input 
                type="range" min="0" max="1" step="0.05" value={w5}
                onChange={(e) => handleSliderChange('w5', e.target.value)}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Right Side: Output Score Meter & Retraining Logs */}
        <div className="flex flex-col gap-4">
          
          {/* Decision Outcome Panel */}
          <div className={`p-4 rounded-xl border flex items-center justify-between transition-all ${decision.color}`}>
            <div className="flex items-center gap-3">
              {decision.icon}
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Live Fusion Output</span>
                <span className={`text-base font-bold tracking-wide ${decision.glow}`}>{decision.label}</span>
                <span className="text-[11px] text-slate-300 mt-0.5">{decision.action}</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-slate-400 uppercase font-semibold">Fusion Score</div>
              <div className="text-3xl font-extrabold font-mono tracking-tight text-white">
                {fusionScore.toFixed(3)}
              </div>
            </div>
          </div>

          {/* Retraining Database Logs Panel */}
          <div className="flex-grow flex flex-col bg-slate-950/80 border border-slate-900 rounded-xl overflow-hidden min-h-[160px]">
            <div className="flex items-center justify-between px-4 py-2 border-b border-slate-900 bg-slate-950">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-400">
                <Database className="w-3.5 h-3.5" />
                RETRAINING DATABASE
              </div>
              <button 
                onClick={clearLogs}
                className="text-[10px] text-slate-500 hover:text-slate-300 transition-colors uppercase font-bold"
              >
                Clear
              </button>
            </div>
            
            <div className="p-3 flex-grow overflow-y-auto max-h-[150px] font-mono text-[10px] flex flex-col gap-2">
              {uncertainLogs.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-600 text-center py-4">
                  No uncertain detections logged.<br/>Adjust sliders to expand threshold logic.
                </div>
              ) : (
                [...uncertainLogs].reverse().map((log, index) => (
                  <div key={index} className="flex gap-2 border-b border-slate-900/60 pb-1.5 last:border-0">
                    <span className="text-indigo-400">[{log.time}]</span>
                    <div className="flex-grow">
                      <span className="text-amber-400">LOGGED</span>: CNN: {log.cnn.toFixed(2)}, NDVI: {log.ndvi.toFixed(2)}, VOC: {log.voc.toFixed(0)}ppm.
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
