// What the "download monthly report" Excel file contains. Kept apart from the
// page so it can be tested without a browser download.

export interface AttendanceReport {
    from: string; // "2025-03-01"
    to: string;
    days: string[]; // every day from..to
    data: {
        username: string;
        name: string;
        role: string;
        branch_name: string;
        days_present: number;
        days_absent: number;
        logins: Record<string, { first_login_at: string; last_login_at: string; login_count: number }>;
    }[];
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2025-03-05" -> "05-Mar" (the year is in the file name and the title) */
export function dayHeading(day: string): string {
    const [, m, d] = day.split('-').map(Number);
    return `${String(d).padStart(2, '0')}-${MONTHS[m - 1]}`;
}

/** "2025-03-05" -> "05/03/2025" */
export function dayText(day: string): string {
    const [y, m, d] = day.split('-');
    return `${d}/${m}/${y}`;
}

/** India time of day, e.g. "08:05 AM" */
export function indiaTime(value: string | Date): string {
    return new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    })
        .format(new Date(value))
        .toUpperCase();
}

export function reportFileName(report: Pick<AttendanceReport, 'from' | 'to'>): string {
    return `attendance_${report.from}_to_${report.to}.xlsx`;
}

/**
 * Sheet 1: one row per person, one column per day (P = was there, A = was
 * not), then the totals. Sheet 2: one row for every day somebody was there,
 * with the first and last login time (India time).
 */
export function buildAttendanceSheets(report: AttendanceReport, withCompany: boolean) {
    const summary = report.data.map((person, index) => {
        const row: Record<string, string | number> = { '#': index + 1 };
        if (withCompany) row['Company'] = person.branch_name;
        row['Name'] = person.name;
        row['Username'] = person.username;
        row['Role'] = person.role;
        for (const day of report.days) {
            row[dayHeading(day)] = person.logins[day] ? 'P' : 'A';
        }
        row['Days present'] = person.days_present;
        row['Days absent'] = person.days_absent;
        return row;
    });

    const details: Record<string, string | number>[] = [];
    for (const day of report.days) {
        for (const person of report.data) {
            const login = person.logins[day];
            if (!login) continue;
            const row: Record<string, string | number> = { Date: dayText(day) };
            if (withCompany) row['Company'] = person.branch_name;
            row['Name'] = person.name;
            row['Username'] = person.username;
            row['Role'] = person.role;
            row['First login'] = indiaTime(login.first_login_at);
            row['Last login'] = indiaTime(login.last_login_at);
            row['Logins'] = login.login_count;
            details.push(row);
        }
    }
    return { summary, details };
}
