import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CalendarModule } from 'primeng/calendar';
import { DropdownModule } from 'primeng/dropdown';
import { InputSwitchModule } from 'primeng/inputswitch';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { ToolbarModule } from 'primeng/toolbar';

import { AccessLogsRoutingModule } from './access-logs-routing.module';
import { LoginHistoryComponent } from './login-history/login-history.component';

@NgModule({
    declarations: [LoginHistoryComponent],
    imports: [
        CommonModule,
        FormsModule,
        ButtonModule,
        CalendarModule,
        DropdownModule,
        InputSwitchModule,
        InputTextModule,
        TableModule,
        ToolbarModule,
        AccessLogsRoutingModule,
    ],
})
export class AccessLogsModule {}
