import { DashboardComponent } from './dashboard.component';

// The refresh button at the top of the dashboard loads every box and list again.
describe('DashboardComponent refresh button', () => {
    function make(role: string, selectedCompany = '') {
        const component: any = Object.create(DashboardComponent.prototype);
        component.role = role;
        component.selectedCompany = selectedCompany;
        component.selectedEmployee = 'E1';
        spyOn(component, 'getDashBoard');
        return component;
    }

    it('reloads the dashboard for admin, team lead and employee', () => {
        for (const role of ['admin', 'teamlead', 'employee']) {
            const c = make(role);
            c.refreshDashboard();
            expect(c.getDashBoard).toHaveBeenCalledTimes(1);
        }
    });

    it('superadmin with a company chosen reloads it', () => {
        const c = make('superadmin', 'CB');
        c.refreshDashboard();
        expect(c.getDashBoard).toHaveBeenCalledTimes(1);
    });

    it('superadmin with no company chosen yet loads nothing, like the page itself', () => {
        const c = make('superadmin', '');
        c.refreshDashboard();
        expect(c.getDashBoard).not.toHaveBeenCalled();
    });

    it('keeps the chosen employee', () => {
        const c = make('admin');
        c.refreshDashboard();
        expect(c.selectedEmployee).toBe('E1');
    });

    it('getDashBoard loads every box and list again', () => {
        const c: any = Object.create(DashboardComponent.prototype);
        const names = ['getSmartView', 'getTargetData', 'getFreeTrialData', 'getTodaysPaymentDone', 'getTodaysExpectedPayment', 'getCurrentMonthPaymentDone', 'getUniqueLeads'];
        names.forEach((n) => (c[n] = jasmine.createSpy(n)));
        c.getDashBoard();
        names.forEach((n) => expect(c[n]).toHaveBeenCalledTimes(1));
    });
});
