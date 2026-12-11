import { Component, OnInit } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { AttendanceService } from 'src/app/services/attendance/attendance.service';
import { AuthService } from 'src/app/services/auth.service';
import { BranchesService } from 'src/app/services/branches/branches.service';
import { buildAttendanceSheets, reportFileName } from '../attendance-report.util';

const MAX_REPORT_DAYS = 366;

// Attendance is simply "who logged in on the day". A day runs from 8 AM to
// 8 AM the next morning (India time), so the server decides which day a login
// belongs to; this page only shows it.
@Component({
    selector: 'app-attendance-list',
    templateUrl: './attendance-list.component.html',
    styleUrl: './attendance-list.component.scss',
})
export class AttendanceListComponent implements OnInit {
    role = '';
    loading = false;

    selectedDate: Date | null = null;
    maxDate = new Date();

    companies: { name: string; code: string }[] = [];
    selectedCompany = '';

    rows: any[] = [];
    total = 0;

    // the downloadable report: from the 1st of this month until today
    reportFrom: Date | null = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    reportTo: Date | null = new Date();
    downloading = false;
    reportError = '';

    constructor(
        private attendanceService: AttendanceService,
        private branchService: BranchesService,
        private authService: AuthService
    ) {}

    ngOnInit() {
        this.role = this.authService.getRole();
        if (this.role == 'superadmin') {
            this.getCompanies();
        } else {
            this.load();
        }
    }

    getCompanies() {
        this.branchService.getAll({ page: 0, size: 100 }).subscribe({
            next: (res: any) => {
                this.companies = res.data.map((item) => ({
                    name: item?.name,
                    code: item?._id,
                }));
                if (this.companies.length > 0) {
                    this.selectedCompany = this.companies[0].code;
                }
                this.load();
            },
        });
    }

    onDateChange() {
        this.load();
    }

    onCompanyChange() {
        this.load();
    }

    load() {
        // superadmin picks a company, but must have one before asking
        if (this.role == 'superadmin' && !this.selectedCompany) {
            this.rows = [];
            this.total = 0;
            return;
        }

        let params = new HttpParams();
        if (this.selectedDate) {
            params = params.set('date', this.toYmd(this.selectedDate));
        }
        if (this.role == 'superadmin') {
            params = params.set('branch', this.selectedCompany);
        }

        this.loading = true;
        this.attendanceService.getAll(params).subscribe({
            next: (res: any) => {
                this.rows = res.data;
                this.total = res.total;
                // with no date chosen the server answers for the current
                // attendance day: show that day in the picker
                if (!this.selectedDate && res.date) {
                    this.selectedDate = this.fromYmd(res.date);
                }
                this.loading = false;
            },
            error: () => {
                this.rows = [];
                this.total = 0;
                this.loading = false;
            },
        });
    }

    fullName(row: any): string {
        const user = row?.user;
        return [user?.first_name, user?.last_name].filter((x) => x).join(' ');
    }

    toYmd(date: Date): string {
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
            date.getDate()
        )}`;
    }

    fromYmd(text: string): Date {
        const [y, m, d] = text.split('-').map(Number);
        return new Date(y, m - 1, d);
    }

    refresh() {
        this.load();
    }

    /** why the report cannot be asked for yet, or '' when it can */
    get reportProblem(): string {
        if (this.role == 'superadmin' && !this.selectedCompany) return 'Choose a company first.';
        if (!this.reportFrom || !this.reportTo) return 'Choose the start and end date.';
        if (this.reportFrom > this.reportTo) return 'The start date is after the end date.';
        const days = Math.round((this.fromYmdUtc(this.toYmd(this.reportTo)) - this.fromYmdUtc(this.toYmd(this.reportFrom))) / 86400000) + 1;
        if (days > MAX_REPORT_DAYS) return `Choose at most ${MAX_REPORT_DAYS} days at a time.`;
        return '';
    }

    private fromYmdUtc(text: string): number {
        const [y, m, d] = text.split('-').map(Number);
        return Date.UTC(y, m - 1, d);
    }

    /** Asks the server for the range and saves it as an Excel file. */
    downloadReport() {
        if (this.downloading) return;
        this.reportError = this.reportProblem;
        if (this.reportError) return;

        let params = new HttpParams()
            .set('from', this.toYmd(this.reportFrom!))
            .set('to', this.toYmd(this.reportTo!));
        if (this.role == 'superadmin') {
            params = params.set('branch', this.selectedCompany);
        }
        this.downloading = true;
        this.attendanceService.report(params).subscribe({
            next: (report: any) => {
                import('xlsx')
                    .then((xlsx) => {
                        const { summary, details } = buildAttendanceSheets(report, false);
                        const book = xlsx.utils.book_new();
                        xlsx.utils.book_append_sheet(book, xlsx.utils.json_to_sheet(summary), 'Attendance');
                        xlsx.utils.book_append_sheet(book, xlsx.utils.json_to_sheet(details), 'Daily details');
                        xlsx.writeFile(book, reportFileName(report));
                    })
                    .catch(() => (this.reportError = 'Could not make the Excel file.'))
                    .finally(() => (this.downloading = false));
            },
            error: (err) => {
                this.downloading = false;
                this.reportError = err?.error?.message || 'Could not get the report.';
            },
        });
    }
}
