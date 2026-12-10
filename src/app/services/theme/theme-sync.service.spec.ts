import { Subject, of, throwError } from 'rxjs';
import { THEME_KEY, ThemeService } from './theme.service';
import { ThemeSyncService } from './theme-sync.service';

describe('ThemeSyncService', () => {
    let theme: ThemeService;
    let http: any;
    let link: HTMLLinkElement;
    let service: ThemeSyncService;
    const clone = () => document.getElementById('theme-css-clone') as HTMLLinkElement;
    const loaded = () => clone()?.dispatchEvent(new Event('load'));
    const saved = () => http.patch.calls.allArgs().map((a: any[]) => a[1].mode);

    beforeEach(() => {
        localStorage.removeItem(THEME_KEY);
        document.documentElement.classList.remove('theme-dark');
        link = document.createElement('link');
        link.id = 'theme-css';
        link.rel = 'stylesheet';
        document.head.appendChild(link);
        theme = new ThemeService();
        http = { patch: jasmine.createSpy('patch').and.returnValue(of({})) };
        service = new ThemeSyncService(theme, http);
    });
    afterEach(() => {
        document.getElementById('theme-css')?.remove();
        document.getElementById('theme-css-clone')?.remove();
        document.documentElement.classList.remove('theme-dark');
        localStorage.removeItem(THEME_KEY);
    });

    it('saves the look the person chose, once it is on screen', () => {
        theme.toggle();
        expect(http.patch).not.toHaveBeenCalled(); // the new stylesheet is still loading
        loaded();
        expect(http.patch).toHaveBeenCalledOnceWith('users/theme', { mode: 'dark' });
    });

    it('saves every change, last one last', () => {
        theme.toggle(); loaded();
        theme.toggle(); loaded();
        theme.toggle(); loaded();
        expect(saved()).toEqual(['dark', 'light', 'dark']);
    });

    it('does not save a look that failed to load', () => {
        theme.toggle();
        clone().dispatchEvent(new Event('error'));
        expect(http.patch).not.toHaveBeenCalled();
    });

    it('does not save when nothing changed', () => {
        theme.set('light');
        expect(http.patch).not.toHaveBeenCalled();
    });

    it('applies the look saved on the server, without saving it back', () => {
        service.applyFromServer('dark');
        loaded();
        expect(theme.mode).toBe('dark');
        expect(localStorage.getItem(THEME_KEY)).toBe('dark');
        expect(http.patch).not.toHaveBeenCalled();
    });

    it('the server look wins over this computer\'s', () => {
        localStorage.setItem(THEME_KEY, 'dark');
        const other = new ThemeService();
        new ThemeSyncService(other, http);
        expect(other.mode).toBe('dark');
        other.set('light', true);
        loaded();
        expect(other.mode).toBe('light');
    });

    it('a look the server also has already changes nothing', () => {
        service.applyFromServer('light');
        expect(clone()).toBeNull();
        expect(http.patch).not.toHaveBeenCalled();
    });

    it('nothing saved on the server: this computer\'s look stays, and nothing is sent', () => {
        theme.set('dark'); loaded();
        http.patch.calls.reset();
        service.applyFromServer(null);
        service.applyFromServer(undefined);
        expect(theme.mode).toBe('dark');
        expect(http.patch).not.toHaveBeenCalled();
    });

    it('ignores anything that is not a look', () => {
        for (const junk of ['blue', 'DARK', 1, {}, [], '', true]) {
            service.applyFromServer(junk);
        }
        expect(theme.mode).toBe('light');
        expect(clone()).toBeNull();
    });

    it('the look changed by the server can still be changed by the person, and is then saved', () => {
        service.applyFromServer('dark'); loaded();
        theme.toggle(); loaded();
        expect(saved()).toEqual(['light']);
    });

    it('a failed save never breaks anything, and later saves still go through', () => {
        http.patch.and.returnValues(throwError(() => ({ status: 500 })), of({}));
        theme.toggle(); loaded();
        theme.toggle(); loaded();
        expect(theme.mode).toBe('light');
        expect(http.patch).toHaveBeenCalledTimes(2);
    });

    it('saves in order even when an earlier save is slow', () => {
        const first = new Subject<any>();
        http.patch.and.returnValues(first, of({}));
        theme.toggle(); loaded();
        theme.toggle(); loaded();
        expect(http.patch).toHaveBeenCalledTimes(1); // the second waits for the first
        first.next({}); first.complete();
        expect(saved()).toEqual(['dark', 'light']);
    });
});
