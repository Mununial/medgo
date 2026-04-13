import { useState, useEffect } from 'react';

export function useGeolocation() {
    const [location, setLocation] = useState<[number, number] | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!("geolocation" in navigator)) {
            setError("Geolocation not supported");
            return;
        }

        const watchId = navigator.geolocation.watchPosition(
            (pos) => {
                setLocation([pos.coords.latitude, pos.coords.longitude]);
                setError(null);
            },
            (err) => {
                setError(err.message);
                // Fallback to Bhubaneswar if permission denied
                if (err.code === 1) {
                    setLocation([20.2961, 85.8245]);
                }
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );

        return () => navigator.geolocation.clearWatch(watchId);
    }, []);

    return { location, error };
}
