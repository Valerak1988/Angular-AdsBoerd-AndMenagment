import { Component, Output, EventEmitter, Input, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'app-filter-bar',
  templateUrl: './filter-bar.component.html',
  styleUrls: ['./filter-bar.component.css']
})
export class FilterBarComponent implements OnInit {
  @Input() categories: { id: string, name: string }[] = [];
  @Output() filterChange = new EventEmitter<any>();

  filter = {
    categoryId: '',
    sortBy: '',
    order: 'desc'
  };

  constructor(private route: ActivatedRoute, private router: Router) {}

  ngOnInit() {
    this.route.queryParamMap.subscribe(params => {
      const fromUrl = params.get('category') || params.get('categoryId') || '';
      if (fromUrl !== this.filter.categoryId) {
        this.filter.categoryId = fromUrl;
        this.filterChange.emit({ ...this.filter });
      }
    });
  }

  onFilterChange() {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { category: this.filter.categoryId || null }, 
      queryParamsHandling: 'merge'
    });

    this.filterChange.emit({ ...this.filter });
  }
}
