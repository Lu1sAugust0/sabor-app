import { Component } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-root',
  template: '<ion-router-outlet></ion-router-outlet>',
  standalone: true,
  imports: [IonicModule, CommonModule],
})
export class AppComponent {
  constructor() {}
}
