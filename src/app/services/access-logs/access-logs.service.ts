import { Injectable } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { HttpService } from '../http.service';

// Not named "login-...": the interceptor sends no token to URLs containing /login.
@Injectable({
    providedIn: 'root',
})
export class AccessLogsService {
    baseUrl = 'access-logs';
    constructor(private httpService: HttpService) {}

    // Login history, superadmin only. params: page, size, branch, q, from, to
    getAll(params?: HttpParams) {
        return this.httpService.get(this.baseUrl, params);
    }

    // The on / off switch for login tracking, superadmin only.
    getSettings() {
        return this.httpService.get(`${this.baseUrl}/settings`);
    }

    setTracking(enabled: boolean) {
        return this.httpService.patch(`${this.baseUrl}/settings`, { enabled });
    }

    saveLocation(id: string, body: LoginLocation) {
        return this.httpService.post(`${this.baseUrl}/${id}/location`, body);
    }
}

export interface LoginLocation {
    status: 'captured' | 'denied' | 'unavailable' | 'timeout' | 'unsupported';
    latitude?: number;
    longitude?: number;
    accuracy?: number;
}
