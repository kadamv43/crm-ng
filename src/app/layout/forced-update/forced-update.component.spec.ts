import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { ProgressBarModule } from 'primeng/progressbar';
import { AppUpdateService } from 'src/app/services/app-update/app-update.service';
import { AppFooterComponent } from '../app.footer.component';
import { ForcedUpdateComponent } from './forced-update.component';

// A stand-in for the desktop updater: the same calls as preload.js, and the
// same status texts as app.js.
describe('forced update popup', () => {
    let electron: any;
    let say: (message: string) => void;
    let progress: (p: any) => void;
    let fixture: ComponentFixture<ForcedUpdateComponent>;

    const create = () => {
        fixture = TestBed.createComponent(ForcedUpdateComponent);
        fixture.detectChanges();
    };
    const status = (message: string) => {
        say(message);
        fixture.detectChanges();
    };
    const dialog = () => document.querySelector('.p-dialog') as HTMLElement;
    const text = () => dialog()?.textContent ?? '';
    const button = (label: string) =>
        Array.from(dialog()?.querySelectorAll('button') ?? []).find(
            (b) => b.textContent.trim() === label
        ) as HTMLButtonElement;
    const click = (label: string) => {
        button(label).click();
        fixture.detectChanges();
    };

    beforeEach(() => {
        electron = {
            checkForUpdates: jasmine.createSpy('check'),
            installUpdate: jasmine.createSpy('install'),
            getAppVersion: jasmine.createSpy('version').and.resolveTo('1.3.1'),
            onUpdateStatus: jasmine.createSpy('onStatus').and.callFake((cb) => (say = cb)),
            onDownloadProgress: jasmine.createSpy('onProgress').and.callFake((cb) => (progress = cb)),
        };
        (window as any).electron = electron;
        TestBed.configureTestingModule({
            declarations: [ForcedUpdateComponent],
            imports: [CommonModule, NoopAnimationsModule, ButtonModule, DialogModule, ProgressBarModule],
        });
    });

    afterEach(() => {
        fixture?.destroy();
        delete (window as any).electron;
    });

    it('checks as soon as someone is logged in, and shows nothing yet', () => {
        create();
        expect(electron.checkForUpdates).toHaveBeenCalledTimes(1);
        status('Checking for updates...');
        expect(dialog()).toBeNull();
    });

    it('no newer version: no popup', () => {
        create();
        status('No updates available.');
        expect(dialog()).toBeNull();
    });

    it('newer version: a popup that cannot be closed, with progress', () => {
        create();
        status('Update available. Downloading...');
        progress({ percent: 42.7 });
        fixture.detectChanges();
        expect(text()).toContain('new version of CRM is available');
        expect(text()).toContain('42%');
        expect(dialog().querySelector('.p-dialog-header-close')).toBeNull();
        expect(dialog().querySelectorAll('button').length).toBe(0);
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27 } as any));
        TestBed.inject(AppUpdateService).dismiss(); // not allowed while downloading
        fixture.detectChanges();
        expect(dialog()).not.toBeNull();
        expect(document.querySelector('.p-dialog-mask.p-component-overlay')).not.toBeNull();
    });

    it('downloaded: only "Restart and Update", which installs', () => {
        create();
        status('Update available. Downloading...');
        status('Update downloaded. Ready to install.');
        expect(dialog().querySelectorAll('button').length).toBe(1);
        click('Restart and Update');
        expect(electron.installUpdate).toHaveBeenCalledTimes(1);
    });

    it('a late error or progress does not take away a downloaded update', () => {
        create();
        status('Update downloaded. Ready to install.');
        status('Error: network');
        progress({ percent: 3 });
        status('Update available. Downloading...');
        expect(button('Restart and Update')).toBeDefined();
    });

    it('failed check: they can carry on working', () => {
        create();
        status('Error: net::ERR_INTERNET_DISCONNECTED');
        expect(text()).toContain('could not be checked or downloaded');
        click('Continue working');
        expect(dialog()).toBeNull();
    });

    it('failed download: Retry asks again and can finish', () => {
        create();
        status('Update available. Downloading...');
        status('Error: sha512 mismatch');
        click('Retry');
        expect(electron.checkForUpdates).toHaveBeenCalledTimes(2);
        expect(text()).toContain('Checking for the update');
        expect(button('Continue working')).toBeDefined(); // never stuck here
        status('Update available. Downloading...');
        status('Update downloaded. Ready to install.');
        expect(button('Restart and Update')).toBeDefined();
    });

    it('logging out and in again checks again, without doubling the listeners', () => {
        create();
        fixture.destroy();
        create();
        expect(electron.checkForUpdates).toHaveBeenCalledTimes(2);
        expect(electron.onUpdateStatus).toHaveBeenCalledTimes(1);
        expect(electron.onDownloadProgress).toHaveBeenCalledTimes(1);
    });

    it('an update still waiting is shown again after logging in again', () => {
        create();
        status('Update downloaded. Ready to install.');
        fixture.destroy();
        create();
        expect(button('Restart and Update')).toBeDefined();
    });

    it('in a browser nothing happens', () => {
        delete (window as any).electron;
        create();
        expect(dialog()).toBeNull();
        expect(electron.checkForUpdates).not.toHaveBeenCalled();
    });

    it('the footer asks for the version the way the desktop app answers', async () => {
        const footer = new AppFooterComponent({ run: (f) => f() } as any, {} as any, {} as any);
        await footer.getAppVersion();
        expect(footer.appVersion).toBe('1.3.1');
    });
});
