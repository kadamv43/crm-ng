import { fakeAsync, tick } from '@angular/core/testing';
import { FormBuilder } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
    let api: any;
    let auth: any;
    let toast: any;
    let router: any;
    let location: any;
    let themeSync: any;
    let component: LoginComponent;

    const reply = {
        accessToken: 'tok',
        expiresAt: '2025-03-10T17:30:00.000Z',
        serverTime: '2025-03-10T04:30:00.000Z',
    };

    beforeEach(() => {
        localStorage.clear();
        api = {
            login: jasmine.createSpy('login').and.returnValue(of(reply)),
            getAuthUserDetails: jasmine
                .createSpy('details')
                .and.returnValue(of({ mobile: '9', role: 'admin', userId: 'U1', branch: { _id: 'B1' } })),
            getAppConfig: jasmine.createSpy('config').and.returnValue(of({ a: 1 })),
        };
        auth = { setSession: jasmine.createSpy('setSession') };
        toast = jasmine.createSpyObj('MessageService', ['add', 'clear']);
        router = jasmine.createSpyObj('Router', ['navigateByUrl']);
        location = jasmine.createSpyObj('LoginLocationService', ['capture']);
        themeSync = jasmine.createSpyObj('ThemeSyncService', ['applyFromServer']);
        component = new LoginComponent({} as any, new FormBuilder(), api, toast, router, auth, location, themeSync);
        component.loginForm.patchValue({ username: 'asha', password: 'pw' });
    });

    afterEach(() => localStorage.clear());

    it('hands the whole login reply to the auth service so it can log out at 11 PM', fakeAsync(() => {
        component.login();
        expect(auth.setSession).toHaveBeenCalledOnceWith(reply);
        tick(2000);
    }));

    it('keeps the session before asking for the user details (they need the token)', fakeAsync(() => {
        const order: string[] = [];
        auth.setSession.and.callFake(() => order.push('session'));
        api.getAuthUserDetails.and.callFake(() => {
            order.push('details');
            return of({ role: 'admin', userId: 'U1', branch: {} });
        });
        component.login();
        expect(order).toEqual(['session', 'details']);
        tick(2000);
    }));

    it('stores the user details and goes to the dashboard', fakeAsync(() => {
        component.login();
        expect(localStorage.getItem('role')).toBe('admin');
        expect(localStorage.getItem('userId')).toBe('U1');
        expect(JSON.parse(localStorage.getItem('branch'))).toEqual({ _id: 'B1' });
        expect(router.navigateByUrl).not.toHaveBeenCalled();
        tick(2000);
        expect(router.navigateByUrl).toHaveBeenCalledWith('/');
        expect(component.loading).toBeFalse();
    }));

    it('asks for the location of this login, after the session is kept', fakeAsync(() => {
        api.login.and.returnValue(of({ ...reply, accessLogId: 'L1' }));
        component.login();
        expect(location.capture).toHaveBeenCalledOnceWith('L1');
        expect(auth.setSession).toHaveBeenCalledBefore(location.capture);
        tick(2000);
    }));

    it('applies the look saved for this person (even none)', fakeAsync(() => {
        api.login.and.returnValue(of({ ...reply, themeMode: 'dark' }));
        component.login();
        expect(themeSync.applyFromServer).toHaveBeenCalledOnceWith('dark');
        tick(2000);
    }));

    it('a login reply from an older server (no look at all) is still fine', fakeAsync(() => {
        component.login();
        expect(themeSync.applyFromServer).toHaveBeenCalledOnceWith(undefined);
        tick(2000);
    }));

    it('a failed login applies no look', () => {
        api.login.and.returnValue(throwError(() => ({ status: 401 })));
        component.login();
        expect(themeSync.applyFromServer).not.toHaveBeenCalled();
    });

    it('a failed login asks for no location', () => {
        api.login.and.returnValue(throwError(() => ({ status: 403, error: {} })));
        component.login();
        expect(location.capture).not.toHaveBeenCalled();
    });

    it('does nothing with an empty form', () => {
        component.loginForm.patchValue({ username: '', password: '' });
        component.login();
        expect(api.login).not.toHaveBeenCalled();
        expect(auth.setSession).not.toHaveBeenCalled();
    });

    it('wrong credentials: no session, a clear message', fakeAsync(() => {
        api.login.and.returnValue(throwError(() => ({ status: 401 })));
        component.login();
        expect(auth.setSession).not.toHaveBeenCalled();
        expect(toast.add.calls.mostRecent().args[0].detail).toBe('Invalid Credentials');
        expect(component.loading).toBeFalse();
        tick(3000);
    }));

    it('an inactive or expired company: no session, shows the server message', () => {
        api.login.and.returnValue(
            throwError(() => ({ status: 403, error: { message: 'Your account is expired' } }))
        );
        component.login();
        expect(auth.setSession).not.toHaveBeenCalled();
        expect(toast.add.calls.mostRecent().args[0].detail).toBe('Your account is expired');
    });
});
