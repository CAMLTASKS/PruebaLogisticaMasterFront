import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from '../navbar/navbar.component';

/**
 * Contenedor estructural autenticado que agrupa el menú independiente y el área principal de vistas.
 */
@Component({
  selector: 'app-shell',
  imports: [NavbarComponent, RouterOutlet],
  templateUrl: './app-shell.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppShellComponent {}
