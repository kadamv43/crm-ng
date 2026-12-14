import { of, throwError } from 'rxjs';
import { LoginLocationService } from './login-location.service';

describe('LoginLocationService', () => {
    let api: any;
    let service: LoginLocationService;
    let geo: any;

    beforeEach(() => {
        api = jasmine.createSpyObj('AccessLogsService', ['saveLocation']);
        api.saveLocation.and.returnValue(of({ saved: true }));
        service = new LoginLocationService(api);
        geo = { getCurrentPosition: jasmine.createSpy('position') };
        spyOn(service, 'geolocation').and.callFake(() => geo);
    });

    it('sends the position of this login', () => {
        geo.getCurrentPosition.and.callFake((ok) =>
            ok({ coords: { latitude: 23.02, longitude: 72.57, accuracy: 12 } })
        );
        service.capture('L1');
        expect(api.saveLocation).toHaveBeenCalledOnceWith('L1', {
            status: 'captured',
            latitude: 23.02,
            longitude: 72.57,
            accuracy: 12,
        });
    });

    [
        [1, 'denied'],
        [2, 'unavailable'],
        [3, 'timeout'],
    ].forEach(([code, status]) => {
        it(`error ${code} is sent as "${status}"`, () => {
            geo.getCurrentPosition.and.callFake((_, fail) => fail({ code }));
            service.capture('L1');
            expect(api.saveLocation).toHaveBeenCalledOnceWith('L1', { status: status as any });
        });
    });

    it('a browser without location says so', () => {
        geo = null;
        service.capture('L1');
        expect(api.saveLocation).toHaveBeenCalledOnceWith('L1', { status: 'unsupported' });
    });

    it('a browser that throws counts as unavailable', () => {
        geo.getCurrentPosition.and.throwError('blocked');
        service.capture('L1');
        expect(api.saveLocation).toHaveBeenCalledOnceWith('L1', { status: 'unavailable' });
    });

    it('does not ask when the server recorded no login', () => {
        service.capture(undefined);
        expect(geo.getCurrentPosition).not.toHaveBeenCalled();
        expect(api.saveLocation).not.toHaveBeenCalled();
    });

    it('does not wait for the person to answer the permission question', () => {
        service.capture('L1');
        expect(api.saveLocation).not.toHaveBeenCalled();
    });

    it('a failure to save it stays quiet', () => {
        api.saveLocation.and.returnValue(throwError(() => ({ status: 404 })));
        geo.getCurrentPosition.and.callFake((_, fail) => fail({ code: 1 }));
        expect(() => service.capture('L1')).not.toThrow();
    });
});
