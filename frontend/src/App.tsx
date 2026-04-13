import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import UserDashboard from './pages/UserDashboard';
import ProviderDashboard from './pages/ProviderDashboard';
import AdminDashboard from './pages/AdminDashboard';
import LandingPage from './pages/LandingPage';
import ServicesPage from './pages/ServicesPage';
import BookingFormPage from './pages/BookingFormPage';
import LiveTrackPage from './pages/LiveTrackPage';
import ThankYouPage from './pages/ThankYouPage';
import GlobalNavbar from './components/GlobalNavbar';
import { 
    User as UserIcon, Shield, Stethoscope, Activity, 
    ArrowRight, Zap, Globe, DollarSign, 
    Lock, Mail, Phone, ShieldCheck, BriefcaseMedical, Plus
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';

const ProtectedRoute = ({ children, allowedRole }: { children: React.ReactNode, allowedRole?: string }) => {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/auth" state={{ from: location }} replace />;
  if (allowedRole) {
    const isStaff = ['doctor', 'nurse', 'lab_tech', 'provider'].includes(user.role);
    const isAdmin = user.role === 'admin';
    if (allowedRole === 'patient') return <>{children}</>;
    if (allowedRole === 'provider' || allowedRole === 'staff') {
        if (!isStaff && !isAdmin) return <Navigate to="/terminal" replace />;
    }
    if (allowedRole === 'admin') { if (!isAdmin) return <Navigate to="/terminal" replace />; }
  }
  return <>{children}</>;
};

function AuthPage() {
  const { user, loginWithGoogle, loginWithEmail, registerWithEmail } = useAuth();
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [formData, setFormData] = useState({ 
      name: '', email: '', password: '', role: 'patient', phone: '',
      specialty: 'General Physician', licenseNumber: ''
  });
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
        if (user.role === 'admin') navigate('/admin');
        else if (['provider', 'doctor', 'nurse', 'lab_tech'].includes(user.role)) navigate('/staff');
        else navigate('/patient');
    }
  }, [user, navigate]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authMode === 'login') {
      await loginWithEmail(formData.email, formData.password, formData.role);
    } else {
      await registerWithEmail({ name: formData.name, email: formData.email, pass: formData.password, role: formData.role });
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 flex flex-col items-center justify-center p-6">
        <header className="flex flex-col items-center gap-4 mb-10 text-center">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-20 h-20 bg-violet-600 rounded-[2rem] flex items-center justify-center shadow-2xl">
                <Activity className="text-white w-10 h-10" />
            </motion.div>
            <h1 className="text-5xl font-black text-slate-900 italic">MEDIGO</h1>
            <p className="text-slate-400 text-[10px] uppercase tracking-[0.5em]">Clinical Gateway</p>
        </header>

        <motion.div layout className="w-full max-w-md bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl">
            <div className="flex bg-slate-100 p-1.5 rounded-2xl mb-6">
                <button onClick={() => setAuthMode('login')} className={`flex-1 py-3 text-[10px] font-black uppercase rounded-xl ${authMode === 'login' ? 'bg-white text-violet-600 shadow-sm' : 'text-slate-400'}`}>Login</button>
                <button onClick={() => setAuthMode('signup')} className={`flex-1 py-3 text-[10px] font-black uppercase rounded-xl ${authMode === 'signup' ? 'bg-white text-violet-600 shadow-sm' : 'text-slate-400'}`}>Sign Up</button>
            </div>

            <div className="flex justify-center gap-6 mb-8">
                {[{ id: 'patient', icon: <UserIcon size={14}/>, label: 'User' }, { id: 'doctor', icon: <Stethoscope size={14}/>, label: 'Staff' }, { id: 'admin', icon: <Shield size={14}/>, label: 'Admin' }].map((r) => (
                    <button key={r.id} type="button" onClick={() => setFormData({...formData, role: r.id})} className={`flex flex-col items-center gap-2 transition-all ${formData.role === r.id ? 'opacity-100 scale-110' : 'opacity-30'}`}>
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center border-2 ${formData.role === r.id ? 'bg-violet-600 border-violet-600 text-white' : 'border-slate-200 text-slate-400'}`}>{r.icon}</div>
                        <span className="text-[8px] font-black uppercase tracking-widest">{r.label}</span>
                    </button>
                ))}
            </div>

            <form onSubmit={handleAuth} className="space-y-6">
                {authMode === 'login' ? (
                    <div className="space-y-4">
                        <InputField label="Email" icon={<Mail size={18}/>} value={formData.email} onChange={(v:any) => setFormData({...formData, email: v})} placeholder="ID" />
                        <InputField label="Password" icon={<Lock size={18}/>} value={formData.password} onChange={(v:any) => setFormData({...formData, password: v})} type="password" required={formData.role !== 'admin'} />
                    </div>
                ) : (
                    <div className="space-y-4">
                        <InputField label="Name" icon={<UserIcon size={18}/>} value={formData.name} onChange={(v:any) => setFormData({...formData, name: v})} placeholder="Name" />
                        <InputField label="Email" icon={<Mail size={18}/>} value={formData.email} onChange={(v:any) => setFormData({...formData, email: v})} placeholder="Email" />
                        <InputField label="Password" icon={<Lock size={18}/>} value={formData.password} onChange={(v:any) => setFormData({...formData, password: v})} type="password" />
                    </div>
                )}
                
                <button type="submit" className="w-full py-5 text-white bg-violet-600 rounded-[2rem] text-[11px] font-black uppercase tracking-widest">{authMode === 'login' ? 'Login' : 'Sign Up'}</button>

                <div className="py-6 border-t border-slate-50 mt-4 text-center">
                    <p className="text-[8px] font-black uppercase text-slate-300 tracking-[0.3em] mb-4 italic">MediGo Demo Login</p>
                    <button 
                        type="button" 
                        onClick={() => loginWithEmail('rahul@medigo.com', 'demo123', 'patient')} 
                        className="w-full py-5 bg-cyan-600 text-white rounded-[2rem] text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-cyan-500/30 hover:bg-cyan-700 transition-all active:scale-[0.98] mb-4 flex items-center justify-center gap-3"
                    >
                        <Zap size={16} className="fill-white" /> Quick Demo Access (Rahul Sharma)
                    </button>
                    
                    <div className="flex gap-2">
                        <button type="button" onClick={() => loginWithEmail('drjaga@medigo.com', 'demo123', 'doctor')} className="flex-1 py-3 bg-violet-50 text-violet-600 rounded-xl text-[8px] font-black uppercase">Staff Login</button>
                        <button type="button" onClick={() => loginWithEmail('admin@medigo.com', 'admin123', 'admin')} className="flex-1 py-3 bg-slate-900 text-white rounded-xl text-[8px] font-black uppercase">Admin Login</button>
                    </div>
                </div>
            </form>
        </motion.div>
    </div>
  );
}

function InputField({ label, icon, value, onChange, placeholder, type = "text", required = true }: any) {
    return (
        <div className="space-y-1">
            <label className="text-[9px] font-black uppercase text-slate-400 ml-4 tracking-widest">{label}</label>
            <div className="relative group">
                <div className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-violet-600 transition-colors">{icon}</div>
                <input type={type} required={required} placeholder={placeholder} className="w-full bg-slate-50 border border-slate-100 rounded-[1.5rem] py-4 pl-12 pr-4 text-sm font-bold focus:border-violet-500 outline-none" value={value} onChange={e => onChange(e.target.value)} />
            </div>
        </div>
    );
}

function TerminalPage() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    return (
        <div className="min-h-screen w-full bg-[#f8fafc] flex items-center justify-center p-6">
            <div className="w-full max-w-6xl">
                <header className="flex justify-between items-center mb-16 bg-white p-6 rounded-[3rem] border border-slate-100 shadow-sm">
                    <div className="flex items-center gap-6 px-4">
                        <div className="w-16 h-16 rounded-3xl bg-violet-50 text-violet-600 flex items-center justify-center shadow-inner overflow-hidden">
                            {user.photoURL ? <img src={user.photoURL} className="w-full h-full object-cover" /> : <UserIcon size={32} />}
                        </div>
                        <div>
                            <p className="text-slate-900 font-black text-xl tracking-tight uppercase leading-none">{user.name}</p>
                            <p className="text-violet-500 text-[10px] uppercase font-black tracking-widest mt-1">Role: {user.role}</p>
                        </div>
                    </div>
                    <button onClick={logout} className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase shadow-xl hover:bg-slate-800">Log out</button>
                </header>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                    <RoleCard title="Patient" desc="Book a Service" icon={<UserIcon size={32}/>} onClick={() => navigate('/patient')} color="bg-violet-600" />
                    <RoleCard title="Doctor / Nurse" desc="View Tasks" icon={<Stethoscope size={32}/>} onClick={() => navigate('/staff')} color="bg-cyan-600" />
                    <RoleCard title="Admin" desc="Manage App" icon={<Shield size={32}/>} onClick={() => navigate('/admin')} color="bg-slate-900" />
                </div>
            </div>
        </div>
    );
}

function RoleCard({ title, desc, icon, onClick, color }: any) {
    return (
        <motion.button whileHover={{ y: -10 }} onClick={onClick} className="bg-white border border-slate-100 p-10 rounded-[4rem] text-left group shadow-sm flex flex-col gap-8 transition-shadow hover:shadow-2xl">
            <div className={`w-20 h-20 ${color} rounded-[2rem] flex items-center justify-center text-white shadow-xl shadow-${color.split('-')[1]}-500/20`}>{icon}</div>
            <div>
                <h3 className="text-3xl font-black italic text-slate-900 uppercase">{title}</h3>
                <p className="text-slate-400 text-[11px] font-black uppercase mb-6">{desc}</p>
                <div className="flex items-center gap-2 text-slate-900 font-black text-[10px] uppercase">Open <ArrowRight size={14} /></div>
            </div>
        </motion.button>
    );
}

const DashboardRedirect = () => {
    const { user } = useAuth();
    if (!user) return <Navigate to="/auth" />;
    const roleRoutes: Record<string, string> = { 'admin': '/admin', 'doctor': '/staff', 'nurse': '/staff', 'lab_tech': '/staff', 'provider': '/staff', 'patient': '/patient' };
    return <Navigate to={roleRoutes[user.role] || '/patient'} replace />;
};

export default function App() {
  return (
    <BrowserRouter>
        <AuthProvider>
            <GlobalNavbar />
            <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/terminal" element={<ProtectedRoute><TerminalPage /></ProtectedRoute>} />
                <Route path="/dashboard" element={<ProtectedRoute><DashboardRedirect /></ProtectedRoute>} />
                <Route path="/services" element={<ServicesPage />} />
                <Route path="/track" element={<ProtectedRoute allowedRole="patient"><LiveTrackPage /></ProtectedRoute>} />
                <Route path="/thanks" element={<ThankYouPage />} />
                <Route path="/patient" element={<ProtectedRoute allowedRole="patient"><UserDashboard /></ProtectedRoute>} />
                <Route path="/staff" element={<ProtectedRoute allowedRole="provider"><ProviderDashboard /></ProtectedRoute>} />
                <Route path="/admin" element={<AdminDashboard />} />
            </Routes>
        </AuthProvider>
    </BrowserRouter>
  );
}
