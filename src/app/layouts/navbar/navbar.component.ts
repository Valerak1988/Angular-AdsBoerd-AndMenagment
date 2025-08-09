import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/services/auth/auth.service';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent {
  showAboutModal = false;
  showContactModal = false;

  currentUserName: string | null = null;
  currentUserPhoto: string | null = null;

  constructor(private auth: AuthService, private router: Router) {
    this.auth.userProfile$.subscribe(user => {
      if (user) {
        this.currentUserName = user.displayName || user.email || null;
        this.currentUserPhoto = user.photoURL || null;
      } else {
        this.currentUserName = null;
        this.currentUserPhoto = null;
      }
    });
  }

  openAboutModal() { this.showAboutModal = true; }
  openContactModal() { this.showContactModal = true; }
  closeModals() { this.showAboutModal = false; this.showContactModal = false; }

  logout() {
    this.auth.signOut().subscribe({
      next: () => {
        this.currentUserName = null;
        this.currentUserPhoto = null;
        this.router.navigateByUrl('/auth'); 
      },
      error: () => {
      }
    });
  }
}
