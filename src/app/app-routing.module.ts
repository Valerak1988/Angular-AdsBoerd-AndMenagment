import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';


import { AuthLayoutComponent } from './layouts/auth-layout/auth-layout.component';
import { MainLayoutComponent } from './layouts/main-layout/main-layout.component';


import { WelcomeComponent } from './auth/welcome/welcome.component';
import { LoginFormComponent } from './auth/login-form/login-form.component';
import { SigninFormComponent } from './auth/signin-form/signin-form.component';


import { DashboardComponent } from './dashboard/dashboard.component';


import { AuthGuard } from './guards/auth.guard';
import { GuestGuard } from './guards/guest.guard';

const routes: Routes = [
  {
    path: 'auth',
    component: AuthLayoutComponent,
    canActivate: [GuestGuard],
    children: [
      { path: '', component: WelcomeComponent },
      { path: 'login', component: LoginFormComponent },
      { path: 'signin', component: SigninFormComponent }
    ]
  },

  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [AuthGuard],
    children: [
      { path: '', component: DashboardComponent }
    ]
  },

  { path: '**', redirectTo: '' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'enabled' })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
