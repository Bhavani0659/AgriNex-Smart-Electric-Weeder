import React, { useState, useEffect, useCallback } from 'react';
import MapWidget from './components/MapWidget';
import AICameraFeed from './components/AICameraFeed';
import VOCFingerprint from './components/VOCFingerprint';
import FusionEngine from './components/FusionEngine';
import TelemetryDashboard from './components/TelemetryDashboard';
import { ShieldAlert, Compass, Play, Pause, RefreshCw } from 'lucide-react';

// Define Farm Geofence Boundary Polygon Coordinates
const GEOFENCE_COORDINATES = [
  [18.6469, 73.7538],
  [18.6469, 73.7550],
  [18.6479, 73.7550],
  [18.6479, 73.7538]
];

// Define Crop Rows running West to East
const CROP_ROWS = [
  [[18.6471, 73.7540], [18.6471, 73.7548]],
  [[18.6473, 73.7540], [18.6473, 73.7548]],
  [[18.6475, 73.7540], [18.6475, 73.7548]],
  [[18.6477, 73.7540], [18.6477, 73.7548]]
];

// Ray-Casting Algorithm for Point-in-Polygon validation
function isPointInGeofence(point, polygon) {
  const x = point[0], y = point[1];
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0], yi = polygon[i][1];
    const xj = polygon[j][0], yj = polygon[j][1];
    const intersect = ((yi > y) !== (yj > y))
        && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

// Serpentine Path Generator across crop rows
const generateAutonomousPath = () => {
  const points = [];
  const rows = [18.6471, 18.6473, 18.6475, 18.6477];
  const startLng = 73.7540;
  const endLng = 73.7548;
  const stepsPerRow = 16;
  
  rows.forEach((lat, rowIndex) => {
    const isForward = rowIndex % 2 === 0;
    for (let i = 0; i <= stepsPerRow; i++) {
      const ratio = i / stepsPerRow;
      const lng = isForward 
        ? startLng + ratio * (endLng - startLng) 
        : endLng - ratio * (endLng - startLng);
      points.push([lat, lng]);
    }
  });
  return points;
};

const AUTO_PATH = generateAutonomousPath();

export default function App() {
  // Navigation & Override States
  const [manualOverride, setManualOverride] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [pathIndex, setPathIndex] = useState(0);
  const [position, setPosition] = useState(AUTO_PATH[0]);
  const [trajectory, setTrajectory] = useState([AUTO_PATH[0]]);
  const [autoCenter, setAutoCenter] = useState(true);
  const [forceBreach, setForceBreach] = useState(false);

  // Joystick Input State
  const [joystickVector, setJoystickVector] = useState({ steering: 0, throttle: 0 });

  // Parameter weights (adjustable sliders)
  const [weights, setWeights] = useState({
    w1: 0.30, // CNN Vision
    w2: 0.20, // NDVI Spectral
    w3: 0.25, // GPS Centerline
    w4: 0.15, // VOC Smell
    w5: 0.10  // Temperature/Humidity Context
  });

  // Simulation parameters
  const [currentTarget, setCurrentTarget] = useState({ type: 'CROP', name: 'Tomato' });
  const [cnnScore, setCnnScore] = useState(0.08);
  const [ndviScore, setNdviScore] = useState(0.85);
  const [spatialScore, setSpatialScore] = useState(0.05);
  const [vocScore, setVocScore] = useState(0.12);
  const [tempHumScore, setTempHumScore] = useState(0.50);

  // Telemetry indicators
  const [battery, setBattery] = useState(94.2);
  const [speed, setSpeed] = useState(1.2);
  const [motorTemp, setMotorTemp] = useState(42.0);

  // Active decision outputs
  const [fusionScore, setFusionScore] = useState(0.3);
  const [isZapping, setIsZapping] = useState(false);
  
  // Retraining database logs
  const [uncertainLogs, setUncertainLogs] = useState([]);

  // Clear RETRAINING database logs
  const clearLogs = () => setUncertainLogs([]);

  // Boundary check validation
  const isBreached = forceBreach || !isPointInGeofence(position, GEOFENCE_COORDINATES);

  // Formula evaluation logic
  useEffect(() => {
    const { w1, w2, w3, w4, w5 } = weights;
    const sum = w1 + w2 + w3 + w4 + w5;
    
    if (sum === 0) {
      setFusionScore(0);
      return;
    }

    const rawScore = (
      (w1 * cnnScore) + 
      (w2 * ndviScore) + 
      (w3 * spatialScore) + 
      (w4 * vocScore) + 
      (w5 * tempHumScore)
    ) / sum;

    const finalScore = Math.max(0, Math.min(1.0, rawScore));
    setFusionScore(finalScore);

    // Active Actuator Trigger
    if (finalScore >= 0.85 && currentTarget.type === 'WEED') {
      setIsZapping(true);
    } else {
      setIsZapping(false);
    }

    // Retraining logger trigger (Log & Skip)
    if (finalScore > 0.60 && finalScore < 0.85 && currentTarget.type !== 'SOIL') {
      const now = new Date();
      const timeStr = now.toTimeString().split(' ')[0];
      
      // Prevent duplicates in logs
      setUncertainLogs(prev => {
        const alreadyLogged = prev.some(log => Math.abs(log.cnn - cnnScore) < 0.01 && Math.abs(log.ndvi - ndviScore) < 0.01);
        if (alreadyLogged) return prev;
        return [...prev, {
          time: timeStr,
          cnn: cnnScore,
          ndvi: ndviScore,
          voc: vocScore * 800 + 100
        }].slice(-25); // cap at 25 entries
      });
    }
  }, [weights, cnnScore, ndviScore, spatialScore, vocScore, tempHumScore, currentTarget]);

  // Main 1 Hz Autonomous Loop
  useEffect(() => {
    if (manualOverride || !isPlaying) return;

    const interval = setInterval(() => {
      // Advance coordinates along path
      setPathIndex(prev => {
        const nextIndex = (prev + 1) % AUTO_PATH.length;
        const newPos = AUTO_PATH[nextIndex];
        
        setPosition(newPos);
        setTrajectory(history => [...history, newPos].slice(-100)); // cap track history length

        // Set pseudo-random target profile per step
        const cycle = nextIndex % 4;
        if (cycle === 0) {
          // WEED target
          setCurrentTarget({ type: 'WEED', name: 'Parthenium' });
          setCnnScore(0.85 + Math.random() * 0.12);
          setNdviScore(0.70 + Math.random() * 0.20);
          setSpatialScore(0.75 + Math.random() * 0.20); // High offset from centerline
          setVocScore(0.80 + Math.random() * 0.15);
        } else if (cycle === 2) {
          // BARE SOIL target
          setCurrentTarget({ type: 'SOIL', name: 'Bare Soil' });
          setCnnScore(0.02 + Math.random() * 0.05);
          setNdviScore(0.12 + Math.random() * 0.10);
          setSpatialScore(0.40 + Math.random() * 0.30);
          setVocScore(0.05 + Math.random() * 0.08);
        } else {
          // CROP target
          setCurrentTarget({ type: 'CROP', name: 'Tomato' });
          setCnnScore(0.05 + Math.random() * 0.10);
          setNdviScore(0.82 + Math.random() * 0.12); // Healthy crop chlorophyll
          setSpatialScore(0.02 + Math.random() * 0.10); // Perfectly centered
          setVocScore(0.15 + Math.random() * 0.10);
        }

        return nextIndex;
      });

      // Simulation Telemetry Variations
      setBattery(prev => Math.max(10, prev - 0.01));
      setSpeed(1.2 + (Math.random() * 0.2 - 0.1));
      setMotorTemp(prev => {
        const targetTemp = isZapping ? 52.0 : 41.0;
        return prev + (targetTemp - prev) * 0.2 + (Math.random() * 0.4 - 0.2);
      });

    }, 1200);

    return () => clearInterval(interval);
  }, [manualOverride, isPlaying, isZapping]);

  // 10 Hz Manual Joystick Movement Loop
  useEffect(() => {
    if (!manualOverride) return;

    const interval = setInterval(() => {
      const { steering, throttle } = joystickVector;

      if (Math.abs(steering) > 0.05 || Math.abs(throttle) > 0.05) {
        // Move position based on vector
        setPosition(prev => {
          const deltaLat = throttle * 0.000003;
          const deltaLng = steering * 0.000005;
          const nextPos = [prev[0] + deltaLat, prev[1] + deltaLng];
          
          setTrajectory(history => [...history, nextPos].slice(-100));
          return nextPos;
        });

        // Set joystick diagnostic readings
        setSpeed(Math.abs(throttle) * 2.8);
        setBattery(prev => Math.max(10, prev - 0.02));
        setMotorTemp(prev => Math.min(85, prev + Math.abs(throttle) * 0.4 + 0.02));

        // Generate dynamic sensors based on custom movement
        // Let's mock organic sensor gradients as the user navigates
        const isWeedArea = Math.random() > 0.75;
        if (isWeedArea) {
          setCurrentTarget({ type: 'WEED', name: 'Parthenium' });
          setCnnScore(0.80 + Math.random() * 0.15);
          setNdviScore(0.65 + Math.random() * 0.25);
          setSpatialScore(0.60 + Math.random() * 0.35);
          setVocScore(0.70 + Math.random() * 0.22);
        } else {
          setCurrentTarget({ type: 'CROP', name: 'Tomato' });
          setCnnScore(0.04 + Math.random() * 0.08);
          setNdviScore(0.80 + Math.random() * 0.14);
          setSpatialScore(0.04 + Math.random() * 0.12);
          setVocScore(0.12 + Math.random() * 0.12);
        }
      } else {
        setSpeed(0);
        setMotorTemp(prev => Math.max(35, prev - 0.1));
      }
    }, 100);

    return () => clearInterval(interval);
  }, [manualOverride, joystickVector]);

  // Compute live gas sensor values in ppm for radar charting
  const getVocReadings = () => {
    const baseBme = 200, baseMq = 150, baseTgs = 180;
    return {
      bme688: baseBme + vocScore * 750 + Math.random() * 15,
      mq135: baseMq + vocScore * 480 + Math.random() * 10,
      tgs2600: baseTgs + vocScore * 580 + Math.random() * 12
    };
  };

  const vocData = getVocReadings();

  return (
    <div className="min-h-screen text-slate-100 p-4 md:p-6 lg:p-8 flex flex-col gap-6">
      
      {/* Top Banner Alert when Geofence is Breached */}
      {isBreached && (
        <div className="bg-rose-950/80 border border-rose-500 text-rose-200 px-4 py-3 rounded-xl flex items-center justify-between glow-red animate-pulse">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 text-rose-400" />
            <div>
              <strong className="font-bold">SYSTEM CRITICAL: Geofence Boundary Breach!</strong>
              <span className="text-xs ml-2 opacity-90">Rover has strayed outside the calibrated farm zone. Laser actuated shutoff active.</span>
            </div>
          </div>
          <button 
            onClick={() => setForceBreach(false)} 
            className="bg-rose-900/80 hover:bg-rose-800 text-xs px-3 py-1 rounded-md font-semibold border border-rose-600 transition-colors"
          >
            Clear Override
          </button>
        </div>
      )}

      {/* Main Header Row */}
      <header className="flex flex-col md:flex-row items-center justify-between gap-4 bg-slate-900/30 p-4 rounded-2xl border border-slate-800/40 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg glow-green text-slate-950 font-black text-xl">
            A
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-wider text-slate-100 flex items-center gap-2">
              AGRINEX CONTROL CENTER
              <span className="text-[10px] text-emerald-400 border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 rounded font-mono font-bold tracking-widest">
                v2.4-AI
              </span>
            </h1>
            <p className="text-xs text-slate-400">Autonomous Laser-Guided Weeder Control Panel</p>
          </div>
        </div>

        {/* Operating status banner */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-950/80 border border-slate-900 text-xs font-semibold">
            <span className={`w-2.5 h-2.5 rounded-full ${
              isBreached 
                ? 'bg-rose-500 animate-ping' 
                : manualOverride 
                  ? 'bg-blue-500' 
                  : 'bg-emerald-500 animate-pulse'
            }`} />
            <span className="text-slate-300 uppercase tracking-wider text-[10px] font-bold">
              {isBreached ? 'SAFE LOCKED' : manualOverride ? 'Manual Control' : 'Auto Navigation'}
            </span>
          </div>

          {/* Autoplay / Pause Simulation (only for auto navigation mode) */}
          {!manualOverride && (
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="p-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 hover:text-slate-100 hover:bg-slate-750 transition-colors"
              title={isPlaying ? 'Pause Simulation' : 'Resume Simulation'}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
          )}
          
          <button
            onClick={() => {
              setPathIndex(0);
              setPosition(AUTO_PATH[0]);
              setTrajectory([AUTO_PATH[0]]);
            }}
            className="p-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 hover:text-slate-100 hover:bg-slate-750 transition-colors"
            title="Reset Rover Path"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Dashboard Widget Grid Layout */}
      <main className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch flex-grow">
        
        {/* Left Column: GPS Map and Math Fusion Engine */}
        <div className="flex flex-col gap-6">
          <div className="h-[400px]">
            <MapWidget 
              position={position}
              history={trajectory}
              geofenceCoords={GEOFENCE_COORDINATES}
              cropRows={CROP_ROWS}
              isBreached={isBreached}
              forceBreach={forceBreach}
              setForceBreach={setForceBreach}
              autoCenter={autoCenter}
              setAutoCenter={setAutoCenter}
            />
          </div>
          <div className="flex-grow">
            <FusionEngine 
              cnnScore={cnnScore}
              ndviScore={ndviScore}
              spatialScore={spatialScore}
              vocScore={vocScore}
              tempHumScore={tempHumScore}
              weights={weights}
              setWeights={setWeights}
              fusionScore={fusionScore}
              uncertainLogs={uncertainLogs}
              clearLogs={clearLogs}
            />
          </div>
        </div>

        {/* Right Column: AI Camera Feed and Gas Radar Chart */}
        <div className="flex flex-col gap-6">
          <div className="h-[380px]">
            <AICameraFeed 
              currentTarget={currentTarget}
              isZapping={isZapping && !isBreached} // Prevent zapping if geofence is breached
              fusionScore={fusionScore}
              cnnScore={cnnScore}
              ndviScore={ndviScore}
            />
          </div>
          <div className="flex-grow">
            <VOCFingerprint 
              vocData={vocData}
              currentTarget={currentTarget}
            />
          </div>
        </div>

      </main>

      {/* Bottom Full-Width Row: Telemetry Dashboard */}
      <footer>
        <TelemetryDashboard 
          battery={battery}
          speed={speed}
          temp={motorTemp}
          manualOverride={manualOverride}
          setManualOverride={setManualOverride}
          joystickVector={joystickVector}
          setJoystickVector={setJoystickVector}
        />
      </footer>
      
    </div>
  );
}
