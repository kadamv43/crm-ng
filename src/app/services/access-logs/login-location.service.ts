import { Injectable } from '@angular/core';
import { AccessLogsService, LoginLocation } from './access-logs.service';

// How long the browser may take to find the position once it is allowed.
export const LOCATION_TIMEOUT_MS = 15000;

// After a login, asks the browser where it is and adds that to the login
// record. It runs in the background: login never waits for it or fails with it.
@Injectable({
    providedIn: 'root',
})
export class LoginLocationService {
    constructor(private accessLogs: AccessLogsService) {}

    capture(accessLogId: string | undefined): void {
        if (!accessLogId) {
            return;
        }
        const send = (location: LoginLocation) =>
            this.accessLogs
                .saveLocation(accessLogId, location)
                .subscribe({ error: () => undefined });

        const geolocation = this.geolocation();
        if (!geolocation) {
            send({ status: 'unsupported' });
            return;
        }
        try {
            geolocation.getCurrentPosition(
                ({ coords }) =>
                    send({
                        status: 'captured',
                        latitude: coords.latitude,
                        longitude: coords.longitude,
                        accuracy: coords.accuracy,
                    }),
                // 1: the person refused, 2: no position, 3: took too long
                (error) =>
                    send({
                        status:
                            error.code === 1
                                ? 'denied'
                                : error.code === 3
                                ? 'timeout'
                                : 'unavailable',
                    }),
                {
                    enableHighAccuracy: true,
                    timeout: LOCATION_TIMEOUT_MS,
                    maximumAge: 60000,
                }
            );
        } catch {
            send({ status: 'unavailable' });
        }
    }

    // Browsers only give a position to https pages (and localhost).
    geolocation(): Geolocation | null {
        return window.isSecureContext && navigator.geolocation
            ? navigator.geolocation
            : null;
    }
}
