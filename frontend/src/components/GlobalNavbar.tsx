import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ChevronLeft, Home, User } from 'lucide-react';

export default function GlobalNavbar() {
    const navigate = useNavigate();
    const location = useLocation();

    // Hide navbar on some pages to avoid overlap with dashboard-specific menus
    const dashboardPages = ['/', '/auth', '/patient', '/staff', '/track'];
    if (dashboardPages.includes(location.pathname)) return null;

    return (
        <nav className="fixed top-0 left-0 right-0 z-[100] px-6 py-4 flex items-center justify-between pointer-events-none">
            <div className="flex items-center gap-2 pointer-events-auto">
                <button 
                    onClick={() => navigate(-1)}
                    className="p-4 bg-white/80 backdrop-blur-md border border-slate-200 rounded-2xl shadow-xl shadow-slate-900/5 hover:bg-white transition-all active:scale-95 flex items-center gap-2 group"
                >
                    <ChevronLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
                    <span className="text-[10px] font-black uppercase tracking-widest hidden md:inline">Back</span>
                </button>
            </div>

            <div className="flex items-center gap-3 pointer-events-auto">
                <button 
                    onClick={() => navigate('/')}
                    className="p-4 bg-white/80 backdrop-blur-md border border-slate-200 rounded-2xl shadow-xl shadow-slate-900/5 hover:bg-white transition-all active:scale-95 group"
                >
                    <Home size={18} />
                </button>
                <div className="w-12 h-12 bg-violet-600 text-white rounded-2xl flex items-center justify-center font-black italic text-lg shadow-xl shadow-violet-900/20">
                    M
                </div>
            </div>
        </nav>
    );
}
