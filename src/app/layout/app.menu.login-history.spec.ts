import { AppMenuComponent } from './app.menu.component';
import { AuthGuard } from '../auth.guard';

// Who gets Login History: superadmin only.
describe('menu and route: Login History', () => {
    const menuFor = (role: string) => {
        localStorage.setItem('role', role);
        const menu = new AppMenuComponent({} as any);
        menu.ngOnInit();
        return JSON.stringify(menu.model);
    };

    afterEach(() => localStorage.clear());

    it('superadmin has it, once', () => {
        const menu = menuFor('superadmin');
        expect(menu.split('Login History').length - 1).toBe(1);
        expect(menu).toContain('access-logs');
    });

    it('nobody else does', () => {
        for (const role of ['admin', 'teamlead', 'employee', '']) {
            expect(menuFor(role)).not.toContain('access-logs');
        }
    });

    it('typing the address lets only superadmin in', () => {
        for (const [role, allowed] of [['superadmin', true], ['admin', false], ['teamlead', false], ['employee', false]] as const) {
            const router = jasmine.createSpyObj('Router', ['navigate']);
            const guard = new AuthGuard({ isLoggedIn: () => true, getRole: () => role } as any, router);
            expect(guard.canActivate({ data: { roles: ['superadmin'] } } as any, {} as any)).toBe(allowed);
        }
    });
});
