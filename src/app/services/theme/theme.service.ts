import { Injectable } from '@angular/core';
import { BehaviorSubject, Subject } from 'rxjs';

export type ThemeMode = 'light' | 'dark';

// The folder of each look under assets/layout/styles/theme. index.html picks
// the saved one before the page is drawn, so there is no flash of the wrong one.
export const THEME_FOLDERS: Record<ThemeMode, string> = {
    light: 'vk-light',
    dark: 'lara-dark-teal',
};
export const THEME_KEY = 'themeMode';

// Light or dark look, remembered on this computer (not per user).
@Injectable({
    providedIn: 'root',
})
export class ThemeService {
    readonly mode$ = new BehaviorSubject<ThemeMode>(this.saved());

    /** Fires once the new look is really on screen (screens that read colours
     *  from the theme, like charts, redraw then). */
    readonly applied$ = new Subject<ThemeMode>();

    /** Fires when the person themselves chose a look (not when the server's
     *  saved look was applied at login), so it can be saved for them. */
    readonly userChanged$ = new Subject<ThemeMode>();

    constructor() {
        this.markPage(this.mode);
    }

    get mode(): ThemeMode {
        return this.mode$.value;
    }

    get isDark(): boolean {
        return this.mode === 'dark';
    }

    toggle(): void {
        this.set(this.isDark ? 'light' : 'dark');
    }

    set(mode: ThemeMode, fromServer = false): void {
        if (mode === this.mode) {
            return;
        }
        const previous = this.mode;
        this.mode$.next(mode);
        this.remember(mode);
        this.markPage(mode);
        this.swapStylesheet(
            mode,
            () => {
                this.applied$.next(mode);
                if (!fromServer) {
                    this.userChanged$.next(mode);
                }
            },
            () => {
                // the new look could not be loaded: stay as it was
                this.mode$.next(previous);
                this.remember(previous);
                this.markPage(previous);
            }
        );
    }

    // lets plain CSS tell the looks apart: html.theme-dark (see styles.scss)
    private markPage(mode: ThemeMode): void {
        document.documentElement.classList.toggle('theme-dark', mode === 'dark');
    }

    private saved(): ThemeMode {
        try {
            return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
        } catch {
            return 'light'; // storage blocked
        }
    }

    private remember(mode: ThemeMode): void {
        try {
            localStorage.setItem(THEME_KEY, mode);
        } catch {
            // the look still changes for this visit
        }
    }

    // Loads the new stylesheet next to the old one and removes the old one once
    // it is ready, so the screen never goes unstyled.
    private swapStylesheet(
        mode: ThemeMode,
        onLoaded: () => void,
        onError: () => void
    ): void {
        document.getElementById('theme-css-clone')?.remove(); // a quick second click
        const current = document.getElementById('theme-css') as HTMLLinkElement | null;
        if (!current) {
            onLoaded();
            return;
        }
        const next = current.cloneNode(true) as HTMLLinkElement;
        next.setAttribute(
            'href',
            `assets/layout/styles/theme/${THEME_FOLDERS[mode]}/theme.css`
        );
        next.id = 'theme-css-clone';
        next.addEventListener('load', () => {
            current.remove();
            next.id = 'theme-css';
            onLoaded();
        });
        next.addEventListener('error', () => {
            next.remove();
            onError();
        });
        current.parentNode!.insertBefore(next, current.nextSibling);
    }
}
