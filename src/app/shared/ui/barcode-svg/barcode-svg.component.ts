import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

interface BarraCodigo {
  readonly x: number;
  readonly width: number;
}

/**
 * Tabla oficial de patrones Code 128 (ISO/IEC 15417) para valores 0..106.
 * Cada cadena representa los anchos alternados (barra, espacio, barra, espacio, barra, espacio[...]).
 */
const CODE128_PATTERNS: readonly string[] = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112'
];

function codificarCode128B(texto: string): readonly number[] {
  const limpio = texto.replace(/[^\x20-\x7E]/g, '') || '1000001';
  const startB = 104;
  const codigos: number[] = [startB];
  let checksum = startB;

  for (let i = 0; i < limpio.length; i++) {
    const code = limpio.charCodeAt(i) - 32;
    codigos.push(code);
    checksum += code * (i + 1);
  }

  codigos.push(checksum % 103);
  codigos.push(106); // Stop
  return codigos;
}

/**
 * Componente SVG reactivo que genera un código de barras estándar Code 128B (ISO/IEC 15417)
 * con dígito de verificación Mod-103 legible por escáneres logísticos.
 */
@Component({
  selector: 'app-barcode-svg',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="w-full">
      <svg
        [attr.viewBox]="viewBox()"
        class="block w-full"
        [style.height.px]="height()"
        preserveAspectRatio="none"
        role="img"
        [attr.aria-label]="'Código de barras Code 128 ' + valor()"
      >
        @for (barra of barras(); track barra.x) {
          <rect [attr.x]="barra.x" y="0" [attr.width]="barra.width" height="40" fill="#18191C" />
        }
      </svg>
      @if (mostrarTexto()) {
        <p class="mt-1 text-center font-mono text-[11px] font-bold tracking-[0.22em] text-[#18191C]">
          {{ valor() }}
        </p>
      }
    </div>
  `
})
export class BarcodeSvgComponent {
  /** Texto o número de remesa a codificar en Code 128B. */
  readonly valor = input.required<string | number>();

  /** Altura visual en píxeles de las barras. */
  readonly height = input<number>(36);

  /** Muestra el número legible centrado debajo del código de barras. */
  readonly mostrarTexto = input<boolean>(false);

  /** Cálculo reactivo de barras Code 128B y ancho total del viewBox. */
  readonly geometria = computed(() => {
    const texto = String(this.valor() || '1000001');
    const simbolos = codificarCode128B(texto);
    const barras: BarraCodigo[] = [];
    const modulo = 1.6;
    let x = 8; // Zona tranquila izquierda

    for (const simbolo of simbolos) {
      const patron = CODE128_PATTERNS[simbolo] ?? CODE128_PATTERNS[0];
      for (let i = 0; i < patron.length; i++) {
        const ancho = Number(patron[i]) * modulo;
        if (i % 2 === 0) {
          barras.push({ x: Number(x.toFixed(2)), width: Number(ancho.toFixed(2)) });
        }
        x += ancho;
      }
    }

    return {
      barras,
      viewBox: `0 0 ${Math.ceil(x + 8)} 40`
    };
  });

  /** Arreglo de barras negras a dibujar en el SVG. */
  readonly barras = computed(() => this.geometria().barras);

  /** Atributo viewBox calculado dinámicamente. */
  readonly viewBox = computed(() => this.geometria().viewBox);
}
