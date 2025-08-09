import { Injectable } from '@angular/core';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { Post } from 'src/app/models/post';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class PostsService {
  private collectionName = 'posts';

  constructor(private firestore: AngularFirestore) {}

  getPosts() {
    return this.firestore
      .collection<Post>(this.collectionName, ref => ref.orderBy('createdAt', 'desc'))
      .valueChanges({ idField: 'id' });
  }

  getPostById(id: string): Observable<Post | undefined> {
    return this.firestore
      .collection<Post>(this.collectionName)
      .doc(id)
      .valueChanges({ idField: 'id' }) as Observable<Post | undefined>;
  }

  addPost(post: Post) {
    const postData = { ...post, createdAt: new Date(), rating: 0, ratingCount: 0 };
    return this.firestore.collection<Post>(this.collectionName).add(postData);
  }

  updatePost(id: string, post: Partial<Post>) {
    return this.firestore
      .collection(this.collectionName)
      .doc(id)
      .update({ ...post, updatedAt: new Date() });
  }

  deletePost(id: string) {
    return this.firestore.collection(this.collectionName).doc(id).delete();
  }

  hasUserRated(postId: string, uid: string) {
    const ratingRef = this.firestore
      .collection(this.collectionName)
      .doc(postId)
      .collection('ratings')
      .doc(uid);
    return ratingRef.get().pipe(map(snap => snap.exists));
  }

  ratePost(postId: string, uid: string, value: number): Promise<void> {
    const db = this.firestore.firestore;
    const postRef = db.collection(this.collectionName).doc(postId);
    const ratingRef = postRef.collection('ratings').doc(uid);

    return db.runTransaction(async tx => {
      const [postSnap, ratingSnap] = await Promise.all([tx.get(postRef), tx.get(ratingRef)]);

      if (!postSnap.exists) {
        throw new Error('post-not-found');
      }
      if (ratingSnap.exists) {
        throw new Error('already-rated');
      }

      const post = postSnap.data() as Post;
      const currentCount = post.ratingCount || 0;
      const currentAvg = post.rating || 0;

      const newCount = currentCount + 1;
      const sum = currentAvg * currentCount + value;
      const newAvg = +(sum / newCount).toFixed(2);

      tx.set(ratingRef, { value, createdAt: new Date() });
      tx.update(postRef, {
        rating: newAvg,
        ratingCount: newCount,
        updatedAt: new Date(),
      });
    });
  }
  async reassignPostsCategory(fromCategoryId: string, toCategoryId: string): Promise<void> {
    const db = this.firestore.firestore;
    const baseQuery = db.collection(this.collectionName).where('categoryId', '==', fromCategoryId);

    const pageSize = 450; 
    let lastDoc: any = null;

    while (true) {
      let query: any = baseQuery;
      query = lastDoc ? query.startAfter(lastDoc).limit(pageSize) : query.limit(pageSize);

      const snap = await query.get();
      if (snap.empty) break;

      const batch = db.batch();
      snap.docs.forEach((doc: any) => {
        batch.update(doc.ref, { categoryId: toCategoryId });
      });
      await batch.commit();

      lastDoc = snap.docs[snap.docs.length - 1];
      if (snap.size < pageSize) break;
    }
  }
}
