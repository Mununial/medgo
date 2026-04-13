import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Stethoscope, Activity, FlaskConical, AlertCircle, ArrowRight, ChevronLeft } from 'lucide-react';

export default function ServicesPage() {
    const navigate = useNavigate();

    const services = [
        { id: 'doctor', title: 'Doctor 👨‍⚕️', desc: 'Home visits by expert doctors', icon: <Stethoscope size={32} />, color: 'violet' },
        { id: 'nurse', title: 'Nurse 👩‍⚕️', desc: 'Nursing & home care', icon: <Activity size={32} />, color: 'emerald' },
        { id: 'lab', title: 'Lab Test 🧪', desc: 'Blood test at home', icon: <FlaskConical size={32} />, color: 'purple' },
        { id: 'emergency', title: 'Emergency 🚨', desc: 'Quick medical help', icon: <AlertCircle size={32} />, color: 'rose' }
    ];

    return (
        <div className="min-h-screen bg-slate-50 p-6 lg:p-12">
            <header className="max-w-7xl mx-auto flex items-center justify-between mb-12">
                <button onClick={() => navigate(-1)} className="p-4 bg-white rounded-2xl shadow-sm hover:bg-slate-50 transition-all"><ChevronLeft /></button>
                <button onClick={() => navigate('/dashboard')}><h1 className="text-2xl font-black tracking-tighter uppercase italic hover:text-violet-600 transition-colors">Select Service</h1></button>
                <div className="w-12 h-12 bg-violet-600 rounded-full flex items-center justify-center text-white font-black">M</div>
            </header>

            <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
                {services.map((s, i) => (
                    <motion.button 
                        key={s.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        onClick={() => navigate(`/patient?type=${s.id}`)}
                        className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all text-left flex flex-col items-start gap-6 group"
                    >
                        <div className={`p-6 rounded-[2rem] bg-${s.color}-50 text-${s.color}-600 group-hover:bg-${s.color}-600 group-hover:text-white transition-all`}>{s.icon}</div>
                        <div>
                            <h3 className="text-2xl font-black italic tracking-tighter uppercase text-slate-900 mb-2">{s.title}</h3>
                            <p className="text-slate-400 text-sm font-bold leading-relaxed">{s.desc}</p>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-violet-600 mt-2">Book Now <ArrowRight size={14}/></div>
                    </motion.button>
                ))}
            </div>
        </div>
    );
}
