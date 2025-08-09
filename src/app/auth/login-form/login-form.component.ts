import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/services/auth/auth.service';

@Component({
  selector: 'app-login-form',
  templateUrl: './login-form.component.html',
  styleUrls: ['./login-form.component.css']
})
export class LoginFormComponent {
  email = '';
  password = '';
  loading = false;
  errorMsg = '';

  constructor(private auth: AuthService, private router: Router) {}

  onSubmit(): void {
    if (!this.email || !this.password || this.loading) return;
    this.loading = true;
    this.errorMsg = '';

    this.auth.signIn(this.email, this.password).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigateByUrl('/dashboard'); 
      },
      error: (err: any) => {
        this.loading = false;
        this.errorMsg = this.mapError(err?.code);
        console.error('Login error:', err);
      }
    });
  }

  private mapError(code?: string): string {
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
        return 'אימייל או סיסמה שגויים';
      case 'auth/user-not-found':
        return 'משתמש לא קיים';
      case 'auth/too-many-requests':
        return 'נחסמת זמנית עקב ניסיונות רבים';
      case 'auth/invalid-email':
        return 'אימייל אינו תקין';
      default:
        return 'שגיאת התחברות. נסה שוב';
    }
  }
}
