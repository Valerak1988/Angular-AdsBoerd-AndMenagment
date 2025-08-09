import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-welcome',
  templateUrl: './welcome.component.html',
  styleUrls: ['./welcome.component.css']
})
export class WelcomeComponent {
  isHoverLeft = false;
  isHoverRight = false;

  constructor(private router: Router) {}

  hoverLeft() {
    this.isHoverLeft = true;
    this.isHoverRight = false;
  }

  hoverRight() {
    this.isHoverRight = true;
    this.isHoverLeft = false;
  }

  clearHover() {
    this.isHoverLeft = false;
    this.isHoverRight = false;
  }

  navigateTo(path: string) {
    this.router.navigate(['/auth', path]);
  }
}
