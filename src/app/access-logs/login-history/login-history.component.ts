import { Component, OnDestroy, OnInit } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { AccessLogsService } from 'src/app/services/access-logs/access-logs.service';
import { AuthService } from 'src/app/services/auth.service';
import { BranchesService } from 'src/app/services/branches/branches.service';

const NO_LOCATION: Record<string, string> = {
    pending: 'No answer from the browser',
    denied: 'Not allowed by user',
    unavailable: 'Position not available',
    timeout: 'Took too long',
    unsupported: 'Browser cannot give location',
};

// Every successful login with its IP address and location. Superadmin only
// (the route is restricted, and the server refuses everyone else).
@Component({
    selector: 'app-login-history',
    templateUrl: './login-history.component.html',
    styleUrl: './login-history.component.scss',
})
export class LoginHistoryComponent implements OnInit, OnDestroy {
    companies: { name: string; code: string }[] = [
        { name: 'All companies', code: '' },
    ];
    selectedCompany = '';
    fromDate: Date | null = null;
    toDate: Date | null = null;
    maxDate = new Date();
    search = '';

    rows: any[] = [];
    total = 0;
    first = 0;
    size = 25;
    keepDays = 90;
    loading = false;
    error = '';

    // the superadmin's on / off switch for login tracking
    trackingOn = true;
    trackingLoaded = false;
    trackingBusy = false;
    trackingError = '';
    trackingChangedBy = '';
    trackingChangedAt: string | null = null;

    private request?: Subscription;

    constructor(
        private accessLogs: AccessLogsService,
        private branchService: BranchesService,
        private authService: AuthService
    ) {}

    // superadmin sees every company and owns the tracking switch; an admin sees
    // only their own company (the server decides that, not this page)
    get isSuperAdmin(): boolean {
        return this.authService.getRole() == 'superadmin';
    }

    ngOnInit() {
        if (!this.isSuperAdmin) {
            this.load();
            return;
        }
        this.branchService.getAll({ page: 0, size: 100 }).subscribe({
            next: (res: any) => {
                this.companies = [
                    { name: 'All companies', code: '' },
                    ...res.data.map((item) => ({
                        name: item?.name,
                        code: item?._id,
                    })),
                ];
            },
            error: () => undefined, // the list still works without the filter
        });
        this.loadTracking();
        this.load();
    }

    loadTracking() {
        this.accessLogs.getSettings().subscribe({
            next: (res: any) => this.showTracking(res),
            error: () => {
                this.trackingError = 'Could not read the tracking switch';
            },
        });
    }

    /** the switch was moved: save it, and put it back if the server said no */
    onTrackingChange(enabled: boolean) {
        this.trackingBusy = true;
        this.trackingError = '';
        this.accessLogs.setTracking(enabled).subscribe({
            next: (res: any) => {
                this.showTracking(res);
                this.trackingBusy = false;
            },
            error: (err) => {
                this.trackingOn = !enabled;
                this.trackingBusy = false;
                this.trackingError =
                    err?.error?.message || 'Could not change the tracking switch';
            },
        });
    }

    private showTracking(res: any) {
        this.trackingOn = res?.enabled !== false;
        this.trackingChangedBy = res?.changed_by_name ?? '';
        this.trackingChangedAt = res?.changed_at ?? null;
        this.trackingLoaded = true;
    }

    ngOnDestroy() {
        this.request?.unsubscribe();
    }

    /** a filter changed: start again from the first page */
    applyFilters() {
        this.first = 0;
        this.load();
    }

    onPage(event: { first: number; rows: number }) {
        this.first = event.first;
        this.size = event.rows;
        this.load();
    }

    load() {
        let params = new HttpParams()
            .set('page', String(Math.floor(this.first / this.size)))
            .set('size', String(this.size));
        if (this.selectedCompany) {
            params = params.set('branch', this.selectedCompany);
        }
        if (this.fromDate) {
            params = params.set('from', this.toYmd(this.fromDate));
        }
        if (this.toDate) {
            params = params.set('to', this.toYmd(this.toDate));
        }
        if (this.search.trim()) {
            params = params.set('q', this.search.trim());
        }

        // a slower, older answer must not replace a newer one
        this.request?.unsubscribe();
        this.loading = true;
        this.error = '';
        this.request = this.accessLogs.getAll(params).subscribe({
            next: (res: any) => {
                this.rows = res.data;
                this.total = res.total;
                this.keepDays = res.keepDays ?? this.keepDays;
                this.loading = false;
            },
            error: (err) => {
                this.rows = [];
                this.total = 0;
                this.loading = false;
                this.error =
                    err?.error?.message || 'Could not load the login history';
            },
        });
    }

    hasLocation(row: any): boolean {
        return (
            row.location_status === 'captured' &&
            typeof row.latitude === 'number' &&
            typeof row.longitude === 'number'
        );
    }

    coordinates(row: any): string {
        return `${row.latitude.toFixed(5)}, ${row.longitude.toFixed(5)}`;
    }

    mapUrl(row: any): string {
        return `https://www.google.com/maps?q=${row.latitude},${row.longitude}`;
    }

    noLocation(row: any): string {
        return NO_LOCATION[row.location_status] ?? 'No location';
    }

    /** "Chrome on Windows"; the full browser text is shown on hover */
    device(userAgent: string): string {
        const ua = userAgent || '';
        const pick = (list: [RegExp, string][]) =>
            list.find(([pattern]) => pattern.test(ua))?.[1];
        const browser = pick([
            [/Electron\//, 'Desktop app'],
            [/Edg(A|iOS)?\//, 'Edge'],
            [/OPR\//, 'Opera'],
            [/Firefox\/|FxiOS\//, 'Firefox'],
            [/Chrome\/|CriOS\//, 'Chrome'],
            [/Safari\//, 'Safari'],
        ]);
        const system = pick([
            [/Android/, 'Android'],
            [/iPhone|iPad|iPod/, 'iOS'],
            [/Windows/, 'Windows'],
            [/Mac OS X/, 'Mac'],
            [/Linux/, 'Linux'],
        ]);
        return [browser, system].filter((x) => x).join(' on ') || ua || '-';
    }

    toYmd(date: Date): string {
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
            date.getDate()
        )}`;
    }

    refresh() {
        this.load();
    }
}
