import { Component, OnInit, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { PostsService } from 'src/app/services/posts/posts.service';
import { CategoriesService } from 'src/app/services/categories/categories.service';
import { trigger, transition, style, animate } from '@angular/animations';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-all-post',
  templateUrl: './all-post.component.html',
  styleUrls: ['./all-post.component.css'],
  animations: [
    trigger('slidePosts', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-50px)' }),
        animate('350ms cubic-bezier(.3,1.5,.5,1.01)', style({ opacity: 1, transform: 'translateY(0)' }))
      ]),
      transition(':leave', [
        animate('350ms cubic-bezier(.3,1.5,.5,1.01)', style({ opacity: 0, transform: 'translateY(-40px)' }))
      ])
    ]),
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
export class AllPostComponent implements OnInit, AfterViewInit {
  posts: any[] = [];
  postsOriginal: any[] = [];
  categories: { id: string; name: string; color?: string }[] = [];
  selectedPost: any = null;
  selectedIndex: number | null = null;

  private preserveSelection: { postId: string | null } | null = null;

  filter: any = {
    categoryId: '',
    sortBy: '',
    order: 'desc',
    search: ''
  };

  pageSize = 5;
  pageIndex = 0;
  totalPages = 0;
  maxPageButtons = 5;
  private filteredAll: any[] = [];

  @ViewChild('panelAnchor') panelAnchor!: ElementRef;

  BADGE_COLORS = [
    'bg-green', 'bg-orgn', 'bg-blu', 'bg-violet',
    'bg-cyan', 'bg-teal', 'bg-yellow', 'bg-pink', 'bg-brown'
  ];

  constructor(
    private postsService: PostsService,
    private categoriesService: CategoriesService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.categoriesService.getCategories().subscribe((categories: any[]) => {
      this.categories = categories
        .filter((cat: any) => !cat.hidden && cat.name !== 'Uncategorized')
        .map((cat: any, i: number) => ({
          id: cat.id,
          name: cat.name,
          color: this.BADGE_COLORS[i % this.BADGE_COLORS.length]
        }));
    });

    this.route.queryParams.subscribe(params => {
      this.filter.categoryId = params['category'] || '';
      this.loadPosts();
    });
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      if (this.panelAnchor) {
        this.panelAnchor.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 50);
  }

  loadPosts(): void {
    this.postsService.getPosts().subscribe(posts => {
      this.postsOriginal = posts.filter((p: any) => p.status === 'published');
      this.applyFilters();
    });
  }

  getCategoryInfo(catId: string) {
    return this.categories.find(c => c.id === catId) || { name: 'ללא קטגוריה', color: 'bg-brown' };
  }

  getPostDate(post: any): string {
    if (!post?.createdAt) return '';
    let d = post.createdAt;
    if (d && typeof d.toDate === 'function') d = d.toDate();
    return new Intl.DateTimeFormat('he-IL', {
      year: '2-digit',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }).format(d);
  }

  getShortContent(content: string, words: number = 15): string {
    if (!content) return '';
    const split = content.split(/\s+/);
    if (split.length <= words) return content;
    return split.slice(0, words).join(' ') + '...';
  }

  onFilterChange(filterData: any): void {
    this.preserveSelection = { postId: this.selectedPost?.id || null };
    this.filter = { ...this.filter, ...filterData };
    if (!this.preserveSelection.postId) {
      this.pageIndex = 0;
    }
    this.applyFilters();
  }

  applyFilters(): void {
    let filtered = [...this.postsOriginal];

    if (this.filter.categoryId) {
      filtered = filtered.filter(p => p.categoryId === this.filter.categoryId);
    }

    if (this.filter.search && this.filter.search.trim() !== '') {
      const s = this.filter.search.trim().toLowerCase();
      filtered = filtered.filter(p => (p.title || '').toLowerCase().includes(s));
    }
    if (this.filter.sortBy) {
      filtered = filtered.sort((a, b) => {
        let aVal = a[this.filter.sortBy];
        let bVal = b[this.filter.sortBy];

        if (this.filter.sortBy === 'title') {
          aVal = (aVal || '').toLowerCase();
          bVal = (bVal || '').toLowerCase();
        }
        if (this.filter.sortBy === 'createdAt') {
          aVal = aVal && typeof aVal.toDate === 'function' ? aVal.toDate() : aVal;
          bVal = bVal && typeof bVal.toDate === 'function' ? bVal.toDate() : bVal;
        }

        if (aVal < bVal) return this.filter.order === 'asc' ? -1 : 1;
        if (aVal > bVal) return this.filter.order === 'asc' ? 1 : -1;
        return 0;
      });
    }

    this.filteredAll = filtered;
    this.totalPages = Math.ceil(this.filteredAll.length / this.pageSize) || 1;

    if (this.preserveSelection?.postId) {
      const ixAll = this.filteredAll.findIndex(p => p.id === this.preserveSelection!.postId);
      if (ixAll !== -1) {
        const newPage = Math.floor(ixAll / this.pageSize);
        this.pageIndex = newPage;
        this.updatePage();

        const ixInPage = ixAll - newPage * this.pageSize;
        this.selectedIndex = ixInPage;
        this.selectedPost = this.posts[ixInPage];

        setTimeout(() => {
          const cards = document.getElementsByClassName('post-card');
          if (cards[ixInPage]) (cards[ixInPage] as HTMLElement).scrollIntoView({ behavior: 'smooth', block: 'center' });
          const detailsEl = document.getElementById('detailsPanel');
          if (detailsEl) detailsEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 80);
      } else {
        this.closeDetails();
        if (this.pageIndex > this.totalPages - 1) this.pageIndex = Math.max(0, this.totalPages - 1);
        this.updatePage();
      }
      this.preserveSelection = null;
    } else {
      if (this.pageIndex > this.totalPages - 1) this.pageIndex = Math.max(0, this.totalPages - 1);
      this.updatePage();
    }
  }

  updatePage(): void {
    const start = this.pageIndex * this.pageSize;
    this.posts = this.filteredAll.slice(start, start + this.pageSize);
  }

  goToPage(p: number): void {
    if (p < 0 || p > this.totalPages - 1) return;
    this.pageIndex = p;
    this.updatePage();
    setTimeout(() => this.panelAnchor?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }
  prevPage(): void { if (this.pageIndex > 0) this.goToPage(this.pageIndex - 1); }
  nextPage(): void { if (this.pageIndex < this.totalPages - 1) this.goToPage(this.pageIndex + 1); }

  pageNumbers(): number[] {
    const total = this.totalPages;
    const max = this.maxPageButtons;

    if (total <= max) return Array.from({ length: total }, (_, i) => i);

    const half = Math.floor(max / 2);
    let start = this.pageIndex - half;
    let end = this.pageIndex + half;

    if (start < 0) { end += -start; start = 0; }
    if (end > total - 1) { start -= (end - (total - 1)); end = total - 1; }
    if (start < 0) start = 0;

    const list: number[] = [];
    for (let i = start; i <= end; i++) list.push(i);
    return list;
  }

  showLeftEllipsis(): boolean {
    return this.totalPages > this.maxPageButtons && this.pageNumbers()[0] > 0;
  }
  showRightEllipsis(): boolean {
    const nums = this.pageNumbers();
    return this.totalPages > this.maxPageButtons && nums[nums.length - 1] < this.totalPages - 1;
  }

  openPostDetails(post: any, idx: number): void {
    if (this.selectedPost && this.selectedIndex === idx) {
      this.closeDetails();
      setTimeout(() => {
        const cards = document.getElementsByClassName('post-card');
        if (cards[idx]) (cards[idx] as HTMLElement).scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);
    } else {
      this.selectedPost = post;
      this.selectedIndex = idx;
      setTimeout(() => {
        const detailsEl = document.getElementById('detailsPanel');
        if (detailsEl) detailsEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  }

  closeDetails(): void {
    this.selectedPost = null;
    this.selectedIndex = null;
  }
}
