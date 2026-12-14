import { DashboardComponent } from './dashboard.component';

// The pie chart labels follow the light / dark colours of the theme.
describe('dashboard chart colours', () => {
    afterEach(() => document.documentElement.style.removeProperty('--text-color'));

    it('take the text colour of the current look', () => {
        const dashboard = Object.create(DashboardComponent.prototype) as DashboardComponent;
        document.documentElement.style.setProperty('--text-color', '#112233');
        expect(dashboard.legendOptions().plugins.legend.labels.color.trim()).toBe('#112233');
        document.documentElement.style.setProperty('--text-color', '#eeeeee');
        expect(dashboard.legendOptions().plugins.legend.labels.color.trim()).toBe('#eeeeee');
    });
});
