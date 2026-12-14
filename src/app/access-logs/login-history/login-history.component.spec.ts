import { TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { of, Subject, throwError } from 'rxjs';
import { AccessLogsService } from 'src/app/services/access-logs/access-logs.service';
import { AuthService } from 'src/app/services/auth.service';
import { BranchesService } from 'src/app/services/branches/branches.service';
import { AccessLogsModule } from '../access-logs.module';
import { LoginHistoryComponent } from './login-history.component';
import { RouterTestingModule } from '@angular/router/testing';

describe('LoginHistoryComponent', () => {
    let api: any;
    let branches: any;
    let role = 'superadmin';

    const row = (over: any = {}) => ({
        _id: 'L1',
        login_at: '2025-03-10T04:30:00.000Z',
        name: 'Asha K',
        username: 'asha',
        role: 'employee',
        branch_name: 'Alpha',
        ip: '203.0.113.7',
        user_agent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/120 Safari/537.36',
        location_status: 'captured',
        latitude: 23.022505,
        longitude: 72.571362,
        accuracy: 18,
        ...over,
    });

    const create = () => {
        TestBed.configureTestingModule({
            imports: [AccessLogsModule, NoopAnimationsModule, RouterTestingModule],
            providers: [
                { provide: AccessLogsService, useValue: api },
                { provide: BranchesService, useValue: branches },
                { provide: AuthService, useValue: { getRole: () => role } },
            ],
        });
        const fixture = TestBed.createComponent(LoginHistoryComponent);
        fixture.detectChanges();
        return fixture;
    };
    const params = () => api.getAll.calls.mostRecent().args[0];

    beforeEach(() => {
        role = 'superadmin';
        api = jasmine.createSpyObj('AccessLogsService', ['getAll', 'getSettings', 'setTracking']);
        api.getAll.and.returnValue(of({ data: [row()], total: 1, keepDays: 90 }));
        api.getSettings.and.returnValue(of({ enabled: true, changed_by_name: '', changed_at: null }));
        api.setTracking.and.callFake((enabled: boolean) => of({ enabled, changed_by_name: 'Root T', changed_at: '2025-03-10T04:30:00.000Z' }));
        branches = jasmine.createSpyObj('BranchesService', ['getAll']);
        branches.getAll.and.returnValue(of({ data: [{ _id: 'B1', name: 'Alpha' }] }));
    });

    it('shows time in India time, IP, place with map link and device', () => {
        const el: HTMLElement = create().nativeElement;
        const text = el.textContent;
        expect(text).toContain('10/03/2025, 10:00 AM');
        expect(text).toContain('203.0.113.7');
        expect(text).toContain('23.02250, 72.57136');
        expect(text).toContain('within 18 m');
        expect(text).toContain('Chrome on Windows');
        const link = el.querySelector('td a') as HTMLAnchorElement;
        expect(link.href).toBe('https://www.google.com/maps?q=23.022505,72.571362');
        expect(link.rel).toContain('noopener');
    });

    it('says why there is no location, with no map link', () => {
        api.getAll.and.returnValue(
            of({ data: [row({ location_status: 'denied', latitude: null, longitude: null })], total: 1 })
        );
        const el: HTMLElement = create().nativeElement;
        expect(el.textContent).toContain('Not allowed by user');
        expect(el.querySelector('td a')).toBeNull();
    });

    it('has words for every reason', () => {
        const c = create().componentInstance;
        for (const status of ['pending', 'denied', 'unavailable', 'timeout', 'unsupported']) {
            expect(c.noLocation({ location_status: status })).not.toBe('No location');
        }
    });

    it('a position at 0,0 still counts', () => {
        const c = create().componentInstance;
        expect(c.hasLocation(row({ latitude: 0, longitude: 0 }))).toBeTrue();
    });

    it('starts with all companies, page one, and no other filter', () => {
        const c = create().componentInstance;
        expect(c.companies.map((x) => x.name)).toEqual(['All companies', 'Alpha']);
        expect(params().keys().sort()).toEqual(['page', 'size']);
        expect(params().get('page')).toBe('0');
    });

    it('sends the chosen filters and goes back to the first page', () => {
        const c = create().componentInstance;
        c.onPage({ first: 50, rows: 25 });
        expect(params().get('page')).toBe('2');
        c.selectedCompany = 'B1';
        c.fromDate = new Date(2025, 2, 1);
        c.toDate = new Date(2025, 2, 10);
        c.search = '  asha ';
        c.applyFilters();
        expect(params().get('page')).toBe('0');
        expect(params().get('branch')).toBe('B1');
        expect(params().get('from')).toBe('2025-03-01');
        expect(params().get('to')).toBe('2025-03-10');
        expect(params().get('q')).toBe('asha');
    });

    it('an older, slower answer does not replace a newer one', () => {
        const c = create().componentInstance;
        const slow = new Subject();
        api.getAll.and.returnValue(slow);
        c.load();
        api.getAll.and.returnValue(of({ data: [row({ username: 'new' })], total: 1 }));
        c.load();
        slow.next({ data: [row({ username: 'old' })], total: 1 });
        expect(c.rows[0].username).toBe('new');
    });

    it('shows the empty message and a server error', () => {
        api.getAll.and.returnValue(of({ data: [], total: 0 }));
        const fixture = create();
        expect(fixture.nativeElement.textContent).toContain('No logins found.');
        api.getAll.and.returnValue(throwError(() => ({ error: { message: 'Forbidden resource' } })));
        fixture.componentInstance.load();
        fixture.detectChanges();
        expect(fixture.nativeElement.textContent).toContain('Forbidden resource');
        expect(fixture.componentInstance.loading).toBeFalse();
    });

    it('still lists logins if the companies cannot be loaded', () => {
        branches.getAll.and.returnValue(throwError(() => ({ status: 500 })));
        expect(create().componentInstance.rows.length).toBe(1);
    });

    it('names common devices', () => {
        const c = create().componentInstance;
        expect(c.device('Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari')).toBe('Chrome on Android');
        expect(c.device('Mozilla/5.0 (iPhone; CPU iPhone OS 17 like Mac OS X) Safari/604.1')).toBe('Safari on iOS');
        expect(c.device('Mozilla/5.0 (Windows NT 10.0) Chrome/126 Electron/31.3 Safari')).toBe('Desktop app on Windows');
        expect(c.device('Mozilla/5.0 (Windows NT 10.0) Chrome/120 Safari Edg/120')).toBe('Edge on Windows');
        expect(c.device('')).toBe('-');
        expect(c.device('curl/8')).toBe('curl/8');
    });

    describe('tracking switch', () => {
        const text = (f) => (f.nativeElement as HTMLElement).textContent;

        it('shows ON when tracking is on', () => {
            const f = create();
            expect(f.componentInstance.trackingOn).toBeTrue();
            expect(text(f)).toContain('Login tracking is ON');
            expect(f.nativeElement.querySelector('p-inputSwitch')).toBeTruthy();
        });

        it('shows OFF, who changed it and the old-records note when it is off', () => {
            api.getSettings.and.returnValue(of({ enabled: false, changed_by_name: 'Root T', changed_at: '2025-03-10T04:30:00.000Z' }));
            const f = create();
            expect(f.componentInstance.trackingOn).toBeFalse();
            expect(text(f)).toContain('Login tracking is OFF');
            expect(text(f)).toContain('not recorded');
            expect(text(f)).toContain('Root T');
        });

        it('turning it off sends false, turning it on sends true', () => {
            const f = create();
            const c = f.componentInstance;
            c.onTrackingChange(false);
            expect(api.setTracking).toHaveBeenCalledWith(false);
            expect(c.trackingOn).toBeFalse();
            c.onTrackingChange(true);
            expect(api.setTracking).toHaveBeenCalledWith(true);
            expect(c.trackingOn).toBeTrue();
            expect(c.trackingBusy).toBeFalse();
        });

        it('puts the switch back and says why when the server refuses', () => {
            api.setTracking.and.returnValue(throwError(() => ({ error: { message: 'Forbidden resource' } })));
            const f = create();
            const c = f.componentInstance;
            c.trackingOn = false; // the switch was just moved to off
            c.onTrackingChange(false);
            expect(c.trackingOn).toBeTrue();
            expect(c.trackingError).toBe('Forbidden resource');
            expect(c.trackingBusy).toBeFalse();
        });

        it('says so when the switch cannot be read, and does not allow changing it', () => {
            api.getSettings.and.returnValue(throwError(() => ({ status: 500 })));
            const f = create();
            expect(f.componentInstance.trackingLoaded).toBeFalse();
            expect(text(f)).toContain('Could not read the tracking switch');
        });
    });

    describe('as admin (own company only)', () => {
        beforeEach(() => (role = 'admin'));

        it('loads the list, without a company', () => {
            create();
            expect(api.getAll).toHaveBeenCalledTimes(1);
            expect(params().has('branch')).toBeFalse();
        });

        it('has no company filter and does not fetch the companies', () => {
            const el: HTMLElement = create().nativeElement;
            expect(el.querySelector('#company')).toBeNull();
            expect(branches.getAll).not.toHaveBeenCalled();
        });

        it('has no tracking switch and never asks for it', () => {
            const el: HTMLElement = create().nativeElement;
            expect(el.querySelector('.tracking-switch')).toBeNull();
            expect(api.getSettings).not.toHaveBeenCalled();
        });

        it('still shows IP, place and time, and the other filters work', () => {
            const f = create();
            const el: HTMLElement = f.nativeElement;
            expect(el.textContent).toContain('203.0.113.7');
            expect(el.textContent).toContain('23.02250, 72.57136');
            f.componentInstance.search = 'asha';
            f.componentInstance.applyFilters();
            expect(params().get('q')).toBe('asha');
            expect(params().has('branch')).toBeFalse();
        });
    });

    it('superadmin still has the company filter and the switch', () => {
        const el: HTMLElement = create().nativeElement;
        expect(el.querySelector('#company')).toBeTruthy();
        expect(el.querySelector('.tracking-switch')).toBeTruthy();
    });
});
