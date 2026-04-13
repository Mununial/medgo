import { useState, useEffect } from 'react';
import { 
    Activity, Users, ClipboardList, Map as MapIcon, 
    AlertTriangle, ShieldAlert, Plus, Trash2, 
    Lock, Unlock, Search, Filter, MoreVertical,
    FileText, CheckCircle2, XCircle, Clock,
    LayoutDashboard, Stethoscope, FlaskConical,
    Phone, IndianRupee, ShieldCheck, Mail, MapPin, 
    Menu, X, Laptop, LogOut, BriefcaseMedical
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { socket } from '../socket';


export default function AdminDashboard() {
    const { logout } = useAuth();
    const [activeTab, setActiveTab] = useState<'overview' | 'staff' | 'emergencies' | 'grievances'>('overview');
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [staffList, setStaffList] = useState<any[]>([]);
    const [sosAlerts, setSosAlerts] = useState<any[]>([]);
    const [grievances, setGrievances] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showOnboardModal, setShowOnboardModal] = useState(false);
    
    // Form for Onboarding Staff
    const [newStaff, setNewStaff] = useState({
        name: '', email: '', password: '', role: 'doctor', licenseNumber: '', specialty: 'General Physician', phone: ''
    });
    const [liveStats, setLiveStats] = useState({ totalConsultations: 1482, activeSpecialists: 24, responseTime: '4.2m', satisfaction: 4.9 });

    useEffect(() => {
        const fetchStaff = async () => {
            try {
                const res = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/staff`);
                const data = await res.json();
                setStaffList(data || []);
            } catch (err) { console.error(err); }
        };

        const fetchAlerts = async () => {
            try {
                const res_sos = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/sos`);
                const data_sos = await res_sos.json();
                setSosAlerts(data_sos || []);
                
                const res_c = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/complaints`);
                const data_c = await res_c.json();
                setGrievances(data_c || []);
            } catch (err) { console.error(err); }
        };

        const fetchStats = async () => {
            try {
                const res = await fetch(`${import.meta.env.VITE_API_URL}/api/stats`);
                const data = await res.json();
                setLiveStats({
                    totalConsultations: 1482 + (data.activeBookings || 0), // Base + live
                    activeSpecialists: data.availableSpecialists || 0,
                    responseTime: '4.2m',
                    satisfaction: 4.9
                });
            } catch (err) { console.error(err); }
        };

        Promise.all([fetchStaff(), fetchAlerts(), fetchStats()]).finally(() => setIsLoading(false));

        socket.on('new_clinical_emergency', (sos) => setSosAlerts(prev => [sos, ...prev]));
        socket.on('new_consultation_grievance', (c) => setGrievances(prev => [c, ...prev]));

        return () => {
            socket.off('new_clinical_emergency');
            socket.off('new_consultation_grievance');
        };
    }, []);

    const handleOnboard = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/onboard-staff`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newStaff)
            });
            const data = await res.json();
            if (data.success) {
                setStaffList(prev => [...prev, data.user]);
                setShowOnboardModal(false);
                setNewStaff({ name: '', email: '', password: '', role: 'doctor', licenseNumber: '', specialty: 'General Physician', phone: ''});
                alert('Medical Specialist Onboarded - License Verified.');
            } else {
                alert(data.error);
            }
        } catch (err) { alert('Internal Protocol Error'); }
    };

    const toggleBlock = async (uid: string) => {
        try {
            const res = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/toggle-staff-block`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ uid })
            });
            const data = await res.json();
            if (data.success) {
                setStaffList(prev => prev.map(s => s.uid === uid ? { ...s, blocked: data.blocked } : s));
            }
        } catch (err) { console.error(err); }
    };

    const resolveSOS = async (id: string) => {
        try {
            await fetch(`${import.meta.env.VITE_API_URL}/api/admin/sos/${id}`, { method: 'DELETE' });
            setSosAlerts(prev => prev.filter(s => s.id !== id));
        } catch (err) { console.error(err); }
    };

    const StatsCard = ({ title, value, icon, color, trend }: any) => (
        <motion.div whileHover={{ y: -5 }} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col gap-4">
            <div className="flex justify-between items-start">
                <div className={`p-4 rounded-3xl ${color} bg-opacity-10 text-${color.split('-')[1]}-600`}>{icon}</div>
                <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 bg-slate-100 rounded-full text-slate-400`}>{trend}</span>
            </div>
            <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">{title}</p>
                <p className="text-4xl font-black text-slate-900 tracking-tighter">{value}</p>
            </div>
        </motion.div>
    );

    return (
        <div className="min-h-screen bg-[#f8fafc] flex">
            {/* ADMIN SIDEBAR */}
            <AnimatePresence>
                {isSidebarOpen && (
                    <motion.aside 
                        initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }}
                        className="w-80 bg-white border-r border-slate-100 flex flex-col p-8 sticky top-0 h-screen z-50"
                    >
                        <div className="flex items-center gap-3 mb-16 px-4">
                            <div className="w-10 h-10 bg-violet-600 text-white rounded-2xl flex items-center justify-center font-black italic shadow-lg shadow-violet-500/20">M</div>
                            <h1 className="text-2xl font-black tracking-tighter">MediGo Admin</h1>
                        </div>

                        <nav className="flex-1 space-y-2">
                            {[
                                { id: 'overview', label: 'Clinical Stats', icon: <LayoutDashboard size={20} /> },
                                { id: 'staff', label: 'Medical Staff', icon: <Users size={20} /> },
                                { id: 'emergencies', label: 'Emergency SOS', icon: <ShieldAlert size={20} />, badge: sosAlerts.length },
                                { id: 'grievances', label: 'Patient Grievances', icon: <ClipboardList size={20} />, badge: grievances.length },
                            ].map(item => (
                                <button
                                    key={item.id}
                                    onClick={() => setActiveTab(item.id as any)}
                                    className={`w-full flex items-center gap-4 px-6 py-4 rounded-2xl font-bold transition-all ${activeTab === item.id ? 'bg-violet-600 text-white shadow-xl shadow-violet-500/20' : 'text-slate-400 hover:bg-slate-50'}`}
                                >
                                    {item.icon}
                                    <span className="flex-1 text-left">{item.label}</span>
                                    {item.badge ? <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${activeTab === item.id ? 'bg-white text-violet-600' : 'bg-rose-500 text-white'}`}>{item.badge}</span> : null}
                                </button>
                            ))}
                        </nav>

                        <button onClick={logout} className="mt-auto flex items-center gap-4 px-6 py-5 text-slate-400 font-bold hover:text-rose-500 transition-colors">
                            <LogOut size={20} /> Logout Control
                        </button>
                    </motion.aside>
                )}
            </AnimatePresence>

            <main className="flex-1 p-8 lg:p-14 overflow-y-auto">
                <header className="flex justify-between items-center mb-14">
                    <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-3 bg-white border border-slate-100 rounded-xl shadow-sm text-slate-400"><Menu size={20}/></button>
                    <div className="flex items-center gap-6">
                        <div className="hidden md:flex flex-col items-end">
                            <p className="text-sm font-black text-slate-900 uppercase tracking-tighter">Clinical Supervisor</p>
                            <p className="text-[10px] font-bold text-violet-600 uppercase tracking-widest">Active Shift: 12H</p>
                        </div>
                        <div className="w-12 h-12 bg-slate-200 rounded-2xl border-4 border-white shadow-lg shadow-slate-200"></div>
                    </div>
                </header>

                <AnimatePresence mode="wait">
                    {activeTab === 'overview' && (
                        <motion.div key="overview" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-10">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                                <StatsCard title="Total Consultations" value={liveStats.totalConsultations.toLocaleString()} icon={<Activity size={24}/>} color="bg-violet-600" trend="+12% VS LAST WK" />
                                <StatsCard title="Online Specialists" value={liveStats.activeSpecialists} icon={<Stethoscope size={24}/>} color="bg-emerald-600" trend="88% UTILIZATION" />
                                <StatsCard title="Avg Response Time" value={liveStats.responseTime} icon={<Clock size={24}/>} color="bg-amber-600" trend="-0.5m IMPROVED" />
                                <StatsCard title="Patient Satisfaction" value={liveStats.satisfaction} icon={<Activity size={24}/>} color="bg-rose-600" trend="GOLD RATED" />
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                <section className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                                    <div className="flex justify-between items-center mb-8">
                                        <h3 className="text-xl font-black tracking-tight text-slate-900 uppercase">Live Clinical Map</h3>
                                        <button className="text-xs font-black text-violet-600 uppercase tracking-widest flex items-center gap-2">View Full Sat <MapIcon size={14}/></button>
                                    </div>
                                    <div className="aspect-video bg-slate-100 rounded-3xl flex items-center justify-center relative overflow-hidden">
                                        <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] relative z-10">Geographical Asset Tracking Active</p>
                                    </div>
                                </section>
                                <section className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
                                    <h3 className="text-xl font-black tracking-tight text-slate-900 uppercase mb-8">Shift Projections</h3>
                                    <div className="space-y-6">
                                        {[
                                            { role: 'Doctors', count: 12, fill: 'w-[80%]', color: 'bg-violet-600' },
                                            { role: 'Nurse Care', count: 8, fill: 'w-[45%]', color: 'bg-emerald-600' },
                                            { role: 'Diagnostic', count: 6, fill: 'w-[60%]', color: 'bg-amber-600' },
                                        ].map(item => (
                                            <div key={item.role}>
                                                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest mb-2 text-slate-400">
                                                    <span>{item.role}</span>
                                                    <span>{item.count} Active</span>
                                                </div>
                                                <div className="h-2 bg-slate-50 rounded-full overflow-hidden border border-slate-100">
                                                    <div className={`h-full ${item.fill} ${item.color} rounded-full`}></div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            </div>
                        </motion.div>
                    )}

                    {activeTab === 'staff' && (
                        <motion.div key="staff" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
                            <div className="flex justify-between items-end">
                                <div>
                                    <h2 className="text-3xl font-black tracking-tighter text-slate-900 uppercase italic">Clinical Fleet</h2>
                                    <p className="text-xs font-bold text-slate-400 mt-1 uppercase tracking-widest">Manage Medical Specialists & Field Agents</p>
                                </div>
                                <button onClick={() => setShowOnboardModal(true)} className="px-8 py-4 bg-violet-600 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-violet-500/30 flex items-center gap-3 active:scale-95 transition-all">
                                    <Plus size={18} /> Onboard Staff
                                </button>
                            </div>

                            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
                                <div className="p-8 border-b border-slate-50 flex gap-4">
                                    <div className="flex-1 bg-slate-50 rounded-2xl px-6 flex items-center gap-4 text-slate-400 border border-slate-100">
                                        <Search size={20} />
                                        <input className="bg-transparent py-4 text-sm font-bold w-full outline-none text-slate-900" placeholder="Filter by Doctor Name, License or Specialty..." />
                                    </div>
                                    <button className="px-6 py-4 bg-slate-50 text-slate-400 rounded-2xl border border-slate-100 font-bold flex items-center gap-2"><Filter size={18}/> Filter</button>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left">
                                        <thead className="bg-slate-50/50">
                                            <tr>
                                                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Medical Professional</th>
                                                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">License & Phone</th>
                                                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Specialty</th>
                                                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Access Control</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50">
                                            {staffList.map((s, i) => (
                                                <tr key={i} className="hover:bg-slate-50/30 transition-colors">
                                                    <td className="px-8 py-6">
                                                        <div className="flex items-center gap-4">
                                                            <div className="w-12 h-12 bg-violet-50 text-violet-600 rounded-xl flex items-center justify-center font-black">{s.name?.charAt(0)}</div>
                                                            <div>
                                                                <p className="font-black text-slate-900">{s.name}</p>
                                                                <p className="text-[10px] font-bold text-slate-400 uppercase">{s.email}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-8 py-6">
                                                        <p className="font-bold text-slate-700 text-sm tracking-widest">{s.licenseNumber}</p>
                                                        <p className="text-[10px] font-black text-violet-600 uppercase mt-1">{s.phone}</p>
                                                    </td>
                                                    <td className="px-8 py-6">
                                                        <span className="px-4 py-1.5 bg-violet-50 text-violet-600 rounded-full text-[9px] font-black uppercase tracking-widest border border-violet-100">{s.specialty?.toUpperCase() || 'GENERAL'}</span>
                                                    </td>
                                                    <td className="px-8 py-6 text-right">
                                                        <button 
                                                            onClick={() => toggleBlock(s.uid)}
                                                            className={`p-3 rounded-xl transition-all ${s.blocked ? 'bg-rose-100 text-rose-600' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}
                                                        >
                                                            {s.blocked ? <Lock size={18}/> : <Unlock size={18}/>}
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                            {staffList.length === 0 && (
                                                <tr><td colSpan={4} className="py-20 text-center opacity-20 text-[10px] font-black uppercase tracking-[0.3em]">No Active Staff Entities Found</td></tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {activeTab === 'emergencies' && (
                         <motion.div key="sos" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                             <h2 className="text-3xl font-black tracking-tighter text-slate-900 uppercase">Critical Medical Alerts</h2>
                             <div className="grid grid-cols-1 gap-4">
                                 {sosAlerts.map((sos, i) => (
                                     <div key={i} className="bg-white border-l-8 border-rose-500 p-8 rounded-[2.5rem] shadow-sm flex flex-col md:flex-row justify-between items-center gap-8">
                                         <div className="flex gap-6 items-center">
                                             <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center animate-pulse"><ShieldAlert size={32} /></div>
                                             <div>
                                                 <p className="text-xs font-black text-rose-600 uppercase tracking-widest mb-1">Critical Dispatch: {sos.id}</p>
                                                 <h3 className="text-xl font-black text-slate-900">{sos.userName} ● Sector Dispatch</h3>
                                                 <p className="text-[11px] font-bold text-slate-400 uppercase mt-2 flex items-center gap-2"><Phone size={14} className="text-slate-300"/> Emergency Line: {sos.userPhone}</p>
                                             </div>
                                         </div>
                                         <div className="flex gap-4">
                                             <button className="px-6 py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 active:scale-95 transition-all"><MapPin size={16}/> GPS Lock</button>
                                             <button onClick={() => resolveSOS(sos.id)} className="px-6 py-4 bg-rose-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 active:scale-95 transition-all shadow-lg shadow-rose-500/20"><CheckCircle2 size={16}/> Resolve</button>
                                         </div>
                                     </div>
                                 ))}
                                 {sosAlerts.length === 0 && (
                                     <div className="py-32 text-center bg-white rounded-[3rem] border border-slate-100 flex flex-col items-center gap-4">
                                         <ShieldCheck size={64} className="text-emerald-500 opacity-20" />
                                         <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Clinical Safety Guaranteed - No Active Emergencies</p>
                                     </div>
                                 )}
                             </div>
                         </motion.div>
                    )}

                    {activeTab === 'grievances' && (
                        <motion.div key="grievances" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
                            <h2 className="text-3xl font-black tracking-tighter text-slate-900 uppercase">Feedback & Grievances</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {grievances.map((c, i) => (
                                    <div key={i} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col gap-6">
                                        <div className="flex justify-between items-start">
                                            <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center font-black">{c.userName?.charAt(0)}</div>
                                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{new Date(c.timestamp).toLocaleDateString()}</span>
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black text-violet-600 uppercase tracking-widest mb-1">Patient ID: {c.userId?.slice(0, 8)}</p>
                                            <p className="text-lg font-black text-slate-900 mb-2 truncate">{c.subject || 'Consultation Experience'}</p>
                                            <p className="text-sm font-bold text-slate-500 leading-relaxed italic line-clamp-3">"{c.message}"</p>
                                        </div>
                                        <button className="w-full py-4 text-[10px] font-black text-slate-400 hover:text-violet-600 uppercase tracking-[0.2em] bg-slate-50 rounded-2xl transition-all">Mark as Reviewed</button>
                                    </div>
                                ))}
                                {grievances.length === 0 && (
                                    <div className="col-span-full py-20 text-center bg-white rounded-[3rem] opacity-20 text-[10px] font-black uppercase tracking-widest">No Professional Grievances Reported</div>
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* ONBOARD MODAL */}
                <AnimatePresence>
                    {showOnboardModal && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[6000] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-6">
                            <motion.div initial={{ scale: 0.9, y: 30 }} animate={{ scale: 1, y: 0 }} className="w-full max-w-lg bg-white rounded-[40px] p-10 lg:p-14 relative shadow-2xl overflow-hidden border border-white">
                                <div className="absolute top-0 left-0 right-0 h-2 bg-violet-600"></div>
                                <header className="text-center mb-10">
                                    <BriefcaseMedical size={40} className="text-violet-600 mx-auto mb-4" />
                                    <h2 className="text-3xl font-black tracking-tighter uppercase italic">Staff Onboarding</h2>
                                    <p className="text-[10px] font-bold text-slate-400 mt-2 uppercase tracking-[0.2em]">Deploying Medical Entity to Dispatch Hub</p>
                                </header>
                                <form onSubmit={handleOnboard} className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-1">
                                            <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1 ml-4 block">Full Identity</label>
                                            <div className="relative">
                                                <Users className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                                                <input required value={newStaff.name} onChange={e => setNewStaff({...newStaff, name: e.target.value})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 pl-12 pr-4 text-sm font-bold focus:border-violet-500 outline-none transition-all" placeholder="Dr. Sarah Doe" />
                                            </div>
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1 ml-4 block">Medical Role</label>
                                            <select value={newStaff.role} onChange={e => setNewStaff({...newStaff, role: e.target.value})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:border-violet-500 outline-none appearance-none cursor-pointer">
                                                <option value="doctor">Medical Doctor</option>
                                                <option value="nurse">Nurse / Practioner</option>
                                                <option value="lab_tech">Lab Technician</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1 ml-4 block">Clinical Specialty</label>
                                        <input required value={newStaff.specialty} onChange={e => setNewStaff({...newStaff, specialty: e.target.value})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:border-violet-500 outline-none transition-all" placeholder="e.g. Cardiologist, General Physician" />
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-1">
                                            <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1 ml-4 block">Medical License #</label>
                                            <input required value={newStaff.licenseNumber} onChange={e => setNewStaff({...newStaff, licenseNumber: e.target.value})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:border-violet-500 outline-none transition-all font-mono" placeholder="MED-550-98" />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1 ml-4 block">Portal Phone</label>
                                            <input required value={newStaff.phone} onChange={e => setNewStaff({...newStaff, phone: e.target.value})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:border-violet-500 outline-none transition-all" placeholder="Global +91" />
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                            <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1 ml-4 block">Access Email</label>
                                            <div className="relative">
                                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                                                <input required type="email" value={newStaff.email} onChange={e => setNewStaff({...newStaff, email: e.target.value})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 pl-12 pr-4 text-sm font-bold focus:border-violet-500 outline-none transition-all" placeholder="clinical@medigo.com" />
                                            </div>
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1 ml-4 block">Auto-Login Password</label>
                                            <div className="relative">
                                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                                                <input required type="password" value={newStaff.password} onChange={e => setNewStaff({...newStaff, password: e.target.value})} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 pl-12 pr-4 text-sm font-bold focus:border-violet-500 outline-none transition-all font-mono" placeholder="••••••••" />
                                            </div>
                                        </div>
                                    <div className="flex gap-4 mt-10">
                                        <button type="button" onClick={() => setShowOnboardModal(false)} className="flex-1 py-5 bg-slate-50 text-slate-400 rounded-3xl font-black text-xs uppercase tracking-widest">Cancel</button>
                                        <button type="submit" className="flex-[2] py-5 bg-violet-600 text-white rounded-3xl font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-violet-500/20 active:scale-[0.98] transition-all">Authorize Deployment</button>
                                    </div>
                                </form>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>
        </div>
    );
}
