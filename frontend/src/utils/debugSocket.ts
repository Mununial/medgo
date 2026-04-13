// File: frontend/src/utils/debugSocket.ts
// Purpose: Real-time Socket.io debugging for provider matching system
// Usage: Import in LiveTrackPage.tsx for development

interface SocketEvent {
  timestamp: string;
  event: string;
  direction: 'sent' | 'received';
  data: any;
}

class SocketDebugger {
  private eventLog: SocketEvent[] = [];
  private maxLogSize = 50;
  private socket: any;

  constructor(socket: any) {
    this.socket = socket;
    this.setupListeners();
  }

  // Setup automatic event logging
  private setupListeners() {
    // All incoming events
    this.interceptIncoming('provider_assigned');
    this.interceptIncoming('provider_location_update');
    this.interceptIncoming('provider_arrived');
    this.interceptIncoming('status_update');
    this.interceptIncoming('no_provider_available');
    this.interceptIncoming('provider_rejected');
    this.interceptIncoming('booking_cancelled');
    this.interceptIncoming('new_service_request');

    // Manual outgoing events
    this.setupOutgoingInterception();
  }

  // Intercept incoming event
  private interceptIncoming(eventName: string) {
    const originalListener = this.socket.on.bind(this.socket);

    this.socket.on(eventName, (data: any) => {
      this.logEvent(eventName, 'received', data);
    });
  }

  // Setup outgoing event interception
  private setupOutgoingInterception() {
    const originalEmit = this.socket.emit.bind(this.socket);

    this.socket.emit = (eventName: string, ...args: any[]) => {
      this.logEvent(eventName, 'sent', args[0] || {});
      return originalEmit(eventName, ...args);
    };
  }

  // Log event with timestamp
  private logEvent(event: string, direction: 'sent' | 'received', data: any) {
    const timestamp = new Date().toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3,
    });

    const logEntry: SocketEvent = { timestamp, event, direction, data };
    this.eventLog.push(logEntry);

    // Trim if exceeds max size
    if (this.eventLog.length > this.maxLogSize) {
      this.eventLog.shift();
    }

    const icon = direction === 'received' ? '📥' : '📤';
    console.log(`${icon} [${timestamp}] ${event}:`, data);
  }

  // Get event log
  getEventLog(limit = 20): SocketEvent[] {
    return this.eventLog.slice(-limit);
  }

  // Print formatted event log
  printEventLog(limit = 20) {
    const events = this.getEventLog(limit);
    console.table(events);
    return events;
  }

  // Get statistics
  getStats() {
    const stats = {
      totalEvents: this.eventLog.length,
      incomingEvents: this.eventLog.filter(e => e.direction === 'received').length,
      outgoingEvents: this.eventLog.filter(e => e.direction === 'sent').length,
      uniqueEvents: new Set(this.eventLog.map(e => e.event)).size,
      eventBreakdown: {} as Record<string, number>,
      directionBreakdown: {
        sent: 0,
        received: 0,
      },
    };

    // Count by event name
    this.eventLog.forEach(e => {
      stats.eventBreakdown[e.event] = (stats.eventBreakdown[e.event] || 0) + 1;
      stats.directionBreakdown[e.direction]++;
    });

    console.log('📊 Socket Statistics:', stats);
    return stats;
  }

  // Find events by name
  findEvents(eventName: string): SocketEvent[] {
    return this.eventLog.filter(e => e.event.includes(eventName));
  }

  // Get events between timestamps
  getEventsBetween(startTime: string, endTime: string): SocketEvent[] {
    return this.eventLog.filter(
      e => e.timestamp >= startTime && e.timestamp <= endTime
    );
  }

  // Export debug state
  exportDebugState() {
    const state = {
      timestamp: new Date().toISOString(),
      eventLog: this.eventLog,
      stats: this.getStats(),
    };

    const jsonString = JSON.stringify(state, null, 2);
    console.log('📋 Current socket debug state:');
    console.log(jsonString);

    return state;
  }

  // Clear log
  clearLog() {
    this.eventLog = [];
    console.log('✨ Socket debug log cleared');
  }

  // Inject helper into window
  static injectGlobal(socket: any) {
    const socketDebug = new SocketDebugger(socket);
    (window as any).socketDebugger = socketDebug;

    console.log(`
    ╔═══════════════════════════════════════════════╗
    ║   SOCKET.IO DEBUG PANEL                       ║
    ╠═══════════════════════════════════════════════╣
    ║ Commands:                                     ║
    ║ 1. window.socketDebugger.getEventLog()       ║
    ║ 2. window.socketDebugger.printEventLog()     ║
    ║ 3. window.socketDebugger.getStats()          ║
    ║ 4. window.socketDebugger.findEvents('name')  ║
    ║ 5. window.socketDebugger.exportDebugState()  ║
    ║ 6. window.socketDebugger.clearLog()          ║
    ╚═══════════════════════════════════════════════╝
    `);

    return socketDebug;
  }
}

// Export for use in React components
export default SocketDebugger;
