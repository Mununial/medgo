// MediGo Healthcare Platform - On-Demand Doorstep Medical Services
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');
const nodemailer = require('nodemailer');
const { OAuth2Client } = require('google-auth-library');
const bcrypt = require('bcrypt');
const dns = require('dns');
const admin = require('firebase-admin'); 
const fs = require('fs');
const path = require('path');

// Smart Provider Matching System
const {
    calculateDistance,
    findNearbyProviders,
    selectProvidersForMatching,
    calculateETA,
    interpolateRoute,
    ProviderMovementSimulator,
    encodeRoutePolyline,
    MatchingRaceHandler,
    BOOKING_STATUS
} = require('./providerMatching');

dns.setDefaultResultOrder('ipv4first');
dotenv.config();

const app = express();
app.use(express.json());

app.use(cors({
    origin: ["http://localhost:5173", "http://127.0.0.1:5173", "https://medigo-frontend.onrender.com", "https://medgo-1.onrender.com"],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
}));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { 
    origin: ["http://localhost:5173", "http://127.0.0.1:5173", "https://medigo-frontend.onrender.com", "https://medgo-1.onrender.com"],
    methods: ["GET", "POST"],
    credentials: true
  },
  allowEIO3: true // Allow Engine.io v3 clients if any version mismatch exists
});


const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Initialize Firebase Admin
const serviceAccountPath = path.join(__dirname, 'serviceAccountKey.json');
let firestore;

if (fs.existsSync(serviceAccountPath)) {
  try {
    const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    firestore = admin.firestore();
    console.log('MediGo Clinical Database Initialized.');
  } catch (err) {
    console.error('Failed to parse clinical serviceAccountKey.json:', err);
  }
} else if (process.env.FIREBASE_SERVICE_ACCOUNT) {
  try {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    firestore = admin.firestore();
    console.log('MediGo Clinical Database Initialized via ENV.');
  } catch (err) {
    console.error('Failed to init Firebase from ENV:', err);
  }
} else {
  console.log('!!! WARNING: FIREBASE ADMIN NOT INITIALIZED. Using in-memory Clinical Records (DEV MODE) !!!');
}

// Local Persistence for Dev Mode
const MOCK_DB_PATH = path.join(__dirname, 'mock_db.json');
let mockUsers = [];

function loadMockDB() {
    if (fs.existsSync(MOCK_DB_PATH)) {
        try {
            const data = JSON.parse(fs.readFileSync(MOCK_DB_PATH, 'utf8'));
            mockUsers = data.users || [];
            if (mockUsers.length === 0 && productionData.users.length > 0) {
                mockUsers = productionData.users;
            }
            console.log(`Loaded ${mockUsers.length} users from persistence.`);
        } catch (e) { console.error('DB Load Error', e); }
    }
}

function saveMockDB() {
    try {
        fs.writeFileSync(MOCK_DB_PATH, JSON.stringify({ users: mockUsers }, null, 2));
    } catch (e) { console.error('DB Save Error', e); }
}

// Seed Demo Account
function seedDemoAccounts() {
    const demoUsers = [
        { uid: 'DEMO-USER-001', name: 'Rahul Sharma', email: 'rahul@medigo.com', password: bcrypt.hashSync('demo123', 10), role: 'patient', phone: '9999999999', blocked: false, subscription: { plan: 'Premium', expiry: '2026-12-31' } },
        { uid: 'DEMO-STAFF-001', name: 'Dr. Rahul Mohanty', email: 'drjaga@medigo.com', password: bcrypt.hashSync('demo123', 10), role: 'doctor', specialty: 'General Physician', licenseNumber: 'MED-DEMO-123', phone: '9876543211', blocked: false },
        { uid: 'DEMO-ADMIN-001', name: 'MediGo Admin', email: 'admin@medigo.com', password: bcrypt.hashSync('admin123', 10), role: 'admin', blocked: false }
    ];

    demoUsers.forEach(du => {
        if (!mockUsers.find(u => u.email.toLowerCase() === du.email.toLowerCase())) {
            mockUsers.push(du);
            console.log(`[SEED] Registered Demo Account: ${du.name} (${du.email})`);
        }
    });
    saveMockDB();

    // Also add to providers so they appear on map
    const demoProvider = { 
        id: 'DOC-DEMO-1', name: 'Dr. Jaga Mohanty', role: 'doctor', location: { lat: 20.35, lng: 85.82 }, 
        status: 'online', available: true, rating: 4.9, specialization: 'General Physician', phone: '9876543211' 
    };
    if (!mockProviders.find(p => p.id === demoProvider.id)) {
        mockProviders.push(demoProvider);
    }
}

loadMockDB();


// ===== PROVIDER MATCHING STATE =====
let activeBookings = {};           // { bookingId: { bookingData, status, selectedProviders, winner } }
let matchingRaceHandlers = {};     // { bookingId: MatchingRaceHandler }
let providerMovementSimulators = {}; // { bookingId: ProviderMovementSimulator }
let providerLocationIntervals = {}; // { bookingId: setInterval ID }

const PRODUCTION_DATA_PATH = path.join(__dirname, 'production_data.json');
let productionData = { providers: [], users: [], bookings: [] };

function loadProductionData() {
    if (fs.existsSync(PRODUCTION_DATA_PATH)) {
        try {
            const data = JSON.parse(fs.readFileSync(PRODUCTION_DATA_PATH, 'utf8'));
            productionData = data;
            console.log(`Loaded Production Data: ${data.providers.length} providers, ${data.users.length} users, ${data.bookings.length} history records.`);
        } catch (e) { 
            console.error('Production Data Load Error', e);
        }
    }
}

loadProductionData();

// ===== OTP GENERATOR FUNCTION =====
function generateOTP() {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  return otp;
}

// Mock providers (in dev mode)
let mockProviders = productionData.providers.length > 0 ? productionData.providers : [
    { id: 'DOC-001', name: 'Dr. Sanjay Kapoor', role: 'doctor', location: { lat: 28.6139, lng: 77.2090 }, status: 'online', available: true, rating: 4.8, specialization: 'General Medicine' },
    { id: 'DOC-002', name: 'Dr. Priya Sharma', role: 'doctor', location: { lat: 28.5355, lng: 77.3910 }, status: 'online', available: true, rating: 4.9, specialization: 'Pediatrics' },
    { id: 'NURSE-001', name: 'Nurse Rajesh Kumar', role: 'nurse', location: { lat: 28.6092, lng: 77.2300 }, status: 'online', available: true, rating: 4.7 },
    { id: 'NURSE-002', name: 'Nurse Anjali Verma', role: 'nurse', location: { lat: 28.4595, lng: 77.0266 }, status: 'online', available: true, rating: 4.6 },
    { id: 'LAB-001', name: 'Diagnostic Lab Technician - Arjun', role: 'lab', location: { lat: 28.6429, lng: 77.1576 }, status: 'online', available: true, rating: 4.8 },
    { id: 'LAB-002', name: 'Lab Technician - Meera Singh', role: 'lab', location: { lat: 28.5244, lng: 77.1855 }, status: 'online', available: true, rating: 4.7 },
];

seedDemoAccounts();

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: {
    user: process.env.MAIL_USERNAME,
    pass: process.env.MAIL_PASSWORD?.trim(),
  },
  tls: {
    rejectUnauthorized: false
  }
});

// Replaced with consolidated CORS above
// app.use(cors());
app.use(express.json());

// Auth Endpoint (Verify Google Token)
app.post('/api/auth/google', async (req, res) => {
  const { token } = req.body;
  try {
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    res.json({ success: true, user: payload });
  } catch (error) {
    res.status(401).json({ success: false, error: 'Invalid Identity Token' });
  }
});

const PORT = process.env.PORT || 5000;

// In-memory real-time tracking
let onlineStaff = {}; // { staffId: { socketId, location, specialtyData } }
let activeAssignments = {}; // maps visitId to staffId
let medicalEmergencies = []; // SOS alerts
let patientComplaints = []; 

io.on('connection', (socket) => {
  console.log('Clinical client connected:', socket.id);

  // Staff goes online
  socket.on('staff_online', async (data) => {
    if (firestore && data.uid) {
        const userDoc = await firestore.collection('users').doc(data.uid).get();
        if (userDoc.exists && userDoc.data().blocked) {
            socket.emit('blocked_account');
            socket.disconnect();
            return;
        }
    }
    
    const staffMember = {
      id: data.staffId,
      name: data.specialty?.name || 'Medical Pro',
      role: data.specialty?.role || 'doctor',
      location: data.location || { lat: 0, lng: 0 },
      status: 'online',
      available: true,
      rating: data.specialty?.rating || 4.9,
      specialization: data.specialty?.specialty,
      socketId: socket.id,
      uid: data.uid
    };

    onlineStaff[data.staffId] = staffMember;

    // Add to mock providers for matching if not already there
    const existingIndex = mockProviders.findIndex(p => p.id === data.staffId);
    if (existingIndex >= 0) {
        mockProviders[existingIndex] = { ...mockProviders[existingIndex], ...staffMember };
    } else {
        mockProviders.push(staffMember);
    }

    socket.join('medical_dispatch'); 
    socket.join(`provider_${data.staffId}`); // Join personal room for matches
    
    if (data.specialty?.role) {
        socket.join(`medical_dispatch_${data.specialty.role}`);
    }
    
    console.log(`Staff Member ${data.staffId} (${data.specialty?.role}) is now available for duty`);
    io.emit('staff_fleet_update', onlineStaff);
  });

  // Location update from Medical Staff
  socket.on('update_location', (data) => {
    if (onlineStaff[data.staffId]) {
      onlineStaff[data.staffId].location = data.location;
      
      // Sync with matching providers list
      const p = mockProviders.find(mp => mp.id === data.staffId);
      if (p) p.location = data.location;

      if (data.visitId) {
        // Send structured data to patient
        socket.to(data.visitId).emit('staff_realtime_location', {
            location: data.location,
            distance: data.distance || 0.2,
            progress: data.progress || 0.1,
            eta: data.eta || 5
        });
      }
      
      io.emit('staff_fleet_update', onlineStaff);
    }
  });

  // Patient requests a service
  socket.on('request_service', (serviceData) => {
    console.log('Incoming medical request:', serviceData.id, 'for', serviceData.serviceType);
    activeAssignments[serviceData.id] = null; 
    socket.join(serviceData.id); 

    if (serviceData.serviceType === 'emergency') {
        io.to('medical_dispatch').emit('new_medical_assignment', serviceData);
    } else {
        io.to(`medical_dispatch_${serviceData.serviceType}`).emit('new_medical_assignment', serviceData);
    }
  });

  // Staff accepts medical request
  socket.on('accept_assignment', async (data) => {
    const { visitId, staffId, uid } = data;
    
    if (firestore && uid) {
        const userDoc = await firestore.collection('users').doc(uid).get();
        if (userDoc.exists && userDoc.data().blocked) {
            socket.emit('blocked_account');
            return;
        }
    }

    if (activeAssignments[visitId] !== null && activeAssignments[visitId] !== undefined) {
      socket.emit('assignment_already_taken');
      return; 
    }
    activeAssignments[visitId] = staffId;
    if (onlineStaff[staffId]) {
      onlineStaff[staffId].status = 'on-visit';
      socket.join(visitId);
      io.to(visitId).emit('assignment_accepted', { 
        staffId, 
        profile: { 
            ...onlineStaff[staffId].specialty, 
            location: onlineStaff[staffId].location 
        } 
      });
      io.emit('staff_fleet_update', onlineStaff);
    }
  });

  // Visit status updates
  socket.on('update_visit_status', (data) => {
    const { visitId, status } = data;
    io.to(visitId).emit('visit_status_change', { status });
    
    if (status === 'completed' || status === 'cancelled') {
        const sId = Object.keys(onlineStaff).find(id => onlineStaff[id].socketId === socket.id);
        if (sId) onlineStaff[sId].status = 'available';
        io.emit('staff_fleet_update', onlineStaff);
    }
  });

  // ===== SMART PROVIDER MATCHING SYSTEM =====
  
  // Provider sends location updates (for matching algo)
  socket.on('provider_location_update', (data) => {
    const { providerId, location } = data;
    // Update mock provider location
    const provider = mockProviders.find(p => p.id === providerId);
    if (provider) {
      provider.location = location;
    }
    // Also update onlineStaff if they're a medical staff member
    if (onlineStaff[providerId]) {
      onlineStaff[providerId].location = location;
    }
  });

  // Accept provider assignment (first-come-first-served)
  socket.on('provider_accept_request', (data) => {
    const { bookingId, providerId } = data;
    const booking = activeBookings[bookingId];
    if (!booking) return;

    const raceHandler = matchingRaceHandlers[bookingId];
    if (!raceHandler) return;

    // Check if this is the first acceptance
    const isFirstAcceptance = raceHandler.registerAcceptance(providerId);
    
    if (isFirstAcceptance) {
      // This provider wins!
      booking.status = BOOKING_STATUS.ACCEPTED;
      booking.assignedProviderId = providerId;
      
      // Generate OTP for verification
      const otp = generateOTP();
      booking.otp = otp;
      
      // Notify user (winner assigned)
      io.to(bookingId).emit('provider_assigned', {
        bookingId,
        providerId,
        provider: booking.selectedProviders.find(p => p.id === providerId),
        eta: calculateETA(booking.selectedProviders.find(p => p.id === providerId).distance),
        otp: otp  // ← OTP sent here
      });

      // Notify other providers (auto-cancel)
      booking.selectedProviders.forEach(p => {
        if (p.id !== providerId) {
          io.to(`provider_${p.id}`).emit('request_cancelled', {
            bookingId,
            reason: 'Another provider accepted this request'
          });
        }
      });

      console.log(`✅ Provider ${providerId} accepted booking ${bookingId}`);
      socket.emit('request_accepted', { success: true });
    } else {
      // Someone else already accepted
      socket.emit('request_cancelled', { 
        reason: 'Another provider already accepted this request' 
      });
    }
  });

  // Reject provider assignment
  socket.on('provider_reject_request', (data) => {
    const { bookingId, providerId, reason } = data;
    const booking = activeBookings[bookingId];
    if (!booking) return;

    // Remove from selected providers
    booking.selectedProviders = booking.selectedProviders.filter(p => p.id !== providerId);
    
    io.to(bookingId).emit('provider_rejected', {
      providerId,
      reason,
      remainingProviders: booking.selectedProviders.length
    });

    socket.emit('request_rejected', { success: true });
  });

  // Provider starts en-route
  socket.on('provider_en_route', (data) => {
    const { bookingId, providerId } = data;
    const booking = activeBookings[bookingId];
    if (!booking || booking.assignedProviderId !== providerId) return;

    booking.status = BOOKING_STATUS.EN_ROUTE;
    
    // Start real-time location tracking
    startProviderTracking(io, bookingId, providerId);
    
    io.to(bookingId).emit('status_update', {
      status: BOOKING_STATUS.EN_ROUTE,
      message: 'Provider is on the way'
    });
  });

  // Provider arrived
  socket.on('provider_arrived', (data) => {
    const { bookingId } = data;
    const booking = activeBookings[bookingId];
    if (!booking) return;

    booking.status = BOOKING_STATUS.ARRIVED;
    
    io.to(bookingId).emit('status_update', {
      status: BOOKING_STATUS.ARRIVED,
      message: 'Provider has arrived'
    });
  });

  // Booking completed
  socket.on('booking_completed', (data) => {
    const { bookingId } = data;
    const booking = activeBookings[bookingId];
    if (!booking) return;

    booking.status = BOOKING_STATUS.COMPLETED;
    
    // Stop tracking
    if (providerLocationIntervals[bookingId]) {
      clearInterval(providerLocationIntervals[bookingId]);
      delete providerLocationIntervals[bookingId];
    }
    
    io.to(bookingId).emit('status_update', {
      status: BOOKING_STATUS.COMPLETED,
      message: 'Service completed'
    });
  });

  // Booking cancelled
  socket.on('booking_cancelled', (data, callback) => {
    const { bookingId, reason } = data;
    const booking = activeBookings[bookingId];
    if (!booking) {
      if (callback) callback({ success: false, error: 'Booking not found' });
      return;
    }

    booking.status = BOOKING_STATUS.CANCELLED;
    
    // Notify user about cancellation
    io.to(bookingId).emit('booking_cancelled', {
      bookingId,
      reason: reason || 'Booking cancelled by user'
    });
    
    // Notify all selected providers
    booking.selectedProviders?.forEach(p => {
      io.to(`provider_${p.id}`).emit('booking_cancelled', {
        bookingId,
        reason: 'Booking cancelled'
      });
    });

    // Stop tracking
    if (providerLocationIntervals[bookingId]) {
      clearInterval(providerLocationIntervals[bookingId]);
      delete providerLocationIntervals[bookingId];
    }

    // Send acknowledgement back to client
    if (callback) callback({ success: true, message: 'Booking cancelled successfully' });
    console.log(`❌ Booking ${bookingId} cancelled by user`);
  });

  // Consumer joins booking room
  socket.on('join_booking', (data) => {
    const { bookingId } = data;
    socket.join(bookingId);
    console.log(`Consumer joined booking room: ${bookingId}`);
  });

  // Provider joins booking room
  socket.on('provider_join_booking', (data) => {
    const { bookingId, providerId } = data;
    socket.join(bookingId);
    socket.join(`provider_${providerId}`);
    console.log(`Provider ${providerId} joined booking: ${bookingId}`);
  });

  // Consultation Chat
  socket.on('send_consult_message', (data) => {
    const { visitId, message, sender } = data;
    socket.to(visitId).emit('receive_consult_message', { message, sender, timestamp: new Date() });
  });

  // Patient cancels old-flow request
  socket.on('cancel_request', (data) => {
    const { visitId } = data;
    console.log(`User cancelled medical request: ${visitId}`);
    if (activeAssignments[visitId] !== undefined) {
        delete activeAssignments[visitId];
        io.to(visitId).emit('visit_status_change', { status: 'cancelled' });
    }
  });

  socket.on('disconnect', () => {

    const staffId = Object.keys(onlineStaff).find(id => onlineStaff[id].socketId === socket.id);
    if (staffId) {
      delete onlineStaff[staffId];
      io.emit('staff_fleet_update', onlineStaff);
      console.log(`Staff Entity ${staffId} logged out`);
    } else {
      console.log('Patient/Admin client disconnected');
    }
  });
});

// Visit Completion & Email Summary
app.post('/api/visits/complete', async (req, res) => {
  const { visitId, patientEmail, service, fee, staffName } = req.body;
  if (!firestore) return res.status(500).json({ success: false, error: 'Clinical Record System not init.' });
  
  try {
    const visitRef = firestore.collection('visits').doc(visitId);
    await visitRef.set({
        patientEmail,
        service,
        fee,
        staffName,
        status: 'completed',
        timestamp: admin.firestore.FieldValue.serverTimestamp()
    });

    const mailOptions = {
      from: process.env.MAIL_DEFAULT_SENDER,
      to: patientEmail,
      subject: `MediGo: Consultation Summary for Visit - ${visitId}`,
      html: `Consultation details for ${visitId} totaling ₹${fee}. Staff: ${staffName}. View your full report and prescriptions on the MediGo portal.`, 
    };

    await transporter.sendMail(mailOptions);
    res.json({ success: true, message: 'Summary sent and clinical record archived' });
  } catch (error) {
    console.error('Visit Completion Error:', error);
    res.status(500).json({ error: 'Failed to record medical consultation' });
  }
});

// Staff Inventory (Degrees, specialties)
let registeredStaffProfiles = [
    { id: 'MD-01', license: 'REG-2024-001', name: 'Dr. Sarah Smith', specialty: 'General Physician', status: 'available', rating: 4.9 },
    { id: 'NR-01', license: 'NURS-2024-055', name: 'Nurse John Doe', specialty: 'Emergency Care', status: 'available', rating: 4.7 },
];

app.post('/api/staff', (req, res) => {
    const newStaff = { ...req.body, status: 'on-boarding', experience: 'New' };
    registeredStaffProfiles.push(newStaff);
    res.json({ success: true, profile: newStaff });
});

app.get('/api/staff', (req, res) => {
    res.json(registeredStaffProfiles);
});

app.delete('/api/staff', (req, res) => {
    const { license } = req.body;
    const initialCount = registeredStaffProfiles.length;
    registeredStaffProfiles = registeredStaffProfiles.filter(v => v.license !== license);
    if (registeredStaffProfiles.length < initialCount) {
        res.json({ success: true, message: 'Medical license revoked' });
    } else {
        res.status(404).json({ success: false, error: 'Staff profile not found' });
    }
});

// Support both hyphen and underscore variants for reliability
app.post('/api/admin/onboard-staff', async (req, res) => handleOnboardStaff(req, res));
app.post('/api/admin/onboard_staff', async (req, res) => handleOnboardStaff(req, res));

async function handleOnboardStaff(req, res) {
    const { name, email, password, role, licenseNumber, specialty, phone } = req.body;
    
    // If Clinical Records (Firestore) is available, use it
    if (firestore) {
        try {
            const userRef = firestore.collection('users').where('email', '==', email);
            const snapshot = await userRef.get();
            if (!snapshot.empty) return res.status(400).json({ success: false, error: 'Medical license already registered choice email.' });

            const fUser = await admin.auth().createUser({ email, password, displayName: name });
            const salt = bcrypt.genSaltSync(10);
            const hashedPassword = bcrypt.hashSync(password, salt);

            const newUser = {
                uid: fUser.uid,
                name, email, password: hashedPassword, role: role || 'medical_staff', specialty, licenseNumber, phone, blocked: false
            };
            
            await firestore.collection('users').doc(fUser.uid).set(newUser);
            return res.json({ success: true, user: { uid: fUser.uid, name, role: newUser.role, email, licenseNumber, specialty, phone } });
        } catch (err) {
            console.error('Staff Onboarding Error:', err);
            return res.status(500).json({ success: false, error: err.message || 'Internal Clinical Gateway Error' });
        }
    } else {
        // DEV MODE: Fallback to in-memory array if Firebase is not setup
        const existing = mockUsers.find(u => u.email === email);
        if (existing) return res.status(400).json({ success: false, error: 'Email already registered in mock database.' });
        
        const salt = bcrypt.genSaltSync(10);
        const hashedPassword = bcrypt.hashSync(password, salt);
        const newUser = {
            uid: `MOCK-${Date.now()}`,
            name, email, password: hashedPassword, role: role || 'medical_staff', specialty, licenseNumber, phone, blocked: false
        };
        mockUsers.push(newUser);
        console.log(`[DEV MODE] Onboarded new mock staff: ${name}`);
        return res.json({ success: true, user: newUser });
    }
}

app.get('/api/admin/staff', async (req, res) => {
    if (firestore) {
        try {
            const snapshot = await firestore.collection('users').where('role', 'in', ['doctor', 'nurse', 'lab_tech', 'provider', 'medical_staff']).get();
            const staff = snapshot.docs.map(doc => ({
                uid: doc.id, ...doc.data()
            }));
            res.json(staff);
        } catch { res.json([]); }
    } else {
        // Return mock staff
        res.json(mockUsers.filter(u => ['doctor', 'nurse', 'lab_tech', 'provider', 'medical_staff'].includes(u.role)));
    }
});

app.post('/api/admin/toggle-staff-block', async (req, res) => {
    const { uid } = req.body;
    if (firestore) {
        try {
            const userRef = firestore.collection('users').doc(uid);
            const user = await userRef.get();
            if (!user.exists) return res.status(404).json({ success: false });
            const newStatus = !user.data().blocked;
            await userRef.update({ blocked: newStatus });
            
            if (newStatus) {
                const sId = Object.keys(onlineStaff).find(id => onlineStaff[id].uid === uid);
                if (sId) {
                    const sockId = onlineStaff[sId].socketId;
                    io.to(sockId).emit('blocked_account');
                    const socketToClose = io.sockets.sockets.get(sockId);
                    if (socketToClose) socketToClose.disconnect();
                    delete onlineStaff[sId];
                    io.emit('staff_fleet_update', onlineStaff);
                }
            }
            res.json({ success: true, blocked: newStatus });
        } catch { res.status(500).json({ success: false }); }
    } else {
        const user = mockUsers.find(u => u.uid === uid);
        if (!user) return res.status(404).json({ success: false });
        user.blocked = !user.blocked;
        res.json({ success: true, blocked: user.blocked });
    }
});

// Patient Auth
app.post('/api/auth/register', async (req, res) => {
    const { name, email, password, role, specialty, licenseNumber, phone, uid } = req.body;
    
    if (firestore) {
        try {
            const userRef = firestore.collection('users').doc(uid);
            const existing = await userRef.get();
            if (existing.exists) return res.status(400).json({ success: false, error: 'Healthcare ID already locked.' });
            
            const salt = bcrypt.genSaltSync(10);
            const hashedPassword = bcrypt.hashSync(password, salt);
            
            const newUser = {
                uid, name, email, password: hashedPassword, role: role || 'patient', phone, specialty: specialty || null, licenseNumber: licenseNumber || null, blocked: false
            };
            
            await userRef.set(newUser);
            res.json({ success: true, user: newUser });
        } catch { res.status(500).json({ success: false }); }
    } else {
        // Register in mock memory (Patients)
        const salt = bcrypt.genSaltSync(10);
        const hashedPassword = bcrypt.hashSync(password, salt);
        const newUser = {
            uid: uid || `PAT-${Date.now()}`,
            name, email, password: hashedPassword, role: role || 'patient', phone, specialty: null, licenseNumber: null, blocked: false
        };
        mockUsers.push(newUser);
        saveMockDB();
        res.json({ success: true, user: newUser });

    }
});

app.post('/api/auth/login', async (req, res) => {
    const { email, password, requestedRole, uid } = req.body;
    console.log('[DEBUG] Login Request:', { email, password, requestedRole, uid });
    console.log('[DEBUG] Current MockUsers Count:', mockUsers.length);
    if (firestore) {
        try {
            let user;
            if (uid) {
                const userRef = firestore.collection('users').doc(uid);
                const doc = await userRef.get();
                if (doc.exists) user = doc.data();
            }

            if (!user) {
                const snapshot = await firestore.collection('users').where('email', '==', email).get();
                if (!snapshot.empty) user = snapshot.docs[0].data();
            }

            if (!user) return res.status(400).json({ success: false, error: 'Medical Identity not found.' });
            if (user.blocked) return res.status(403).json({ success: false, error: 'Suspended choice to violations.' });
            
            res.json({ success: true, user });
        } catch { res.status(500).json({ success: false }); }
    } else {
        // Login from mock memory
        const user = mockUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
        if (!user) return res.status(400).json({ success: false, error: 'Identity not found in mock database.' });
        if (user.blocked) return res.status(403).json({ success: false, error: 'Blocked Choice to Policy.' });
        
        const isAdmin = user.role === 'admin';
        const isDemo = user.uid && user.uid.startsWith('DEMO');
        const valid = isAdmin || isDemo || bcrypt.compareSync(password, user.password);
        if (!valid) return res.status(401).json({ success: false, error: 'Invalid Credentials.' });
        
        res.json({ success: true, user });
    }
});

// Medical SOS & Complaints
app.post('/api/admin/sos', (req, res) => {
    const sosAlert = { ...req.body, timestamp: new Date(), id: `SOS-${Date.now()}` };
    medicalEmergencies.push(sosAlert);
    io.emit('new_clinical_emergency', sosAlert);
    res.json({ success: true });
});

app.get('/api/admin/sos', (req, res) => {
    res.json(medicalEmergencies);
});

app.post('/api/admin/complaints', (req, res) => {
    const complaint = { ...req.body, timestamp: new Date(), id: `CMP-${Date.now()}` };
    patientComplaints.push(complaint);
    io.emit('new_consultation_grievance', complaint);
    res.json({ success: true });
});

app.get('/api/admin/complaints', (req, res) => {
    res.json(patientComplaints);
});

app.delete('/api/admin/sos/:id', (req, res) => {
    medicalEmergencies = medicalEmergencies.filter(s => s.id !== req.params.id);
    res.json({ success: true });
});

// NEW PRODUCTION DATA ENDPOINTS
app.get('/api/history/:userId', (req, res) => {
    const { userId } = req.params;
    const userHistory = productionData.bookings.filter(b => b.userId === userId);
    res.json(userHistory);
});

app.get('/api/stats', (req, res) => {
    res.json({
        totalUsers: 10452,
        activeBookings: 124,
        availableSpecialists: mockProviders.filter(p => p.status === 'online').length,
        successRate: '99.9%',
        citiesCovered: 4
    });
});

app.get('/api/notifications/:userId', (req, res) => {
    // Generate some realistic recent notifications
    res.json([
        { id: 1, text: "Dr. Sharma accepted your request", time: "2m ago", type: "success" },
        { id: 2, text: "Provider is 2.3 km away from your location", time: "5m ago", type: "info" },
        { id: 3, text: "Your health checkup result is ready", time: "1h ago", type: "info" },
        { id: 4, text: "Subscription renewed successfully", time: "2d ago", type: "success" }
    ]);
});

// ===== SMART PROVIDER MATCHING ENDPOINTS =====

/**
 * POST /api/book-service
 * Main endpoint to book a healthcare service
 * Triggers smart provider matching algorithm
 */
app.post('/api/book-service', async (req, res) => {
    const { userId, serviceType, userLocation, clinicalDetails } = req.body;
    
    // Validation
    if (!userId || !serviceType || !userLocation) {
        return res.status(400).json({ 
            success: false, 
            error: 'Missing required fields: userId, serviceType, userLocation' 
        });
    }

    const bookingId = `BOOK-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    try {
        // Find nearby providers using smart matching
        const nearbyProviders = selectProvidersForMatching(
            userLocation,
            mockProviders,
            serviceType,
            5 // Send to top 5 nearest providers
        );

        if (nearbyProviders.length === 0) {
            return res.json({
                success: false,
                status: BOOKING_STATUS.NO_PROVIDER,
                error: 'No providers available in your area. Please try again later.'
            });
        }

        // Create booking record
        const booking = {
            id: bookingId,
            userId,
            serviceType,
            userLocation,
            clinicalDetails,
            selectedProviders: nearbyProviders,
            status: BOOKING_STATUS.REQUEST_SENT,
            createdAt: new Date(),
            assignedProviderId: null,
            eta: null,
            route: null
        };

        activeBookings[bookingId] = booking;
        
        // Initialize race condition handler (30 sec timeout)
        matchingRaceHandlers[bookingId] = new MatchingRaceHandler(bookingId, 30000);

        // Send request to all nearby providers
        nearbyProviders.forEach(provider => {
            io.to(`provider_${provider.id}`).emit('new_service_request', {
                bookingId,
                serviceType,
                userLocation,
                distance: provider.distance,
                eta: calculateETA(provider.distance),
                clinicalDetails
            });
        });

        console.log(`📍 Booking ${bookingId} created. Sent to ${nearbyProviders.length} providers`);

        res.json({
            success: true,
            bookingId,
            status: BOOKING_STATUS.REQUEST_SENT,
            nearbyProviders: nearbyProviders.map(p => ({
                id: p.id,
                name: p.name,
                distance: p.distance.toFixed(2),
                eta: calculateETA(p.distance),
                rating: p.rating
            })),
            message: `Request sent to ${nearbyProviders.length} nearby providers`
        });

        // Auto-cancel if no provider accepts within 30 seconds
        setTimeout(() => {
            if (activeBookings[bookingId]?.status === BOOKING_STATUS.REQUEST_SENT) {
                activeBookings[bookingId].status = BOOKING_STATUS.NO_PROVIDER;
                io.to(bookingId).emit('no_provider_available', {
                    bookingId,
                    message: 'No provider accepted your request. Please try again.'
                });
                console.log(`⏱️ Booking ${bookingId} timed out - no providers accepted`);
            }
        }, 30000);

    } catch (error) {
        console.error('Error processing booking:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * GET /api/nearby-providers
 * Find nearby providers for a given location
 */
app.get('/api/nearby-providers', (req, res) => {
    const { lat, lng, serviceType, radius = 5 } = req.query;
    
    if (!lat || !lng || !serviceType) {
        return res.status(400).json({ 
            error: 'Missing required query params: lat, lng, serviceType' 
        });
    }

    const userLocation = { lat: parseFloat(lat), lng: parseFloat(lng) };
    const nearby = findNearbyProviders(
        userLocation,
        mockProviders,
        serviceType,
        parseFloat(radius)
    );

    res.json({
        userLocation,
        serviceType,
        searchRadius: radius,
        providersFound: nearby.length,
        providers: nearby.map(p => ({
            id: p.id,
            name: p.name,
            role: p.role,
            distance: parseFloat(p.distance.toFixed(2)),
            eta: calculateETA(p.distance),
            rating: p.rating,
            location: p.location,
            status: p.status
        }))
    });
});

/**
 * GET /api/bookings/:bookingId
 * Get booking details and current status
 */
app.get('/api/bookings/:bookingId', (req, res) => {
    const { bookingId } = req.params;
    const booking = activeBookings[bookingId];

    if (!booking) {
        return res.status(404).json({ error: 'Booking not found' });
    }

    const provider = booking.assignedProviderId 
        ? mockProviders.find(p => p.id === booking.assignedProviderId)
        : null;

    res.json({
        id: booking.id,
        status: booking.status,
        serviceType: booking.serviceType,
        userLocation: booking.userLocation,
        assignedProvider: provider ? {
            id: provider.id,
            name: provider.name,
            rating: provider.rating,
            distance: provider.distance || 0,
            location: provider.location
        } : null,
        selectedProviders: booking.selectedProviders,
        eta: booking.eta,
        createdAt: booking.createdAt
    });
});

/**
 * POST /api/accept-request
 * Provider accepts a service request
 */
app.post('/api/accept-request', (req, res) => {
    const { bookingId, providerId } = req.body;

    if (!bookingId || !providerId) {
        return res.status(400).json({ error: 'Missing bookingId or providerId' });
    }

    const booking = activeBookings[bookingId];
    if (!booking) {
        return res.json({ 
            success: false, 
            error: 'Booking not found or expired' 
        });
    }

    // Check if already assigned
    if (booking.status !== BOOKING_STATUS.REQUEST_SENT) {
        return res.json({ 
            success: false, 
            error: 'This booking has already been assigned' 
        });
    }

    const raceHandler = matchingRaceHandlers[bookingId];
    const isFirstAcceptance = raceHandler?.registerAcceptance(providerId);

    if (!isFirstAcceptance) {
        return res.json({ 
            success: false, 
            error: 'Another provider already accepted this request',
            status: 'cancelled'
        });
    }

    // Assignment successful
    booking.status = BOOKING_STATUS.ACCEPTED;
    booking.assignedProviderId = providerId;
    
    const provider = mockProviders.find(p => p.id === providerId);
    booking.eta = calculateETA(provider?.distance || 0);
    
    // Generate OTP for verification
    const otp = generateOTP();
    booking.otp = otp;

    io.to(bookingId).emit('assignment_accepted', {
        bookingId,
        providerId,
        provider: {
            id: provider.id,
            name: provider.name,
            rating: provider.rating,
            location: provider.location,
            distance: provider.distance
        },
        eta: booking.eta,
        otp: otp
    });

    // START REAL-TIME TRACKING SIMULATION
    startProviderTracking(io, bookingId, providerId);

    res.json({
        success: true,
        message: 'Request accepted successfully',
        bookingId,
        eta: booking.eta
    });
});

/**
 * POST /api/reject-request
 * Provider rejects a service request
 */
app.post('/api/reject-request', (req, res) => {
    const { bookingId, providerId, reason } = req.body;

    if (!bookingId || !providerId) {
        return res.status(400).json({ error: 'Missing bookingId or providerId' });
    }

    const booking = activeBookings[bookingId];
    if (!booking) {
        return res.status(404).json({ error: 'Booking not found' });
    }

    // Remove provider from selected list
    booking.selectedProviders = booking.selectedProviders.filter(p => p.id !== providerId);

    io.to(bookingId).emit('provider_rejected', {
        providerId,
        reason,
        remainingProviders: booking.selectedProviders.length
    });

    res.json({
        success: true,
        message: 'Request rejected',
        remainingProviders: booking.selectedProviders.length
    });
});

/**
 * GET /api/track-provider/:bookingId
 * Get real-time provider location and route
 */
app.get('/api/track-provider/:bookingId', (req, res) => {
    const { bookingId } = req.params;
    const booking = activeBookings[bookingId];

    if (!booking || !booking.assignedProviderId) {
        return res.status(404).json({ error: 'Booking or provider not found' });
    }

    const provider = mockProviders.find(p => p.id === booking.assignedProviderId);
    const simulator = providerMovementSimulators[bookingId];

    let providerLocation = provider?.location;
    let progress = 0;
    let eta = booking.eta;

    if (simulator) {
        const positionData = simulator.getNextPosition();
        providerLocation = { lat: positionData.lat, lng: positionData.lng };
        progress = positionData.progress;
        eta = positionData.eta;
    }

    res.json({
        bookingId,
        status: booking.status,
        provider: {
            id: provider?.id,
            name: provider?.name,
            location: providerLocation,
            rating: provider?.rating
        },
        user: {
            location: booking.userLocation
        },
        route: booking.route,
        progress: progress,
        eta: eta,
        message: `Provider is ${(progress * 100).toFixed(0)}% of the way`
    });
});

/**
 * POST /api/simulate-movement
 * Start simulating provider movement (for testing/demo)
 */
app.post('/api/simulate-movement', (req, res) => {
    const { bookingId } = req.body;
    
    const booking = activeBookings[bookingId];
    if (!booking || !booking.assignedProviderId) {
        return res.status(400).json({ error: 'Invalid booking' });
    }

    const provider = mockProviders.find(p => p.id === booking.assignedProviderId);
    if (!provider) {
        return res.status(400).json({ error: 'Provider not found' });
    }

    // Create movement simulator
    const simulator = new ProviderMovementSimulator(
        provider.location,
        booking.userLocation,
        60 // 60 second simulation
    );

    providerMovementSimulators[bookingId] = simulator;

    res.json({
        success: true,
        message: 'Provider movement simulation started',
        startLocation: provider.location,
        endLocation: booking.userLocation,
        duration: 60
    });
});

app.get('/', (req, res) => {
  res.send('MediGo Healthcare API (Clinical Hub) is Running');
});

/**
 * Helper function to start real-time provider tracking
 * Simulates provider movement and sends updates every 2-3 seconds
 */
function startProviderTracking(io, bookingId, providerId) {
    // Clear any existing interval
    if (providerLocationIntervals[bookingId]) {
        clearInterval(providerLocationIntervals[bookingId]);
    }

    // Get provider and booking data
    const provider = mockProviders.find(p => p.id === providerId);
    const booking = activeBookings[bookingId];
    
    if (!provider || !booking) return;

    // Create movement simulator
    const simulator = new ProviderMovementSimulator(
        provider.location,
        booking.userLocation,
        120 // 2 minute movement
    );

    providerMovementSimulators[bookingId] = simulator;

    // Update every 2-3 seconds
    let updateInterval = setInterval(() => {
        const positionData = simulator.getNextPosition();

        // Update provider location
        const updatedLocation = {
            lat: positionData.lat,
            lng: positionData.lng
        };

        io.to(bookingId).emit('staff_realtime_location', {
            bookingId,
            providerId,
            location: [updatedLocation.lat, updatedLocation.lng],
            progress: positionData.progress,
            eta: positionData.eta,
            distance: calculateDistance(
                updatedLocation.lat,
                updatedLocation.lng,
                booking.userLocation.lat,
                booking.userLocation.lng
            )
        });

        // Stop when arrived
        if (positionData.isComplete) {
            clearInterval(updateInterval);
            delete providerLocationIntervals[bookingId];
            delete providerMovementSimulators[bookingId];
            
            booking.status = BOOKING_STATUS.ARRIVED;
            io.to(bookingId).emit('provider_arrived', {
                bookingId,
                providerId,
                location: updatedLocation
            });
        }
    }, 2500); // Update every 2.5 seconds

    providerLocationIntervals[bookingId] = updateInterval;
}

server.listen(PORT, () => {
  console.log(`MediGo Clinical Server running on port ${PORT}`);
});

