import { Injectable } from '@angular/core';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { from, map, Observable, of, switchMap } from 'rxjs';
import { User } from 'src/app/models/user';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore'; 

type FirestoreUserDoc = Omit<User, 'createdAt'> & {
  createdAt: firebase.firestore.Timestamp | Date;
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user$ = this.afAuth.authState;
  readonly isLoggedIn$: Observable<boolean> = this.user$.pipe(map(u => !!u));
  readonly userProfile$: Observable<User | null> = this.user$.pipe(
    switchMap((fbUser) => {
      if (!fbUser) return of(null);
      return this.afs.doc<User>(`users/${fbUser.uid}`).valueChanges().pipe(
        map(profile => {
          if (!profile) {
            return {
              uid: fbUser.uid,
              email: fbUser.email || '',
              displayName: fbUser.displayName || undefined,
              photoURL: fbUser.photoURL || undefined,
            };
          }
          return { ...profile, uid: fbUser.uid };
        })
      );
    })
  );

  constructor(
    private afAuth: AngularFireAuth,
    private afs: AngularFirestore
  ) {

    this.afAuth.setPersistence('session');
  }


  signIn(email: string, password: string) {
    return from(this.afAuth.signInWithEmailAndPassword(email, password));
  }


  signOut() {
    return from(this.afAuth.signOut());
  }


  signUp(email: string, password: string) {
    return from(this.afAuth.createUserWithEmailAndPassword(email, password));
  }
  signUpWithProfile(displayName: string, email: string, password: string) {
    return from(
      this.afAuth.createUserWithEmailAndPassword(email, password).then(async (cred) => {
        const user = cred.user;
        if (!user) throw new Error('User UID not available');
        await user.updateProfile({ displayName });
        const userDoc: FirestoreUserDoc & { photoURL?: string | null } = {
          uid: user.uid,
          email,
          displayName,
          role: 'user',
          createdAt: new Date(), 
        };
        if (user.photoURL != null) {
          userDoc.photoURL = user.photoURL;
        } else {
        }
        await this.afs.doc<FirestoreUserDoc>(`users/${user.uid}`).set(userDoc, { merge: true });

        return cred;
      })
    );
  }

  // --- עדכון פרופיל (Auth + Firestore) ---
  updateProfile(displayName?: string, photoURL?: string | null) {
    return from(
      this.afAuth.currentUser.then(async (u) => {
        if (!u) throw new Error('No authenticated user');

        // לעדכן ב-Auth רק שדות שקיבלנו
        const authPatch: { displayName?: string; photoURL?: string | null } = {};
        if (typeof displayName !== 'undefined') authPatch.displayName = displayName;
        if (typeof photoURL !== 'undefined') authPatch.photoURL = photoURL;
        if (Object.keys(authPatch).length) {
          await u.updateProfile(authPatch as { displayName?: string; photoURL?: string });
        }

        // ולעדכן ב-Firestore בלי undefined
        const patch: Partial<User> & { photoURL?: string | null } = {};
        if (typeof displayName !== 'undefined') patch.displayName = displayName;
        if (typeof photoURL !== 'undefined') patch.photoURL = photoURL ?? null;

        if (Object.keys(patch).length) {
          await this.afs.doc<User>(`users/${u.uid}`).set(
            { uid: u.uid, email: u.email || '', ...patch } as User,
            { merge: true }
          );
        }
      })
    );
  }

  // --- איפוס סיסמה ---
  sendPasswordResetEmail(email: string) {
    return from(this.afAuth.sendPasswordResetEmail(email));
  }

  // בדיקת שיטות התחברות למייל (עוזר ל"קיים כבר")
  fetchSignInMethodsForEmail(email: string) {
    return from(this.afAuth.fetchSignInMethodsForEmail(email));
  }
}
