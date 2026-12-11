import { AttendanceReport, buildAttendanceSheets, dayHeading, dayText, indiaTime, reportFileName } from './attendance-report.util';

const report: AttendanceReport = {
    from: '2025-03-10',
    to: '2025-03-12',
    days: ['2025-03-10', '2025-03-11', '2025-03-12'],
    data: [
        {
            username: 'asha', name: 'Asha K', role: 'employee', branch_name: 'Co A', days_present: 2, days_absent: 1,
            logins: {
                // 02:35 UTC = 8:05 AM India, 12:30 UTC = 6:00 PM India
                '2025-03-10': { first_login_at: '2025-03-10T02:35:00Z', last_login_at: '2025-03-10T12:30:00Z', login_count: 3 },
                '2025-03-12': { first_login_at: '2025-03-12T03:00:00Z', last_login_at: '2025-03-12T03:00:00Z', login_count: 1 },
            },
        },
        { username: 'zed', name: '', role: 'employee', branch_name: 'Co A', days_present: 0, days_absent: 3, logins: {} },
    ],
};

describe('attendance report file', () => {
    it('writes day headings and dates the way people read them', () => {
        expect(dayHeading('2025-03-05')).toBe('05-Mar');
        expect(dayHeading('2025-12-31')).toBe('31-Dec');
        expect(dayText('2025-03-05')).toBe('05/03/2025');
    });

    it('shows login times in India time', () => {
        expect(indiaTime('2025-03-10T02:35:00Z')).toBe('08:05 AM');
        expect(indiaTime('2025-03-10T12:30:00Z')).toBe('06:00 PM');
        expect(indiaTime('2025-03-10T18:30:00Z')).toBe('12:00 AM');
    });

    it('names the file after the dates', () => {
        expect(reportFileName(report)).toBe('attendance_2025-03-10_to_2025-03-12.xlsx');
    });

    it('sheet 1: P or A for every day, then the totals', () => {
        const { summary } = buildAttendanceSheets(report, false);
        expect(summary.length).toBe(2);
        expect(summary[0]).toEqual({
            '#': 1, Name: 'Asha K', Username: 'asha', Role: 'employee',
            '10-Mar': 'P', '11-Mar': 'A', '12-Mar': 'P', 'Days present': 2, 'Days absent': 1,
        });
        expect(summary[1]['10-Mar']).toBe('A');
        expect(summary[1]['Days present']).toBe(0);
        expect(summary[1]['Days absent']).toBe(3);
    });

    it('sheet 2: only days somebody was there, with first / last login and the count', () => {
        const { details } = buildAttendanceSheets(report, false);
        expect(details).toEqual([
            { Date: '10/03/2025', Name: 'Asha K', Username: 'asha', Role: 'employee', 'First login': '08:05 AM', 'Last login': '06:00 PM', Logins: 3 },
            { Date: '12/03/2025', Name: 'Asha K', Username: 'asha', Role: 'employee', 'First login': '08:30 AM', 'Last login': '08:30 AM', Logins: 1 },
        ]);
    });

    it('can add the company column', () => {
        const { summary, details } = buildAttendanceSheets(report, true);
        expect(Object.keys(summary[0]).slice(0, 3)).toEqual(['#', 'Company', 'Name']);
        expect(details[0]['Company']).toBe('Co A');
    });

    it('an empty company gives empty sheets, not an error', () => {
        const { summary, details } = buildAttendanceSheets({ ...report, data: [] }, false);
        expect(summary).toEqual([]);
        expect(details).toEqual([]);
    });
});
