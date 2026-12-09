import { Component, OnInit } from '@angular/core';
import { AppUpdateService } from 'src/app/services/app-update/app-update.service';

// The layout only exists after login, so this checks for a newer release each
// time someone logs in. While an update is waiting the popup cannot be closed.
@Component({
    selector: 'app-forced-update',
    templateUrl: './forced-update.component.html',
})
export class ForcedUpdateComponent implements OnInit {
    constructor(public updates: AppUpdateService) {}

    ngOnInit(): void {
        this.updates.check();
    }
}
