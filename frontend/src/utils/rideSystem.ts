/**
 * MEDIGO CLINICAL PLANNING SYSTEM
 */

// --- Types ---
export interface Location {
    id: string;
    name: string;
    lat: number;
    lng: number;
}

export interface MedicalAppointment {
    service: string;
    startTime: string; 
    location: Location;
}

export interface VisitPlan {
    destination: string;
    recommendedArrival: string;
    travelTime: number;
    equipmentStatus: {
        isReady: boolean;
        checklist: string[];
    };
    alerts: string[];
    careScore: number;
}

// --- CLINICAL READINESS MODULE ---
export const ClinicalReadinessModule = {
    checkEquipment(staffRole: string): { isReady: boolean; missing: string[] } {
        const required = staffRole === 'doctor' ? ['Stethoscope', 'BP Monitor'] : ['Injection Kit', 'First Aid'];
        return { isReady: true, missing: [] }; 
    }
};

// --- HEALTH SCHEDULE MODULE ---
export const HealthScheduleModule = {
    getNextVisit(schedule: MedicalAppointment[], currentTime: string): MedicalAppointment | null {
        const current = new Date(`2000-01-01T${currentTime}`);
        return schedule
            .filter(c => new Date(`2000-01-01T${c.startTime}`) > current)
            .sort((a, b) => a.startTime.localeCompare(b.startTime))[0] || null;
    },
    calculateTravelWindow(startTime: string, travelTimeMinutes: number, prepMinutes: number = 15): string {
        const start = new Date(`2000-01-01T${startTime}`);
        start.setMinutes(start.getMinutes() - (travelTimeMinutes + prepMinutes));
        return start.toTimeString().slice(0, 5);
    }
};

// --- QUALITY ASSURANCE MODULE ---
export const QAModule = {
    evaluateVisit(vitalsChecked: boolean, checklistDone: boolean): { score: number; notes: string[] } {
        let score = 100;
        const notes = [];
        if (!vitalsChecked) { score -= 20; notes.push('Vitals scan skipped'); }
        if (!checklistDone) { score -= 15; notes.push('Checklist incomplete'); }
        return { score, notes };
    }
};

// --- CLINICAL ALERTS ---
export const ClinicalAlertsModule = {
    generateAlerts(events: { type: string; value: any }[]): string[] {
        const alerts: string[] = [];
        events.forEach(event => {
            if (event.type === 'EMERGENCY_SOS') alerts.push(`🚨 CRITICAL: Immediate response required at Sector ${event.value}.`);
            if (event.type === 'APPOINTMENT_NEAR') alerts.push(`🔔 NOTIFICATION: Prepare for ${event.value} consultation.`);
            if (event.type === 'MEDICATION_RESTOCK') alerts.push(`💊 ALERT: Medication depletion detected.`);
        });
        return alerts;
    }
};

// --- MEDIGO ORCHESTRATOR ---
export const MedicalOrchestrator = {
    async planNextVisit(
        schedule: MedicalAppointment[],
        staffRole: string,
        currentLocation: [number, number],
        currentTime: string
    ): Promise<VisitPlan | null> {
        const nextVisit = HealthScheduleModule.getNextVisit(schedule, currentTime);
        if (!nextVisit) return null;

        const travelTimeMinutes = 15;
        const readiness = ClinicalReadinessModule.checkEquipment(staffRole);

        const eventLog = [{ type: 'APPOINTMENT_NEAR', value: nextVisit.service }];
        const alerts = ClinicalAlertsModule.generateAlerts(eventLog);
        const qa = QAModule.evaluateVisit(true, true);

        return {
            destination: nextVisit.location.name,
            recommendedArrival: HealthScheduleModule.calculateTravelWindow(nextVisit.startTime, travelTimeMinutes),
            travelTime: travelTimeMinutes,
            equipmentStatus: {
                isReady: readiness.isReady,
                checklist: readiness.missing
            },
            alerts,
            careScore: qa.score
        };
    }
};
