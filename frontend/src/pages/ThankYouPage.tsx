import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { CheckCircle, Home, Heart, Share2, ArrowRight } from 'lucide-react';

export default function ThankYouPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const { visitId, serviceType, providerName } = location.state || { 
        visitId: 'MED-' + Math.floor(Math.random() * 100000),
        serviceType: 'Medical Service',
        providerName: 'MediGo Professional'
    };

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 bg-gradient-to-br from-slate-50 to-blue-50/30">
            <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="max-w-md w-full bg-white rounded-[3rem] p-10 shadow-2xl shadow-blue-500/10 text-center border border-white/20 relative overflow-hidden"
            >
                {/* Decorative Elements */}
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 via-emerald-500 to-blue-500" />
                
                <div className="w-24 h-24 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner ring-8 ring-emerald-50/50">
                    <CheckCircle size={48} />
                </div>

                <h1 className="text-4xl font-black italic tracking-tighter uppercase text-slate-900 mb-4 leading-none">
                    Mission <br /> Accomplished
                </h1>
                
                <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] mb-8">
                    Healthcare has been delivered to your doorstep.
                </p>

                <div className="bg-slate-50 rounded-[2rem] p-6 mb-8 border border-slate-100 space-y-4">
                    <div className="flex justify-between items-center text-xs">
                        <span className="font-black text-slate-400 uppercase tracking-widest">Protocol</span>
                        <span className="font-extrabold text-slate-900 uppercase italic tracking-tighter">{serviceType}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                        <span className="font-black text-slate-400 uppercase tracking-widest">ID Reference</span>
                        <span className="font-extrabold text-blue-600 font-mono tracking-tighter">{visitId}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                        <span className="font-black text-slate-400 uppercase tracking-widest">Provider</span>
                        <span className="font-extrabold text-slate-900 uppercase tracking-tighter">{providerName}</span>
                    </div>
                    <div className="pt-4 border-t border-slate-200 flex justify-between items-center">
                        <span className="text-[10px] font-black uppercase text-emerald-600 tracking-widest">Status</span>
                        <div className="px-3 py-1 bg-emerald-500 text-white text-[9px] font-black uppercase rounded-full tracking-widest">Verified Fee Paid</div>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                    <button 
                        onClick={() => navigate('/services')}
                        className="p-4 bg-white border border-slate-200 text-slate-400 hover:text-blue-600 hover:border-blue-200 rounded-2xl transition-all flex flex-col items-center gap-2 group"
                    >
                        <Heart className="group-hover:scale-110 transition-transform" />
                        <span className="text-[9px] font-black uppercase tracking-widest">Book Again</span>
                    </button>
                    <button 
                        onClick={() => {}} 
                        className="p-4 bg-white border border-slate-200 text-slate-400 hover:text-blue-600 hover:border-blue-200 rounded-2xl transition-all flex flex-col items-center gap-2 group"
                    >
                        <Share2 className="group-hover:scale-110 transition-transform" />
                        <span className="text-[9px] font-black uppercase tracking-widest">Share Receipt</span>
                    </button>
                </div>

                <button 
                    onClick={() => navigate('/dashboard')}
                    className="w-full py-6 bg-slate-900 text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.3em] shadow-xl hover:bg-blue-600 transition-all flex items-center justify-center gap-3 active:scale-95 group"
                >
                    Return to Mission Hub <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </button>

                <div className="mt-8 flex items-center justify-center gap-2 opacity-30">
                    <div className="w-1.5 h-1.5 bg-slate-400 rounded-full" />
                    <div className="w-1.5 h-1.5 bg-slate-400 rounded-full" />
                    <div className="w-1.5 h-1.5 bg-slate-400 rounded-full" />
                </div>
            </motion.div>
        </div>
    );
}
