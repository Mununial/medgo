import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { socket } from '../socket';
import RideMap from '../components/RideMap';
import { useGeolocation } from '../hooks/useGeolocation';
import { 
    MapPin, Activity, User as UserIcon, Star, MessageSquare, Phone, 
    X, Send, CheckCircle2, RotateCcw, Clock, AlertCircle, ChevronUp,
    Zap, Navigation, Phone as PhoneIcon, ThumbsUp, XCircle, Copy, Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function LiveTrackPage() {
    const navigate = useNavigate();
    const { location: userLiveLocation } = useGeolocation();
    
    // Mission States
    const [visit, setVisit] = useState<any>(null);
    const [status, setStatus] = useState<'searching' | 'accepted' | 'moving' | 'arrived' | 'completed'>('searching');
    const [assignedProvider, setAssignedProvider] = useState<any>(null);
    const [providerLocation, setProviderLocation] = useState<[number, number] | null>(null);
    const [route, setRoute] = useState<[number, number][]>([]);
    const [progress, setProgress] = useState(0);
    const [distance, setDistance] = useState('0.0');
    const [eta, setEta] = useState(0);
    
    // UI states
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [messages, setMessages] = useState<any[]>([]);
    const [newMsg, setNewMsg] = useState('');
    const [otp, setOtp] = useState('7369');
    const [toast, setToast] = useState<{message: string, type: 'success' | 'error' | 'info'} | null>(null);

    const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    };
    
    const simulationInterval = useRef<any>(null);

    const [searchingMarkers, setSearchingMarkers] = useState<any[]>([]);
    
    // 1. Initial Data Load & Socket Joining
    useEffect(() => {
        const saved = localStorage.getItem('active_visit');
        if (saved) {
            const visitData = JSON.parse(saved);
            setVisit(visitData);
            setOtp(visitData.otp || '----');
            socket.emit('join_booking', { bookingId: visitData.id });
        } else {
            navigate('/services');
        }
    }, [navigate]);

    // 2. Realistic Provider Generation (No longer used as primary, but kept for reference)
    const generateNearbyProvider = (userLoc: [number, number]) => {
        const offsetLat = (Math.random() - 0.5) * 0.02; 
        const offsetLng = (Math.random() - 0.5) * 0.02; 
        return {
            id: 'PRO-' + Math.floor(Math.random() * 10000),
            name: 'Dr. Sameer (MediGo Elite)',
            rating: 4.9,
            position: [userLoc[0] + offsetLat, userLoc[1] + offsetLng] as [number, number],
            phone: '+91 98765 43210'
        };
    };

    // 3. Search Markers Simulation (Purely Visual)
    useEffect(() => {
        if (status === 'searching' && userLiveLocation) {
            const markers = Array.from({ length: 4 }).map((_, i) => ({
                id: `search-${i}`,
                type: 'live',
                position: [
                    userLiveLocation[0] + (Math.random() - 0.5) * 0.03,
                    userLiveLocation[1] + (Math.random() - 0.5) * 0.03
                ] as [number, number],
                label: 'Scanning Node...'
            }));
            setSearchingMarkers(markers);
            
            const interval = setInterval(() => {
                setSearchingMarkers(prev => prev.map(m => ({
                    ...m,
                    position: [
                        m.position[0] + (Math.random() - 0.5) * 0.001,
                        m.position[1] + (Math.random() - 0.5) * 0.001
                    ]
                })));
            }, 2000);
            return () => clearInterval(interval);
        } else {
            setSearchingMarkers([]);
        }
    }, [status, userLiveLocation]);

    // 4. REAL-TIME SOCKET LISTENERS
    useEffect(() => {
        if (!visit?.id) return;

        // A. Provider Assigned
        socket.on('provider_assigned', (data) => {
            console.log('Provider Assigned:', data);
            setAssignedProvider(data.provider);
            setProviderLocation(data.provider.location ? [data.provider.location.lat, data.provider.location.lng] : data.provider.position);
            setOtp(data.otp);
            setStatus('accepted');
        });

        // B. Provider Location & Progress Updates
        socket.on('staff_realtime_location', (data) => {
             console.log('Location Update:', data);
             if (data.location) {
                 const loc: [number, number] = Array.isArray(data.location) 
                    ? data.location 
                    : [data.location.lat, data.location.lng];
                 setProviderLocation(loc);
             }
             if (data.progress !== undefined) setProgress(data.progress);
             if (data.distance !== undefined) setDistance(String(data.distance));
             if (data.eta !== undefined) setEta(data.eta);
             setStatus('moving');
        });

        // C. Status Changes
        socket.on('status_update', (data) => {
            console.log('Status Hub Update:', data);
            if (data.status === 'arrived') setStatus('arrived');
            if (data.status === 'completed') setStatus('completed');
        });

        socket.on('visit_status_change', (data) => {
            if (data.status === 'arrived') setStatus('arrived');
            if (data.status === 'completed') setStatus('completed');
        });

        // D. Route Update (Polylines)
        socket.on('route_update', (data) => {
             if (data.route) setRoute(data.route);
        });

        socket.on('no_provider', (data) => {
            showToast(data.error || 'No providers found in your area. Contacting relay...', 'error');
            setTimeout(() => navigate('/services'), 5000);
        });

        return () => {
            socket.off('provider_assigned');
            socket.off('staff_realtime_location');
            socket.off('status_update');
            socket.off('visit_status_change');
            socket.off('route_update');
        };
    }, [visit?.id]);


    // 5. COMPLETION REDIRECT
    useEffect(() => {
        if (status === 'completed') {
            const timer = setTimeout(() => {
                navigate('/thanks', { 
                    state: { 
                        visitId: visit?.id || 'MED-7369', 
                        serviceType: visit?.serviceType || 'General Consultation',
                        providerName: assignedProvider?.name || 'Dr. Sameer'
                    }
                });
            }, 4000);
            return () => clearTimeout(timer);
        }
    }, [status, navigate, visit, assignedProvider]);

    if (!visit) return null;

    // Map Markers
    const markers: any[] = [];
    if (userLiveLocation) {
        markers.push({ id: 'user', type: 'user', position: userLiveLocation, label: 'YOUR DOORSTEP' });
    }
    if (providerLocation) {
        markers.push({ 
            id: 'provider', 
            type: visit.serviceType === 'emergency' ? 'bike' : 'car', 
            position: providerLocation, 
            label: assignedProvider?.name || 'Medical Specialist'
        });
    }
    if (status === 'searching') {
        markers.push(...searchingMarkers);
    }

    return (
        <div className="h-[100dvh] w-full bg-slate-50 overflow-hidden font-sans relative">
            {/* REAL-TIME MAP VIEW (Standardized for both markers) */}
            <div className="absolute inset-0 z-0">
                <RideMap 
                    center={userLiveLocation || [20.2961, 85.8245]} 
                    markers={markers} 
                    route={route} 
                    zoom={15} 
                />
            </div>

            {/* Navigation Overlay */}
            <nav className="absolute top-0 left-0 right-0 p-6 z-10 flex justify-between items-center pointer-events-none">
                <button onClick={() => navigate('/services')} className="p-4 bg-white rounded-full shadow-lg pointer-events-auto active:scale-90"><RotateCcw size={20}/></button>
                <div className="bg-white/95 backdrop-blur-md px-6 py-3 rounded-full shadow-lg pointer-events-auto font-black text-[10px] uppercase tracking-widest text-violet-600 flex items-center gap-2 border border-violet-100">
                    <div className="w-2.5 h-2.5 bg-violet-600 rounded-full animate-pulse shadow-[0_0_10px_rgba(124,58,237,0.5)]" /> 
                    Live Tracking System Active
                </div>
            </nav>

            {/* Bottom Tracking Sheet */}
            <div className="fixed bottom-0 left-0 right-0 z-20 px-4 pb-4">
                <motion.div 
                    initial={{ y: 200, opacity: 0 }} 
                    animate={{ y: 0, opacity: 1 }} 
                    className="bg-white rounded-[3.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.15)] p-10 max-w-2xl mx-auto border border-slate-100 relative overflow-hidden"
                >
                    <AnimatePresence mode="wait">
                        {status === 'searching' && (
                            <motion.div 
                                key="searching"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="py-6 flex flex-col items-center text-center"
                            >
                                <div className="w-24 h-24 bg-violet-50 text-violet-600 rounded-full flex items-center justify-center mb-8 relative">
                                    <div className="absolute inset-0 bg-violet-600/10 rounded-full animate-ping" />
                                    <Zap size={40} className="animate-pulse" />
                                </div>
                                <h2 className="text-3xl font-black uppercase italic tracking-tighter mb-2">GPS Scan Active</h2>
                                <p className="text-[11px] font-black uppercase text-slate-400 tracking-[0.2em]">Broadcasting to Nearest Clinical Units...</p>
                            </motion.div>
                        )}

                        {assignedProvider && (status === 'accepted' || status === 'moving') && (
                            <motion.div key="tracking" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
                                <div className="flex items-center gap-6">
                                    <div className="w-20 h-20 bg-violet-600 border-4 border-white shadow-xl rounded-3xl flex items-center justify-center text-3xl">👨‍⚕️</div>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="px-3 py-1 bg-violet-500 text-white text-[9px] font-black uppercase rounded-full tracking-widest">En Route</span>
                                            <div className="flex text-amber-400"><Star size={12} fill="currentColor" /> <span className="text-[10px] font-black text-slate-900 ml-1">{assignedProvider.rating}</span></div>
                                        </div>
                                        <h2 className="text-3xl font-black uppercase italic tracking-tighter text-slate-900 leading-tight">{assignedProvider.name}</h2>
                                    </div>
                                    <a href={`tel:${assignedProvider.phone}`} className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center shadow-inner hover:bg-emerald-100 transition-all cursor-pointer"><Phone size={24} /></a>
                                </div>

                                <div className="grid grid-cols-2 gap-6">
                                    <div className="bg-slate-50 p-6 rounded-[2.5rem] border border-slate-100 text-center">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Time To Doorstep</p>
                                        <p className="text-4xl font-black text-slate-900 italic tracking-tighter">{eta} <span className="text-sm font-black uppercase ml-1">Min</span></p>
                                    </div>
                                    <div className="bg-slate-50 p-6 rounded-[2.5rem] border border-slate-100 text-center">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Clinic Distance</p>
                                        <p className="text-4xl font-black text-slate-900 italic tracking-tighter">{distance} <span className="text-sm font-black uppercase ml-1">KM</span></p>
                                    </div>
                                </div>

                                {/* Progress Bar */}
                                <div className="space-y-2">
                                     <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-400">
                                         <span>Journey Start</span>
                                         <span className="text-violet-600">{(progress * 100).toFixed(0)}% REACHED</span>
                                     </div>
                                     <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                                         <motion.div 
                                            className="h-full bg-gradient-to-r from-violet-500 to-violet-600"
                                            animate={{ width: `${progress * 100}%` }}
                                            transition={{ type: 'spring', damping: 20 }}
                                         />
                                     </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                     <button onClick={() => setIsChatOpen(true)} className="py-5 bg-slate-950 text-white rounded-3xl font-black text-[11px] uppercase tracking-widest shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all">
                                         <MessageSquare size={18} /> Direct Consult
                                     </button>
                                     <button className="py-5 border-2 border-slate-100 text-slate-400 rounded-3xl font-black text-[11px] uppercase tracking-widest flex items-center justify-center gap-3 active:scale-95 transition-all">
                                         <MapPin size={18} /> View Profile
                                     </button>
                                </div>
                            </motion.div>
                        )}

                        {status === 'arrived' && (
                             <motion.div 
                                key="arrived"
                                initial={{ opacity: 0, scale: 0.9 }} 
                                animate={{ opacity: 1, scale: 1 }} 
                                className="flex flex-col items-center text-center py-6"
                             >
                                <div className="w-24 h-24 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mb-8 relative">
                                    <div className="absolute inset-0 bg-emerald-600/10 rounded-full animate-ping" />
                                    <MapPin size={40} className="animate-bounce" />
                                </div>
                                <h2 className="text-4xl font-black uppercase italic tracking-tighter text-slate-900 mb-2">Specialist Arrived</h2>
                                <p className="text-[12px] font-black uppercase text-emerald-600 tracking-[0.3em]">Identity Verification Code: {otp}</p>
                             </motion.div>
                        )}

                        {(status === 'completed') && (
                            <motion.div 
                                key="final"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="absolute inset-0 bg-emerald-600/95 backdrop-blur-xl z-50 flex items-center justify-center p-12"
                            >
                                <div className="text-center text-white">
                                    <CheckCircle2 size={100} className="mx-auto mb-8 animate-bounce" />
                                    <h2 className="text-5xl font-black uppercase italic tracking-tighter mb-4 leading-none">Protocol <br/> Verified</h2>
                                    <p className="text-[14px] font-black uppercase tracking-[0.4em] opacity-80 mb-10">Mission successfully synchronized</p>
                                    <div className="flex items-center justify-center gap-2">
                                        <div className="w-2.5 h-2.5 bg-white rounded-full animate-bounce" />
                                        <div className="w-2.5 h-2.5 bg-white rounded-full animate-bounce delay-100" />
                                        <div className="w-2.5 h-2.5 bg-white rounded-full animate-bounce delay-200" />
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </motion.div>
            </div>

            {/* Chat Modal */}
            <AnimatePresence>
                {isChatOpen && (
                    <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} className="fixed inset-0 bg-white z-[300] flex flex-col p-10">
                         <header className="flex justify-between items-center mb-10">
                             <div className="flex items-center gap-4">
                                 <div className="w-12 h-12 bg-violet-600 rounded-2xl flex items-center justify-center text-xl">👨‍⚕️</div>
                                 <h2 className="text-3xl font-black uppercase italic tracking-tighter">Clinical Link</h2>
                             </div>
                             <button onClick={() => setIsChatOpen(false)} className="p-4 bg-slate-100 rounded-full"><X/></button>
                         </header>
                         <div className="flex-1 overflow-y-auto space-y-6 px-2">
                             <div className="flex justify-start">
                                 <div className="max-w-[85%] p-6 rounded-[2rem] bg-slate-100 text-slate-900 font-bold text-sm">Hello, I'm Dr. Sameer. I've accepted your request and I'm en-route to your location. Please keep your verification code ready.</div>
                             </div>
                             {messages.map((m, i) => (
                                 <div key={i} className={`flex ${m.sender === 'patient' ? 'justify-end' : 'justify-start'}`}>
                                     <div className={`max-w-[85%] p-6 rounded-[2rem] ${m.sender === 'patient' ? 'bg-violet-600 text-white shadow-xl shadow-violet-500/20' : 'bg-slate-100 text-slate-900'} font-bold text-sm italic`}>{m.message}</div>
                                 </div>
                             ))}
                         </div>
                         <form onSubmit={(e) => {
                             e.preventDefault();
                             if (!newMsg.trim()) return;
                             setMessages(p => [...p, { sender: 'patient', message: newMsg }]);
                             setNewMsg('');
                         }} className="mt-10 flex gap-4">
                             <input value={newMsg} onChange={e => setNewMsg(e.target.value)} className="flex-1 bg-slate-100 border-2 border-slate-50 p-6 rounded-[2rem] outline-none font-black text-sm px-10 focus:border-violet-200 transition-all" placeholder="Message your specialist..." />
                             <button className="p-6 bg-violet-600 text-white rounded-[2rem] shadow-xl shadow-violet-500/20 active:scale-95 transition-all"><Send size={24}/></button>
                         </form>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Toast Notifications */}
            <AnimatePresence>
                {toast && (
                    <motion.div initial={{ y: -50, opacity: 0 }} animate={{ y: 20, opacity: 1 }} exit={{ y: -50, opacity: 0 }} className="fixed top-0 left-0 right-0 z-[9999] flex justify-center pointer-events-none px-4">
                        <div className={`px-6 py-4 rounded-2xl shadow-2xl font-black text-[10px] uppercase tracking-[0.2em] flex items-center gap-3 border ${toast.type === 'error' ? 'bg-rose-600 text-white border-rose-500' : 'bg-slate-900 text-white border-slate-700'}`}>
                            {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
                            {toast.message}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
