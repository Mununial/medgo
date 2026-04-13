import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { socket } from '../socket';
import RideMap from '../components/RideMap'; 
import { 
    MapPin, Navigation, Stethoscope, ClipboardCheck, Phone, MessageSquare, Menu, Activity, 
    LogOut, CheckCircle2, Star, Sparkles, Calendar, X, Send, AlertTriangle, 
    User as UserIcon, IndianRupee, Mic, Headset, AlertCircle, Zap,
    ChevronUp, Clock, RotateCcw, Search, ShieldCheck, Map as MapIcon,
    FileText, Video, Pill, FlaskConical, Thermometer, Plus, BriefcaseMedical,
    ArrowRight, ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import AOS from 'aos';
import 'aos/dist/aos.css';
import { KIIT_LOCATIONS, CAMPUS_CENTER } from '../data/kiitData'; 
import { useAuth } from '../context/AuthContext';
import ServiceDetails from '../components/ServiceDetails';
import { useGeolocation } from '../hooks/useGeolocation';
import { API_BASE_URL } from '../config';


function MenuLink({ icon, label, onClick }: any) {
    return (
        <button onClick={onClick} className="w-full flex items-center gap-4 p-4 hover:bg-slate-50 rounded-2xl transition-all group">
            <div className="text-slate-400 group-hover:text-violet-600 transition-colors">{icon}</div>
            <span className="text-[11px] font-black uppercase tracking-widest text-slate-600 group-hover:text-slate-900">{label}</span>
        </button>
    );
}

export default function UserDashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { location: userLiveLocation } = useGeolocation();
    const [status, setStatus] = useState<'idle' | 'searching' | 'accepted' | 'en_route' | 'ongoing' | 'completed' | 'cancelled' | 'arrived'>('idle');
    const [pickup, setPickup] = useState(KIIT_LOCATIONS[0].id);
    const [drop, setDrop] = useState(KIIT_LOCATIONS[1].id);
    const [staff, setStaff] = useState<any>(null);
    const [history, setHistory] = useState<any[]>([]);
    
    // UI States
    const [sheetState, setSheetState] = useState<'collapsed' | 'mid' | 'full'>('mid');
    const [view, setView] = useState<'main' | 'history' | 'assistant' | 'emergency' | 'support'>('main');
    const [grievanceText, setGrievanceText] = useState('');
    const [isSubmittingGrievance, setIsSubmittingGrievance] = useState(false);
    const [serviceType, setServiceType] = useState<'doctor' | 'nurse' | 'lab' | 'emergency'>('doctor');
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [visitId, setVisitId] = useState<string | null>(null);
    const [otp, setOtp] = useState<string>('');
    const [distance, setDistance] = useState<string>('0.0');
    const [fee, setFee] = useState<number>(0);
    const [duration, setDuration] = useState<string>('0');
    const [currentRoute, setCurrentRoute] = useState<[number, number][] | undefined>(undefined);
    const [staffDistance, setStaffDistance] = useState<string>('0.0');
    const [bookingStep, setBookingStep] = useState<'selection' | 'details'>('selection');
    const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
    
    const [isInputFocused, setIsInputFocused] = useState(false);
    const [searchInput, setSearchInput] = useState('');
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [smartPlan, setSmartPlan] = useState<any>({ title: '', suggestion: '', time: '' });
    const [visitType, setVisitType] = useState<string>('Home Visit');


    // Chat
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [messages, setMessages] = useState<any[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [showSOS, setShowSOS] = useState(false);
    const [isSOSLoading, setIsSOSLoading] = useState(false);
    const [toast, setToast] = useState<{message: string, type: 'success' | 'error' | 'info'} | null>(null);
    const [rating, setRating] = useState(0);
    const [notifications, setNotifications] = useState<any[]>([]);
    const [userSubscription, setUserSubscription] = useState<any>(null);

    // AI Health Check State
    const [symptoms, setSymptoms] = useState('');
    const [aiDiagnosis, setAiDiagnosis] = useState<any>(null);

    const addToHistory = (entry: any) => {
        const updatedHistory = [entry, ...history];
        setHistory(updatedHistory);
        localStorage.setItem('med_history', JSON.stringify(updatedHistory));
    };

    const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    };

    const chatEndRef = useRef<HTMLDivElement>(null);
    const dragControls = useDragControls();

    useEffect(() => {
        AOS.init({ duration: 800, once: true });
    }, []);

    useEffect(() => {
        const type = searchParams.get('type');
        if (type && ['doctor', 'nurse', 'lab', 'emergency'].includes(type)) {
            setServiceType(type as any);
            setBookingStep('details');
            setSheetState('full');
            
            // Set base fee
            const fees = { doctor: 500, nurse: 300, lab: 450, emergency: 1000 };
            setFee(fees[type as keyof typeof fees]);
        }
    }, [searchParams]);

    useEffect(() => {
        const savedVisit = localStorage.getItem('active_visit');
        if (savedVisit) {
            try {
                const parsed = JSON.parse(savedVisit);
                setStatus(parsed.status); setPickup(parsed.pickup); setDrop(parsed.drop);
                setVisitId(parsed.id); if (parsed.staff) setStaff(parsed.staff);
                if (parsed.otp) setOtp(parsed.otp); if (parsed.fee) setFee(parsed.fee);
                if (parsed.serviceType) setServiceType(parsed.serviceType);
                if (parsed.status !== 'idle') {
                    setSheetState('mid');
                    socket.emit('join_booking', { bookingId: parsed.id });
                }
            } catch(e) {}
        }
    }, []);

    useEffect(() => {
        if (status === 'idle' || status === 'completed' || status === 'cancelled') {
            localStorage.removeItem('active_visit');
        } else {
            localStorage.setItem('active_visit', JSON.stringify({ status, pickup, drop, id: visitId, staff, otp, fee, serviceType }));
        }
    }, [status, pickup, drop, visitId, staff, otp, fee, serviceType]);

    useEffect(() => {
        const saved = localStorage.getItem('med_history');
        if (saved) setHistory(JSON.parse(saved));
        
        // Fetch extended history from backend
        if (user?.uid) {
            fetch(`${API_BASE_URL}/api/history/${user.uid}`)
                .then(res => res.json())
                .then(data => {
                    const local = JSON.parse(localStorage.getItem('med_history') || '[]');
                    const combined = [...data, ...local];
                    // Remove duplicates by ID
                    const unique = combined.filter((v, i, a) => a.findIndex(t => (t.id === v.id)) === i);
                    setHistory(unique);
                })
                .catch(() => {});
                
            fetch(`${API_BASE_URL}/api/notifications/${user.uid}`)
                .then(res => res.json())
                .then(data => setNotifications(data))
                .catch(() => {});
        }

        setSmartPlan({ title: 'Weekly Checkup Recommended', suggestion: 'Based on your history, a General Physician visit is advised.', time: 'Next Available: Today 5:00 PM' });
    }, [user?.uid]);

    useEffect(() => {
        if (user?.subscription) {
            setUserSubscription(user.subscription);
        } else if (user?.uid) {
            // Check if it's one of our seeded users
            if (user.uid.startsWith('USER-')) {
                const plan = user.uid === 'USER-001' ? 'Premium' : (user.uid === 'USER-002' ? 'Standard' : 'Basic');
                setUserSubscription({ plan, expiry: '2026-12-31', status: 'active' });
            }
        }
    }, [user]);

    const runAIHealthCheck = () => {
        const query = symptoms.toLowerCase();
        let diagnosis = {
            result: "Unknown symptoms. Please consult a professional.",
            type: "General Advice",
            action: "Book Doctor",
            severity: "info"
        };

        if (query.includes('fever') && query.includes('cough')) {
            diagnosis = { result: "Potential Viral Infection detected.", type: "AI Warning", action: "Book Doctor", severity: "warning" };
        } else if (query.includes('headache')) {
            diagnosis = { result: "Likely Mild Stress or Dehydration.", type: "AI Suggestion", action: "Book Nurse", severity: "info" };
        } else if (query.includes('chest pain')) {
            diagnosis = { result: "CRITICAL: Emergency warning detected.", type: "SOS ALERT", action: "TRIGGER SOS", severity: "emergency" };
        }

        setAiDiagnosis(diagnosis);
    };

    const fetchRoute = async (start: [number, number], end: [number, number]) => {
        if (!start || !end) return;
        try {
            const response = await fetch(`https://router.project-osrm.org/route/v1/driving/${start[1]},${start[0]};${end[1]},${end[0]}?overview=full&geometries=geojson`);
            const data = await response.json();
            if (data.routes && data.routes[0]) {
                const points = data.routes[0].geometry.coordinates.map((coord: any) => [coord[1], coord[0]]) as [number, number][];
                setCurrentRoute(points);
                setDistance((data.routes[0].distance / 1000).toFixed(1));
                setDuration(Math.round(data.routes[0].duration / 60).toString());
                const baseFee = serviceType === 'doctor' ? 500 : (serviceType === 'nurse' ? 300 : 450);
                setFee(Math.round(baseFee + (data.routes[0].distance / 1000) * 20));
            }
        } catch (error) { console.error('Route Plan Error:', error); }
    };

    const handleSearch = async (query: string) => {
        setSearchInput(query);
        if (query.length < 3) { setSearchResults([]); return; }
        try {
            const resp = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query + ' Bhubaneswar')}&addressdetails=1&limit=5`);
            const data = await resp.json();
            setSearchResults(data);
        } catch (e) { console.error("Search Error:", e); }
    };

    const handleCurrentLocation = () => {
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(async (pos) => {
                const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
                setUserLocation(coords); setPickup('CURRENT_LOCATION');
                showToast('DETECTING ADDRESS...', 'info');
                try {
                    const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords[0]}&lon=${coords[1]}`);
                    const data = await resp.json();
                    setSearchInput(data.display_name);
                } catch (e) { setSearchInput("My Current Location"); }
            });
        }
    };

    const selectLocation = (item: any) => {
        const coords: [number, number] = [parseFloat(item.lat), parseFloat(item.lon)];
        setUserLocation(coords); setPickup(item.display_name); setSearchResults([]);
        setSearchInput(item.display_name); setIsInputFocused(false);
    };

    useEffect(() => {
        const isOnline = visitType === 'Online Video' || visitType === 'Audio/Chat';
        if ((status === 'accepted' || status === 'en_route' || status === 'ongoing' || status === 'arrived') && staff?.location && userLocation && !isOnline) {
            if (!currentRoute) {
                fetchRoute(staff.location as [number, number], userLocation);
            }
        } else if (status === 'completed' || status === 'idle' || status === 'cancelled') {
            setCurrentRoute(undefined);
        }
    }, [status, staff?.location, userLocation]);

    useEffect(() => {
        socket.on('provider_assigned', (data) => {
            console.log('Provider Assigned:', data);
            setStaff(data.provider);
            setVisitId(data.bookingId || data.id);
            setOtp(data.otp);
            setStatus('accepted');
            setSheetState('mid');
            showToast('MEDICAL SPECIALIST ASSIGNED', 'success');
        });

        socket.on('assignment_accepted', (data) => {
            setStaff(data.profile); if (data.visitId) setVisitId(data.visitId);
            setStatus('accepted'); setCurrentRoute(undefined); setMessages([]);
            setSheetState('mid'); showToast('MEDICAL STAFF ASSIGNED', 'success');
        });

        socket.on('staff_realtime_location', (data) => {
            console.log('Location Update:', data);
            const newLoc = data?.location || data;
            if (!newLoc) return;

            const locArray: [number, number] = Array.isArray(newLoc) ? newLoc : [newLoc.lat, newLoc.lng];
            
            setStaff(prev => prev ? { ...prev, location: locArray } : { id: 'staff', location: locArray });
            
            // Sync status if moving
            if (status === 'accepted') setStatus('en_route');

            // Handle progress/distance from structured update
            if (data.distance) setStaffDistance(String(data.distance));
            if (data.eta) setDuration(String(data.eta));

            // Use userLocation directly for distance if specific structured data is missing
            if (userLocation && locArray[0] && !data.distance) {
                const rad = (x: number) => x * Math.PI / 180;
                const R = 6371;
                const dLat = rad(userLocation[0] - locArray[0]);
                const dLong = rad(userLocation[1] - locArray[1]);
                const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(rad(locArray[0])) * Math.cos(rad(userLocation[0])) * Math.sin(dLong/2) * Math.sin(dLong/2);
                const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
                setStaffDistance((R * c).toFixed(2));
                setDuration(Math.max(1, Math.ceil(R * c * 2)).toString());
            }
        });

        socket.on('route_update', (data) => {
             if (data.route) setCurrentRoute(data.route);
        });

        socket.on('visit_status_change', (data) => {
            setStatus(data.status);
            if (data.status === 'completed') {
                showToast('CLINICAL MISSION ACCOMPLISHED', 'success');
                setSheetState('full'); // Open full to show feedback
                setCurrentRoute(undefined);
            }
            if (data.status === 'ongoing') {
                showToast('CLINICAL SESSION STARTED', 'info');
                setSheetState('mid');
            }
        });

        socket.on('receive_consult_message', (data) => setMessages(prev => [...prev, data]));

        return () => {
            socket.off('provider_assigned');
            socket.off('assignment_accepted');
            socket.off('staff_realtime_location');
            socket.off('visit_status_change');
            socket.off('receive_consult_message');
            socket.off('route_update');
        };
    }, [pickup, userLocation, status]);

    const handleBooking = (detailsFile?: any) => {
        if (!pickup && !userLiveLocation) return;
        const newOtp = Math.floor(1000 + Math.random() * 9000).toString();
        setOtp(newOtp);
        
        let finalLocation = KIIT_LOCATIONS.find(l => l.id === pickup || l.name === pickup);
        if (!finalLocation && userLocation) {
            finalLocation = { id: 'CUSTOM', name: pickup, lat: userLocation[0], lng: userLocation[1] };
        }
        if (pickup === 'CURRENT_LOCATION' && userLiveLocation) {
            finalLocation = { id: 'GPS', name: 'PATIENT REAL-TIME LOCATION', lat: userLiveLocation[0], lng: userLiveLocation[1] };
        }

        if (detailsFile?.visitType) setVisitType(detailsFile.visitType);
        const serviceData = { 
            id: `MED-${Date.now()}`, 
            userId: user.uid, 
            userName: user.displayName || user.name, 
            pickup: finalLocation, 
            serviceType, 
            fee, 
            otp: newOtp, 
            realLocation: userLiveLocation, 
            clinicalDetails: detailsFile,
            userLocation: finalLocation // Sync field name with provider
        };
        setVisitId(serviceData.id);

        socket.emit('request_service', serviceData);
        socket.emit('join_booking', { bookingId: serviceData.id });
        setStatus('searching'); setSheetState('mid'); setBookingStep('selection');
    };

    const submitGrievance = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!grievanceText.trim()) return;
        setIsSubmittingGrievance(true);
        try {
            const resp = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/complaints`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: user?.uid,
                    userName: user?.name,
                    phone: user?.phone || '9999999999',
                    category: 'GENERAL_SUPPORT',
                    message: grievanceText,
                    status: 'PENDING'
                })
            });
            const data = await resp.json();
            if (data.success) {
                showToast('GRIEVANCE LOGGED - ADMIN NOTIFIED', 'success');
                setGrievanceText('');
                setView('main');
            }
        } catch (e) {
            console.error(e);
            showToast('NETWORK ERROR', 'error');
        } finally {
            setIsSubmittingGrievance(false);
        }
    };

    const handleSendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !visitId) return;
        const msgData = { visitId, message: newMessage, sender: 'patient', timestamp: new Date() };
        setMessages(prev => [...prev, msgData]);
        socket.emit('send_consult_message', msgData);
        setNewMessage('');
    };

    const triggerSOS = async () => {
        setIsSOSLoading(true);
        try {
            const resp = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/sos`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: user?.uid,
                    userName: user?.name,
                    phone: user?.phone || '9999999999',
                    location: userLiveLocation || [20.35, 85.82],
                    status: 'CRITICAL',
                    type: 'USER_SOS_TRIGGERED'
                })
            });
            const data = await resp.json();
            if (data.success) {
                showToast('EMERGENCY DISPATCHED', 'success');
            }
        } catch (e) {
            console.error('SOS Failure:', e);
            showToast('SOS FAILED. CALLING HUB...', 'error');
        } finally {
            setIsSOSLoading(false);
            setShowSOS(false);
        }
    };

    const markers: any[] = [];
    if (userLiveLocation) markers.push({ id: 'patient', type: 'user', position: userLiveLocation, label: 'YOU' });
    
    // Add destination marker if different from live location or if on visit
    if (userLocation || pickup !== 'CURRENT_LOCATION') {
        const destPos = userLocation || (userLiveLocation as [number, number]);
        if (destPos) markers.push({ id: 'destination', type: 'target', position: destPos, label: 'MEETING POINT' });
    }

    if (staff?.location && status !== 'idle' && status !== 'searching') {
        const isEmergency = serviceType === 'emergency';
        markers.push({ 
            id: 'staff', 
            type: isEmergency ? 'bike' : 'car', 
            position: staff.location, 
            label: staff.name 
        });
    }


    return (
        <div className="h-[100dvh] w-full bg-[#f8fafc] overflow-hidden font-sans relative">
            <div className="absolute inset-0 z-0">
                <RideMap center={userLiveLocation || [CAMPUS_CENTER.lat, CAMPUS_CENTER.lng]} zoom={15} markers={markers} route={currentRoute} />
            </div>

            <nav className="absolute top-0 left-0 right-0 p-4 pt-8 lg:p-10 z-[100] flex justify-between items-center pointer-events-none">
                <button 
                    onClick={() => setIsMenuOpen(true)} 
                    className="p-4 bg-white/90 backdrop-blur-md rounded-[20px] shadow-2xl pointer-events-auto active:scale-90 border border-slate-200/50 flex items-center justify-center"
                >
                    <Menu className="w-6 h-6 text-violet-600" />
                </button>
                <div className="flex gap-3 pointer-events-auto">
                    {userSubscription && (
                        <div className="bg-white/90 backdrop-blur-md px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 border border-violet-100">
                            <Zap size={10} className="text-violet-600 fill-violet-600" />
                            <span className="text-[9px] font-black uppercase tracking-widest text-violet-600">{userSubscription.plan} MEMBER</span>
                        </div>
                    )}
                    <button 
                        onClick={() => setShowSOS(true)} 
                        className="bg-red-600 text-white px-6 py-4 rounded-[20px] shadow-2xl flex items-center gap-3 font-black text-[10px] uppercase tracking-widest active:scale-95 border border-red-500 shadow-red-600/20"
                    >
                        <AlertCircle size={14} /> SOS
                    </button>
                </div>
            </nav>

            <AnimatePresence>
                {isMenuOpen && (
                    <motion.div initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} className="fixed inset-y-0 left-0 w-80 bg-white z-[200] shadow-3xl p-8 flex flex-col">
                        <header className="flex justify-between items-center mb-10">
                            <button onClick={() => navigate('/dashboard')}><h2 className="text-2xl font-black italic tracking-tighter hover:text-violet-600 transition-colors">MEDIGO</h2></button>
                            <button onClick={() => setIsMenuOpen(false)} className="p-2 bg-slate-50 rounded-full"><Plus className="rotate-45" /></button>
                        </header>
                        <div className="flex-1 space-y-2">
                             <MenuLink icon={<UserIcon size={18}/>} label="Profile" onClick={() => navigate('/terminal')} />
                             <MenuLink icon={<BriefcaseMedical size={18}/>} label="Services" onClick={() => navigate('/services')} />
                             <MenuLink icon={<Clock size={18}/>} label="History" onClick={() => { setView('history'); setIsMenuOpen(false); }} />
                              <MenuLink icon={<AlertCircle size={18}/>} label="Help" onClick={() => { setView('support'); setIsMenuOpen(false); }} />

                        </div>
                        <button onClick={logout} className="mt-auto py-5 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest">Log out</button>
                    </motion.div>
                )}
            </AnimatePresence>

            <motion.div 
                className="fixed bottom-0 left-0 w-full bg-white shadow-2xl z-[1000] rounded-t-[40px] h-[90vh] flex flex-col"
                animate={sheetState}
                variants={{ collapsed: { y: '80%' }, mid: { y: '35%' }, full: { y: '0%' } }}
                transition={{ type: 'spring', damping: 25 }}
                drag="y"
                dragConstraints={{ top: 0, bottom: 0 }}
                onDragEnd={(e, info) => { if (info.offset.y < -50) setSheetState('full'); else if (info.offset.y > 50) setSheetState('collapsed'); }}
            >
                <div className="w-full flex justify-center py-4 cursor-grab"><div className="w-12 h-1.5 bg-slate-200 rounded-full" /></div>
                <div className="flex-1 overflow-y-auto px-6 pb-24 no-scrollbar">
                    <AnimatePresence mode="wait">
                        {status === 'idle' && view === 'main' && (
                            <motion.div key="booking" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                                <div className="flex flex-col">
                                    <p className="text-slate-900 font-black text-xl tracking-tighter uppercase italic">{user?.name || user?.displayName}</p>
                                    {user?.uid?.startsWith('DEMO') && <p className="text-[7px] font-black bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full uppercase tracking-widest inline-block w-fit mt-1">Demo Mode Active</p>}
                                </div>
                                <div className="space-y-3">
                                    <h3 className="text-xl font-black tracking-tight text-slate-900 px-1">Book New Service</h3>
                                    <LocationInput 
                                        label="Visit Location" 
                                        value={pickup} 
                                        searchInput={searchInput}
                                        setSearchInput={handleSearch}
                                        searchResults={searchResults}
                                        onSelect={selectLocation}
                                        onCurrentLocation={handleCurrentLocation}
                                        icon={<MapPin className={pickup === 'CURRENT_LOCATION' ? 'text-cyan-500 animate-pulse' : 'text-violet-600'} size={18}/>} 
                                        placeholder="Search your doorstep address..."
                                        onFocus={() => setSheetState('full')}
                                    />
                                </div>

                                {/* AI Health Check Tool */}
                                <div className="p-6 bg-slate-900 rounded-[2rem] text-white space-y-4">
                                    <div className="flex items-center gap-3">
                                        <Sparkles className="text-violet-400" size={18} />
                                        <h4 className="text-[10px] font-black uppercase tracking-widest">AI Health Insight</h4>
                                    </div>
                                    <div className="relative">
                                        <input 
                                            value={symptoms}
                                            onChange={(e) => setSymptoms(e.target.value)}
                                            placeholder="Describe how you feel (e.g. Fever + cough)"
                                            className="w-full bg-white/10 border border-white/20 rounded-xl p-4 text-xs font-bold outline-none focus:border-violet-500 transition-all pr-12"
                                        />
                                        <button onClick={runAIHealthCheck} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-violet-600 rounded-lg hover:scale-110 transition-all"><ArrowRight size={14}/></button>
                                    </div>
                                    {aiDiagnosis && (
                                        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className={`p-4 rounded-xl border ${aiDiagnosis.severity === 'emergency' ? 'bg-rose-500/20 border-rose-500' : 'bg-violet-500/20 border-violet-500'}`}>
                                            <p className="text-[8px] font-black uppercase tracking-widest opacity-60 mb-1">{aiDiagnosis.type}</p>
                                            <p className="text-xs font-bold">{aiDiagnosis.result}</p>
                                            <button 
                                                onClick={() => {
                                                    if (aiDiagnosis.severity === 'emergency') setShowSOS(true);
                                                    else if (aiDiagnosis.action === 'Book Doctor') setServiceType('doctor');
                                                    else setServiceType('nurse');
                                                    setSheetState('full');
                                                }}
                                                className="mt-3 text-[9px] font-black uppercase tracking-widest bg-white text-slate-900 px-3 py-1.5 rounded-lg flex items-center gap-2"
                                            >
                                                {aiDiagnosis.action} <ChevronRight size={10} />
                                            </button>
                                        </motion.div>
                                    )}
                                </div>

                                {/* Recent Notifications */}
                                {notifications.length > 0 && (
                                    <div className="space-y-3">
                                        <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">Critical Alerts</h4>
                                        <div className="space-y-2">
                                            {notifications.map((n, i) => (
                                                <div 
                                                    key={n.id} 
                                                    data-aos="fade-left"
                                                    data-aos-delay={i * 100}
                                                    className="p-4 bg-white border border-slate-100 rounded-2xl flex justify-between items-center group hover:border-violet-200 transition-all">
                                                    <div className="flex items-center gap-3">
                                                        <div className={`w-2 h-2 rounded-full ${n.type === 'success' ? 'bg-cyan-500' : 'bg-violet-500'}`} />
                                                        <span className="text-[11px] font-bold text-slate-700">{n.text}</span>
                                                    </div>
                                                    <span className="text-[8px] font-black text-slate-300 uppercase">{n.time}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {bookingStep === 'selection' ? (
                                    <div className="space-y-6">
                                        <div className="flex overflow-x-auto gap-4 pb-2 no-scrollbar snap-x">
                                            <ServiceCard type="Doctor 👨‍⚕️" selected={serviceType === 'doctor'} onClick={() => { setServiceType('doctor'); setFee(500); }} icon={<Stethoscope />} />
                                            <ServiceCard type="Nurse 👩‍⚕️" selected={serviceType === 'nurse'} onClick={() => { setServiceType('nurse'); setFee(300); }} icon={<Activity />} />
                                            <ServiceCard type="Lab 🧪" selected={serviceType === 'lab'} onClick={() => { setServiceType('lab'); setFee(450); }} icon={<FlaskConical />} />
                                            <ServiceCard type="Emergency 🚨" selected={serviceType === 'emergency'} onClick={() => { setServiceType('emergency'); setFee(1000); }} icon={<AlertCircle className="text-rose-500" />} />
                                        </div>

                                        <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200 flex justify-between items-center group hover:border-violet-300 transition-all">
                                            <div>
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Estimated Fee</p>
                                                <p className="text-3xl font-black text-slate-900">₹{fee}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-[10px] font-black text-violet-600 uppercase tracking-widest mb-1">Verified Portal</p>
                                                <div className="flex gap-1 justify-end"><ShieldCheck size={16} className="text-violet-500"/></div>
                                            </div>
                                        </div>                                         
                                        <button 
                                            onClick={() => setBookingStep('details')}
                                            disabled={!pickup}
                                            className="w-full py-6 bg-violet-600 text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-violet-500/20 active:scale-95 transition-all outline-none"
                                        >
                                            Book Now
                                        </button>
                                    </div>
                                ) : (
                                    <ServiceDetails 
                                        type={serviceType} 
                                        onConfirm={handleBooking}
                                        onCancel={() => setBookingStep('selection')}
                                    />
                                )}
                            </motion.div>
                        )}

                        {status === 'idle' && view === 'history' && (
                            <motion.div key="history" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                                <div className="flex items-center justify-between px-1">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-violet-600 text-white rounded-xl flex items-center justify-center shadow-lg"><Clock size={20} /></div>
                                        <h3 className="text-xl font-black tracking-tight text-slate-900 font-sans uppercase italic">History</h3>
                                    </div>
                                    <button onClick={() => setView('main')} className="p-3 bg-violet-50 text-violet-600 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-violet-600 hover:text-white transition-all">New Booking</button>
                                </div>
                                <div className="space-y-4">
                                    {history.length === 0 ? (
                                        <div className="py-20 text-center opacity-20">
                                            <Activity size={64} className="mx-auto mb-4" />
                                            <p className="text-[10px] font-black uppercase tracking-widest">No history found</p>
                                        </div>
                                    ) : (
                                        history.map((h, i) => (
                                            <div 
                                                key={i} 
                                                data-aos="fade-up"
                                                data-aos-delay={i * 100}
                                                className="medical-card p-6 border border-slate-100 flex flex-col gap-4 group hover:border-violet-200 transition-all"
                                            >
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <span className="px-2 py-0.5 bg-violet-50 text-violet-600 rounded text-[7px] font-black uppercase tracking-widest">{h.type}</span>
                                                            <span className="text-[10px] font-bold text-slate-300">#{h.id?.slice(-6)}</span>
                                                        </div>
                                                        <p className="text-lg font-black text-slate-900 uppercase tracking-tighter italic leading-none">{h.staff || 'Assigned Medic'}</p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="text-xl font-black text-violet-600 italic leading-none">₹{h.fee}</p>
                                                        <p className="text-[8px] font-bold text-slate-400 mt-1 uppercase">{h.date}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                                                    <MapPin size={12} className="text-slate-300" /> {h.location}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </motion.div>
                        )}

                        {status === 'searching' && (
                            <motion.div key="searching" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center py-20 text-center">
                                <div className="relative">
                                    <div className="w-24 h-24 bg-violet-500/10 rounded-full flex items-center justify-center animate-pulse">
                                        <Search size={40} className="text-violet-600" />
                                    </div>
                                    <div className="absolute inset-0 border-4 border-violet-600 border-t-transparent rounded-full animate-spin" />
                                </div>
                                <h2 className="mt-8 text-2xl font-black uppercase tracking-tighter text-slate-900 italic">Searching...</h2>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">Looking for a nearby doctor or nurse...</p>
                                
                                <button 
                                    onClick={() => {
                                        socket.emit('cancel_request', { visitId });
                                        setStatus('idle');
                                        setVisitId(null);
                                        showToast('REQUEST DISCARDED', 'info');
                                    }}
                                    className="mt-12 px-10 py-4 bg-rose-50 text-rose-600 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] border border-rose-100 hover:bg-rose-100 transition-all active:scale-95"
                                >
                                    Cancel
                                </button>
                            </motion.div>
                        )}
                        {(status === 'accepted' || status === 'en_route' || status === 'arrived') && (
                            <motion.div key="tracking" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                                <div className="bg-white border-2 border-violet-600 p-8 rounded-[2.5rem] shadow-2xl relative overflow-hidden">
                                     <div className="absolute top-0 right-0 p-4">
                                          <div className="bg-violet-600 text-white px-4 py-2 rounded-full font-black text-[10px] uppercase tracking-widest shadow-lg animate-pulse">
                                              OTP: {otp}
                                          </div>
                                     </div>
                                     <div className="flex items-center gap-6">
                                          <div className="w-20 h-20 bg-violet-50 text-violet-600 rounded-3xl flex items-center justify-center shadow-inner"><UserIcon size={32}/></div>
                                          <div>
                                              <p className="text-[10px] font-black text-violet-500 uppercase tracking-widest mb-1">
                                                {status === 'arrived' ? '📍 Arrived' : '✅ On the way'}
                                              </p>
                                              <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">{staff?.name || 'Doctor / Nurse'}</h2>
                                              <div className="flex items-center gap-2 mt-2">
                                                   <div className="flex gap-0.5 text-amber-400"><Star size={12} fill="currentColor"/><Star size={12} fill="currentColor"/><Star size={12} fill="currentColor"/><Star size={12} fill="currentColor"/><Star size={12} fill="currentColor"/></div>
                                                   <span className="text-[10px] font-bold text-slate-400">4.9 RATING</span>
                                              </div>
                                          </div>
                                     </div>

                                     {/* Center prominent OTP for user */}
                                     {status === 'arrived' && (
                                         <div className="mt-6 p-4 bg-amber-50 border-2 border-amber-300 rounded-2xl text-center">
                                             <p className="text-[9px] font-black text-amber-600 uppercase mb-2">Share this Identity Code with Medic</p>
                                             <div className="text-4xl font-black tracking-[0.5em] text-amber-700 font-mono pl-4">
                                                 {otp}
                                             </div>
                                         </div>
                                     )}

                                     <div className="mt-8 p-5 bg-slate-50 rounded-2xl flex justify-between items-center">
                                          <div>
                                               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Est. ETA</p>
                                               <p className="text-lg font-black text-slate-900 italic">{duration} MIN</p>
                                          </div>
                                          <div className="w-1.5 h-10 bg-slate-200 rounded-full mx-4" />
                                          <div className="text-right">
                                               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Live Status</p>
                                               <p className={`text-lg font-black uppercase ${status === 'arrived' ? 'text-green-600' : 'text-violet-600 animate-pulse'}`}>
                                                 {status === 'arrived' ? 'At Doorstep' : 'Navigating'}
                                               </p>
                                          </div>
                                     </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <a href={`tel:${staff?.phone || '102'}`} className="flex py-5 bg-white border border-slate-200 rounded-3xl items-center justify-center gap-3 text-[11px] font-black uppercase text-slate-800 shadow-sm active:scale-95 transition-all hover:bg-cyan-50">
                                        <Phone size={18} className="text-cyan-500" /> Call
                                    </a>
                                    <button onClick={() => setIsChatOpen(true)} className="flex py-5 bg-white border border-slate-200 rounded-3xl items-center justify-center gap-3 text-[11px] font-black uppercase text-slate-800 shadow-sm active:scale-95 transition-all relative hover:bg-violet-50">
                                        <MessageSquare size={18} className="text-violet-500" /> Chat
                                        {messages.length > 0 && <span className="absolute top-4 right-[25%] w-2 h-2 bg-rose-500 rounded-full animate-ping" />}
                                    </button>
                                </div>

                                <button 
                                    onClick={() => {
                                        socket.emit('cancel_request', { visitId });
                                        setStatus('idle');
                                        setVisitId(null);
                                        showToast('SERVICE CANCELLED BY USER', 'error');
                                    }}
                                    className="w-full py-4 text-rose-500 font-black text-[10px] uppercase tracking-[0.2em] hover:bg-rose-50 rounded-2xl transition-all"
                                >
                                    ✕ Cancel
                                </button>
                            </motion.div>
                        )}


                        {status === 'ongoing' && (
                            <motion.div key="ongoing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                                <div className="bg-slate-900 p-8 rounded-[2.5rem] text-white shadow-2xl relative overflow-hidden">
                                    <div className="absolute top-0 right-0 p-6 flex items-center gap-2">
                                        <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                                        <span className="text-[10px] font-black uppercase tracking-widest text-green-500">Live Session</span>
                                    </div>
                                    <h3 className="text-[10px] font-black uppercase tracking-widest opacity-60 mb-2">Ongoing Clinical Care</h3>
                                    <h2 className="text-3xl font-black italic tracking-tighter uppercase mb-6">Service in Progress</h2>
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center"><Activity className="text-blue-400" /></div>
                                        <div>
                                            <p className="text-[10px] font-black opacity-50 uppercase tracking-widest">Medical Professional</p>
                                            <p className="text-base font-bold uppercase">{staff?.name}</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 gap-4">
                                    <div className="bg-violet-50 p-6 rounded-3xl border border-violet-100 flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <Clock className="text-violet-600" size={20} />
                                            <div>
                                                <p className="text-[10px] font-black text-violet-400 uppercase tracking-widest">Time Elapsed</p>
                                                <p className="text-lg font-black text-slate-900">12:05 MIN</p>
                                            </div>
                                        </div>
                                        <div className="p-3 bg-white rounded-2xl text-violet-600 shadow-sm"><RotateCcw size={20} /></div>
                                    </div>
                                    <div className="flex gap-4">
                                        <button onClick={() => setIsChatOpen(true)} className="flex-1 py-5 bg-white border border-slate-200 rounded-3xl flex items-center justify-center gap-3 text-[11px] font-black uppercase text-slate-800 shadow-sm active:scale-95 transition-all">
                                            <MessageSquare size={18} className="text-violet-500" /> Consult
                                        </button>
                                        <button className="flex-1 py-5 bg-white border border-slate-200 rounded-3xl flex items-center justify-center gap-3 text-[11px] font-black uppercase text-slate-800 shadow-sm active:scale-95 transition-all">
                                            <Video size={18} className="text-rose-500" /> Call
                                        </button>
                                    </div>
                                    <button 
                                        onClick={() => {
                                            socket.emit('cancel_request', { visitId });
                                            setStatus('idle');
                                            setVisitId(null);
                                            showToast('SESSION CANCELLED', 'error');
                                        }}
                                        className="w-full py-4 text-rose-500 font-black text-[10px] uppercase tracking-[0.2em] hover:bg-rose-50 rounded-2xl transition-all"
                                    >
                                        ✕ Cancel
                                    </button>
                                </div>
                            </motion.div>
                        )}

                        {status === 'completed' && (
                            <motion.div key="completed" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col gap-8 py-10 items-center text-center">
                                <div className="space-y-4">
                                     <div className="w-24 h-24 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto shadow-xl shadow-green-500/10">
                                          <CheckCircle2 size={48} />
                                     </div>
                                     <h2 className="text-3xl font-black italic tracking-tighter uppercase text-slate-900">Done</h2>
                                     <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-relaxed">Your session with {staff?.name} <br/> has been finalized.</p>
                                     <div className="w-full medical-card p-8 bg-white border-2 border-slate-100 rounded-[2.5rem]">
                                        <p className="text-[10px] font-black text-violet-600 uppercase tracking-widest mb-6">Rate Your Experience</p>
                                        <div className="flex justify-center gap-3 mb-8">
                                            {[1,2,3,4,5].map(star => (
                                                <button 
                                                        key={star} 
                                                        onClick={() => setRating(star)}
                                                        className={`${rating >= star ? 'text-amber-400' : 'text-slate-200'} hover:text-amber-400 active:scale-90 transition-all`}
                                                >
                                                        <Star size={36} fill="currentColor" />
                                                </button>
                                            ))}
                                        </div>
                                        <div className="grid grid-cols-2 gap-3 mb-8">
                                            {['Expertise', 'Hygiene', 'Punctual', 'Empathetic'].map(tag => (
                                                <button key={tag} className="py-3 px-4 rounded-xl bg-slate-50 border border-slate-100 text-[10px] font-black uppercase text-slate-500 hover:border-violet-500 hover:text-violet-600 transition-all">{tag}</button>
                                            ))}
                                        </div>
                                        <textarea className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 text-sm font-bold outline-none focus:border-violet-500 transition-all min-h-[100px]" placeholder="Add a public review (Optional)..." />
                                        <button onClick={() => setStatus('idle')} className="w-full mt-6 py-5 bg-violet-600 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-xl shadow-violet-500/20 active:scale-95 transition-all">Done</button>
                                     </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </motion.div>

            <AnimatePresence>
                {showSOS && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[6000] bg-rose-600 flex items-center justify-center p-8">
                        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10" />
                        <div className="z-10 text-center max-w-md w-full">
                            <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ repeat: Infinity, duration: 1 }} className="w-32 h-32 bg-white rounded-full flex items-center justify-center mx-auto mb-10 shadow-3xl shadow-white/20">
                                <AlertTriangle size={64} className="text-rose-600" />
                            </motion.div>
                            <h2 className="text-5xl font-black text-white italic tracking-tighter uppercase mb-4 leading-none">SOS</h2>
                            <p className="text-rose-100 text-[10px] font-black uppercase tracking-[0.3em] mb-12">Emergency help</p>
                            
                            <div className="space-y-4">
                                <button 
                                    onClick={triggerSOS}
                                    disabled={isSOSLoading}
                                    className="w-full bg-white text-rose-600 py-6 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-2xl active:scale-95 transition-all flex items-center justify-center gap-4"
                                >
                                    {isSOSLoading ? <div className="w-4 h-4 border-2 border-rose-600 border-t-transparent rounded-full animate-spin" /> : <Zap size={18} />}
                                    Call Emergency
                                </button>
                                <button onClick={() => setShowSOS(false)} className="w-full bg-rose-700 text-rose-200 py-5 rounded-2xl font-black text-[10px] uppercase tracking-widest border border-rose-500/30">Cancel</button>
                            </div>

                            <div className="mt-12 p-6 bg-rose-700/30 rounded-3xl border border-rose-400/20">
                                <p className="text-rose-100 text-[9px] font-bold leading-relaxed uppercase tracking-[0.1em]">Help will be sent to your location immediately.</p>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {isChatOpen && (
                    <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} className="fixed inset-0 bg-white z-[5500] flex flex-col p-6">
                        <header className="flex justify-between items-center mb-6 pt-10">
                             <h3 className="font-black text-xl uppercase italic">Chat with Pro</h3>
                             <button onClick={() => setIsChatOpen(false)}><X/></button>
                        </header>
                        <div className="flex-1 overflow-y-auto space-y-4">
                            {messages.map((m, i) => (
                                <div key={i} className={`flex ${m.sender === 'patient' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`p-4 rounded-2xl max-w-[85%] font-bold text-sm ${m.sender === 'patient' ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-800'}`}>{m.message}</div>
                                </div>
                            ))}
                        </div>
                        <form onSubmit={handleSendMessage} className="mt-4 flex gap-2 pb-6">
                             <input value={newMessage} onChange={e => setNewMessage(e.target.value)} className="flex-1 bg-slate-100 p-4 rounded-2xl outline-none font-bold text-sm" placeholder="Type a message..." />
                             <button className="p-4 bg-violet-600 text-white rounded-2xl"><Send/></button>
                        </form>
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {toast && (
                    <motion.div initial={{ y: -60 }} animate={{ y: 20 }} exit={{ y: -60 }} className="fixed top-0 left-0 right-0 z-[9999] flex justify-center pointer-events-none">
                        <div className="bg-slate-900 text-white px-6 py-3 rounded-full font-bold text-xs uppercase tracking-widest shadow-xl">{toast.message}</div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

function LocationInput({ icon, placeholder, value, searchInput, setSearchInput, searchResults, onSelect, onCurrentLocation, onFocus }: any) {
    return (
        <div className="relative">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">{icon}</div>
            <input 
                onFocus={onFocus}
                value={searchInput} 
                onChange={(e) => setSearchInput(e.target.value)} 
                placeholder={placeholder}
                className="w-full bg-slate-100 p-5 pl-12 rounded-2xl outline-none font-bold text-sm"
            />
            {searchResults?.length > 0 && (
                <div className="absolute top-full left-0 right-0 bg-white shadow-xl rounded-2xl mt-2 overflow-hidden z-[50]">
                    {searchResults.map((item: any) => (
                        <button key={item.place_id} onClick={() => onSelect(item)} className="w-full text-left p-4 hover:bg-violet-50 border-b border-slate-50 last:border-0 font-bold text-sm text-slate-600">{item.display_name}</button>
                    ))}
                </div>
            )}
        </div>
    );
}

function ServiceCard({ type, selected, onClick, icon }: any) {
    return (
        <button onClick={onClick} className={`flex-shrink-0 min-w-[140px] snap-start p-6 rounded-3xl border-2 flex flex-col items-center gap-2 transition-all ${selected ? 'border-violet-600 bg-violet-50 text-violet-600 shadow-lg shadow-violet-500/20' : 'border-slate-100 text-slate-400 hover:border-slate-200'}`}>
            <div className={`p-3 rounded-xl ${selected ? 'bg-violet-600 text-white' : 'bg-slate-50 text-slate-600'}`}>{icon}</div>
            <span className="text-[10px] font-black uppercase tracking-widest whitespace-nowrap">{type}</span>
        </button>
    );
}
