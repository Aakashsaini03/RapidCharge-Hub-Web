import { useEffect, useRef, useState } from 'react';
import { mappls } from 'mappls-web-maps';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const MAPPLS_SDK_KEY = (import.meta.env.VITE_MAPPLS_STATIC_KEY || '').trim();

interface SuggestedStation {
  id: string;
  source: 'RAPIDCHARGE' | 'MAPPLS';
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  availableChargers?: number;
  isBookable: boolean;
  eloc?: string;
}

export default function NearbyStationSearch() {
  const mapRef = useRef<any>(null);
  const mapplsObjRef = useRef<any>(null);
  const driverMarkerRef = useRef<any>(null);
  const radiusCircleRef = useRef<any>(null);
  const stationMarkersRef = useRef<any[]>([]);
  const latestStationsRef = useRef<SuggestedStation[]>([]);
  const isInitializingMapRef = useRef(false);
  const lastFetchedCoordsRef = useRef<{ lat: number; lng: number } | null>(null);

  const [driverCoords, setDriverCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [stations, setStations] = useState<SuggestedStation[]>([]);
  const [loading, setLoading] = useState(false);
  const [liveTracking, setLiveTracking] = useState(false);
  const [statusMsg, setStatusMsg] = useState('Click "Pick Live Location" to scan within 5 km.');

  // Plot station markers on Mappls map
  const renderStationPins = (list: SuggestedStation[]) => {
    if (!mapRef.current || !mapplsObjRef.current) return;

    stationMarkersRef.current.forEach((m) => m.remove?.());
    stationMarkersRef.current = [];

    list.forEach((st) => {
      const badge = st.isBookable
        ? `<span style="color:#059669;font-weight:600">Bookable (${st.availableChargers ?? 0} open)</span>`
        : `<span style="color:#2563eb">Mappls EV Network</span>`;

      const marker = new mapplsObjRef.current.Marker({
        map: mapRef.current,
        position: { lat: st.latitude, lng: st.longitude },
        popupHtml: `
          <div style="min-width:190px;font-family:sans-serif">
            <strong>${st.name}</strong><br/>
            <small>${st.address}</small><br/>
            <div style="margin-top:4px">${badge} • <b>${st.distanceKm} km</b></div>
          </div>
        `,
      });
      stationMarkersRef.current.push(marker);
    });
  };

  // Fetch stations within 5 km from NestJS backend
  const fetchNearbyStations = async (lat: number, lng: number) => {
    setLoading(true);
    setStatusMsg('Scanning for EV charging stations within 5 km...');
    try {
      const token = localStorage.getItem('accessToken');
      // Pass `radius=5000` (meters) for /maps/nearby (or use /stations/nearest?lat=...&lng=...&radiusKm=5)
      const res = await fetch(
        `${API_URL}/maps/nearby?lat=${lat}&lng=${lng}&radius=5000&keywords=EV Charging`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        },
      );

      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        const detail = Array.isArray(errBody?.message)
          ? errBody.message.join(', ')
          : errBody?.message;
        throw new Error(detail || `Server error (${res.status})`);
      }

      const data: SuggestedStation[] = await res.json();
      setStations(data);
      latestStationsRef.current = data;
      setStatusMsg(`Found ${data.length} EV charging stations within 5 km.`);
      renderStationPins(data);
    } catch (err: any) {
      setStatusMsg(err.message || 'Failed to load nearby stations.');
    } finally {
      setLoading(false);
    }
  };

  const captureDriverLocation = () => {
    if (!navigator.geolocation) {
      setStatusMsg('Geolocation is not supported by your browser.');
      return;
    }
    setStatusMsg('Acquiring driver GPS signal...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setDriverCoords(coords);
        lastFetchedCoordsRef.current = coords;
        setStatusMsg('Driver location acquired. Scanning for nearby stations...');
        fetchNearbyStations(coords.lat, coords.lng);
      },
      (err) => {
        setStatusMsg(`Location error: ${err.message}. Please allow location access.`);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  };

  // Continuous live tracking while driving (throttled to ~150m movement)
  useEffect(() => {
    if (!liveTracking || !navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setDriverCoords(coords);

        const prev = lastFetchedCoordsRef.current;
        const movedEnough =
          !prev ||
          Math.abs(coords.lat - prev.lat) > 0.0015 ||
          Math.abs(coords.lng - prev.lng) > 0.0015;

        if (movedEnough) {
          lastFetchedCoordsRef.current = coords;
          fetchNearbyStations(coords.lat, coords.lng);
        }
      },
      (err) => setStatusMsg(`Tracking paused: ${err.message}`),
      { enableHighAccuracy: true, maximumAge: 10000 },
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [liveTracking]);

  // Initialize Mappls Map once driver coordinates are acquired
  useEffect(() => {
    if (!driverCoords || mapRef.current || isInitializingMapRef.current) return;

    if (!MAPPLS_SDK_KEY) {
      setStatusMsg('Missing VITE_MAPPLS_STATIC_KEY in frontend .env file.');
      return;
    }

    isInitializingMapRef.current = true;
    const mapplsInstance = new (mappls as any)();
    mapplsObjRef.current = mapplsInstance;

    mapplsInstance.initialize(MAPPLS_SDK_KEY, { map: true }, () => {
      const map = new mapplsInstance.Map({
        id: 'mappls-driver-map',
        properties: {
          center: [driverCoords.lat, driverCoords.lng],
          zoom: 13,
        },
      });

      map.on('load', () => {
        mapRef.current = map;
        isInitializingMapRef.current = false;

        driverMarkerRef.current = new mapplsInstance.Marker({
          map,
          position: { lat: driverCoords.lat, lng: driverCoords.lng },
          popupHtml: '<b>Your Live Location</b>',
        });

        radiusCircleRef.current = new mapplsInstance.Circle({
          map,
          center: [driverCoords.lat, driverCoords.lng],
          radius: 5000,
          fillColor: '#10b981',
          fillOpacity: 0.12,
          strokeColor: '#059669',
          strokeWeight: 2,
        });

        if (latestStationsRef.current.length > 0) {
          renderStationPins(latestStationsRef.current);
        }
      });
    });
  }, [driverCoords]);

  // Move driver marker & 5 km circle when coordinates update
  useEffect(() => {
    if (!driverCoords || !mapRef.current) return;
    driverMarkerRef.current?.setPosition?.({ lat: driverCoords.lat, lng: driverCoords.lng });
    radiusCircleRef.current?.setCenter?.([driverCoords.lat, driverCoords.lng]);
    mapRef.current.setCenter([driverCoords.lat, driverCoords.lng]);
  }, [driverCoords]);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '360px 1fr', gap: '16px', height: '80vh' }}>
      <div style={{ overflowY: 'auto', padding: '16px', border: '1px solid #334155', borderRadius: '10px' }}>
        <h3>Nearby EV Chargers (5 km)</h3>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
          <button type="button" onClick={captureDriverLocation} disabled={loading}>
            {loading ? 'Scanning...' : '📍 Pick Live Location'}
          </button>

          <button type="button" onClick={() => setLiveTracking((prev) => !prev)}>
            {liveTracking ? '⏹ Stop Live Track' : '🔄 Auto-Track'}
          </button>
        </div>

        <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>{statusMsg}</p>

        {stations.map((st) => (
          <div
            key={st.id}
            onClick={() => mapRef.current?.setCenter([st.latitude, st.longitude])}
            style={{
              padding: '12px',
              marginBottom: '10px',
              border: '1px solid #334155',
              borderRadius: '8px',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <strong>{st.name}</strong>
              <span>{st.distanceKm} km</span>
            </div>
            <div style={{ fontSize: '0.82rem', color: '#94a3b8', margin: '4px 0' }}>
              {st.address}
            </div>
            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: st.isBookable ? '#10b981' : '#38bdf8' }}>
              {st.isBookable
                ? `RapidCharge Bookable (${st.availableChargers ?? 0} available)`
                : 'Mappls Public Station'}
            </span>
          </div>
        ))}
      </div>

      <div
        id="mappls-driver-map"
        style={{ width: '100%', height: '100%', borderRadius: '10px', overflow: 'hidden' }}
      />
    </div>
  );
}