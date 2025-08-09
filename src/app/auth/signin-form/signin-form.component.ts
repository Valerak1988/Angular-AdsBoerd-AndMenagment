import { Component } from '@angular/core';
import { NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { AuthService } from 'src/app/services/auth/auth.service';

interface FormData {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  profileImage?: File | null;
  agreeToTerms: boolean;
}

@Component({
  selector: 'app-signin-form',
  templateUrl: './signin-form.component.html',
  styleUrls: ['./signin-form.component.css']
})
export class SigninFormComponent {
  formData: FormData = {
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    profileImage: null,
    agreeToTerms: false,
  };

  currentStep = 1;
  passwordsMismatch = false;
  passwordPattern = '^(?=.*[A-Za-z])(?=.*\\d)[A-Za-z\\d]{8,}$';

  
  profilePreviewUrl: string | null = null;

  
  isLoading = false;
  errorMsg: string | null = null;

  constructor(
    private router: Router,
    private auth: AuthService
  ) {}

  checkPasswords(): void {
    this.passwordsMismatch = this.formData.password !== this.formData.confirmPassword;
  }

  canGoNext(): boolean {
    switch (this.currentStep) {
      case 1:
        return this.formData.username.trim().length >= 3;
      case 2:
        return this.validateEmail(this.formData.email);
      case 3:
        return !this.passwordsMismatch && this.formData.password.length >= 8;
      case 4:
        return true; 
      default:
        return false;
    }
  }

  validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  nextStep(): void {
    if (this.canGoNext() && this.currentStep < 5) {
      this.currentStep++;
    }
  }

  prevStep(): void {
    if (this.currentStep > 1) {
      this.currentStep--;
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length) {
      const file = input.files[0];
      this.formData.profileImage = file;

      const reader = new FileReader();
      reader.onload = () => {
        this.profilePreviewUrl = reader.result as string;
      };
      reader.readAsDataURL(file);
    } else {
      this.formData.profileImage = null;
      this.profilePreviewUrl = null;
    }
  }

  canSubmit(form: NgForm): boolean {
    return !!form.valid && !!this.formData.agreeToTerms && !this.passwordsMismatch;
  }

  onSubmit(form: NgForm): void {
    if (!this.canSubmit(form) || this.isLoading) {
      Object.values(form.controls).forEach(control => control.markAsTouched());
      this.checkPasswords();
      return;
    }

    this.errorMsg = null;
    this.isLoading = true;

    this.auth.fetchSignInMethodsForEmail(this.formData.email.trim())
      .subscribe({
        next: (methods) => {
          if (methods && methods.length > 0) {
            this.errorMsg = 'האימייל כבר רשום במערכת. נסה/י להתחבר או השתמש/י באימייל אחר.';
            this.isLoading = false;
            return;
          }

          
          this.auth.signUpWithProfile(
            this.formData.username.trim(),
            this.formData.email.trim(),
            this.formData.password
          )
          .pipe(finalize(() => { this.isLoading = false; }))
          .subscribe({
            next: () => {
              
              this.router.navigateByUrl('/');
            },
            error: (err) => {
              console.error('signUp error:', err);
              this.errorMsg = this.mapFirebaseError(err);
            }
          });
        },
        error: (err) => {
          console.error('fetchSignInMethods error:', err);
          this.errorMsg = 'ארעה שגיאה בבדיקת האימייל. נסה שוב מאוחר יותר.';
          this.isLoading = false;
        }
      });
  }

  private mapFirebaseError(err: any): string {
    const code: string = err?.code || '';
    switch (code) {
      case 'auth/email-already-in-use':
        return 'האימייל כבר בשימוש.';
      case 'auth/invalid-email':
        return 'אימייל לא תקין.';
      case 'auth/weak-password':
        return 'סיסמה חלשה מדי. השתמש/י בלפחות 8 תווים.';
      default:
        return 'ארעה שגיאה בעת ההרשמה. נסה שוב.';
    }
  }
}
