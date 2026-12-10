import { Injectable } from '@angular/core';
import { EMPTY, Subject } from 'rxjs';
import { catchError, concatMap } from 'rxjs/operators';
import { HttpService } from '../http.service';
import { ThemeService } from './theme.service';

// Keeps each person's light / dark choice on the server, so it follows them to
// any computer: the last change they made is the one that is saved.
@Injectable({
    providedIn: 'root',
})
export class ThemeSyncService {
    constructor(private theme: ThemeService, private http: HttpService) {
        // one save at a time, in the order they were made, so the last click wins
        this.theme.userChanged$
            .pipe(
                concatMap((mode) =>
                    this.http
                        .patch('users/theme', { mode })
                        // not saved (offline, logged out...): the look still works here
                        .pipe(catchError(() => EMPTY))
                )
            )
            .subscribe();
    }

    /** At login: use the look saved for this person, if there is one. */
    applyFromServer(mode: unknown): void {
        if (mode === 'light' || mode === 'dark') {
            this.theme.set(mode, true);
        }
    }
}
