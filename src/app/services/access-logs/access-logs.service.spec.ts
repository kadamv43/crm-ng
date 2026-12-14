import { TestBed } from '@angular/core/testing';
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { environment } from 'src/environments/environment';
import { AuthInterceptorService } from '../interceptor/auth-interceptor.service';
import { AccessLogsService } from './access-logs.service';

describe('AccessLogsService', () => {
    beforeEach(() => {
        localStorage.setItem('token', 'tok');
        TestBed.configureTestingModule({
            imports: [HttpClientTestingModule],
            providers: [{ provide: HTTP_INTERCEPTORS, useClass: AuthInterceptorService, multi: true }],
        });
    });
    afterEach(() => localStorage.clear());

    // the interceptor skips any URL containing "/login"
    it('both calls carry the token', () => {
        const service = TestBed.inject(AccessLogsService);
        const http = TestBed.inject(HttpTestingController);

        service.getAll().subscribe();
        const list = http.expectOne(environment.baseUrl + 'access-logs');
        expect(list.request.headers.get('Authorization')).toBe('Bearer tok');

        service.saveLocation('L1', { status: 'denied' }).subscribe();
        const save = http.expectOne(environment.baseUrl + 'access-logs/L1/location');
        expect(save.request.method).toBe('POST');
        expect(save.request.headers.get('Authorization')).toBe('Bearer tok');
    });
});
