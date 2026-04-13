import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
    Stethoscope, Activity, FlaskConical, AlertCircle, 
    ArrowRight, Clock, MapPin, Pill, Thermometer, User, 
    ChevronRight, Zap
} from 'lucide-react';

interface ServiceDetailsProps {
    type: 'doctor' | 'nurse' | 'lab' | 'emergency';
    onConfirm: (details: any) => void;
    onCancel: () => void;
}

export default function ServiceDetails({ type, onConfirm, onCancel }: ServiceDetailsProps) {
    const [formData, setFormData] = useState<any>({});

    const renderDoctorForm = () => (
        <div className="space-y-6">
            <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Symptoms / Primary Concern</label>
                <textarea 
                    onChange={e => setFormData({...formData, symptoms: e.target.value})}
                    placeholder="Describe patient condition..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:border-violet-500 transition-all min-h-[100px]"
                />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Preferred Time</label>
                    <select 
                        onChange={e => setFormData({...formData, time: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold"
                    >
                        <option>Immediate (STAT)</option>
                        <option>1-2 Hours</option>
                        <option>Evening</option>
                    </select>
                </div>
                <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Visit Type</label>
                    <select 
                        onChange={e => setFormData({...formData, visitType: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold"
                    >
                        <option value="Home Visit">Physical Home Visit</option>
                        <option value="Online Video">Video Consultation</option>
                        <option value="Audio/Chat">Audio / Chat Consult</option>

                    </select>
                </div>
            </div>
        </div>
    );

    const renderNurseForm = () => (
        <div className="space-y-6">
            <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Type of Assistance</label>
                <div className="grid grid-cols-2 gap-2">
                    {['Injection', 'Bandage', 'Elder Care', 'IV Fluids'].map(opt => (
                        <button 
                            key={opt}
                            onClick={() => setFormData({...formData, nurseTask: opt})}
                            className={`p-3 rounded-xl border text-[11px] font-black uppercase transition-all ${formData.nurseTask === opt ? 'bg-violet-600 border-violet-600 text-white shadow-lg shadow-violet-500/20' : 'bg-white border-slate-100 text-slate-400 hover:border-violet-200'}`}
                        >
                            {opt}
                        </button>
                    ))}
                </div>
            </div>
            <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Clinical Duration</label>
                <select 
                    onChange={e => setFormData({...formData, duration: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold"
                >
                    <option>Quick Procedure (&lt; 30m)</option>
                    <option>Standard Care (1 Hr)</option>
                    <option>Extended Watch (4+ Hrs)</option>
                </select>
            </div>
        </div>
    );

    const renderLabForm = () => (
        <div className="space-y-6">
            <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Select Laboratory Profile</label>
                <select 
                    onChange={e => setFormData({...formData, testType: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm font-bold"
                >
                    <option>Complete Blood Count (CBC)</option>
                    <option>Blood Glucose / Sugar</option>
                    <option>Thyroid Profile</option>
                    <option>Liver Function Test (LFT)</option>
                    <option>Kidney Function (KFT)</option>
                </select>
            </div>
            <div className="flex items-center justify-between p-4 bg-amber-50 rounded-2xl border border-amber-100">
                <div className="flex items-center gap-3">
                    <Clock className="text-amber-500" size={18} />
                    <span className="text-[11px] font-black uppercase text-amber-700">Fasting Required?</span>
                </div>
                <button 
                    onClick={() => setFormData({...formData, fasting: !formData.fasting})}
                    className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase transition-all ${formData.fasting ? 'bg-amber-500 text-white' : 'bg-white text-amber-500 border border-amber-200'}`}
                >
                    {formData.fasting ? 'YES' : 'NO'}
                </button>
            </div>
        </div>
    );

    return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8 bg-white p-2">
            <header className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-violet-50 text-violet-600 rounded-2xl flex items-center justify-center">
                        {type === 'doctor' && <Stethoscope size={28} />}
                        {type === 'nurse' && <Activity size={28} />}
                        {type === 'lab' && <FlaskConical size={28} />}
                        {type === 'emergency' && <Zap size={28} className="text-rose-600" />}
                    </div>
                     <div>
                        <h2 className="text-2xl font-black uppercase italic tracking-tighter leading-none">{type} Protocol</h2>
                        <p className="text-[10px] font-black text-violet-600 uppercase tracking-widest mt-1 italic">Configure clinical parameters</p>
                     </div>
                </div>
                <button onClick={onCancel} className="p-3 bg-slate-50 text-slate-400 rounded-full">Close</button>
            </header>

            <div className="py-2">
                {type === 'doctor' && renderDoctorForm()}
                {type === 'nurse' && renderNurseForm()}
                {type === 'lab' && renderLabForm()}
                {type === 'emergency' && (
                    <div className="text-center py-10">
                        <div className="w-20 h-20 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-6">
                            <AlertCircle size={40} className="animate-pulse" />
                        </div>
                        <h3 className="text-xl font-black uppercase tracking-tighter text-slate-900">Highest Priority Dispatch</h3>
                        <p className="text-xs font-bold text-slate-400 uppercase mt-2">Emergency Response Unit will be mobilized instantly.</p>
                    </div>
                )}
            </div>

            <div className="pt-6">
                <button 
                    onClick={() => onConfirm(formData)}
                    className="w-full py-6 bg-slate-900 text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-xl hover:bg-slate-800 transition-all flex items-center justify-center gap-3 active:scale-95"
                >
                    Initialize Clinical Mission <ArrowRight size={16} />
                </button>
            </div>
        </motion.div>
    );
}
