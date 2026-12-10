import { APP_INITIALIZER, NgModule } from '@angular/core';
import { LocationStrategy, PathLocationStrategy } from '@angular/common';
import { AppComponent } from './app.component';
import { AppRoutingModule } from './app-routing.module';
import { AppLayoutModule } from './layout/app.layout.module';
import { NotfoundComponent } from './demo/components/notfound/notfound.component';
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { ToastModule } from 'primeng/toast';
import { AuthInterceptorService } from './services/interceptor/auth-interceptor.service';
import { ThemeSyncService } from './services/theme/theme-sync.service';

@NgModule({
    declarations: [AppComponent, NotfoundComponent],
    imports: [AppRoutingModule, AppLayoutModule, ToastModule],
    providers: [
        { provide: LocationStrategy, useClass: PathLocationStrategy },
        {
            provide: HTTP_INTERCEPTORS,
            useClass: AuthInterceptorService,
            multi: true,
        },
        // starts saving each person's light / dark choice as soon as the app opens
        {
            provide: APP_INITIALIZER,
            useFactory: (_: ThemeSyncService) => () => undefined,
            deps: [ThemeSyncService],
            multi: true,
        },
    ],
    bootstrap: [AppComponent],
})
export class AppModule {}
