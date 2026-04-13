import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// FIX: Leaflet marker icons in React (Vite/TypeScript)
const DefaultIcon = L.icon({
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// Custom Icons for MediGo Platform
const medicalStaffIcon = L.divIcon({
    html: `
        <div class="relative flex items-center justify-center">
            <div class="absolute w-12 h-12 bg-violet-500/30 rounded-full animate-ping"></div>
            <div class="relative w-10 h-10 bg-violet-600 border-2 border-white rounded-xl flex items-center justify-center text-xl shadow-[0_0_20px_rgba(124,58,237,0.4)]">👨‍⚕️</div>
        </div>
    `,
    className: 'custom-icon',
    iconSize: [40, 40],
    iconAnchor: [20, 20]
});

const ambulanceIcon = L.divIcon({
    html: `
        <div class="relative flex items-center justify-center">
            <div class="absolute w-12 h-12 bg-red-500/30 rounded-full animate-ping"></div>
            <div class="relative w-10 h-10 bg-red-600 border-2 border-white rounded-xl flex items-center justify-center text-xl shadow-[0_0_20px_rgba(220,38,38,0.4)]">🚑</div>
        </div>
    `,
    className: 'custom-icon',
    iconSize: [44, 44],
    iconAnchor: [22, 22]
});

const patientIcon = L.divIcon({
    html: `
        <div class="relative flex items-center justify-center">
             <div class="absolute w-12 h-12 bg-violet-600/10 rounded-full animate-pulse"></div>
             <div class="relative w-10 h-10 bg-white border-2 border-violet-600 rounded-full flex items-center justify-center text-xl shadow-2xl">📍</div>
        </div>
    `,
    className: 'custom-icon',
    iconSize: [40, 40],
    iconAnchor: [20, 20]
});

const clinicalHubIcon = L.divIcon({
    html: `
        <div class="relative w-10 h-10 bg-white border-2 border-violet-600 rounded-xl flex items-center justify-center text-xl shadow-2xl">🏥</div>
    `,
    className: 'custom-icon',
    iconSize: [40, 40],
    iconAnchor: [20, 20]
});

const livePulseIcon = L.divIcon({
    html: `
        <div class="relative flex items-center justify-center">
            <div class="absolute w-8 h-8 bg-violet-500 rounded-full animate-ping opacity-75"></div>
            <div class="relative w-4 h-4 bg-violet-600 border-2 border-white rounded-full shadow-lg"></div>
        </div>
    `,
    className: 'custom-icon',
    iconSize: [32, 32],
    iconAnchor: [16, 16]
});

function MapResizer() {
    const map = useMap();
    useEffect(() => {
        setTimeout(() => map.invalidateSize(), 500);
    }, [map]);
    return null;
}

function ChangeView({ center, zoom }: { center: [number, number], zoom: number }) {
  const map = useMap();
  map.setView(center, zoom);
  return null;
}

function FitBounds({ markers, statusChanged }: { markers?: any[], statusChanged: any }) {
    const map = useMap();
    const hasMultipleMarkers = markers && markers.length > 1;
    
    // Only fit bounds when the number of markers changes or status changes
    // This prevents jittering during live coordinate updates
    useEffect(() => {
        if (hasMultipleMarkers) {
            const group = L.featureGroup(markers.map(m => L.marker(m.position)));
            map.fitBounds(group.getBounds().pad(0.35), { animate: true, duration: 1 });
        } else if (markers && markers.length === 1) {
            map.setView(markers[0].position, 16, { animate: true });
        }
    }, [markers?.length, statusChanged]); 

    return null;
}

interface MapProps {
    center: [number, number];
    markers?: { id: string, type: 'car' | 'user' | 'bike' | 'target', position: [number, number], label?: string, role?: string }[];
    route?: [number, number][];
    isOngoing?: boolean;
    zoom?: number;
    eta?: string | number;
}


export default function RideMap({ center, markers, route, isOngoing, zoom }: MapProps) {
    const [animatedPos, setAnimatedPos] = useState<[number, number] | null>(null);
    const [lastPos, setLastPos] = useState<[number, number] | null>(null);
    const [isManual, setIsManual] = useState(false);

    useEffect(() => {
        const staffMarker = markers?.find(m => m.id === 'staff' || m.id === 'provider');
        if (staffMarker) {
            if (!lastPos) {
                setAnimatedPos(staffMarker.position);
                setLastPos(staffMarker.position);
                return;
            }

            // Smooth interpolation
            let frame = 0;
            const steps = 40;
            const start = lastPos;
            const end = staffMarker.position;
            
            const interval = setInterval(() => {
                if (frame <= steps) {
                    setAnimatedPos([
                        start[0] + (end[0] - start[0]) * (frame / steps),
                        start[1] + (end[1] - start[1]) * (frame / steps)
                    ]);
                    frame++;
                } else {
                    clearInterval(interval);
                    setLastPos(end);
                }
            }, 25);
            return () => clearInterval(interval);
        }
    }, [markers]);

    useEffect(() => {
        if (isOngoing && route && route.length > 1) {
            // High-resolution interpolation for route movement if necessary
        }
    }, [isOngoing, route]);

    return (
        <MapContainer 
            center={center} 
            zoom={zoom || 16} 
            scrollWheelZoom={true}
            className="h-full w-full rounded-[40px]"
            style={{ isolation: 'isolate' }}
            onMouseDown={() => setIsManual(true)}
            onTouchStart={() => setIsManual(true)}
        >
            {!isManual && <ChangeView center={center} zoom={zoom || 16} />}
            <FitBounds markers={markers} statusChanged={markers?.length} />
            <TileLayer
                url="https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, Tiles style by <a href="https://www.hotosm.org/" target="_blank">Humanitarian OpenStreetMap Team</a> hosted by <a href="https://openstreetmap.fr/" target="_blank">OpenStreetMap France</a>'
            />
            {markers?.map(m => {
                const pos = ((m.id === 'staff' || m.id === 'provider') && animatedPos) ? animatedPos : m.position;
                let finalIcon = patientIcon;
                if(m.type === 'car') finalIcon = medicalStaffIcon;
                else if(m.type === 'bike') finalIcon = ambulanceIcon;
                else if(m.type === 'target') finalIcon = clinicalHubIcon;
                else if(m.type === 'user') finalIcon = patientIcon;
                else if(m.type === 'live') finalIcon = livePulseIcon;
                
                return (
                    <Marker 
                        key={m.id} 
                        position={pos} 
                        icon={finalIcon}
                    >
                        <Popup className="clinical-popup">
                            <div className="font-bold text-slate-800 uppercase tracking-tighter">{m.label || 'Clinical Point'}</div>
                            <p className="text-[10px] text-violet-600 font-bold uppercase mt-1">MediGo Secure Link</p>
                        </Popup>
                    </Marker>
                );
            })}
            {route && route.length > 0 && (
                <>
                    {/* Background Glow Path */}
                    <Polyline 
                        positions={route} 
                        pathOptions={{
                            color: markers?.find(m => m.id === 'staff' || m.id === 'provider')?.type === 'bike' ? "#ef4444" : "#7c3aed",
                            weight: 12,
                            opacity: 0.2,
                            lineCap: 'round'
                        }} 
                    />
                    {/* Main Dotted Path */}
                    <Polyline 
                        positions={route} 
                        pathOptions={{
                            color: markers?.find(m => m.id === 'staff' || m.id === 'provider')?.type === 'bike' ? "#f43f5e" : "#6d28d9",
                            weight: 6,
                            opacity: 1,
                            dashArray: "10, 15",
                            lineCap: 'round'
                        }} 
                    />
                </>
            )}

            {isManual && (
                <div className="absolute top-24 left-1/2 -translate-x-1/2 z-[1000]">
                    <button 
                        onClick={() => setIsManual(false)}
                        className="bg-white/90 backdrop-blur-md px-6 py-3 rounded-full shadow-2xl border border-slate-200 text-violet-600 font-black text-[10px] uppercase tracking-widest flex items-center gap-2 hover:bg-white transition-all active:scale-95 blur-0"
                    >
                         Focus Mode
                    </button>
                </div>
            )}

            <MapResizer />
        </MapContainer>
    );
}
