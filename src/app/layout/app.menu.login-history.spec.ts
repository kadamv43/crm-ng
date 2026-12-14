import { AppMenuComponent } from './app.menu.component';
import { AuthGuard } from '../auth.guard';

// Who gets Login History: superadmin (every company) and admin (own company).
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

    it('admin has it, once', () => {
        const menu = menuFor('admin');
        expect(menu.split('Login History').length - 1).toBe(1);
        expect(menu).toContain('access-logs');
    });

    it('nobody else does', () => {
        for (const role of ['teamlead', 'employee', '']) {
            expect(menuFor(role)).not.toContain('access-logs');
        }
    });

    it('typing the address lets only superadmin and admin in', () => {
        for (const [role, allowed] of [['superadmin', true], ['admin', true], ['teamlead', false], ['employee', false]] as const) {
            const router = jasmine.createSpyObj('Router', ['navigate']);
            const guard = new AuthGuard({ isLoggedIn: () => true, getRole: () => role } as any, router);
            expect(guard.canActivate({ data: { roles: ['superadmin', 'admin'] } } as any, {} as any)).toBe(allowed);
        }
    });
});
