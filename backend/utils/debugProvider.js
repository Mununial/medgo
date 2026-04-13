// File: backend/utils/debugProvider.js
// Purpose: Real-time debugging utilities for provider matching system
// Usage: Import and call in development mode

class ProviderDebugger {
  constructor(io, activeBookings, mockProviders) {
    this.io = io;
    this.activeBookings = activeBookings;
    this.mockProviders = mockProviders;
    this.eventLog = [];
    this.maxLogSize = 100; // Keep last 100 events
  }

  // Log events with timestamp
  log(event, data = {}) {
    const timestamp = new Date().toISOString();
    const logEntry = { timestamp, event, data };
    this.eventLog.push(logEntry);

    // Trim if exceeds max size
    if (this.eventLog.length > this.maxLogSize) {
      this.eventLog.shift();
    }

    console.log(`[${timestamp}] 📍 ${event}:`, data);
  }

  // Simulate provider accepting after delay
  simulateProviderAccept(bookingId, providerId, delayMs = 1000) {
    setTimeout(() => {
      if (this.activeBookings[bookingId]) {
        console.log(`✅ Simulated: Provider ${providerId} accepting booking ${bookingId}`);
        this.io.to(`provider_${providerId}`).emit('request_received', {
          bookingId,
          serviceType: this.activeBookings[bookingId].serviceType,
          userLocation: this.activeBookings[bookingId].userLocation,
        });
      }
    }, delayMs);
  }

  // Simulate provider rejection
  simulateProviderReject(bookingId, providerId, reason = 'Too far') {
    if (this.activeBookings[bookingId]) {
      console.log(`❌ Simulated: Provider ${providerId} rejecting booking ${bookingId}`);
      this.activeBookings[bookingId].rejections.push(providerId);
      this.io.to(`booking_${bookingId}`).emit('provider_rejected', {
        providerId,
        reason,
      });
    }
  }

  // Get all active bookings status
  getBookingsStatus() {
    const status = Object.entries(this.activeBookings).map(([id, booking]) => ({
      bookingId: id,
      status: booking.status,
      providers: booking.providers.length,
      assigned: booking.assignedProvider || 'None',
      createdAt: new Date(booking.createdAt).toLocaleTimeString(),
    }));

    console.table(status);
    return status;
  }

  // Get all online providers
  getProvidersStatus() {
    const status = this.mockProviders.map(provider => ({
      id: provider.id,
      name: provider.name,
      type: provider.type,
      status: provider.status,
      lat: provider.location.lat.toFixed(4),
      lng: provider.location.lng.toFixed(4),
      rating: provider.rating,
    }));

    console.table(status);
    return status;
  }

  // Calculate distance between two providers
  calculateProviderDistance(providerId1, providerId2) {
    const provider1 = this.mockProviders.find(p => p.id === providerId1);
    const provider2 = this.mockProviders.find(p => p.id === providerId2);

    if (!provider1 || !provider2) {
      console.log('⚠️ One or both providers not found');
      return null;
    }

    const R = 6371; // Earth radius in km
    const lat1 = (provider1.location.lat * Math.PI) / 180;
    const lat2 = (provider2.location.lat * Math.PI) / 180;
    const deltaLat = ((provider2.location.lat - provider1.location.lat) * Math.PI) / 180;
    const deltaLng = ((provider2.location.lng - provider1.location.lng) * Math.PI) / 180;

    const a =
      Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    console.log(
      `📏 Distance between ${providerId1} and ${providerId2}: ${distance.toFixed(2)}km`
    );
    return distance;
  }

  // Simulate all providers accepting (for testing race conditions)
  simulateMultipleAccepts(bookingId, delayMs = 500) {
    const booking = this.activeBookings[bookingId];
    if (!booking) {
      console.log('⚠️ Booking not found');
      return;
    }

    booking.providers.forEach((providerId, index) => {
      setTimeout(() => {
        console.log(`⚡ Simulating accept #${index + 1}: ${providerId}`);
        this.simulateProviderAccept(bookingId, providerId, 0);
      }, delayMs * (index + 1));
    });
  }

  // Get event log
  getEventLog(limit = 20) {
    const recentEvents = this.eventLog.slice(-limit);
    console.table(recentEvents);
    return recentEvents;
  }

  // Reset all bookings (dev only)
  resetAllBookings() {
    Object.keys(this.activeBookings).forEach(key => delete this.activeBookings[key]);
    console.log('✨ All bookings cleared');
  }

  // Export current state to JSON
  exportDebugState() {
    const state = {
      timestamp: new Date().toISOString(),
      bookings: this.activeBookings,
      providers: this.mockProviders,
      eventLog: this.eventLog,
    };

    const jsonString = JSON.stringify(state, null, 2);
    console.log('📋 Current debug state:');
    console.log(jsonString);

    // Also create downloadable file
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    console.log(`💾 Download: ${url}`);

    return state;
  }

  // Inject debug panel into browser console
  injectDebugPanel(io) {
    console.log(`
    ╔═══════════════════════════════════════════════╗
    ║   PROVIDER MATCHING DEBUG PANEL               ║
    ╠═══════════════════════════════════════════════╣
    ║ Commands:                                     ║
    ║ 1. window.debugProvider.getBookingsStatus()  ║
    ║ 2. window.debugProvider.getProvidersStatus() ║
    ║ 3. window.debugProvider.getEventLog()        ║
    ║ 4. window.debugProvider.simulateProviderAccept(bookingId, providerId)  ║
    ║ 5. window.debugProvider.simulateMultipleAccepts(bookingId)  ║
    ║ 6. window.debugProvider.exportDebugState()   ║
    ║ 7. window.debugProvider.resetAllBookings()   ║
    ╚═══════════════════════════════════════════════╝
    `);
  }
}

module.exports = ProviderDebugger;
