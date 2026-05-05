import React, { useEffect, useRef, useState } from 'react';
import { gpsAPI } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function MapPage() {
  const mapRef = useRef(null);
  const leafletMapRef = useRef(null);
  const markersRef = useRef([]);
  const { sendGPS, liveGPS } = useSocket();
  const { user } = useAuth();
  const [selectedLand, setSelectedLand] = useState(null);
  const [gpsLog, setGpsLog] = useState([]);
  const [tracking, setTracking] = useState(false);
  const trackingRef = useRef(null);

  useEffect(() => {
    // Dynamically load Leaflet CSS
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    // Dynamically load Leaflet JS
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.onload = initMap;
    document.body.appendChild(script);

    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
      if (trackingRef.current) clearInterval(trackingRef.current);
    };
  }, []);

  const initMap = async () => {
    if (!mapRef.current || leafletMapRef.current) return;
    const L = window.L;

    // Center on Nigeria
    const map = L.map(mapRef.current).setView([9.082, 8.6753], 6);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 18
    }).addTo(map);

    leafletMapRef.current = map;

    // Load land pins
    try {
      const { data } = await gpsAPI.getLandGeoJSON();
      data.geoJSON.features.forEach(feature => {
        const { coordinates } = feature.geometry;
        const { title, status, size, soilType, price, state, owner } = feature.properties;
        const color = status === 'available' ? '#639922' : '#e85d04';

        const icon = L.divIcon({
          className: '',
          html: `<div style="
            width:14px;height:14px;border-radius:50%;
            background:${color};border:2px solid white;
            box-shadow:0 2px 6px rgba(0,0,0,0.3)
          "></div>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7]
        });

        const marker = L.marker([coordinates[1], coordinates[0]], { icon })
          .addTo(map)
          .bindPopup(`
            <div style="font-family:DM Sans,sans-serif;min-width:180px">
              <div style="font-weight:700;font-size:14px;margin-bottom:4px">${title}</div>
              <div style="font-size:12px;color:#666;margin-bottom:6px">📍 ${state}</div>
              <div style="font-size:12px;margin-bottom:2px">📐 ${size}ha · ${soilType}</div>
              <div style="font-size:12px;margin-bottom:2px">💰 ₦${price?.toLocaleString()}/year</div>
              <div style="font-size:11px;color:#888">Owner: ${owner || 'N/A'}</div>
              <div style="margin-top:8px">
                <span style="
                  background:${status === 'available' ? '#EAF3DE' : '#FAEEDA'};
                  color:${status === 'available' ? '#3B6D11' : '#854F0B'};
                  padding:2px 8px;border-radius:10px;font-size:10px;font-weight:600
                ">${status.replace('_', ' ').toUpperCase()}</span>
              </div>
            </div>
          `);

        markersRef.current.push(marker);
      });

      toast.success(`Loaded ${data.count} land locations on map`);
    } catch (err) {
      console.error('Failed to load land GPS data:', err);
    }
  };

  // Update live GPS pings on map
  useEffect(() => {
    if (!leafletMapRef.current || !liveGPS.length) return;
    const L = window.L;
    if (!L) return;

    liveGPS.forEach(ping => {
      const icon = L.divIcon({
        className: '',
        html: `<div style="
          width:10px;height:10px;border-radius:50%;
          background:#0ea5e9;border:2px solid white;
          box-shadow:0 0 0 4px rgba(14,165,233,0.2)
        "></div>`,
        iconSize: [10, 10],
        iconAnchor: [5, 5]
      });

      L.marker([ping.latitude, ping.longitude], { icon })
        .addTo(leafletMapRef.current)
        .bindPopup(`<b>${ping.userName}</b><br/>${ping.latitude.toFixed(4)}, ${ping.longitude.toFixed(4)}`);
    });
  }, [liveGPS]);

  const pingMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        sendGPS({ latitude, longitude, accuracy });
        setGpsLog(l => [{
          lat: latitude.toFixed(6), lng: longitude.toFixed(6),
          accuracy: Math.round(accuracy), time: new Date().toLocaleTimeString()
        }, ...l].slice(0, 20));

        // Fly to location on map
        if (leafletMapRef.current) {
          leafletMapRef.current.flyTo([latitude, longitude], 14);
          const L = window.L;
          if (L) {
            L.marker([latitude, longitude])
              .addTo(leafletMapRef.current)
              .bindPopup(`<b>Your Location</b><br/>${latitude.toFixed(4)}, ${longitude.toFixed(4)}`)
              .openPopup();
          }
        }

        toast.success(`Location sent: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
      },
      () => toast.error('Could not get your location. Check browser permissions.')
    );
  };

  const startTracking = () => {
    setTracking(true);
    trackingRef.current = setInterval(pingMyLocation, 10000);
    toast.success('Live tracking started — pinging every 10 seconds');
  };

  const stopTracking = () => {
    setTracking(false);
    clearInterval(trackingRef.current);
    toast('Tracking stopped.');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>GPS Land Map</h1>
          <p style={{ color: 'var(--muted)', fontSize: 14, marginTop: 4 }}>
            Real-time land locations across Nigeria
          </p>
        </div>
        <div className="page-header__actions">
          <button className="btn btn--outline" onClick={pingMyLocation}>📍 Ping My Location</button>
          {!tracking
            ? <button className="btn btn--green" onClick={startTracking}>📡 Start Live Tracking</button>
            : <button className="btn btn--danger" onClick={stopTracking}>⏹ Stop Tracking</button>
          }
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: '1.5rem' }}>
        {/* Map */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 600, fontSize: 14 }}>Interactive Land Registry Map</span>
            <div style={{ display: 'flex', gap: 12, fontSize: 11, color: 'var(--muted)' }}>
              <span>🟢 Available</span>
              <span>🟠 Contracted</span>
              <span>🔵 Live GPS</span>
            </div>
          </div>
          <div ref={mapRef} style={{ height: 450, width: '100%' }} />
        </div>

        {/* Side panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="card">
            <div className="card__title" style={{ marginBottom: '0.75rem' }}>Live GPS Pings</div>
            {liveGPS.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--muted)', textAlign: 'center', padding: '1rem' }}>
                No live pings yet
              </div>
            ) : (
              liveGPS.slice(0, 5).map((p, i) => (
                <div key={i} style={{ fontSize: 11, padding: '6px 0', borderBottom: '1px solid var(--border)', fontFamily: 'monospace', color: 'var(--muted)' }}>
                  <strong style={{ color: 'var(--text)', fontFamily: 'DM Sans' }}>{p.userName}</strong><br />
                  {p.latitude?.toFixed(4)}°N, {p.longitude?.toFixed(4)}°E
                </div>
              ))
            )}
          </div>

          <div className="card">
            <div className="card__title" style={{ marginBottom: '0.75rem' }}>My GPS Log</div>
            <div style={{ maxHeight: 220, overflowY: 'auto' }}>
              {gpsLog.length === 0 ? (
                <div style={{ fontSize: 12, color: 'var(--muted)', textAlign: 'center', padding: '1rem' }}>
                  Click "Ping My Location" to log your GPS
                </div>
              ) : (
                gpsLog.map((log, i) => (
                  <div key={i} style={{ fontSize: 11, padding: '5px 0', borderBottom: '1px solid var(--border)', fontFamily: 'monospace', color: 'var(--muted)' }}>
                    [{log.time}] {log.lat}, {log.lng} ±{log.accuracy}m
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card" style={{ background: tracking ? 'var(--green-50)' : 'var(--card)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: tracking ? 'var(--green-400)' : 'var(--gray-400)', animation: tracking ? 'spin 1s linear infinite' : 'none' }} />
              <span style={{ fontSize: 13, fontWeight: 600 }}>
                {tracking ? '📡 Live Tracking Active' : 'Tracking Offline'}
              </span>
            </div>
            {tracking && (
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6 }}>
                Pinging every 10 seconds
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
