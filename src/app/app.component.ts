import { Component } from '@angular/core';
import { AngularFirestore } from '@angular/fire/compat/firestore';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  title = 'SemiProject';

  constructor(private firestore: AngularFirestore) {
    this.firestore.collection('test').valueChanges().subscribe(val => {
      console.log('Firestore test:', val);
    });
  }
}
