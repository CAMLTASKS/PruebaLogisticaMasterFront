import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Nombres válidos de iconos SVG ubicados en `public/assets/icons/`.
 */
export type NombreIconoSvg =
  | 'brand-logo'
  | 'box-isometric'
  | 'courier-avatar'
  | 'print'
  | 'search'
  | 'close';

/**
 * Componente compartido que resuelve y renderiza de forma reactiva iconos SVG
 * desde la carpeta `assets/icons/`, soportando modo monocromo (`currentColor`) o multicolor.
 */
@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (multicolor()) {
      <img
        [src]="rutaSvg()"
        [width]="size()"
        [height]="size()"
        [alt]="alt()"
        [attr.aria-hidden]="alt() ? null : true"
        class="inline-block shrink-0 select-none object-contain"
      />
    } @else {
      <span
        role="img"
        [attr.aria-label]="alt() || null"
        [attr.aria-hidden]="alt() ? null : true"
        class="inline-block shrink-0 bg-current"
        [style.width.px]="size()"
        [style.height.px]="size()"
        [style.maskImage]="mascaraCss()"
        [style.webkitMaskImage]="mascaraCss()"
        style="mask-repeat:no-repeat;mask-position:center;mask-size:contain;-webkit-mask-repeat:no-repeat;-webkit-mask-position:center;-webkit-mask-size:contain;"
      ></span>
    }
  `
})
export class AppIconComponent {
  /** Nombre del archivo SVG (sin extensión) en `public/assets/icons/`. */
  readonly name = input.required<NombreIconoSvg>();

  /** Tamaño cuadrado en píxeles del icono. */
  readonly size = input<number>(20);

  /** Si es true, conserva los colores originales del SVG mediante `<img>`. */
  readonly multicolor = input<boolean>(false);

  /** Texto alternativo accesible opcional. */
  readonly alt = input<string>('');

  /** Ruta reactiva al recurso SVG en la carpeta de iconos. */
  readonly rutaSvg = computed<string>(() => `assets/icons/${this.name()}.svg`);

  /** Expresión CSS `url(...)` para aplicar máscara monocroma reactiva. */
  readonly mascaraCss = computed<string>(() => `url('${this.rutaSvg()}')`);
}
