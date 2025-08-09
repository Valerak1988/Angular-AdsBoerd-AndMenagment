import { Component } from '@angular/core';
import { trigger, transition, style, animate } from '@angular/animations';
import { AuthService } from 'src/app/services/auth/auth.service';
import { User } from 'src/app/models/user';
import { Router, ActivatedRoute } from '@angular/router'; // <<< הוסף

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
  animations: [
    trigger('slidePanel', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-60px)' }),
        animate('400ms cubic-bezier(.3,1.5,.5,1.01)', style({ opacity: 1, transform: 'translateY(0)' }))
      ]),
      transition(':leave', [
        animate('350ms cubic-bezier(.3,1.5,.5,1.01)', style({ opacity: 0, transform: 'translateY(-80px)' }))
      ])
    ])
  ]
})
export class DashboardComponent {
  currentPanel: string = '';

  userRole: 'admin' | 'user' = 'user';

  adminButtons = [
    { panel: 'categories',   icon: 'bi bi-tags',                   label: 'קטגוריות' },
    { panel: 'ads',          icon: 'bi bi-card-list',              label: 'כל המודעות' },
    { panel: 'add-category', icon: 'bi bi-clipboard2-plus-fill',   label: 'ניהול קטגוריות' },
    { panel: 'new',          icon: 'bi bi-file-earmark-diff-fill', label: 'ניהול מודעות' }
  ];
  userButtons = [
    { panel: 'categories', icon: 'bi bi-tags',      label: 'קטגוריות' },
    { panel: 'ads',        icon: 'bi bi-card-list', label: 'כל המודעות' }
  ];

  get visibleButtons() {
    return this.userRole === 'admin' ? this.adminButtons : this.userButtons;
  }

  constructor(
    private auth: AuthService,
    private router: Router,          
    private route: ActivatedRoute     
  ) {
    this.auth.userProfile$.subscribe((u: User | null | undefined) => {
      const role = (u?.role === 'admin' || u?.role === 'user') ? u.role : 'user';
      this.userRole = role;
    });
  }

  showPanel(panel: string) {
    this.currentPanel = (this.currentPanel === panel) ? '' : panel;
  }

  closePanel() {
    this.currentPanel = '';
  }

  
  openPostsWithCategory(categoryId: string) {
    this.currentPanel = 'ads'; 
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { category: categoryId }, 
      queryParamsHandling: 'merge'
    });
  }
}
