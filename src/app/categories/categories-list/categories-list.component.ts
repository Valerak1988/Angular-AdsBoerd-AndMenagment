import { Component, OnInit, ViewChild, ElementRef, AfterViewInit, Output, EventEmitter } from '@angular/core';
import { CategoriesService } from 'src/app/services/categories/categories.service';
import { PostsService } from 'src/app/services/posts/posts.service';
import { map } from 'rxjs/operators';

const BADGE_COLORS = [
  'bg-green', 'bg-orgn', 'bg-blu', 'bg-violet',
  'bg-cyan', 'bg-teal', 'bg-yellow', 'bg-pink', 'bg-brown'
];

@Component({
  selector: 'app-categories-list',
  templateUrl: './categories-list.component.html',
  styleUrls: ['./categories-list.component.css']
})
export class CategoriesListComponent implements OnInit, AfterViewInit {

  @ViewChild('panelAnchor') panelAnchor!: ElementRef;
  @Output() selectCategory = new EventEmitter<string>(); 

  sideCategories: any[] = [];
  tags: any[] = [];
  posts: any[] = [];

  constructor(
    private categoriesService: CategoriesService,
    private postsService: PostsService
  ) {}

  ngOnInit(): void {
    this.loadCategoriesAndCounts();
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      if (this.panelAnchor) {
        this.panelAnchor.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 50);
  }

  loadCategoriesAndCounts() {
    this.categoriesService.getCategories().pipe(
      map(categories =>
        categories
          .filter((cat: any) => !cat.hidden)
          .map((cat: any, i: number) => ({
            ...cat,
            badgeClass: BADGE_COLORS[i % BADGE_COLORS.length],
            count: 0
          }))
      )
    ).subscribe(catList => {
      this.sideCategories = catList;

      this.postsService.getPosts().subscribe(postsList => {
        this.posts = postsList;

        this.sideCategories.forEach(cat => {
          cat.count = this.posts.filter(
            (p: any) => p.categoryId === cat.id && p.status === 'published'
          ).length;
        });

        this.tags = this.sideCategories.map((cat: any) => ({
          name: cat.name,
          title: cat.name,
          placement: 'top'
        }));
      });
    });
  }

  getCategoryRows() {
    const rows = [];
    for (let i = 0; i < this.sideCategories.length; i += 2) {
      rows.push(this.sideCategories.slice(i, i + 2));
    }
    return rows;
  }

  onCategoryClick(catId: string) {
    this.selectCategory.emit(catId);
  }
}
