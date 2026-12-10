import { APP_INITIALIZER } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ThemeService, THEME_KEY } from './services/theme/theme.service';
import { ThemeSyncService } from './services/theme/theme-sync.service';
import { AppModule } from './app.module';

// A light / dark change must be saved even on screens that never asked for the
// sync service: the app module starts it.
describe('AppModule starts the light / dark sync', () => {
    it('lists the sync service as a start-up step', () => {
        const providers = (AppModule as any).ɵinj.providers as any[];
        const step = providers.find((p) => p?.provide === APP_INITIALIZER);
        expect(step).toBeDefined();
        expect(step.deps).toEqual([ThemeSyncService]);
        expect(step.multi).toBeTrue();
    });

    it('once started, a change by the person is sent to the server', () => {
        localStorage.removeItem(THEME_KEY);
        TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
        const link = document.createElement('link');
        link.id = 'theme-css';
        document.head.appendChild(link);
        TestBed.inject(ThemeSyncService); // what the start-up step does
        TestBed.inject(ThemeService).toggle();
        document.getElementById('theme-css-clone')!.dispatchEvent(new Event('load'));
        const request = TestBed.inject(HttpTestingController).expectOne((r) => r.url.endsWith('users/theme'));
        expect(request.request.method).toBe('PATCH');
        expect(request.request.body).toEqual({ mode: 'dark' });
        document.getElementById('theme-css')?.remove();
        document.documentElement.classList.remove('theme-dark');
        localStorage.removeItem(THEME_KEY);
    });
});
