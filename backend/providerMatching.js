/**
 * MediGo Smart Provider Matching System
 * Similar to Uber/Swiggy - Real-time matching and tracking
 */

const axios = require('axios');

/**
 * Haversine Formula: Calculate distance between two coordinates
 * Returns distance in kilometers
 */
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    return distance;
}

/**
 * Find all online providers within X km radius and filter by role
 * @param {Object} userLocation - { lat, lng }
 * @param {Array} onlineProviders - Array of provider objects with location
 * @param {String} serviceType - 'doctor' | 'nurse' | 'lab' | 'emergency'
 * @param {Number} radiusKm - Search radius in km (default 5)
 * @returns {Array} - Sorted array of providers by distance
 */
function findNearbyProviders(userLocation, onlineProviders, serviceType, radiusKm = 5000) {
    const nearbyProviders = onlineProviders
        .filter(provider => {
            // Filter by availability and online status
            if (!provider.available || provider.status !== 'online') return false;

            // Filter by role
            if (serviceType !== 'emergency') {
                const roleMap = {
                    'doctor': ['doctor', 'emergency_doctor'],
                    'nurse': ['nurse', 'emergency_nurse'],
                    'lab': ['lab_tech', 'lab_technician']
                };
                if (!roleMap[serviceType]?.includes(provider.role)) return false;
            }

            // Calculate distance
            const distance = calculateDistance(
                userLocation.lat,
                userLocation.lng,
                provider.location.lat,
                provider.location.lng
            );

            return distance <= radiusKm;
        })
        .map(provider => ({
            ...provider,
            distance: calculateDistance(
                userLocation.lat,
                userLocation.lng,
                provider.location.lat,
                provider.location.lng
            )
        }))
        .sort((a, b) => a.distance - b.distance);

    return nearbyProviders;
}

/**
 * Matching Algorithm - Select top N providers to send requests
 * @param {Object} userLocation 
 * @param {Array} onlineProviders 
 * @param {String} serviceType 
 * @param {Number} topN - Number of providers to send request to
 * @returns {Array}
 */
function selectProvidersForMatching(userLocation, onlineProviders, serviceType, topN = 5) {
    const nearby = findNearbyProviders(userLocation, onlineProviders, serviceType);
    return nearby.slice(0, topN).map(p => ({
        id: p.id,
        name: p.name,
        distance: p.distance,
        rating: p.rating,
        location: p.location
    }));
}

/**
 * Calculate ETA (Estimated Time of Arrival) in minutes
 * Simple formula: distance (km) / average speed (km/h) * 60
 * Assumes average speed of 30 km/h for urban healthcare
 */
function calculateETA(distanceKm, avgSpeedKmh = 30) {
    return Math.ceil((distanceKm / avgSpeedKmh) * 60);
}

/**
 * Interpolate points along a route for smooth animation
 * Given a line from A to B, return N intermediate points
 * @param {Object} startPoint - { lat, lng }
 * @param {Object} endPoint - { lat, lng }
 * @param {Number} steps - Number of steps for interpolation
 * @returns {Array} - Array of interpolated coordinates
 */
function interpolateRoute(startPoint, endPoint, steps = 10) {
    const points = [];
    for (let i = 0; i <= steps; i++) {
        const fraction = i / steps;
        points.push({
            lat: startPoint.lat + (endPoint.lat - startPoint.lat) * fraction,
            lng: startPoint.lng + (endPoint.lng - startPoint.lng) * fraction
        });
    }
    return points;
}

/**
 * Simulate provider movement towards user
 * Returns an iterator that yields provider positions
 */
class ProviderMovementSimulator {
    constructor(startLocation, endLocation, durationSeconds = 60) {
        this.start = startLocation;
        this.end = endLocation;
        this.duration = durationSeconds;
        this.startTime = Date.now();
        this.routePoints = interpolateRoute(startLocation, endLocation, 50);
        this.currentIndex = 0;
    }

    /**
     * Get next position in movement
     * Returns { lat, lng, progress (0-1), eta (seconds) }
     */
    getNextPosition() {
        const elapsed = (Date.now() - this.startTime) / 1000;
        const progress = Math.min(elapsed / this.duration, 1);
        
        // Move along interpolated route based on progress
        const pointIndex = Math.floor(progress * (this.routePoints.length - 1));
        const currentPoint = this.routePoints[pointIndex];

        // Calculate remaining distance and ETA
        const distanceToEnd = calculateDistance(
            currentPoint.lat,
            currentPoint.lng,
            this.end.lat,
            this.end.lng
        );
        const eta = calculateETA(distanceToEnd);

        return {
            lat: currentPoint.lat,
            lng: currentPoint.lng,
            progress,
            eta,
            isComplete: progress >= 1
        };
    }
}

/**
 * Format route for Google Maps Polyline Encoding
 * Simple function - stores raw coords for frontend to render
 */
function encodeRoutePolyline(points) {
    // For simplicity, return raw points array
    // Frontend can use libraries like google-map-react or react-leaflet
    return points;
}

/**
 * Race condition handler for multiple provider acceptance
 * Ensures only first acceptance is processed
 */
class MatchingRaceHandler {
    constructor(bookingId, timeoutMs = 30000) {
        this.bookingId = bookingId;
        this.timeoutMs = timeoutMs;
        this.firstAcceptance = null;
        this.allResponses = [];
        this.startTime = Date.now();
    }

    /**
     * Register acceptance attempt
     * Returns true if this is the first acceptance, false otherwise
     */
    registerAcceptance(providerId) {
        if (this.firstAcceptance) {
            return false; // Someone already accepted
        }
        this.firstAcceptance = {
            providerId,
            timestamp: Date.now()
        };
        return true; // First acceptance - proceed
    }

    /**
     * Check if matching has timed out
     */
    isTimedOut() {
        return (Date.now() - this.startTime) > this.timeoutMs;
    }

    /**
     * Get winner
     */
    getWinner() {
        return this.firstAcceptance;
    }
}

/**
 * Status flow in provider matching system
 */
const BOOKING_STATUS = {
    REQUEST_SENT: 'request_sent',
    SEARCHING: 'searching',
    ACCEPTED: 'accepted',
    CONFIRMED: 'confirmed',
    EN_ROUTE: 'en_route',
    ARRIVED: 'arrived',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
    PROVIDER_REJECTED: 'provider_rejected',
    NO_PROVIDER: 'no_provider'
};

module.exports = {
    calculateDistance,
    findNearbyProviders,
    selectProvidersForMatching,
    calculateETA,
    interpolateRoute,
    ProviderMovementSimulator,
    encodeRoutePolyline,
    MatchingRaceHandler,
    BOOKING_STATUS
};
