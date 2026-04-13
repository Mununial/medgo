import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
    Activity, Stethoscope, ClipboardCheck, ArrowRight, ShieldCheck, 
    Star, Clock, MapPin, Phone, MessageSquare, ChevronRight,
    Zap, Globe, Heart, CheckCircle2, FlaskConical, AlertCircle,
    CheckCircle, Users, Award
} from 'lucide-react';

import { useState, useEffect } from 'react';
import { API_BASE_URL } from '../config';

export default function LandingPage() {
    const navigate = useNavigate();
    const [stats, setStats] = useState({ totalUsers: '10,000+', activeBookings: '120+', availableSpecialists: '45+', successRate: '99.9%' });

    useEffect(() => {
        fetch(`${API_BASE_URL}/api/stats`)
            .then(res => res.json())
            .then(data => {
                setStats({
                    totalUsers: data.totalUsers.toLocaleString() + '+',
                    activeBookings: data.activeBookings + '+',
                    availableSpecialists: data.availableSpecialists + '+',
                    successRate: data.successRate
                });
            })
            .catch(() => {});
    }, []);

    const handleBookNow = (type = 'doctor') => {
        navigate(`/patient?type=${type}`);
    };

    return (
        <div className="min-h-screen bg-white font-sans overflow-x-hidden selection:bg-violet-100 selection:text-violet-600">
            {/* STICKY NAVBAR */}
            <nav className="fixed top-0 left-0 right-0 h-20 bg-white/70 backdrop-blur-2xl z-[1000] border-b border-slate-100/50 flex items-center justify-between px-6 lg:px-20 transition-all duration-300">
                <div className="flex items-center gap-3">
                    <motion.div 
                        whileHover={{ rotate: 15 }}
                        className="w-10 h-10 bg-violet-600 rounded-xl flex items-center justify-center shadow-lg shadow-violet-500/20"
                    >
                        <Activity className="text-white w-6 h-6" />
                    </motion.div>
                    <span className="text-xl font-black tracking-tighter italic lg:text-2xl text-slate-900">MEDIGO</span>
                </div>

                <div className="hidden lg:flex items-center gap-10">
                    {[
                        { name: 'Home', href: '#' },
                        { name: 'Services', href: '#services' },
                        { name: 'About', href: '#about' },
                        { name: 'Contact', href: '#contact' }
                    ].map((item) => (
                        <a key={item.name} href={item.href} className="text-[11px] font-black uppercase tracking-widest text-slate-400 hover:text-violet-600 transition-colors">{item.name}</a>
                    ))}
                </div>

                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/auth')} className="text-[11px] font-black uppercase tracking-widest text-slate-900 border-b-2 border-transparent hover:border-violet-600 transition-all px-2 py-1">Login</button>
                    <button onClick={() => handleBookNow()} className="bg-slate-900 text-white px-8 py-3 rounded-full font-black text-[10px] uppercase tracking-widest shadow-xl shadow-slate-900/10 hover:bg-violet-600 hover:shadow-violet-500/25 active:scale-95 transition-all">Book Now</button>
                </div>
            </nav>

            {/* HERO SECTION */}
            <section className="relative pt-32 lg:pt-48 pb-20 lg:pb-32 px-6 lg:px-20 overflow-hidden">
                {/* Background Blobs */}
                <div className="absolute top-0 right-0 w-[60%] h-[60%] bg-violet-500/5 rounded-full blur-[120px] -z-10 animate-pulse" />
                <div className="absolute bottom-0 left-0 w-[50%] h-[50%] bg-cyan-500/5 rounded-full blur-[100px] -z-10 animate-pulse delay-1000" />

                <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-16 lg:gap-24">
                    <div className="flex-1 text-center lg:text-left z-10">
                        <motion.div 
                            initial={{ opacity: 0, y: 20 }} 
                            animate={{ opacity: 1, y: 0 }} 
                            className="inline-flex items-center gap-2 px-4 py-2 bg-violet-50 border border-violet-100 rounded-full mb-8"
                        >
                            <Zap size={14} className="text-violet-600" />
                            <span className="text-[10px] font-black uppercase tracking-widest text-violet-600">Immediate Clinical Response</span>
                        </motion.div>
                        
                        <motion.h1 
                            initial={{ opacity: 0, y: 20 }} 
                            animate={{ opacity: 1, y: 0 }} 
                            transition={{ delay: 0.1 }}
                            className="text-5xl lg:text-8xl font-black tracking-tighter text-slate-900 leading-[0.9] mb-8 uppercase italic"
                        >
                            Healthcare at Your <br/> <span className="text-violet-600">Doorstep.</span>
                        </motion.h1>
                        
                        <motion.p 
                            initial={{ opacity: 0, y: 20 }} 
                            animate={{ opacity: 1, y: 0 }} 
                            transition={{ delay: 0.2 }}
                            className="text-slate-500 text-lg lg:text-xl font-medium max-w-xl mb-12 lg:mb-16 leading-relaxed"
                        >
                            Book doctors, nurses, and lab tests instantly. Professional clinical care dispatched to your home within minutes.
                        </motion.p>
                        
                        <motion.div 
                            initial={{ opacity: 0, y: 20 }} 
                            animate={{ opacity: 1, y: 0 }} 
                            transition={{ delay: 0.3 }}
                            className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start"
                        >
                            <button 
                                onClick={() => handleBookNow()}
                                className="px-10 py-6 bg-violet-600 text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-2xl shadow-violet-500/30 hover:bg-violet-700 hover:translate-y-[-4px] transition-all flex items-center justify-center gap-3 active:scale-95"
                            >
                                Book Now <ArrowRight size={16} />
                            </button>
                            <button className="px-10 py-6 bg-white border border-slate-200 text-slate-900 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] hover:bg-slate-50 hover:border-slate-300 transition-all active:scale-95">
                                View Pricing
                            </button>
                        </motion.div>

                        <motion.div 
                            initial={{ opacity: 0 }} 
                            animate={{ opacity: 1 }} 
                            transition={{ delay: 0.5 }}
                            className="mt-12 flex items-center gap-8 justify-center lg:justify-start opacity-40 grayscale"
                        >
                            <div className="flex items-center gap-2"><ShieldCheck size={18} /> <span className="text-[9px] font-bold uppercase tracking-widest">ISO Certified</span></div>
                            <div className="flex items-center gap-2"><Award size={18} /> <span className="text-[9px] font-bold uppercase tracking-widest">Award Winning</span></div>
                            <div className="flex items-center gap-2"><Globe size={18} /> <span className="text-[9px] font-bold uppercase tracking-widest">24/7 Service</span></div>
                        </motion.div>
                    </div>

                    <div className="flex-1 relative flex justify-center">
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.9 }} 
                            animate={{ opacity: 1, scale: 1 }} 
                            transition={{ duration: 0.8, ease: "easeOut" }}
                            className="relative z-10 w-full max-w-[550px]"
                        >
                            <div className="relative group">
                                <div className="absolute inset-0 bg-violet-600 rounded-[4rem] rotate-3 opacity-10 group-hover:rotate-6 transition-transform duration-500" />
                                <div className="w-full aspect-[4/5] bg-slate-900 rounded-[4rem] relative overflow-hidden shadow-[0_50px_100px_-20px_rgba(0,0,0,0.2)]">
                                    <img 
                                        src="/nurse-hero.png" 
                                        className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-700" 
                                        alt="Healthcare Professional" 
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent" />
                                </div>
                            </div>
                            
                            {/* Floating Stats */}
                            <motion.div 
                                animate={{ y: [0, -15, 0] }} 
                                transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                                className="absolute -left-8 top-1/4 bg-white/95 backdrop-blur-md p-5 rounded-3xl shadow-2xl z-20 border border-white/50"
                            >
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-violet-50 rounded-2xl flex items-center justify-center text-violet-600"><Users size={24} /></div>
                                    <div>
                                        <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Trusted Patients</p>
                                        <p className="text-xl font-black italic">{stats.totalUsers}</p>
                                    </div>
                                </div>
                            </motion.div>

                            <motion.div 
                                animate={{ y: [0, 15, 0] }} 
                                transition={{ repeat: Infinity, duration: 5, ease: "easeInOut", delay: 1 }}
                                className="absolute -right-8 bottom-1/4 bg-white/95 backdrop-blur-md p-5 rounded-3xl shadow-2xl z-20 border border-white/50"
                            >
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-cyan-50 rounded-2xl flex items-center justify-center text-cyan-600"><CheckCircle size={24} /></div>
                                    <div>
                                        <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Success Rate</p>
                                        <p className="text-xl font-black italic text-cyan-600">{stats.successRate}</p>
                                    </div>
                                </div>
                            </motion.div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* SERVICES SECTION */}
            <section id="services" className="py-24 lg:py-32 bg-slate-50/50 relative">
                <div className="max-w-7xl mx-auto px-6 lg:px-20 text-center">
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="mb-20"
                    >
                        <span className="text-[10px] font-black uppercase tracking-[0.5em] text-violet-600 mb-4 block">Clinical Catalog</span>
                        <h2 className="text-4xl lg:text-7xl font-black tracking-tighter uppercase italic text-slate-900 leading-none">Our Services</h2>
                    </motion.div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                        <ServiceCard 
                            title="Physician Consult" 
                            desc="Expert medical diagnosis and consultation at your doorstep." 
                            icon={<Stethoscope size={32} />} 
                            onClick={() => handleBookNow('doctor')}
                        />
                        <ServiceCard 
                            title="Clinical Nursing" 
                            desc="Post-surgery care, injections, and vital monitoring at home." 
                            icon={<Activity size={32} />} 
                            onClick={() => handleBookNow('nurse')}
                            color="text-emerald-500"
                        />
                        <ServiceCard 
                            title="Diagnostics" 
                            desc="Certified lab technicians for home sample collection." 
                            icon={<FlaskConical size={32} />} 
                            onClick={() => handleBookNow('lab')}
                            color="text-purple-600"
                        />
                        <ServiceCard 
                            title="Emergency" 
                            desc="Rapid response units for immediate clinical intervention." 
                            icon={<AlertCircle size={32} />} 
                            onClick={() => handleBookNow('emergency')}
                            color="text-rose-600"
                        />
                    </div>
                </div>
            </section>

            {/* HOW IT WORKS */}
            <section id="about" className="py-24 lg:py-32 px-6 lg:px-20">
                <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-20">
                    <div className="flex-1">
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                        >
                            <span className="text-[10px] font-black uppercase tracking-[0.5em] text-emerald-600 italic block mb-4">Operating Protocol</span>
                            <h2 className="text-4xl lg:text-7xl font-black tracking-tighter text-slate-900 uppercase italic leading-none mb-12">How MediGo <br/> Operates.</h2>
                            
                            <div className="space-y-12">
                                <Step i="01" title="Initialize Mission" desc="Select your required clinical service and pin your precise doorstep location." />
                                <Step i="02" title="Professional Mapping" desc="Our AI dispatches the nearest verified healthcare professional to your location." />
                                <Step i="03" title="Live Secure Link" desc="Track your medic in real-time and initialize a secure clinical session upon arrival." />
                            </div>
                        </motion.div>
                    </div>
                    
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                        className="flex-1 bg-slate-900 rounded-[4rem] p-12 lg:p-20 text-white relative overflow-hidden group shadow-2xl"
                    >
                        <div className="absolute top-0 right-0 w-64 h-64 bg-violet-500/10 rounded-full blur-[100px] pointer-events-none group-hover:bg-violet-500/20 transition-all duration-700" />
                        <h3 className="text-3xl lg:text-5xl font-black italic tracking-tighter leading-none mb-8">Ready to start <br/> your journey?</h3>
                        <p className="text-slate-400 text-sm font-bold uppercase tracking-widest mb-12 opacity-80 leading-relaxed italic">Join {stats.totalUsers} patients who trust MediGo for their primary healthcare needs.</p>
                        <button 
                            onClick={() => handleBookNow()}
                            className="w-full py-6 bg-white text-slate-900 rounded-[2rem] font-black text-xs uppercase tracking-[0.3em] hover:bg-violet-600 hover:text-white transition-all active:scale-95 shadow-xl"
                        >
                            Initialize Unit Now
                        </button>
                    </motion.div>
                </div>
            </section>

            {/* TESTIMONIALS */}
            <section className="py-24 lg:py-32 bg-violet-600 relative overflow-hidden">
                <div className="absolute inset-0 opacity-10 pointer-events-none">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,#fff_1px,transparent_0)] bg-[length:40px_40px]" />
                </div>
                
                <div className="max-w-7xl mx-auto px-6 lg:px-20 relative z-10">
                    <div className="text-center mb-20">
                         <span className="text-[10px] font-black uppercase tracking-[0.5em] text-white opacity-70 italic block mb-4 font-sans">Vitals & Feedback</span>
                         <h2 className="text-4xl lg:text-7xl font-black tracking-tighter uppercase italic text-white leading-none">Patients Trust Us</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <Review name="Rajiv Verma" role="Patient" review="The fastest medical response I've ever experienced. Highly professional!" />
                        <Review name="Sarah D'Souza" role="Professional" review="As a nurse, this platform allows me to provide care where it's needed most." />
                        <Review name="Anita Roy" role="Patient" review="Excellent lab diagnostics. Home collection was seamless and results were fast." />
                    </div>
                </div>
            </section>

            {/* CONTACT FOOTER */}
            <footer id="contact" className="py-20 lg:py-32 px-6 lg:px-20 bg-white border-t border-slate-100">
                <div className="max-w-7xl mx-auto flex flex-col lg:flex-row justify-between gap-16 lg:gap-32">
                    <div className="flex-1 max-w-sm">
                        <div className="flex items-center gap-3 mb-8">
                            <div className="w-10 h-10 bg-violet-600 rounded-xl flex items-center justify-center shadow-lg shadow-violet-500/20">
                                <Activity className="text-white w-6 h-6" />
                            </div>
                            <span className="text-xl font-black tracking-tighter italic lg:text-2xl text-slate-900">MEDIGO</span>
                        </div>
                        <p className="text-slate-400 text-sm font-bold leading-relaxed mb-8 italic">Precision healthcare dispatching. Licensed, verified, and always ready to serve your doorstep clinical needs.</p>
                        <div className="flex gap-4">
                            {[Globe, MessageSquare, Phone].map((Icon, i) => (
                                <div key={i} className="w-12 h-12 bg-slate-50 text-slate-400 rounded-2xl flex items-center justify-center hover:bg-violet-50 hover:text-violet-600 cursor-pointer transition-all border border-slate-100 hover:border-violet-100">
                                    <Icon size={20}/>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-12 flex-1">
                        <div className="space-y-4">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-900 border-b border-slate-100 pb-2">Mission</h4>
                            {['Emergency', 'Doctors', 'Nurses', 'Labs'].map(link => <p key={link} className="text-[11px] font-bold text-slate-400 hover:text-blue-600 cursor-pointer uppercase transition-colors">{link}</p>)}
                            {['Emergency', 'Doctors', 'Nurses', 'Labs'].map(link => <p key={link} className="text-[11px] font-bold text-slate-400 hover:text-violet-600 cursor-pointer uppercase transition-colors">{link}</p>)}
                        </div>
                        <div className="space-y-4">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-900 border-b border-slate-100 pb-2">Support</h4>
                            {['Help Center', 'Safety', 'Privacy', 'Compliance'].map(link => <p key={link} className="text-[11px] font-bold text-slate-400 hover:text-violet-600 cursor-pointer uppercase transition-colors">{link}</p>)}
                        </div>
                        <div className="space-y-4">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-900 border-b border-slate-100 pb-2">Cities</h4>
                            {['Bhubaneswar', 'Cuttack', 'Puri', 'Patia'].map(link => <p key={link} className="text-[11px] font-bold text-slate-400 hover:text-violet-600 cursor-pointer uppercase transition-colors">{link}</p>)}
                        </div>
                    </div>
                </div>
                <div className="max-w-7xl mx-auto mt-20 pt-8 border-t border-slate-50 flex flex-col md:flex-row justify-between items-center gap-6">
                     <p className="text-[9px] font-black uppercase tracking-[0.5em] text-slate-300 opacity-60 italic">MediGo Clinical OS v.1.0 ● 2026 Code Fusion Legacy</p>
                     <div className="flex gap-8 uppercase text-[9px] font-black text-slate-400 tracking-widest">
                         <span className="hover:text-violet-600 cursor-pointer transition-colors">Terms</span>
                         <span className="hover:text-violet-600 cursor-pointer transition-colors">Privacy</span>
                         <span className="hover:text-violet-600 cursor-pointer transition-colors">License</span>
                     </div>
                </div>
            </footer>
        </div>
    );
}

function ServiceCard({ title, desc, icon, onClick, color = "text-violet-600" }: any) {
    return (
        <motion.div 
            whileHover={{ y: -12, scale: 1.02 }} 
            onClick={onClick}
            className="p-10 bg-white border border-slate-100 rounded-[3rem] shadow-[0_20px_40px_-20px_rgba(0,0,0,0.05)] hover:shadow-[0_40px_80px_-20px_rgba(0,0,0,0.1)] transition-all duration-500 text-left flex flex-col group h-full cursor-pointer relative overflow-hidden"
        >
            <div className="absolute top-0 right-0 w-24 h-24 bg-slate-50 -mr-8 -mt-8 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-500" />
            
            <motion.div 
                className={`w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-8 ${color} group-hover:scale-110 group-hover:bg-white group-hover:shadow-xl transition-all duration-500 z-10`}
            >
                {icon}
            </motion.div>
            
            <h3 className="text-2xl font-black tracking-tighter uppercase italic text-slate-900 mb-4 z-10">{title}</h3>
            <p className="text-slate-400 text-sm font-bold leading-relaxed mb-8 flex-1 z-10">{desc}</p>
            
            <button className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-violet-600 group-hover:gap-4 transition-all z-10">
                Book Service <ChevronRight size={14}/>
            </button>
        </motion.div>
    );
}

function Step({ i, title, desc }: any) {
    return (
        <motion.div 
            whileHover={{ x: 10 }}
            className="flex items-start gap-8 group cursor-default"
        >
            <div className="text-4xl lg:text-6xl font-black italic tracking-tighter text-slate-100 group-hover:text-violet-600 transition-colors opacity-50 group-hover:opacity-100">{i}</div>
            <div>
                <h4 className="text-xl font-black uppercase italic tracking-tighter text-slate-900 mb-2">{title}</h4>
                <p className="text-slate-400 text-[11px] font-black tracking-widest leading-relaxed uppercase opacity-80 italic">{desc}</p>
            </div>
        </motion.div>
    );
}

function Review({ name, role, review }: any) {
    return (
        <motion.div 
            whileHover={{ y: -10 }}
            className="p-10 bg-white/10 backdrop-blur-md rounded-[3rem] border border-white/10 text-white group hover:bg-white hover:text-slate-900 transition-all duration-500"
        >
            <div className="flex text-amber-300 gap-1 mb-6">
                {[1,2,3,4,5].map(s => <Star key={s} size={14} fill="currentColor" />)}
            </div>
            <p className="text-lg font-bold italic leading-relaxed mb-8 opacity-90 group-hover:opacity-100">"{review}"</p>
            <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-2xl group-hover:bg-violet-600 group-hover:text-white transition-all flex items-center justify-center font-black text-lg">{name[0]}</div>
                <div>
                    <p className="text-xs font-black uppercase tracking-widest">{name}</p>
                    <p className="text-[10px] font-bold opacity-40 uppercase tracking-widest">{role}</p>
                </div>
            </div>
        </motion.div>
    );
}
