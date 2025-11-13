import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BluetoothSppComponent } from './bluetooth-spp/bluetooth-spp';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, BluetoothSppComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('bluetooth');
}
