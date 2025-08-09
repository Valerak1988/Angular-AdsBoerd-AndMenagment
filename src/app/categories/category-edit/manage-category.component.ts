import { Component, Output, EventEmitter, OnInit, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { trigger, transition, style, animate } from '@angular/animations';
import { CategoriesService } from 'src/app/services/categories/categories.service';
import { PostsService } from 'src/app/services/posts/posts.service';

@Component({
  selector: 'app-manage-category',
  templateUrl: './manage-category.component.html',
  styleUrls: ['./manage-category.component.css'],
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
export class ManageCategoryComponent implements OnInit, AfterViewInit {
  @Output() closePanel = new EventEmitter<void>();
  @ViewChild('formAnchor') formAnchor!: ElementRef;
  @ViewChild('panelAnchor') panelAnchor!: ElementRef;

  categories: any[] = [];
  showAddForm = false;
  editMode = false;
  editIndex: number | null = null;
  isLoading = false;
  formSubmitted = false;

  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';

  categoryForm!: FormGroup;

  readonly uncategorizedId = 'UNCATEGORIZED_ID'; 

  get previewImage() {
    return this.categoryForm?.get('imageUrl')?.value;
  }

  constructor(
    private categoriesService: CategoriesService,
    private postsService: PostsService,
    private fb: FormBuilder
  ) {}

  ngOnInit() {
    this.initForm();
    this.loadCategories();
  }

  ngAfterViewInit() {
    setTimeout(() => {
      if (this.panelAnchor) {
        this.panelAnchor.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 50);
  }

  initForm() {
    this.categoryForm = this.fb.group({
      name: ['', Validators.required],
      description: [''],
      imageUrl: ['']
    });
  }

  loadCategories() {
    this.categoriesService.getCategories().subscribe(categories => {
      this.categories = categories.filter((cat: any) => !cat.hidden);
      this.sortTable(this.sortColumn);
    });
  }

  sortTable(column: string) {
    if (!column) return;
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
    this.categories = [...this.categories].sort((a, b) => {
      let aValue, bValue;
      if (column === 'name') {
        aValue = (a.name || '').toLowerCase();
        bValue = (b.name || '').toLowerCase();
        return this.sortDirection === 'asc'
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }
      if (column === 'date') {
        const getDate = (cat: any) =>
          cat.updatedAt?.toDate?.() ||
          cat.updatedAt ||
          cat.createdAt?.toDate?.() ||
          cat.createdAt ||
          new Date(0);
        aValue = getDate(a);
        bValue = getDate(b);
        return this.sortDirection === 'asc'
          ? aValue - bValue
          : bValue - aValue;
      }
      return 0;
    });
  }

  toggleAddCategory(category: any = null, index: number | null = null) {
    this.formSubmitted = false;
    if (category) {
      this.editMode = true;
      this.editIndex = index;
      this.categoryForm.setValue({
        name: category.name || '',
        description: category.description || '',
        imageUrl: category.imageUrl || ''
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
      this.categoryForm.reset();
      this.showAddForm = !this.showAddForm;
      setTimeout(() => {
        if (this.showAddForm && this.formAnchor) {
          this.formAnchor.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 50);
    }
  }

  addCategory() {
    this.formSubmitted = true;
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      return;
    }
    this.isLoading = true;
    const cat = this.categoryForm.value;

    if (this.editMode && this.editIndex !== null) {
      const id = this.categories[this.editIndex].id;
      this.categoriesService.updateCategory(id, cat)
        .then(() => {
          this.toggleAddCategory();
          this.isLoading = false;
        })
        .catch(() => { this.isLoading = false; });
    } else {
      this.categoriesService.addCategory(cat)
        .then(() => {
          this.toggleAddCategory();
          this.isLoading = false;
        })
        .catch(() => { this.isLoading = false; });
    }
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
    reader.onload = () => {
      this.categoryForm.get('imageUrl')?.setValue(reader.result as string);
    };
    reader.readAsDataURL(file);
  }

  onClose() {
    this.closePanel.emit();
  }

  async deleteCategory(i: number) {
    const category = this.categories[i];
    if (!category) return;

    if (category.id === this.uncategorizedId) {
      alert('לא ניתן למחוק את קטגוריית ברירת המחדל.');
      return;
    }

    if (confirm(`האם למחוק את הקטגוריה "${category.name}"?`)) {
      this.isLoading = true;
      try {
        await this.postsService.reassignPostsCategory(category.id, this.uncategorizedId);
        await this.categoriesService.deleteCategory(category.id);
        alert('הקטגוריה נמחקה והמודעות הועברו לקטגוריית ברירת המחדל.');
      } catch (err) {
        console.error(err);
        alert('שגיאה במחיקת הקטגוריה.');
      } finally {
        this.isLoading = false;
      }
    }
  }
}
