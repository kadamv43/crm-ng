import { Injectable, NgZone } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type UpdatePhase =
    | 'none' // nothing to show
    | 'checking' // asked again after a failure
    | 'downloading'
    | 'ready' // downloaded, waiting for "Restart and Update"
    | 'failed';

export interface UpdateState {
    phase: UpdatePhase;
    percent: number;
}

// Follows the desktop app's updater (app.js) so a newer release can be forced
// on the user. In a browser there is no updater and this does nothing.
@Injectable({
    providedIn: 'root',
})
export class AppUpdateService {
    readonly state$ = new BehaviorSubject<UpdateState>({
        phase: 'none',
        percent: 0,
    });
    private listening = false;

    constructor(private zone: NgZone) {}

    /** The bridge from preload.js, only present in the desktop app. */
    bridge(): any {
        return (window as any).electron;
    }

    /** Ask whether there is a newer release. Safe to call after every login. */
    check(): void {
        const electron = this.bridge();
        if (!electron) {
            return;
        }
        this.listen(electron);
        electron.checkForUpdates();
    }

    retry(): void {
        this.set('checking');
        this.check();
    }

    /** "Continue working" after a failure. */
    dismiss(): void {
        const { phase } = this.state$.value;
        if (phase === 'failed' || phase === 'checking') {
            this.set('none');
        }
    }

    install(): void {
        this.bridge()?.installUpdate();
    }

    // the bridge cannot remove listeners, so they are added only once
    private listen(electron: any): void {
        if (this.listening) {
            return;
        }
        this.listening = true;
        electron.onUpdateStatus((message: string) =>
            this.zone.run(() => this.onStatus(String(message)))
        );
        electron.onDownloadProgress((progress: any) =>
            this.zone.run(() => this.onProgress(progress?.percent))
        );
    }

    // the texts are the ones sent by setupAutoUpdater() in app.js
    private onStatus(message: string): void {
        const { phase } = this.state$.value;
        if (message.startsWith('Update available')) {
            if (phase !== 'ready') {
                this.set('downloading');
            }
        } else if (message.startsWith('Update downloaded')) {
            this.set('ready', 100);
        } else if (message.startsWith('No updates')) {
            this.set('none');
        } else if (message.startsWith('Error')) {
            // a downloaded update stays ready to install
            if (phase !== 'ready') {
                this.set('failed');
            }
        }
    }

    private onProgress(percent: number): void {
        if (this.state$.value.phase !== 'ready') {
            this.set('downloading', Math.min(100, Math.max(0, Math.floor(percent || 0))));
        }
    }

    private set(phase: UpdatePhase, percent = 0): void {
        this.state$.next({ phase, percent });
    }
}
