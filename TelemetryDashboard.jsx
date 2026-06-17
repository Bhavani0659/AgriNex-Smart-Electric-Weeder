import React, { useState, useRef, useEffect } from 'react';
import { Settings2, Battery, Gauge, Thermometer, ShieldAlert, ZapOff } from 'lucide-react';

export default function TelemetryDashboard({ 
  battery, 
  speed, 
  temp, 
  manualOverride, 
  setManualOverride,
  joystickVector,
  setJoystickVector
}) {
  const baseRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [handlePos, setHandlePos] = useState({ x: 0, y: 0 });

  const limitRadius = 35; // Maximum draggable radius in pixels

  const handleStart = () => {
    if (!manualOverride) return;
    setIsDragging(true);
  };

  const handleMove = (e) => {
    if (!isDragging || !baseRef.current || !manualOverride) return;

    const baseRect = baseRef.current.getBoundingClientRect();
    const centerX = baseRect.left + baseRect.width / 2;
    const centerY = baseRect.top + baseRect.height / 2;

    // Support both mouse and touch events
    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);

    let deltaX = clientX - centerX;
    let deltaY = clientY - centerY;

    // Limit position inside base circle boundary
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    if (distance > limitRadius) {
      deltaX = (deltaX / distance) * limitRadius;
      deltaY = (deltaY / distance) * limitRadius;
    }

    setHandlePos({ x: deltaX, y: deltaY });

    // Calculate normal vectors (-1 to 1) for steering and speed
    const steering = deltaX / limitRadius;
    const throttle = -deltaY / limitRadius; // negative Y is forward
    setJoystickVector({ steering, throttle });
  };

  const handleEnd = () => {
    setIsDragging(false);
    setHandlePos({ x: 0, y: 0 });
    setJoystickVector({ steering: 0, throttle: 0 });
  };

  // Bind mouseup/mousemove to window to prevent stickiness outside boundary
  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMove);
      window.addEventListener('mouseup', handleEnd);
      window.addEventListener('touchmove', handleMove);
      window.addEventListener('touchend', handleEnd);
    }
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleEnd);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleEnd);
    };
  }, [isDragging]);

  // Handle manual override toggled off: reset joystick state
  useEffect(() => {
    if (!manualOverride) {
      setHandlePos({ x: 0, y: 0 });
      setJoystickVector({ steering: 0, throttle: 0 });
    }
  }, [manualOverride]);

  return (
    <div className="glass-panel p-6 flex flex-col h-full justify-between">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Settings2 className="w-5 h-5 text-indigo-400" />
          <h2 className="text-lg font-semibold tracking-wider text-slate-100 uppercase">Telemetry & Controls</h2>
        </div>
        
        {/* Toggle Manual Override */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Manual Override</span>
          <button
            onClick={() => setManualOverride(!manualOverride)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              manualOverride ? 'bg-blue-600' : 'bg-slate-800 border border-slate-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                manualOverride ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Grid: Indicators & Joystick */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center flex-grow">
        
        {/* Telemetry diagnostics */}
        <div className="grid grid-cols-2 gap-3">
          
          {/* Battery Status */}
          <div className="bg-slate-950/60 border border-slate-900 p-3 rounded-xl flex items-center gap-3">
            <div className={`p-2 rounded-lg ${battery > 40 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
              <Battery className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-500 uppercase font-semibold">Battery</span>
              <span className="text-sm font-bold text-slate-200">{battery.toFixed(1)}%</span>
            </div>
          </div>

          {/* Speed Indicator */}
          <div className="bg-slate-950/60 border border-slate-900 p-3 rounded-xl flex items-center gap-3">
            <div className="p-2 rounded-lg bg-sky-500/10 text-sky-400">
              <Gauge className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-500 uppercase font-semibold">Speed</span>
              <span className="text-sm font-bold text-slate-200">{speed.toFixed(2)} km/h</span>
            </div>
          </div>

          {/* Motor Temp */}
          <div className="bg-slate-950/60 border border-slate-900 p-3 rounded-xl flex items-center gap-3">
            <div className={`p-2 rounded-lg ${temp < 60 ? 'bg-orange-500/10 text-orange-400' : 'bg-red-500/10 text-red-400 animate-pulse'}`}>
              <Thermometer className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-500 uppercase font-semibold">Motor Temp</span>
              <span className="text-sm font-bold text-slate-200">{temp.toFixed(0)}°C</span>
            </div>
          </div>

          {/* Actuator Status */}
          <div className="bg-slate-950/60 border border-slate-900 p-3 rounded-xl flex items-center gap-3">
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
              <Settings2 className="w-5 h-5 animate-spin" style={{ animationDuration: '3s' }} />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-500 uppercase font-semibold">Actuator</span>
              <span className="text-sm font-bold text-slate-200">Online</span>
            </div>
          </div>

        </div>

        {/* Joystick Section */}
        <div className="flex flex-col items-center justify-center p-3 border border-slate-900/60 bg-slate-950/40 rounded-xl">
          <div className="text-center mb-2">
            <span className="text-[10px] text-slate-400 uppercase font-semibold">Manual Vector</span>
            <div className="text-xs font-mono font-bold text-slate-300 mt-0.5">
              Steer: {joystickVector.steering.toFixed(2)} | Thr: {joystickVector.throttle.toFixed(2)}
            </div>
          </div>

          <div className="relative flex justify-center items-center h-[140px] w-full">
            {/* Joystick disabled overlay */}
            {!manualOverride && (
              <div className="absolute inset-0 bg-slate-950/80 rounded-xl flex flex-col items-center justify-center text-slate-500 gap-1.5 z-10 select-none">
                <ZapOff className="w-5 h-5 text-slate-600" />
                <span className="text-[10px] uppercase font-bold tracking-wider">Autonomous Navigation Mode</span>
              </div>
            )}

            {/* Joystick Graphic Base */}
            <div 
              ref={baseRef}
              onMouseDown={handleStart}
              onTouchStart={handleStart}
              className="joystick-base"
            >
              {/* Socket ticks */}
              <div className="absolute w-[95px] h-[1px] bg-slate-700/50"></div>
              <div className="absolute h-[95px] w-[1px] bg-slate-700/50"></div>
              
              {/* Handle */}
              <div 
                className="joystick-handle"
                style={{
                  transform: `translate(${handlePos.x}px, ${handlePos.y}px)`
                }}
              />
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
