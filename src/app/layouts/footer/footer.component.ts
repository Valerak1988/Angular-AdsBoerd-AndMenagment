import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.css']
})
export class FooterComponent {
  footerOpen = false;

  toggleFooter() {
    this.footerOpen = !this.footerOpen;
  }
}
