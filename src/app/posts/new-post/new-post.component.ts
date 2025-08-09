import { Component, EventEmitter, Output, OnInit, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { PostsService } from 'src/app/services/posts/posts.service';
import { CategoriesService } from 'src/app/services/categories/categories.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { trigger, transition, style, animate } from '@angular/animations';
import { Post } from 'src/app/models/post';

@Component({
  selector: 'app-new-post',
  templateUrl: './new-post.component.html',
  styleUrls: ['./new-post.component.css'],
  animations: [
    trigger('slideAddCategory', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-50px)' }),
        animate('300ms cubic-bezier(.3,1.5,.5,1.01)', style({ opacity: 1, transform: 'translateY(0)' }))
      ]),
      transition(':leave', [
        animate('300ms cubic-bezier(.3,1.5,.5,1.01)', style({ opacity: 0, transform: 'translateY(-40px)' }))
      ])
    ])
  ]
})
export class NewPostComponent implements OnInit, AfterViewInit {
  @Output() closePanel = new EventEmitter<void>();
  @ViewChild('formAnchor') formAnchor!: ElementRef;
  @ViewChild('panelAnchor') panelAnchor!: ElementRef;

  posts: Post[] = [];
  categories: { id: string, name: string, hidden?: boolean }[] = [];
  showAddForm = false;
  editMode = false;
  editIndex: number | null = null;
  isLoading = false;

  postForm!: FormGroup;
  uncatId: string | null = null; 

  formSubmitted = false;

  constructor(
    private postsService: PostsService,
    private categoriesService: CategoriesService,
    private fb: FormBuilder
  ) {}

  ngOnInit() {
    this.postForm = this.fb.group({
      title: ['', Validators.required],
      content: [''],
      categoryId: ['', Validators.required],
      imageUrl: [''],
      isFeatured: [false],
      status: ['published'],
    });

    this.categoriesService.getCategories().subscribe((categories: any) => {
      this.categories = categories.map((c: any) => ({
        id: c.id,
        name: c.name,
        hidden: c.hidden
      }));
      // מוצא את הקטגוריה ברירת מחדל לפי שדה hidden או שם
      const unc = this.categories.find(c => c.hidden === true || c.name === 'Uncategorized');
      this.uncatId = unc ? unc.id : null;
      // אם פותחים טופס חדש - עדכן גם את ברירת המחדל בשדה
      if (!this.editMode && this.uncatId && this.postForm.get('categoryId')?.value === '') {
        this.postForm.patchValue({ categoryId: this.uncatId });
      }
    });

    this.loadPosts();
  }

  ngAfterViewInit() {
    setTimeout(() => {
      if (this.panelAnchor) {
        this.panelAnchor.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 50);
  }

  loadPosts() {
    this.postsService.getPosts().subscribe(posts => {
      this.posts = posts;
    });
  }

  getEmptyPost(): Post {
    return {
      title: '',
      categoryId: '',
      category: '',
      imageUrl: '',
      content: '',
      isFeatured: false,
      status: 'published',
      createdAt: null,
      updatedAt: null,
      rating: 0,
      ratingCount: 0,
    };
  }

  toggleAddPost(post: Post | null = null, idx: number | null = null) {
    this.formSubmitted = false;
    if (post) {
      this.editMode = true;
      this.editIndex = idx;
      this.postForm.setValue({
        title: post.title || '',
        content: post.content || '',
        categoryId: post.categoryId || (this.uncatId || ''),
        imageUrl: post.imageUrl || '',
        isFeatured: post.isFeatured || false,
        status: post.status || 'published',
      });
      this.showAddForm = true;
      setTimeout(() => {
        if (this.showAddForm && this.formAnchor) {
          this.formAnchor.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 50);
    } else {
      this.editMode = false;
      this.editIndex = null;
      this.postForm.reset({
        title: '',
        content: '',
        categoryId: this.uncatId || '',
        imageUrl: '',
        isFeatured: false,
        status: 'published'
      });
      this.showAddForm = !this.showAddForm;
      setTimeout(() => {
        if (this.showAddForm && this.formAnchor) {
          this.formAnchor.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 50);
    }
  }

  addPost() {
    this.formSubmitted = true;
    if (this.postForm.invalid) {
      this.postForm.markAllAsTouched();
      return;
    }
    this.isLoading = true;

    const formValue = this.postForm.value;
    let categoryId = formValue.categoryId || this.uncatId || '';
    const selectedCategory = this.categories.find(c => c.id === categoryId);

    const post: any = {
      ...this.getEmptyPost(),
      ...formValue,
      categoryId: categoryId,
      category: selectedCategory ? selectedCategory.name : '',
      permalink: this.slugify(formValue.title),
    };

    if (this.editMode && this.editIndex !== null) {
      post.id = this.posts[this.editIndex].id;
      // *** שמור תמיד את createdAt המקורי (ולא להעלים אותו) ***
      post.createdAt = this.posts[this.editIndex].createdAt;
      this.postsService.updatePost(post.id, post)
        .then(() => {
          this.toggleAddPost();
          this.isLoading = false;
        })
        .catch(() => { this.isLoading = false; });
    } else {
      this.postsService.addPost(post)
        .then(() => {
          this.toggleAddPost();
          this.isLoading = false;
        })
        .catch(() => { this.isLoading = false; });
    }
  }

  deletePost(idx: number) {
    const post = this.posts[idx];
    if (post.id && confirm('האם למחוק את המודעה?')) {
      this.postsService.deletePost(post.id);
    }
  }

  onClose() {
    this.closePanel.emit();
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (!file) return;

    const MAX_SIZE = 1024 * 1024;
    if (file.size > MAX_SIZE) {
      alert('התמונה גדולה מדי (מעל 1MB), אנא בחר תמונה קטנה יותר.');
      return;
    }
    const reader = new FileReader();
    reader.onload = e => {
      this.postForm.patchValue({ imageUrl: reader.result as string });
    };
    reader.readAsDataURL(file);
  }

  slugify(str: string): string {
    return str.trim().toLowerCase()
      .replace(/[\u0590-\u05FF]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  toggleFeatured() {
    this.postForm.patchValue({ isFeatured: !this.postForm.value.isFeatured });
  }
}
