import { Injectable } from '@angular/core';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { map } from 'rxjs/operators';
import { firstValueFrom } from 'rxjs';
import { PostsService } from '../posts/posts.service';

@Injectable({ providedIn: 'root' })
export class CategoriesService {
  constructor(private firestore: AngularFirestore) {}


  getCategories() {
    return this.firestore
      .collection('categories', ref => ref.orderBy('createdAt', 'desc'))
      .snapshotChanges()
      .pipe(
        map(actions =>
          actions.map(a => ({
            id: a.payload.doc.id,
            ...(a.payload.doc.data() as any),
          }))
        )
      );
  }
  addCategory(category: any) {
    const now = new Date();
    return this.firestore.collection('categories').add({
      ...category,
      createdAt: now,
    });
  }
  updateCategory(id: string, category: any) {
    const now = new Date();
    return this.firestore.collection('categories').doc(id).update({
      ...category,
      updatedAt: now,
    });
  }
  async getOrCreateUncategorized(): Promise<{ id: string; name: string; hidden: boolean }> {
    const list = await firstValueFrom(
      this.firestore
        .collection('categories', ref => ref.where('name', '==', 'Uncategorized').limit(1))
        .valueChanges({ idField: 'id' })
    );

    if (list && list.length) return list[0] as any;

    const docRef = this.firestore.collection('categories').doc();
    const data = {
      name: 'Uncategorized',
      description: 'Temporary bucket for deleted categories',
      imageUrl: '',
      hidden: true,
      createdAt: new Date(),
    };
    await docRef.set(data);
    return { id: docRef.ref.id, name: 'Uncategorized', hidden: true };
  }
  async deleteCategoryAndReassign(categoryId: string, postsService: PostsService): Promise<void> {
    const unc = await this.getOrCreateUncategorized();           
    await postsService.reassignPostsCategory(categoryId, unc.id); 
    await this.firestore.doc(`categories/${categoryId}`).delete(); 
  }
  deleteCategory(id: string) {
    return this.firestore.collection('categories').doc(id).delete();
  }
}
