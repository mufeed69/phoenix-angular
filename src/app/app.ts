import { Component, signal } from '@angular/core';
import { PhoenixRenderer } from './components/phoenix-renderer/phoenix-renderer';

@Component({
  selector: 'app-root',
  imports: [PhoenixRenderer],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('phoenix');
}
