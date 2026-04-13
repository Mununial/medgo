import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MapPin, Navigation, ArrowRight, ChevronLeft, Stethoscope, Activity, FlaskConical, AlertCircle, ShieldCheck, LogIn, Clock, DollarSign } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { socket } from '../socket';
import { useAuth } from '../context/AuthContext';
import RideMap from '../components/RideMap';


// Service Configuration with Dynamic Fields
const SERVICE_CONFIG = {
    doctor: {
        title: 'Doctor 👨‍⚕️',
        color: 'blue',
        fee: 500,
        fields: [
            { name: 'symptoms', label: 'What are your symptoms?', type: 'textarea', placeholder: 'Headache, Fever, Cough, etc.', required: true },
            { name: 'consultType', label: 'Visit Type', type: 'select', options: ['Initial Visit', 'Follow-up'], required: true }
        ]
    },
    nurse: {
        title: 'Nurse 👩‍⚕️',
        color: 'emerald',
        fee: 300,
        fields: [
            { name: 'nurseTask', label: 'Choose Service', type: 'multi-select', options: [
                { id: 'injection', label: 'Injection' },
                { id: 'dressing', label: 'Dressing' },
                { id: 'iv', label: 'IV Drip' },
                { id: 'vitals', label: 'Vitals Check' }
            ], required: true }
        ]
    },
    lab: {
        title: 'Lab Test 🧪',
        color: 'purple',
        fee: 450,
        fields: [
            { name: 'testName', label: 'Which test do you need?', type: 'textarea', placeholder: 'Blood CBC, Sugar, Thyroid Panel, etc.', required: true }
        ]
    },
    emergency: {
        title: 'Emergency 🚨',
        color: 'rose',
        fee: 1000,
        fields: []
    }
};

export default function BookingFormPage() {
    const [searchParams] = useSearchParams();
    const type = (searchParams.get('type') || 'doctor') as keyof typeof SERVICE_CONFIG;
    const navigate = useNavigate();
    const { user } = useAuth();

    const [location, setLocation] = useState<[number, number] | null>(null);
    const [address, setAddress] = useState('');
    const [locationError, setLocationError] = useState('');
    const [form, setForm] = useState<any>({});
    const [isLoading, setIsLoading] = useState(false);
    const [showAuthModal, setShowAuthModal] = useState(false);
    const [formErrors, setFormErrors] = useState<Record<string, string>>({});

    const serviceConfig = SERVICE_CONFIG[type] || SERVICE_CONFIG.doctor;

    // Auto-detect user location with high accuracy
    useEffect(() => {
        detectLocation();
    }, []);

    const detectLocation = () => {
        if ("geolocation" in navigator) {
            const options = { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 };
            navigator.geolocation.getCurrentPosition(
                async (pos) => {
                    const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
                    setLocation(coords);
                    setLocationError('');
                    try {
                        const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords[0]}&lon=${coords[1]}`);
                        const data = await resp.json();
                        setAddress(data.display_name || `${coords[0]}, ${coords[1]}`);
                    } catch (e) { 
                        setAddress(`${coords[0]}, ${coords[1]}`);
                    }
                },
                (error) => {
                    setLocationError('High Accuracy GPS required. Please enable location.');
                    console.error('Location error:', error);
                },
                options
            );
        } else {
            setLocationError('Geolocation not supported by this browser.');
        }
    };

    // Validate form fields
    const validateForm = (): boolean => {
        const errors: Record<string, string> = {};
        
        serviceConfig.fields.forEach(field => {
            if (field.required && !form[field.name]) {
                errors[field.name] = `${field.label} is required`;
            }
        });

        if (type === 'nurse' && !form.nurseTask) {
             errors.nurseTask = 'Service type is required';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!location || !address) {
            setLocationError('Location is required');
            return;
        }

        if (!validateForm()) return;

        // If user not authenticated, show auth modal
        if (!user) {
            setShowAuthModal(true);
            return;
        }

        // Proceed with booking
        proceedWithBooking();
    };

    const proceedWithBooking = async () => {
        setIsLoading(true);

        const bookingData = {
            userId: user?.uid || user?.id,
            serviceType: type,
            userLocation: { lat: location![0], lng: location![1] },
            clinicalDetails: { ...form, address }
        };

        try {
            const resp = await fetch('http://localhost:5000/api/book-service', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(bookingData)
            });
            const data = await resp.json();

            if (data.success) {
                localStorage.setItem('active_visit', JSON.stringify({
                    id: data.id,
                    serviceType: type,
                    status: 'searching',
                    pickup: { name: address, lat: location![0], lng: location![1] }
                }));

                // Join the booking room
                socket.emit('join_booking', { bookingId: data.id });
                
                setTimeout(() => {
                    navigate('/patient');
                }, 1000);
            } else {
                setLocationError(data.error || 'Failed to initialize booking.');
                setIsLoading(false);
            }
        } catch (e) {
            console.error('Booking Error:', e);
            setLocationError('Communication failure with central hub.');
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 font-sans selection:bg-blue-100 selection:text-blue-600">
            {/* Header */}
            <header className="fixed top-0 left-0 right-0 h-20 bg-white/80 backdrop-blur-xl z-[100] border-b border-slate-100 px-6 flex items-center justify-between">
                <button 
                    onClick={() => navigate(-1)} 
                    className="p-3 bg-slate-50 rounded-2xl hover:bg-slate-100 transition-all text-slate-600"
                >
                    <ChevronLeft size={20} />
                </button>
                <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 group">
                    <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-all">
                        <Activity size={18} />
                    </div>
                    <span className="font-black tracking-tighter italic text-slate-900 uppercase group-hover:text-blue-600 transition-colors">MediGo</span>
                </button>
                <div className="w-10 h-10 bg-slate-900 text-white rounded-full flex items-center justify-center text-sm font-black italic shadow-lg">M</div>
            </header>

            <main className="pt-24 pb-12 px-6 max-w-7xl mx-auto flex flex-col lg:flex-row gap-8 min-h-screen">
                {/* Left side: Booking Form */}
                <div className="flex-1 space-y-8">
                    <motion.div 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="bg-white rounded-[3rem] p-8 lg:p-12 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.03)] border border-slate-100"
                    >
                        <div className="flex items-center justify-between mb-8 pb-8 border-b border-slate-50">
                            <div>
                                <h1 className="text-3xl font-black tracking-tighter uppercase text-slate-900 leading-none">Book</h1>
                                <p className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] mt-2 ">{serviceConfig.title}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Estimated Fee</p>
                                <div className="flex items-center gap-1 text-2xl font-black italic tracking-tighter text-slate-900">
                                    <span className="text-blue-600">₹</span>{serviceConfig.fee}
                                </div>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-8">
                            {/* Location Display & Manual Refresh */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between ml-4">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Doorstep Location</label>
                                    {location && <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest flex items-center gap-1"><div className="w-1 h-1 bg-emerald-600 rounded-full animate-pulse" /> Verified GPS</span>}
                                </div>
                                <div className="relative group">
                                    <div className="absolute left-6 top-1/2 -translate-y-1/2 text-blue-600"><MapPin size={22}/></div>
                                    <input 
                                        readOnly 
                                        value={address || 'Detecting location...'} 
                                        className="w-full bg-slate-50 border-2 border-slate-100 p-6 pl-16 pr-20 rounded-[2rem] font-bold text-sm outline-none focus:border-blue-500 transition-all text-slate-900"
                                    />
                                    <button 
                                        type="button" 
                                        onClick={detectLocation} 
                                        className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-white text-blue-600 rounded-2xl shadow-lg border border-slate-100 hover:bg-blue-50 transition-all active:scale-95"
                                    >
                                        <Navigation size={20}/>
                                    </button>
                                </div>
                                {locationError && <p className="text-rose-500 text-[9px] font-black uppercase tracking-widest ml-4 bg-rose-50 p-2 rounded-lg border border-rose-100 inline-block">{locationError}</p>}
                            </div>

                            {/* Service Specific Fields */}
                            <DynamicFormFields 
                                type={type}
                                form={form}
                                errors={formErrors}
                                onChange={(fieldName: string, value: any) => setForm({...form, [fieldName]: value})}
                            />

                            {/* Security & Access Notice */}
                            {!user && (
                                <motion.div 
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="p-6 bg-blue-50 border border-blue-100 rounded-[2rem] flex items-start gap-4"
                                >
                                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-blue-600 shadow-sm"><LogIn size={20} /></div>
                                    <div className="flex-1">
                                        <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-1 italic leading-none">Authorization Required</p>
                                        <p className="text-[11px] font-bold text-slate-500 leading-relaxed italic">You will be requested to authenticate your identity to finalize the clinical dispatch.</p>
                                    </div>
                                </motion.div>
                            )}

                            {/* Footer Features */}
                            <div className="grid grid-cols-2 gap-4 pb-4">
                                <div className="p-4 bg-slate-50 rounded-2xl flex items-center gap-3">
                                    <Clock size={16} className="text-slate-400" />
                                    <div>
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Response</p>
                                        <p className="text-[10px] font-black text-slate-900 uppercase italic">{"< "}15 Mins</p>
                                    </div>
                                </div>
                                <div className="p-4 bg-slate-50 rounded-2xl flex items-center gap-3">
                                    <ShieldCheck size={16} className="text-slate-400" />
                                    <div>
                                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Verified</p>
                                        <p className="text-[10px] font-black text-slate-900 uppercase italic">Safe Care</p>
                                    </div>
                                </div>
                            </div>

                            <button 
                                type="submit" 
                                disabled={isLoading || !location}
                                className="w-full py-7 bg-slate-900 text-white rounded-[2.5rem] font-black text-xs uppercase tracking-[0.3em] shadow-[0_20px_40px_-10px_rgba(0,0,0,0.2)] hover:bg-blue-600 hover:shadow-blue-500/40 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-4 active:scale-[0.98]"
                            >
                                {isLoading ? (
                                    <span className="flex items-center gap-3"><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving...</span>
                                ) : (
                                    <>Book Now <ArrowRight size={20} /></>
                                )}
                            </button>
                        </form>
                    </motion.div>
                </div>

                {/* Right side: Map UI */}
                <div className="flex-1 h-[400px] lg:h-auto min-h-[500px] sticky top-28">
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="h-full bg-white rounded-[3rem] p-4 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.03)] border border-slate-100 overflow-hidden group"
                    >
                        {location ? (
                            <RideMap 
                                center={location} 
                                markers={[{ id: 'user', type: 'user', position: location, label: 'Your Location' }]} 
                                zoom={17}
                            />
                        ) : (
                            <div className="h-full w-full bg-slate-50 flex flex-col items-center justify-center gap-4 animate-pulse rounded-[2.5rem]">
                                <MapPin size={48} className="text-slate-200" />
                                <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.5em]">Triangulating Access Port...</p>
                            </div>
                        )}
                        
                        {/* Map Overlay Controls */}
                        <div className="absolute top-8 left-8 right-8 flex justify-between pointer-events-none">
                            <div className="px-4 py-2 bg-white/90 backdrop-blur-md rounded-full shadow-xl border border-white/50 pointer-events-auto">
                                <span className="text-[9px] font-black uppercase tracking-widest text-slate-900">Precision: <span className="text-blue-600">Doorstep</span></span>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </main>

            {/* Auth Modal */}
            <AnimatePresence>
                {showAuthModal && (
                    <AuthPromptModal 
                        onClose={() => setShowAuthModal(false)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}

// Component: Dynamic Form Fields
function DynamicFormFields({ type, form, errors, onChange }: any) {
    return (
        <div className="space-y-6">
            {/* Emergency Service */}
            {type === 'emergency' && (
                <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="p-10 bg-rose-50 border border-rose-100 rounded-[3rem] text-center relative overflow-hidden"
                >
                     <div className="absolute -top-10 -right-10 w-40 h-40 bg-rose-600/5 rounded-full blur-3xl animate-pulse" />
                    <AlertCircle size={56} className="text-rose-600 mx-auto mb-6 animate-medical-pulse" />
                    <h3 className="text-2xl font-black uppercase text-rose-900 italic tracking-tighter">Emergency Deployment</h3>
                    <p className="text-[10px] font-black text-rose-400 uppercase tracking-widest mt-4 leading-relaxed italic">
                        Priority Level: CRITICAL. <br/> Immediate rapid response protocol activated.
                    </p>
                </motion.div>
            )}

            {/* Doctor Service */}
            {type === 'doctor' && (
                <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-6"
                >
                    <FormInput 
                        label="Reported Symptoms" 
                        placeholder="Headache, Fever, Cough, etc." 
                        value={form.symptoms || ''}
                        error={errors.symptoms}
                        onChange={(v: string) => onChange('symptoms', v)} 
                        icon={<Stethoscope size={20} />}
                    />
                    <SelectGroup
                        label="Consultation Type"
                        options={['Initial Visit', 'Follow-up']}
                        selected={form.consultType}
                        error={errors.consultType}
                        onChange={(v: string) => onChange('consultType', v)}
                    />
                </motion.div>
            )}

            {/* Nurse Service */}
            {type === 'nurse' && (
                <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4"
                >
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-4 italic">Nursing Protocol Type</label>
                    <div className="grid grid-cols-2 gap-4">
                        {[
                            { id: 'injection', label: 'Injection', icon: '💉' },
                            { id: 'dressing', label: 'Dressing', icon: '🩹' },
                            { id: 'iv', label: 'IV Drip', icon: '💧' },
                            { id: 'vitals', label: 'Vitals', icon: '❤️' }
                        ].map((option) => (
                            <motion.button
                                key={option.id}
                                type="button"
                                whileHover={{ scale: 1.02, y: -2 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => onChange('nurseTask', option.id)}
                                className={`py-6 px-4 rounded-[1.8rem] text-[10px] font-black uppercase tracking-widest transition-all border-2 flex flex-col items-center gap-3 ${
                                    form.nurseTask === option.id 
                                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xl shadow-emerald-600/20' 
                                        : 'bg-white text-slate-400 border-slate-100 hover:border-emerald-200'
                                }`}
                            >
                                <span className="text-2xl">{option.icon}</span>
                                {option.label}
                            </motion.button>
                        ))}
                    </div>
                    {errors.nurseTask && <p className="text-rose-500 text-[9px] font-black uppercase tracking-widest ml-4">{errors.nurseTask}</p>}
                </motion.div>
            )}

            {/* Lab Service */}
            {type === 'lab' && (
                <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-6"
                >
                    <FormInput 
                        label="Required Lab Test" 
                        placeholder="Blood CBC, Sugar, Thyroid Panel, etc." 
                        value={form.testName || ''}
                        error={errors.testName}
                        onChange={(v: string) => onChange('testName', v)} 
                        icon={<FlaskConical size={20} />}
                    />
                    <div className="flex items-start gap-4 p-6 bg-purple-50 border border-purple-100 rounded-[2rem]">
                        <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-purple-600 shadow-sm"><ShieldCheck size={20} /></div>
                        <div className="flex-1">
                            <p className="text-[9px] font-black text-purple-600 uppercase tracking-widest mb-1 italic">Sterile Protocol</p>
                            <p className="text-[10px] font-bold text-slate-500 leading-relaxed italic">NABL certified collection kits & laboratory partners.</p>
                        </div>
                    </div>
                </motion.div>
            )}
        </div>
    );
}

// Component: Form Input
function FormInput({ label, placeholder, onChange, value, error, icon }: any) {
    return (
        <div className="space-y-3">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-4">{label}</label>
            <div className="relative group">
                <div className="absolute left-6 top-6 text-slate-300 group-focus-within:text-blue-600 transition-colors">{icon}</div>
                <textarea 
                    onChange={e => onChange(e.target.value)}
                    value={value}
                    placeholder={placeholder}
                    className={`w-full bg-slate-50 border-2 p-6 pl-14 rounded-[2rem] font-bold text-sm outline-none transition-all min-h-[140px] resize-none ${
                        error ? 'border-rose-300 focus:border-rose-500' : 'border-slate-100 focus:border-blue-500 hover:border-slate-200'
                    }`}
                />
            </div>
            {error && <p className="text-rose-500 text-[9px] font-black uppercase tracking-widest ml-4 italic">{error}</p>}
        </div>
    );
}

// Component: Select Group
function SelectGroup({ label, options, selected, onChange, error }: any) {
    return (
        <div className="space-y-3">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-4 italic">{label}</label>
            <div className="grid grid-cols-2 gap-4">
                {options.map((option: string, i: number) => (
                    <motion.button
                        key={i}
                        type="button"
                        whileHover={{ scale: 1.02, y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => onChange(option)}
                        className={`py-6 rounded-[1.8rem] text-[10px] font-black uppercase tracking-widest transition-all border-2 ${
                            selected === option
                                ? 'bg-blue-600 text-white border-blue-600 shadow-xl shadow-blue-600/20'
                                : 'bg-white text-slate-400 border-slate-100 hover:border-blue-200'
                        }`}
                    >
                        {option}
                    </motion.button>
                ))}
            </div>
            {error && <p className="text-rose-500 text-[9px] font-black uppercase tracking-widest ml-4 italic">{error}</p>}
        </div>
    );
}

// Component: Auth Prompt Modal
function AuthPromptModal({ onClose }: any) {
    const navigate = useNavigate();

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-6 z-[9999]"
        >
            <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="bg-white rounded-[4rem] p-10 max-w-md w-full border border-white shadow-[0_50px_100px_-20px_rgba(0,0,0,0.3)] relative overflow-hidden"
            >
                <div className="absolute top-0 left-0 w-full h-2 bg-blue-600" />
                
                <div className="flex items-center justify-center w-20 h-20 bg-blue-50 rounded-[2rem] mx-auto mb-8 shadow-inner">
                    <LogIn className="text-blue-600" size={32} />
                </div>
                
                <h2 className="text-3xl font-black text-slate-900 text-center uppercase tracking-tighter mb-4 leading-none">
                    Signing in Required
                </h2>
                
                <p className="text-slate-500 text-center text-xs font-bold mb-10 leading-relaxed italic uppercase opacity-60">
                    Authorize your MediGo identity token to finalize this clinical unit dispatch.
                </p>

                <div className="space-y-4">
                    <button
                        onClick={() => {
                            navigate('/auth');
                            onClose();
                        }}
                        className="w-full py-6 bg-blue-600 text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-blue-500/30 hover:bg-blue-700 transition-all active:scale-95"
                    >
                        Authorize Access
                    </button>
                    <button
                        onClick={onClose}
                        className="w-full py-6 bg-slate-50 text-slate-400 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] hover:bg-slate-100 transition-all active:scale-95 border border-slate-100"
                    >
                        Relinquish
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
}
