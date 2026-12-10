import { THEME_FOLDERS, THEME_KEY, ThemeService } from './theme.service';

describe('ThemeService', () => {
    let link: HTMLLinkElement;
    const hrefOf = (el: HTMLElement) => (el as HTMLLinkElement).getAttribute('href');
    const folder = (mode: 'light' | 'dark') =>
        `assets/layout/styles/theme/${THEME_FOLDERS[mode]}/theme.css`;
    const current = () => document.getElementById('theme-css') as HTMLLinkElement;
    const clone = () => document.getElementById('theme-css-clone') as HTMLLinkElement;

    beforeEach(() => {
        localStorage.removeItem(THEME_KEY);
        // a stylesheet that "loads" at once, like the real one
        link = document.createElement('link');
        link.id = 'theme-css';
        link.rel = 'stylesheet';
        link.href = folder('light');
        document.head.appendChild(link);
    });

    afterEach(() => {
        document.getElementById('theme-css')?.remove();
        document.getElementById('theme-css-clone')?.remove();
        localStorage.removeItem(THEME_KEY);
    });

    it('starts light when nothing is saved', () => {
        const service = new ThemeService();
        expect(service.mode).toBe('light');
        expect(service.isDark).toBeFalse();
    });

    it('starts dark when dark was saved', () => {
        localStorage.setItem(THEME_KEY, 'dark');
        expect(new ThemeService().isDark).toBeTrue();
    });

    it('anything else saved means light', () => {
        for (const value of ['', 'DARK', 'blue', '{}', 'null']) {
            localStorage.setItem(THEME_KEY, value);
            expect(new ThemeService().mode).toBe('light');
        }
    });

    it('toggling goes dark, remembers it, and a new visit starts dark', () => {
        const service = new ThemeService();
        service.toggle();
        expect(service.mode).toBe('dark');
        expect(localStorage.getItem(THEME_KEY)).toBe('dark');
        expect(new ThemeService().mode).toBe('dark');
    });

    it('toggling twice is back to light', () => {
        const service = new ThemeService();
        service.toggle();
        service.toggle();
        expect(service.mode).toBe('light');
        expect(localStorage.getItem(THEME_KEY)).toBe('light');
    });

    it('tells everyone listening when the look changes', () => {
        const service = new ThemeService();
        const seen: string[] = [];
        service.mode$.subscribe((m) => seen.push(m));
        service.toggle();
        service.toggle();
        expect(seen).toEqual(['light', 'dark', 'light']);
    });

    it('loads the new stylesheet beside the old one, then drops the old one', () => {
        const service = new ThemeService();
        service.set('dark');
        expect(hrefOf(clone())).toBe(folder('dark'));
        expect(current()).toBe(link); // the old one stays until the new one is ready
        clone().dispatchEvent(new Event('load'));
        expect(document.querySelectorAll('#theme-css').length).toBe(1);
        expect(hrefOf(current())).toBe(folder('dark'));
        expect(clone()).toBeNull();
        expect(link.isConnected).toBeFalse();
    });

    it('goes back to light with the light stylesheet', () => {
        const service = new ThemeService();
        service.set('dark');
        clone().dispatchEvent(new Event('load'));
        service.set('light');
        clone().dispatchEvent(new Event('load'));
        expect(hrefOf(current())).toBe(folder('light'));
    });

    it('setting the look it already has does nothing', () => {
        const service = new ThemeService();
        service.set('light');
        expect(clone()).toBeNull();
        expect(localStorage.getItem(THEME_KEY)).toBeNull();
    });

    it('a quick second click does not leave two pending stylesheets', () => {
        const service = new ThemeService();
        service.toggle();
        service.toggle();
        expect(document.querySelectorAll('#theme-css-clone').length).toBe(1);
        expect(service.mode).toBe('light');
    });

    it('if the new stylesheet cannot load, it stays as it was and nothing is saved wrongly', () => {
        const service = new ThemeService();
        service.set('dark');
        clone().dispatchEvent(new Event('error'));
        expect(service.mode).toBe('light');
        expect(localStorage.getItem(THEME_KEY)).toBe('light');
        expect(current()).toBe(link);
        expect(clone()).toBeNull();
    });

    it('still works when there is no stylesheet on the page', () => {
        link.remove();
        const service = new ThemeService();
        expect(() => service.toggle()).not.toThrow();
        expect(service.mode).toBe('dark');
    });

    it('still works when the browser blocks storage', () => {
        spyOn(Storage.prototype, 'getItem').and.throwError('blocked');
        spyOn(Storage.prototype, 'setItem').and.throwError('blocked');
        const service = new ThemeService();
        expect(service.mode).toBe('light');
        expect(() => service.toggle()).not.toThrow();
        expect(service.mode).toBe('dark');
    });
});

describe('ThemeService: page marking and redraw signal', () => {
    const KEY = THEME_KEY;
    const clone = () => document.getElementById('theme-css-clone') as HTMLLinkElement;
    let link: HTMLLinkElement;

    beforeEach(() => {
        localStorage.removeItem(KEY);
        document.documentElement.classList.remove('theme-dark');
        link = document.createElement('link');
        link.id = 'theme-css';
        link.rel = 'stylesheet';
        document.head.appendChild(link);
    });
    afterEach(() => {
        document.getElementById('theme-css')?.remove();
        document.getElementById('theme-css-clone')?.remove();
        document.documentElement.classList.remove('theme-dark');
        localStorage.removeItem(KEY);
    });

    it('marks the page dark and light for plain CSS', () => {
        const service = new ThemeService();
        expect(document.documentElement.classList.contains('theme-dark')).toBeFalse();
        service.set('dark');
        expect(document.documentElement.classList.contains('theme-dark')).toBeTrue();
        service.set('light');
        expect(document.documentElement.classList.contains('theme-dark')).toBeFalse();
    });

    it('a saved dark look marks the page from the start', () => {
        localStorage.setItem(KEY, 'dark');
        new ThemeService();
        expect(document.documentElement.classList.contains('theme-dark')).toBeTrue();
    });

    it('says "applied" only once the new stylesheet has loaded', () => {
        const service = new ThemeService();
        const seen: string[] = [];
        service.applied$.subscribe((m) => seen.push(m));
        service.set('dark');
        expect(seen).toEqual([]);
        clone().dispatchEvent(new Event('load'));
        expect(seen).toEqual(['dark']);
    });

    it('says "applied" at once when there is no stylesheet to wait for', () => {
        link.remove();
        const service = new ThemeService();
        const seen: string[] = [];
        service.applied$.subscribe((m) => seen.push(m));
        service.set('dark');
        expect(seen).toEqual(['dark']);
    });

    it('a stylesheet that fails says nothing and puts the page back', () => {
        const service = new ThemeService();
        const seen: string[] = [];
        service.applied$.subscribe((m) => seen.push(m));
        service.set('dark');
        clone().dispatchEvent(new Event('error'));
        expect(seen).toEqual([]);
        expect(document.documentElement.classList.contains('theme-dark')).toBeFalse();
    });
});
