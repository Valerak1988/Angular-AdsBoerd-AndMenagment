// src/app/posts/post-details/post-details.component.ts
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { PostsService } from 'src/app/services/posts/posts.service';
import { AuthService } from 'src/app/services/auth/auth.service';
import { take } from 'rxjs/operators';
import { Post } from 'src/app/models/post';

@Component({
  selector: 'app-post-details',
  templateUrl: './post-details.component.html',
  styleUrls: ['./post-details.component.css']
})
export class PostDetailsComponent {
  @Input() post!: Post | any;
  @Output() closeDetails = new EventEmitter<void>();

  hoverRating = 0;
  userRating = 0;

  busy = false;
  msg: string | null = null;

  constructor(
    private posts: PostsService,
    private auth: AuthService
  ) {}

  close() {
    this.closeDetails.emit();
  }

  setRating(rating: number) {
    if (this.busy) return;
    if (!this.post?.id) {
      console.warn('No post id – cannot rate');
      return;
    }

    this.busy = true;
    this.msg = null;

    this.auth.user$.pipe(take(1)).subscribe({
      next: (u) => {
        if (!u) {
          this.msg = 'עליך להתחבר כדי לדרג.';
          this.busy = false;
          return;
        }

        this.posts.ratePost(this.post.id, u.uid, rating)
          .then(() => {
            this.userRating = rating;
            this.posts.getPostById(this.post.id).pipe(take(1)).subscribe(p => {
              if (p) this.post = p;
              this.busy = false;
            });
          })
          .catch(err => {
            if (err?.message === 'already-rated') {
              this.msg = 'כבר דירגת את המודעה הזו.';
            } else if (err?.message === 'post-not-found') {
              this.msg = 'המודעה לא נמצאה.';
            } else {
              console.error(err);
              this.msg = 'אירעה שגיאה בעת הדירוג.';
            }
            this.busy = false;
          });
      },
      error: () => { this.busy = false; }
    });
  }

  onStarKey(i: number, ev: KeyboardEvent) {
    const k = ev.key;
    if (k === 'Enter' || k === ' ') {
      ev.preventDefault();
      this.setRating(i + 1);
    }
  }

  getDay(date: any): string {
    let d = this.toDateObj(date);
    return d ? d.getDate().toString().padStart(2, '0') : '';
  }
  getMonthName(date: any): string {
    let d = this.toDateObj(date);
    if (!d) return '';
    const months = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
    return months[d.getMonth()];
  }
  getFormattedDate(date: any): string {
    let d = this.toDateObj(date);
    if (!d) return '';
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
  }
  private toDateObj(dt: any): Date | null {
    if (!dt) return null;
    if (typeof dt.toDate === 'function') return dt.toDate();
    if (typeof dt === 'string' || typeof dt === 'number') return new Date(dt);
    return dt as Date;
  }
}
