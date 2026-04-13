import { io } from 'socket.io-client';

import { API_BASE_URL } from './config';

const URL = API_BASE_URL;

export const socket = io(URL, {
    transports: ['websocket', 'polling'], // Explicitly allow both, but prefer websocket
    withCredentials: true,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
});

// Diagnostic listeners
socket.on('connect', () => {
    console.log('✅ Connected to MediGo Clinical Server:', socket.id);
});

socket.on('connect_error', (error) => {
    console.error('❌ Socket Connection Error:', error.message);
});

socket.on('disconnect', (reason) => {
    console.warn('⚠️ Disconnected from server:', reason);
});

export default socket;
