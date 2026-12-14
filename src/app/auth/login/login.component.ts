import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { LayoutService } from 'src/app/layout/service/app.layout.service';
import { LoginLocationService } from 'src/app/services/access-logs/login-location.service';
import { ThemeSyncService } from 'src/app/services/theme/theme-sync.service';
import { ApiService } from 'src/app/services/api.service';
import { AuthService } from 'src/app/services/auth.service';

@Component({
    selector: 'app-login',
    templateUrl: './login.component.html',
    styleUrl: './login.component.scss',
    providers: [MessageService],
})
export class LoginComponent {
    valCheck: string[] = ['remember'];
    loading = false;

    display = false;

    loginForm: FormGroup;

    constructor(
        public layoutService: LayoutService,
        private fb: FormBuilder,
        private apiService: ApiService,
        private messageService: MessageService,
        private router: Router,
        private authService: AuthService,
        private loginLocation: LoginLocationService,
        private themeSync: ThemeSyncService
    ) {
        this.loginForm = fb.group({
            username: ['', Validators.required],
            password: ['', Validators.required],
        });
    }

    get username() {
        return this.loginForm.get('username');
    }

    get password() {
        return this.loginForm.get('password');
    }

    login() {
        this.loginForm.markAllAsTouched();
        if (this.loginForm.valid) {
            this.loading = true;
            this.apiService.login(this.loginForm.value).subscribe(
                (res: any) => {
                    // stores the token, when it ends (11 PM) and starts the auto logout
                    this.authService.setSession(res);
                    // adds where they logged in from; does not hold up the login
                    this.loginLocation.capture(res.accessLogId);
                    // the light / dark look this person last chose, on any computer
                    this.themeSync.applyFromServer(res.themeMode);

                    this.apiService
                        .getAuthUserDetails()
                        .subscribe(async (res: any) => {
                            localStorage.setItem('mobile', res?.mobile);
                            localStorage.setItem('role', res.role);
                            localStorage.setItem('userId', res?.userId);
                            localStorage.setItem(
                                'branch',
                                JSON.stringify(res?.branch)
                            );
                            this.apiService.getAppConfig().subscribe({
                                next: (res) => {
                                    localStorage.setItem(
                                        'config',
                                        JSON.stringify(res)
                                    );
                                },
                            });

                            setTimeout(() => {
                                this.loading = false;
                                this.router.navigateByUrl('/');
                            }, 2000);
                        });
                },
                (err) => {
                    this.loading = false;

                    if (err.status == 403) {
                        this.messageService.add({
                            severity: 'error',
                            summary: 'Error',
                            detail: err?.error?.message,
                        });
                    }

                    if (err.status == 401) {
                        this.messageService.add({
                            severity: 'error',
                            summary: 'Login failed',
                            detail: 'Invalid Credentials',
                        });

                        setTimeout(() => {
                            this.messageService.clear();
                        }, 3000);
                    }
                }
            );
        }
    }
    goTo(url) {
        this.router.navigateByUrl(url);
    }
}
