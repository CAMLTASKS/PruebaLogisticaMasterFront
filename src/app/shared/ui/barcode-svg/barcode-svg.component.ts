import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

interface BarraCodigo {
  readonly x: number;
  readonly width: number;
}

/**
 * Componente SVG reactivo que renderiza un código de barras estilo Code 128 a partir de un valor de remesa.
 */
@Component({
  selector: 'app-barcode-svg',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      [attr.viewBox]="viewBox()"
      class="block w-full"
      [style.height.px]="height()"
      preserveAspectRatio="none"
      role="img"
      [attr.aria-label]="'Código de barras ' + valor()"
    >
      @for (barra of barras(); track barra.x) {
        <rect [attr.x]="barra.x" y="0" [attr.width]="barra.width" height="36" fill="#18191C" />
      }
    </svg>
  `
})
export class BarcodeSvgComponent {
  /** Texto o número de remesa a codificar en barras. */
  readonly valor = input.required<string | number>();

  /** Altura visual en píxeles del código de barras. */
  readonly height = input<number>(34);

  /** Cálculo reactivo de barras y ancho total del viewBox. */
  readonly geometria = computed(() => {
    const texto = String(this.valor() || '1000001');
    const barras: BarraCodigo[] = [];
    let x = 4;

    for (let i = 0; i < texto.length; i++) {
      const code = texto.charCodeAt(i);
      const widths = [(code % 3) + 1, ((code >> 1) % 2) + 1, ((code >> 2) % 3) + 1, 1];
      widths.forEach((n, idx) => {
        if (idx % 2 === 0) {
          barras.push({ x, width: n * 1.7 });
        }
        x += n * 2.1;
      });
    }

    return {
      barras,
      viewBox: `0 0 ${Math.max(120, x + 4)} 36`
    };
  });

  /** Arreglo de barras negras a dibujar en el SVG. */
  readonly barras = computed(() => this.geometria().barras);

  /** Atributo viewBox calculado dinámicamente. */
  readonly viewBox = computed(() => this.geometria().viewBox);
}
