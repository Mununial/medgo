import { useState, useEffect, useRef } from 'react';
import { socket } from '../socket';
import RideMap from '../components/RideMap'; 
import { 
    Power, Stethoscope, Activity, Shield, MapPin, Navigation, 
    ArrowRight, CheckCircle2, Menu, X, IndianRupee, Clock, Settings, 
    AlertTriangle, Phone, User as UserIcon, MessageSquare, Send, 
    Mic, Headset, LogOut, ClipboardCheck, FlaskConical, Thermometer,
    Video, Pill, AlertCircle, Zap, ShieldCheck, BriefcaseMedical
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { CAMPUS_CENTER } from '../data/kiitData';
import { useAuth } from '../context/AuthContext';

// Professional Medical Alert Sound
const NOTIFICATION_SOUND = 'https://assets.mixkit.co/active_storage/sfx/2513/2513-preview.mp3';

export default function ProviderDashboard() {
    const { user, logout } = useAuth();
    const [isOnline, setIsOnline] = useState(false);
    const [status, setStatus] = useState<'idle' | 'pending' | 'accepted' | 'ongoing'>('idle');
    const [visitRequest, setVisitRequest] = useState<any>(null);
    const [location, setLocation] = useState<[number, number] | null>(null);
    const [history, setHistory] = useState<any[]>([]);
    const [providerStats, setProviderStats] = useState({ totalEarnings: 12500, totalConsultations: 42, successRate: '98%' });
    
    const staffId = user?.uid?.slice(-6).toUpperCase() || 'MEDIGO-PRO';

    const specialtyProfile = { 
        name: user?.name || user?.displayName || 'Medical Professional',
        specialty: user?.specialty || (user?.role === 'doctor' ? 'General Physician' : 'Qualified Staff'),
        role: user?.role || 'doctor',
        license: user?.licenseNumber || `REG-${staffId}`,
        rating: 4.9,
        phone: user?.phone || user?.phoneNumber || '+910000000000'
    };

    // 1. Unified Location Logic
    useEffect(() => {
        let watchId: number;
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
                (pos) => setLocation([pos.coords.latitude, pos.coords.longitude]),
                (err) => console.log("Initial GPS Error:", err),
                { enableHighAccuracy: true }
            );

            watchId = navigator.geolocation.watchPosition(
                (pos) => {
                    const newLoc: [number, number] = [pos.coords.latitude, pos.coords.longitude];
                    setLocation(newLoc);
                    if (isOnline) {
                        // Calculate progress if visit is active
                        let prog = 0.1;
                        if (status === 'accepted' && currentRoute && currentRoute.length > 0) {
                            // Find closest point in route or just estimate
                            prog = 0.5; // Placeholder for real logic
                        }

                        socket.emit('update_location', { 
                            staffId, 
                            location: newLoc, 
                            specialty: specialtyProfile,
                            visitId: visitRequest?.bookingId || visitRequest?.id,
                            progress: prog,
                            distance: parseFloat(distance),
                            eta: Math.max(1, Math.ceil(parseFloat(distance) * 2)) // Simple ETA calculation
                        });
                    }
                },
                (err) => console.log("GPS Watch Error:", err),
                { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
            );
        }
        return () => {
            if (watchId) navigator.geolocation.clearWatch(watchId);
        };
    }, [isOnline, staffId, visitRequest?.id]);

    const [readyScore] = useState(Math.floor(85 + Math.random() * 15));
    const [hasArrived, setHasArrived] = useState(false);
    const [otpInput, setOtpInput] = useState('');
    const [otpError, setOtpError] = useState(false);
    const [distance, setDistance] = useState<string>('0.0');
    const [currentRoute, setCurrentRoute] = useState<[number, number][] | undefined>(undefined);
    const [view, setView] = useState<'main' | 'stats'>('main');
    const [toast, setToast] = useState<{message: string, type: 'success' | 'error' | 'info'} | null>(null);

    // Chat stats
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [messages, setMessages] = useState<any[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const chatEndRef = useRef<HTMLDivElement>(null);

    const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    };

    // 2. Unified History Logic
    useEffect(() => {
        const saved = localStorage.getItem('staff_history');
        if (saved) {
            setHistory(JSON.parse(saved));
        } else if (user?.uid) {
            // Seed some dummy items for new providers to avoid empty state
            const seed = [
                { id: 'SEED-1', patient: 'Rahul Sharma', fee: 500, time: '2026-04-10', location: 'Jagannath Temple Area' },
                { id: 'SEED-2', patient: 'Anjali Patnaik', fee: 300, time: '2026-04-09', location: 'KIIT Square' }
            ];
            setHistory(seed);
        }
    }, [user?.uid]);

    const addToHistory = (visit: any) => {
        const newHist = [visit, ...history].slice(0, 20);
        setHistory(newHist);
        localStorage.setItem('staff_history', JSON.stringify(newHist));
    };

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isChatOpen]);

    useEffect(() => {
        socket.on('receive_consult_message', (data) => {
            setMessages(prev => [...prev, data]);
        });
        return () => {
             socket.off('receive_consult_message');
        };
    }, []);

    useEffect(() => {
        if (isOnline) {
            socket.emit('provider_join_booking', { providerId: staffId });
            // Request Notification Permission
            if ("Notification" in window && Notification.permission === "default") {
                Notification.requestPermission();
            }
        }
    }, [isOnline, staffId]);

    const playNotificationSound = () => {
        const audio = new Audio(NOTIFICATION_SOUND);
        audio.play().catch(e => console.log('Audio play failed:', e));
    };

    const showDesktopNotification = (title: string, body: string) => {
        if ("Notification" in window && Notification.permission === "granted") {
            new Notification(title, { body, icon: '/favicon.ico' });
        }
    };

    useEffect(() => {
        socket.on('new_service_request', (data) => {
            if (isOnline && status === 'idle') {
                setVisitRequest(data);
                setStatus('pending');
                setMessages([]);
                playNotificationSound();
                showDesktopNotification('NEW MISSION ALERT', `Patient: ${data.userName} is requesting assistance.`);
                if (navigator.vibrate) navigator.vibrate([400, 100, 400]);
            }
        });

        socket.on('request_cancelled', (data) => {
            showToast(data.reason || 'DUTY REASSIGNMENT: Request handled by another unit!', 'info');
            setStatus('idle');
            setVisitRequest(null);
            setCurrentRoute([]);
        });

        socket.on('new_medical_assignment', (data) => {
            if (isOnline && status === 'idle') {
                setVisitRequest(data);
                setStatus('pending');
                setMessages([]);
                playNotificationSound();
                showDesktopNotification('NEW MEDICAL ASSIGNMENT', `Assigned Visit: ${data.userName}`);
                if (navigator.vibrate) navigator.vibrate([400, 100, 400]);
            }
        });

        socket.on('assignment_already_taken', () => {
            showToast('DUTY REASSIGNMENT: Request handled by another unit!', 'info');
            setStatus('idle');
            setVisitRequest(null);
            setCurrentRoute([]);
        });

        socket.on('blocked_account', () => {
            showToast('CLINICAL ACCESS DENIED: Identity Suspended.', 'error');
            setTimeout(() => logout(), 3000);
        });

        return () => {
            socket.off('new_service_request');
            socket.off('request_cancelled');
            socket.off('new_medical_assignment');
            socket.off('assignment_already_taken');
            socket.off('blocked_account');
        };
    }, [isOnline, status, logout]);

    const handleSendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !visitRequest?.id) return;
        const msgData = { visitId: visitRequest.id, message: newMessage, sender: 'staff', timestamp: new Date() };
        setMessages(prev => [...prev, msgData]);
        socket.emit('send_consult_message', msgData);
        setNewMessage('');
    };

    const animateMovement = (route: [number, number][], vId: string) => {
        let index = 0;
        const interval = setInterval(() => {
            if (index >= route.length) {
                clearInterval(interval);
                return;
            }
            const newLoc = route[index];
            setLocation(newLoc);
            socket.emit('update_location', { staffId, location: newLoc, visitId: vId, specialty: specialtyProfile });
            index++;
        }, 800); 
    };

    const fetchRoute = async (start: [number, number], end: [number, number], vId?: string) => {
        try {
            const resp = await fetch(`https://router.project-osrm.org/route/v1/driving/${start[1]},${start[0]};${end[1]},${end[0]}?overview=full&geometries=geojson`);
            const data = await resp.json();
            if (data.routes && data.routes[0]) {
                const coords = data.routes[0].geometry.coordinates.map((c: any) => [c[1], c[0]]);
                setCurrentRoute(coords);
                setDistance((data.routes[0].distance / 1000).toFixed(1));
                socket.emit('route_update', { visitId: vId, route: coords });
            }
        } catch (e) {
            setCurrentRoute([start, end]);
        }
    };

    const toggleOnline = () => {
        if (!isOnline) {
            socket.emit('staff_online', { staffId, location, specialty: specialtyProfile, uid: user?.uid });
            showToast('CLINICAL DUTY ACTIVE', 'success');
        } else {
            window.location.reload();
        }
        setIsOnline(!isOnline);
    };

    const acceptAssignment = () => {
        const id = visitRequest.bookingId || visitRequest.id;
        if (visitRequest.bookingId) {
            socket.emit('provider_accept_request', { bookingId: id, providerId: staffId });
        } else {
            socket.emit('accept_assignment', { visitId: id, staffId, uid: user?.uid });
        }
        
        setStatus('accepted');
        socket.join(id); // Ensure staff is in the booking room

        const isOnlineVisit = visitRequest?.clinicalDetails?.visitType === 'Online Video' || visitRequest?.clinicalDetails?.visitType === 'Audio/Chat';

        if (location && !isOnlineVisit) {
            const dest = visitRequest.pickup || visitRequest.userLocation;
            if (dest) fetchRoute(location, [dest.lat, dest.lng], id);
        } else {
            socket.emit('update_location', { 
                staffId, 
                location, 
                visitId: id,
                progress: 0.05,
                distance: 0,
                eta: 10
            });
        }
    };

    const verifyOtp = () => {
        if (otpInput === visitRequest?.otp) {
            setOtpError(false);
            setStatus('ongoing');
            socket.emit('update_visit_status', { visitId: visitRequest.id, status: 'ongoing' });
        } else {
            setOtpError(true);
            setTimeout(() => setOtpError(false), 2000);
        }
    };

    useEffect(() => {
        const dest = visitRequest?.pickup || visitRequest?.userLocation;
        
        if (status === 'accepted' && dest?.lat && location) {
            if (!currentRoute) {
                fetchRoute(location, [dest.lat, dest.lng], visitRequest?.id);
            }
        } else if (status === 'ongoing' || status === 'idle') {
            setCurrentRoute(undefined);
        }
    }, [status, visitRequest?.id, location]); // Trigger on status or location change

    const id = visitRequest?.bookingId || visitRequest?.id;

    return (
        <div className="h-[100dvh] w-full lg:flex lg:flex-row bg-[#f8fafc] overflow-hidden font-sans text-slate-900 relative">
            {/* Clinical Control Hub */}
            <div className="absolute lg:relative top-8 left-4 right-4 lg:top-0 lg:left-0 lg:max-h-[97vh] lg:h-full lg:w-[450px] bg-white lg:bg-white p-8 lg:p-12 flex flex-col gap-6 lg:gap-10 z-[100] shrink-0 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.1)] lg:shadow-none rounded-[3.5rem] lg:rounded-none border border-slate-100 lg:border-r overflow-y-auto lg:overflow-visible transition-all duration-500 no-scrollbar">
                <header className="flex justify-between items-center relative">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-violet-600 text-white rounded-2xl flex items-center justify-center font-black italic shadow-lg shadow-violet-500/30">M</div>
                        <div>
                            <h1 className="text-xl font-black tracking-tighter uppercase leading-none text-slate-900">Health Portal</h1>
                            <p className="text-[9px] font-black text-violet-600 uppercase tracking-widest mt-1">Staff ID: {staffId}</p>
                        </div>
                    </div>

                    {/* Mission Alert Overlay - Fixed within sidebar to prevent overlap/sqashing */}
                    <AnimatePresence>
                        {status === 'pending' && visitRequest && (
                            <motion.div 
                                initial={{ opacity: 0, scale: 0.9, y: 20 }} 
                                animate={{ opacity: 1, scale: 1, y: 0 }} 
                                exit={{ opacity: 0, scale: 0.9 }}
                                className="absolute top-0 left-0 right-0 bottom-[-500px] z-[500] bg-white/95 backdrop-blur-sm p-4 pt-0"
                            >
                                <div className="bg-slate-900 border-2 border-orange-500/50 p-6 rounded-[2.5rem] text-white shadow-[0_30px_60px_-15px_rgba(249,115,22,0.3)] relative overflow-hidden h-fit">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-orange-600/10 rounded-full blur-3xl -mr-16 -mt-16" />
                                    <div className="flex justify-between items-center mb-6">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-orange-600 rounded-xl flex items-center justify-center shadow-lg animate-pulse"><AlertTriangle size={20} /></div>
                                            <h3 className="text-lg font-black uppercase tracking-tighter italic">Mission Alert</h3>
                                        </div>
                                        <span className="px-3 py-1.5 bg-white/10 rounded-full font-black text-[10px] uppercase tracking-widest">₹{visitRequest?.fee}</span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4 mb-6">
                                        <div className="p-4 bg-white/5 rounded-2xl">
                                            <p className="text-[7px] font-black opacity-30 uppercase tracking-widest mb-1 items-center flex gap-1.5"><MapPin size={8} /> Location</p>
                                            <p className="text-[11px] font-black tracking-tight truncate">{visitRequest?.pickup?.name || visitRequest?.userLocation?.name || 'Assigned Agent'}</p>
                                        </div>
                                        <div className="p-4 bg-white/5 rounded-2xl">
                                            <p className="text-[7px] font-black opacity-30 uppercase tracking-widest mb-1 items-center flex gap-1.5"><Clock size={8} /> Estimate</p>
                                            <p className="text-[11px] font-black tracking-tight">{visitRequest?.distance || '0.2'} KM</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-3">
                                        <button onClick={() => setStatus('idle')} className="flex-1 py-4 bg-white/5 hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 rounded-xl font-black text-[9px] uppercase tracking-widest transition-all">Decline</button>
                                        <button onClick={acceptAssignment} className="flex-[2] py-4 bg-orange-600 text-white rounded-xl font-black text-[9px] uppercase tracking-[0.2em] shadow-xl shadow-orange-600/30 active:scale-95 transition-all">Accept</button>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </header>

                <div className="flex bg-slate-100 p-1.5 rounded-2xl mb-4">
                    <button onClick={() => setView('main')} className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all ${view === 'main' ? 'bg-white text-violet-600 shadow-sm' : 'text-slate-400'}`}>Active</button>
                    <button onClick={() => setView('stats')} className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all ${view === 'stats' ? 'bg-white text-violet-600 shadow-sm' : 'text-slate-400'}`}>History</button>
                </div>

                <button 
                    onClick={toggleOnline} 
                    className={`w-full py-6 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-4 shadow-xl border mb-6 ${isOnline ? 'bg-white text-violet-600 border-violet-100 shadow-violet-500/10' : 'bg-slate-900 text-white border-slate-900 shadow-slate-500/20'}`}
                >
                    <Power size={20} className={isOnline ? 'animate-pulse' : ''} />
                    {isOnline ? 'Online' : 'Go Online'}
                </button>

                <div className="flex-1 overflow-y-auto pr-1 pb-10 no-scrollbar flex flex-col gap-6">
                    {view === 'main' ? (
                        <>                             <div className="grid grid-cols-2 gap-4">
                                <div className="bg-violet-600 p-6 rounded-[2rem] text-white shadow-lg relative overflow-hidden">
                                     <Activity size={40} className="absolute -bottom-2 -right-2 opacity-20" />
                                     <p className="text-[8px] font-black opacity-60 uppercase tracking-widest mb-1">Total Earnings</p>
                                     <h2 className="text-3xl font-black italic">₹{providerStats.totalEarnings.toLocaleString()}</h2>
                                </div>
                                <div className="bg-white border border-slate-100 p-6 rounded-[2rem] shadow-sm">
                                     <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Lifetime Consul.</p>
                                     <div className="text-[10px] font-black uppercase text-violet-600 flex items-center gap-1"><BriefcaseMedical size={10}/> {providerStats.totalConsultations} Items</div>
                                </div>
                            </div>

                            <div className="bg-white border border-slate-100 p-5 rounded-[2.5rem] shadow-sm flex items-center gap-4">
                                <div className="w-12 h-12 bg-slate-50 text-violet-600 rounded-2xl flex items-center justify-center shrink-0">
                                     <Stethoscope size={24} />
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm font-black tracking-tight text-slate-900">{specialtyProfile.name}</p>
                                    <div className="flex justify-between items-center mt-0.5">
                                        <div className="flex flex-col">
                                            <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{specialtyProfile.license}</p>
                                            {user?.uid?.startsWith('DEMO') && <p className="text-[6px] font-black bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full uppercase tracking-widest inline-block w-fit mt-0.5">Demo Active</p>}
                                        </div>
                                        <p className="text-[8px] font-black text-amber-500 flex items-center gap-0.5">★ 4.9</p>
                                    </div>
                                </div>
                            </div>

                            <AnimatePresence mode="wait">
                                {status === 'idle' && (
                                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col items-center justify-center py-16 text-center border-2 border-dashed border-slate-100 rounded-[3rem]">
                                        <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center text-slate-200 mb-6">
                                            <Activity size={48} className={isOnline ? 'text-violet-200 animate-pulse' : ''} />
                                        </div>
                                        <h2 className="text-2xl font-black italic uppercase tracking-tighter text-slate-900">{isOnline ? 'Searching...' : 'Offline'}</h2>
                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-2">{isOnline ? 'Waiting for patients...' : 'Click the button above to go online'}</p>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                                {(status === 'accepted' || status === 'ongoing') && (
                                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                                        <div className="medical-card p-6 flex flex-col gap-5">
                                            <div className="flex items-center gap-4">
                                                <div className="w-16 h-16 bg-violet-50 text-violet-600 rounded-2xl flex items-center justify-center"><UserIcon size={32} /></div>
                                                <div className="flex-1">
                                                    <p className="text-lg font-black tracking-tight text-slate-900">{visitRequest?.userName || 'Patient Entity'}</p>
                                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Visit ID: {visitRequest?.id?.slice(-8)}</p>
                                                </div>
                                                <a href={`tel:${visitRequest?.userPhone}`} className="p-4 bg-violet-50 text-violet-600 rounded-2xl hover:bg-violet-100 transition-all shadow-sm"><Phone size={20} /></a>
                                            </div>

                                            <button onClick={() => setIsChatOpen(true)} className="w-full py-5 bg-slate-50 border border-slate-100 rounded-3xl flex items-center justify-center gap-3 text-[11px] font-black uppercase tracking-widest text-slate-800 active:scale-95 transition-all relative">
                                                <MessageSquare size={18} className="text-violet-500" /> Chat with Patient
                                                {messages.length > 0 && <div className="absolute top-0 right-0 w-3 h-3 bg-rose-500 rounded-full border-2 border-white translate-x-1 -translate-y-1" />}
                                            </button>
                                        </div>

                                        {status === 'accepted' ? (
                                            !hasArrived ? (
                                                <div className="bg-violet-600 p-8 rounded-[3rem] text-white shadow-xl shadow-violet-500/20 text-center">
                                                    <div className="flex items-center gap-4 mb-6">
                                                        <div className="p-4 bg-white/20 rounded-2xl"><Navigation size={32} className="animate-pulse" /></div>
                                                        <div className="text-left">
                                                            <h3 className="text-xl font-black uppercase tracking-tighter italic">In Route</h3>
                                                            <p className="text-[10px] font-black uppercase opacity-60 tracking-widest">{distance} KM Remaining</p>
                                                        </div>
                                                    </div>

                                                    <button 
                                                        onClick={() => {
                                                            if (currentRoute) animateMovement(currentRoute, id);
                                                        }}
                                                        className="w-full bg-white/10 hover:bg-white/20 text-white mb-4 py-4 rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest border border-white/10 transition-all flex items-center justify-center gap-2"
                                                    >
                                                        <Zap size={14} className="animate-pulse" /> Simulate Duty Flow (Dev Only)
                                                    </button>

                                                    <button 
                                                        onClick={() => {
                                                            setHasArrived(true);
                                                            socket.emit('update_visit_status', { visitId: visitRequest.id, status: 'arrived' });
                                                        }} 
                                                        className="w-full bg-slate-900/40 text-white py-6 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] hover:bg-slate-900/60 active:scale-95 transition-all"
                                                    >
                                                        Arrived
                                                    </button>
                                                    
                                                    <button 
                                                        onClick={() => {
                                                            socket.emit('cancel_request', { visitId: visitRequest.id });
                                                            setStatus('idle');
                                                            setVisitRequest(null);
                                                            showToast('DUTY ABORTED: Assigned help needed elsewhere.', 'error');
                                                        }}
                                                        className="mt-4 text-[9px] font-black text-white/40 hover:text-white uppercase tracking-widest transition-colors"
                                                    >
                                                        ✕ Cancel
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="bg-slate-950 p-10 rounded-[3rem] shadow-2xl border border-violet-600/20 text-center relative overflow-hidden">
                                                    <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-violet-600 to-transparent" />
                                                    <div className="w-20 h-20 bg-violet-600/10 rounded-full flex items-center justify-center mx-auto mb-6 text-violet-600 shadow-inner">
                                                        <ShieldCheck size={40} />
                                                    </div>
                                                    <p className="text-[10px] font-black text-violet-500 uppercase tracking-[0.3em] mb-4 italic">Identity Verification</p>
                                                    <h3 className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-8">Enter 6-digit code from patient</h3>
                                                    <input maxLength={6} value={otpInput} onChange={e => setOtpInput(e.target.value)} className={`w-full bg-transparent border-b-2 py-6 text-5xl text-center font-black tracking-[0.5em] text-white outline-none transition-all ${otpError ? 'border-rose-500 animate-shake' : 'border-violet-600 focus:border-violet-400'}`} placeholder="------" />
                                                    <button onClick={verifyOtp} className="mt-12 w-full bg-violet-600 text-white py-6 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-violet-500/30 active:scale-95 transition-all hover:bg-violet-500">Done</button>
                                                    <button onClick={() => setHasArrived(false)} className="mt-6 text-[9px] font-black text-slate-500 hover:text-white uppercase tracking-widest transition-colors">Update my location</button>
                                                </div>
                                            )
                                        ) : (
                                            <div className="bg-cyan-600 p-8 rounded-[3rem] text-white shadow-xl shadow-cyan-500/20">
                                                <div className="flex items-center gap-4 mb-8">
                                                    <div className="p-4 bg-white/20 rounded-2xl"><ClipboardCheck size={32} /></div>
                                                    <div>
                                                        <h3 className="text-xl font-black uppercase tracking-tighter italic">Service in Progress</h3>
                                                        <p className="text-[10px] font-black uppercase opacity-60 tracking-widest">You are with the patient</p>
                                                    </div>
                                                </div>
                                                <button onClick={() => {
                                                    socket.emit('update_visit_status', { visitId: visitRequest.id, status: 'completed' }); 
                                                    setStatus('idle'); 
                                                    setHasArrived(false);
                                                    addToHistory({ id: visitRequest.id, patient: visitRequest.userName, fee: visitRequest.fee, time: new Date().toLocaleTimeString(), location: visitRequest.pickup?.name || visitRequest.userLocation?.name });
                                                    setVisitRequest(null); showToast('MEDICAL PROTOCOL COMPLETED', 'success');
                                                }} className="w-full bg-slate-900 text-white py-6 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] active:scale-95 transition-all">Done</button>
                                                
                                                <button 
                                                    onClick={() => {
                                                        socket.emit('cancel_request', { visitId: visitRequest.id });
                                                        setStatus('idle');
                                                        setVisitRequest(null);
                                                        showToast('SESSION TERMINATED: Emergency Protocol.', 'error');
                                                    }}
                                                    className="mt-6 w-full py-3 text-[9px] font-black text-black/30 hover:text-black uppercase tracking-widest transition-colors"
                                                >
                                                    ✕ Cancel
                                                </button>
                                            </div>
                                        )}
                                    </motion.div>
                                )}
                        </>
                    ) : (
                        <div className="space-y-6">
                            <h3 className="text-xl font-black uppercase italic tracking-tighter text-slate-900">History</h3>
                            <div className="grid gap-4">
                                {history.length === 0 ? (
                                    <div className="py-20 text-center opacity-20"><Activity size={64} className="mx-auto mb-4" /><p className="text-[10px] font-black uppercase tracking-widest">No history found</p></div>
                                ) : history.map((h, i) => (
                                    <div key={i} className="medical-card p-6 flex flex-col gap-4">
                                        <div className="flex justify-between items-center">
                                            <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[9px] font-black uppercase tracking-widest border border-emerald-100">Synchronized</span>
                                            <span className="text-[10px] font-bold text-slate-400">{h.time}</span>
                                        </div>
                                        <div className="flex justify-between items-end">
                                            <div>
                                                <p className="text-sm font-black uppercase text-slate-900">{h.patient}</p>
                                                <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase truncate">{h.location}</p>
                                            </div>
                                            <p className="text-xl font-black italic text-violet-600">₹{h.fee}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="mt-auto pt-6 border-t border-slate-50 flex items-center justify-between">
                     <button onClick={logout} className="p-4 bg-slate-50 text-slate-400 rounded-2xl hover:bg-rose-50 hover:text-rose-600 transition-all active:scale-95 shadow-sm border border-slate-100"><LogOut size={20} /></button>
                     <div className="flex gap-2">
                         <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                         <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">Cloud Linked</span>
                     </div>
                </div>
            </div>

            <div className="flex-1 relative z-0 h-full overflow-hidden">
                {location ? (
                    <RideMap 
                        center={location} 
                        markers={[
                            { id: 'staff', type: 'car', position: location, label: specialtyProfile.name }, 
                            ...(visitRequest?.pickup?.lat ? [{ 
                                id: 'destination', 
                                type: 'target', 
                                position: [visitRequest.pickup.lat, visitRequest.pickup.lng], 
                                label: 'PATIENT' 
                            }] : (visitRequest?.userLocation?.lat ? [{
                                id: 'destination',
                                type: 'target',
                                position: [visitRequest.userLocation.lat, visitRequest.userLocation.lng],
                                label: 'PATIENT'
                            }] : [])), 
                        ]} 
                        zoom={16}
                        route={currentRoute} 
                        isOngoing={status === 'ongoing'} 
                    />
                ) : (
                    <div className="flex flex-col items-center gap-6 text-center">
                        <div className="relative">
                            <div className="w-20 h-20 border-4 border-violet-600/20 rounded-full" />
                            <div className="absolute top-0 left-0 w-20 h-20 border-4 border-violet-600 border-t-transparent rounded-full animate-spin" />
                        </div>
                        <div>
                            <h3 className="text-xl font-black uppercase italic tracking-tighter text-slate-800 mb-1">Finding GPS...</h3>
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 animate-pulse">Connecting...</p>
                        </div>
                    </div>
                )}

                <div className="absolute top-10 right-10 flex flex-col gap-4 z-[1000]">
                    <button 
                        onClick={() => {
                            if ("geolocation" in navigator) {
                                navigator.geolocation.getCurrentPosition((pos) => {
                                    setLocation([pos.coords.latitude, pos.coords.longitude]);
                                    showToast('SIGNAL CALIBRATED: GPS LOCK ACTIVE', 'success');
                                });
                            }
                        }} 
                        className="w-16 h-16 bg-white rounded-3xl flex items-center justify-center shadow-2xl border border-slate-100 text-violet-600 active:scale-95 transition-all hover:bg-violet-50"
                    >
                        <Navigation size={28} />
                    </button>
                    <button 
                        onClick={() => setLocation([CAMPUS_CENTER.lat, CAMPUS_CENTER.lng])} 
                        className="w-16 h-16 bg-white rounded-3xl flex items-center justify-center shadow-2xl border border-slate-100 text-slate-400 active:scale-95 transition-all hover:bg-slate-50"
                    >
                        <MapPin size={28} />
                    </button>
                </div>
            </div>

            <AnimatePresence>
                {isChatOpen && (
                    <div className="fixed inset-0 z-[5500]">
                         <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsChatOpen(false)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" />
                         <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 25, stiffness: 200 }} className="absolute top-0 right-0 bottom-0 w-full lg:w-[480px] bg-white flex flex-col shadow-2xl">
                            <header className="p-8 border-b border-slate-100 flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                     <div className="w-12 h-12 bg-violet-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-violet-500/20"><MessageSquare size={20} /></div>
                                     <div>
                                        <h3 className="text-xl font-black uppercase italic tracking-tighter text-slate-900">Patient Chat</h3>
                                        <p className="text-[10px] font-bold text-violet-600 uppercase tracking-widest mt-1 italic">Private & Secure</p>
                                     </div>
                                </div>
                                <button onClick={() => setIsChatOpen(false)} className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 active:scale-95 transition-all"><X size={20} /></button>
                            </header>
                            <div className="flex-1 overflow-y-auto p-8 flex flex-col gap-4 no-scrollbar bg-slate-50/50">
                                {messages.map((m, i) => (
                                    <div key={i} className={`flex ${m.sender === 'staff' ? 'justify-end' : 'justify-start'}`}>
                                        <div className={`max-w-[85%] p-5 rounded-[2rem] text-sm font-bold leading-relaxed shadow-sm ${m.sender === 'staff' ? 'bg-violet-600 text-white rounded-tr-none' : 'bg-white text-slate-800 rounded-tl-none border border-slate-100'}`}>
                                            {m.message}
                                        </div>
                                    </div>
                                ))}
                                <div ref={chatEndRef} />
                            </div>
                            <div className="px-8 py-3 flex gap-2 overflow-x-auto no-scrollbar border-t border-slate-100 bg-white">
                                {["On my way", "Arriving in 2 mins", "Please share details"].map((qr, idx) => (
                                    <button key={idx} onClick={() => {
                                        const msgData = { visitId: visitRequest.id, message: qr, sender: 'staff', timestamp: new Date() };
                                        setMessages(prev => [...prev, msgData]);
                                        socket.emit('send_consult_message', msgData);
                                    }} className="whitespace-nowrap px-5 py-2.5 bg-slate-50 border border-slate-100 rounded-full text-[10px] font-black text-slate-500 hover:bg-violet-50 hover:text-violet-600 hover:border-violet-200 transition-all uppercase tracking-widest">{qr}</button>
                                ))}
                            </div>
                            <form onSubmit={handleSendMessage} className="p-8 bg-white flex items-center gap-4 border-t border-slate-100">
                                <input value={newMessage} onChange={e => setNewMessage(e.target.value)} className="flex-1 bg-slate-50 border border-slate-200 p-5 rounded-[1.5rem] outline-none focus:border-violet-500 font-bold text-sm transition-all" placeholder="Type a message..." />
                                <button type="submit" className="w-16 h-16 bg-violet-600 text-white rounded-2xl flex items-center justify-center shadow-xl shadow-violet-500/20 active:scale-90 transition-all"><Send size={24} /></button>
                            </form>
                         </motion.div>
                    </div>
                )}
            </AnimatePresence>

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
