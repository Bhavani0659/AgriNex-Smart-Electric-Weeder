import React from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { Activity, Wind, AlertCircle } from 'lucide-react';

export default function VOCFingerprint({ vocData, currentTarget }) {
  // Convert current readings into Recharts radar format
  const chartData = [
    { sensor: 'BME688 (Terpenes)', value: vocData.bme688, baseline: 200, fullMark: 1000 },
    { sensor: 'MQ-135 (NH3/CO2)', value: vocData.mq135, baseline: 150, fullMark: 1000 },
    { sensor: 'TGS 2600 (Organic Vapors)', value: vocData.tgs2600, baseline: 180, fullMark: 1000 },
  ];

  // Logic to identify chemical compound spikes based on target type
  const getChemicalStatus = () => {
    if (currentTarget.type === 'WEED') {
      return {
        compound: 'Parthenin & Sesquiterpenes',
        class: 'text-rose-400 border-rose-500/20 bg-rose-500/5',
        status: 'CRITICAL WEED SPIKE',
        desc: 'Significant concentrations of Parthenin detected. Matches Parthenium (Congress Grass) chemical profile.'
      };
    } else if (currentTarget.type === 'CROP') {
      return {
        compound: 'Standard Crop Transpiration (Baseline)',
        class: 'text-emerald-400 border-emerald-500/20 bg-emerald-500/5',
        status: 'NORMAL BASELINE',
        desc: 'Baseline organic compounds (typical green leaf volatiles) detected. Safe crop boundary.'
      };
    } else {
      return {
        compound: 'Atmospheric Air & Soil Baseline',
        class: 'text-slate-400 border-slate-700 bg-slate-900/40',
        status: 'STABLE ATMOSPHERE',
        desc: 'Ambient VOC levels are within regular soil and atmospheric bounds. Sensor array calibrated.'
      };
    }
  };

  const statusInfo = getChemicalStatus();

  return (
    <div className="glass-panel p-6 flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Wind className="w-5 h-5 text-sky-400" />
          <h2 className="text-lg font-semibold tracking-wider text-slate-100 uppercase">VOC Chemical Fingerprint</h2>
        </div>
        <div className="flex items-center gap-1 text-[10px] text-slate-400 font-semibold bg-slate-900 border border-slate-800 px-2 py-1 rounded-md">
          <Activity className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
          SAMPLING 1 Hz
        </div>
      </div>

      <div className="flex-grow grid grid-cols-1 md:grid-cols-2 gap-4 items-center min-h-[260px]">
        {/* Recharts Radar Chart */}
        <div className="w-full h-[220px] flex items-center justify-center relative">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="75%" data={chartData}>
              <PolarGrid stroke="rgba(255,255,255,0.08)" />
              <PolarAngleAxis 
                dataKey="sensor" 
                tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 500 }} 
              />
              <PolarRadiusAxis 
                angle={30} 
                domain={[0, 1000]} 
                tick={{ fill: '#64748b', fontSize: 8 }}
                axisLine={false}
              />
              <Radar
                name="Baseline"
                dataKey="baseline"
                stroke="#475569"
                fill="#475569"
                fillOpacity={0.15}
              />
              <Radar
                name="Live Read"
                dataKey="value"
                stroke={currentTarget.type === 'WEED' ? '#f43f5e' : '#10b981'}
                fill={currentTarget.type === 'WEED' ? '#f43f5e' : '#10b981'}
                fillOpacity={0.4}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* Chemical Identification Details */}
        <div className="flex flex-col gap-3">
          <div className={`p-4 rounded-xl border flex flex-col gap-1.5 transition-all ${statusInfo.class}`}>
            <span className="text-[10px] uppercase font-bold tracking-wider opacity-80 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              {statusInfo.status}
            </span>
            <span className="text-base font-bold tracking-wide">
              {statusInfo.compound}
            </span>
            <p className="text-xs leading-relaxed text-slate-300">
              {statusInfo.desc}
            </p>
          </div>

          {/* Sensor readings list */}
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-center bg-slate-950/50 p-2.5 rounded-lg border border-slate-900">
              <span className="text-xs text-slate-400">Bosch BME688</span>
              <span className="text-xs font-bold text-slate-200">{vocData.bme688.toFixed(0)} ppm</span>
            </div>
            <div className="flex justify-between items-center bg-slate-950/50 p-2.5 rounded-lg border border-slate-900">
              <span className="text-xs text-slate-400">MQ-135 Gas Sensor</span>
              <span className="text-xs font-bold text-slate-200">{vocData.mq135.toFixed(0)} ppm</span>
            </div>
            <div className="flex justify-between items-center bg-slate-950/50 p-2.5 rounded-lg border border-slate-900">
              <span className="text-xs text-slate-400">Figaro TGS 2600</span>
              <span className="text-xs font-bold text-slate-200">{vocData.tgs2600.toFixed(0)} ppm</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
