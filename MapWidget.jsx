import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Polyline, Polygon, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Map, Navigation, Shield, ShieldAlert, CheckCircle } from 'lucide-react';

// Custom Map Centering Hook
function MapCenteringHandler({ position, autoCenter }) {
  const map = useMap();
  useEffect(() => {
    if (autoCenter && position) {
      map.panTo(position);
    }
  }, [position, autoCenter, map]);
  return null;
}

export default function MapWidget({ 
  position, 
  history, 
  geofenceCoords, 
  cropRows, 
  isBreached, 
  forceBreach,
  setForceBreach,
  autoCenter,
  setAutoCenter
}) {

  // Create custom CSS/div-based marker icon for the rover
  const weederIcon = L.divIcon({
    className: 'custom-weeder-marker',
    html: `
      <div class="relative flex items-center justify-center">
        <!-- Pulse radar waves -->
        <div class="absolute w-8 h-8 rounded-full bg-blue-500/30 animate-ping"></div>
        <div class="absolute w-12 h-12 rounded-full border border-blue-500/20 animate-pulse"></div>
        <!-- Center marker -->
        <div class="w-6 h-6 bg-blue-600 border border-slate-100 rounded-full flex items-center justify-center shadow-lg text-xs">
          🤖
        </div>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  });

  return (
    <div className={`glass-panel p-6 flex flex-col h-full relative overflow-hidden ${isBreached ? 'border-red-500/40 shadow-lg shadow-red-950/20' : ''}`}>
      {/* Geofence Breach Overlay Red Glow */}
      {isBreached && (
        <div className="absolute inset-0 bg-red-950/10 pointer-events-none border border-red-500 animate-pulse rounded-xl z-20" />
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-4 z-10">
        <div className="flex items-center gap-2">
          <Map className="w-5 h-5 text-blue-400" />
          <h2 className="text-lg font-semibold tracking-wider text-slate-100 uppercase">GPS Navigation & Geofence</h2>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setForceBreach(!forceBreach)}
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-lg border transition-all ${
              forceBreach 
                ? 'bg-red-500/20 border-red-500 text-red-300' 
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
          >
            {forceBreach ? <ShieldAlert className="w-3.5 h-3.5" /> : <Shield className="w-3.5 h-3.5" />}
            {forceBreach ? 'SIMULATE BREACH' : 'FORCE BREACH'}
          </button>
        </div>
      </div>

      {/* Map Window Container */}
      <div className="relative flex-grow rounded-xl overflow-hidden min-h-[300px] border border-slate-800 bg-slate-950">
        <MapContainer 
          center={position} 
          zoom={19} 
          scrollWheelZoom={true} 
          style={{ height: '100%', width: '100%' }}
          zoomControl={true}
        >
          {/* CartoDB Dark Matter tiles (highly premium dark aesthetics) */}
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            maxZoom={22}
          />
          
          {/* Map components */}
          <MapCenteringHandler position={position} autoCenter={autoCenter} />

          {/* Renders Geofence Polygon */}
          <Polygon 
            positions={geofenceCoords} 
            pathOptions={{ 
              color: isBreached ? '#ef4444' : '#10b981', 
              fillColor: isBreached ? '#ef4444' : '#10b981', 
              fillOpacity: 0.08,
              dashArray: isBreached ? '5, 5' : '0',
              weight: 2
            }} 
          />

          {/* Renders Parallel Crop Rows */}
          {cropRows.map((row, index) => (
            <Polyline 
              key={index} 
              positions={row} 
              pathOptions={{ 
                color: '#22c55e', 
                weight: 1.5, 
                opacity: 0.6,
                dashArray: '3, 6'
              }} 
            />
          ))}

          {/* Renders Trajectory History */}
          <Polyline 
            positions={history} 
            pathOptions={{ 
              color: '#3b82f6', 
              weight: 3, 
              opacity: 0.8 
            }} 
          />

          {/* Rover marker */}
          <Marker position={position} icon={weederIcon} />
        </MapContainer>

        {/* Floating Controls */}
        <div className="absolute bottom-3 right-3 bg-slate-900/90 border border-slate-700/80 p-2.5 rounded-lg z-[1000] flex flex-col gap-2 backdrop-blur-md">
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer text-slate-300">
            <input 
              type="checkbox" 
              checked={autoCenter} 
              onChange={() => setAutoCenter(!autoCenter)}
              className="rounded bg-slate-950 border-slate-700 text-blue-500 focus:ring-0 w-3.5 h-3.5"
            />
            Auto Center Rover
          </label>
        </div>
      </div>

      {/* Bottom Status bar */}
      <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs text-slate-400">
        <div className="flex items-center gap-1.5">
          <Navigation className="w-3.5 h-3.5 text-blue-400" />
          <span>Lat: <strong className="text-slate-200">{position[0].toFixed(6)}</strong></span>
          <span className="text-slate-600">|</span>
          <span>Lng: <strong className="text-slate-200">{position[1].toFixed(6)}</strong></span>
        </div>
        <div className="flex items-center gap-1.5">
          {isBreached ? (
            <span className="flex items-center gap-1 text-rose-400 font-semibold animate-pulse">
              <ShieldAlert className="w-4 h-4" /> GEOFENCE BREACH ALERT!
            </span>
          ) : (
            <span className="flex items-center gap-1 text-emerald-400 font-semibold">
              <CheckCircle className="w-4 h-4" /> inside boundaries
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
