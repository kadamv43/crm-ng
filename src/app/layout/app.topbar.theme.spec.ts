import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { AppTopBarComponent } from './app.topbar.component';
import { LayoutService } from './service/app.layout.service';
import { AuthService } from '../services/auth.service';
import { UserLeadsService } from '../services/user-leads/user-leads.service';
import { THEME_KEY, ThemeService } from '../services/theme/theme.service';

// The dark / light button in the top right corner.
describe('topbar: dark and light button', () => {
    const create = () => {
        TestBed.configureTestingModule({
            declarations: [AppTopBarComponent],
            imports: [ReactiveFormsModule, RouterTestingModule],
            providers: [
                { provide: LayoutService, useValue: { state: {}, onMenuToggle() {}, showProfileSidebar() {} } },
                { provide: AuthService, useValue: { logout() {} } },
                { provide: UserLeadsService, useValue: {} },
            ],
            schemas: [NO_ERRORS_SCHEMA],
        });
        const fixture = TestBed.createComponent(AppTopBarComponent);
        fixture.detectChanges();
        return fixture;
    };
    const button = (f: any) => f.nativeElement.querySelector('.layout-topbar-menu .theme-toggle') as HTMLButtonElement;

    beforeEach(() => localStorage.removeItem(THEME_KEY));
    afterEach(() => localStorage.removeItem(THEME_KEY));

    it('is in the top right menu, next to Profile, and offers dark first', () => {
        const f = create();
        const menu = f.nativeElement.querySelector('.layout-topbar-menu');
        const buttons = Array.from(menu.querySelectorAll('button')) as HTMLElement[];
        expect(buttons.length).toBe(2);
        expect(buttons[0]).toBe(button(f));
        expect(button(f).textContent).toContain('Dark mode');
        expect(button(f).querySelector('i').className).toContain('pi-moon');
        expect(button(f).title).toBe('Switch to dark mode');
    });

    it('pressing it goes dark and the button then offers light', () => {
        const f = create();
        button(f).click();
        f.detectChanges();
        expect(TestBed.inject(ThemeService).isDark).toBeTrue();
        expect(button(f).textContent).toContain('Light mode');
        expect(button(f).querySelector('i').className).toContain('pi-sun');
        expect(button(f).getAttribute('aria-label')).toBe('Switch to light mode');
    });

    it('pressing it again goes back to light', () => {
        const f = create();
        button(f).click();
        button(f).click();
        f.detectChanges();
        expect(TestBed.inject(ThemeService).isDark).toBeFalse();
        expect(button(f).textContent).toContain('Dark mode');
    });

    it('opens already showing dark when dark was saved', () => {
        localStorage.setItem(THEME_KEY, 'dark');
        const f = create();
        expect(button(f).textContent).toContain('Light mode');
    });
});
