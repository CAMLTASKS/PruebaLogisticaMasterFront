import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Visualizador dinámico proporcional del paquete según sus dimensiones (L × A × H) y volumen (m³).
 * Permite al operador de ventanilla identificar visualmente la categoría de empaque recomendada.
 */
@Component({
  selector: 'app-package-size-preview',
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="rounded-2xl border p-3.5 transition-colors"
      [class.border-[#F2C8CC]]="excedido()"
      [class.bg-[var(--color-danger-soft)]/50]="excedido()"
      [class.border-[var(--color-line)]]="!excedido()"
      [class.bg-[var(--color-canvas)]/70]="!excedido()"
    >
      <div class="flex items-center justify-between gap-2">
        <div>
          <span class="block text-[10px] font-bold uppercase tracking-wider text-[var(--color-muted)]">
            Empaque sugerido
          </span>
          <strong
            class="text-xs font-extrabold"
            [class.text-[var(--color-danger)]]="excedido()"
            [class.text-[var(--color-ink)]]="!excedido()"
          >
            {{ categoriaEmpaque().titulo }}
          </strong>
        </div>
        <span class="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-[var(--color-ink)]">
          {{ volumenM3() | number: '1.3-3' }} m³
        </span>
      </div>

      <div class="mt-2.5 flex items-center gap-3">
        <!-- Ilustración isométrica escalada proporcionalmente -->
        <div class="flex h-20 w-24 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 border border-[var(--color-line)]">
          <svg viewBox="0 0 120 96" class="h-full w-full" aria-hidden="true">
            <ellipse cx="60" cy="84" [attr.rx]="geometria().sombraRx" ry="6" fill="#C4AD93" opacity="0.35" />
            <g [attr.transform]="geometria().transform">
              <polygon points="60,14 102,32 60,50 18,32" [attr.fill]="excedido() ? '#F2B8BE' : '#E3BC91'" />
              <polygon points="18,32 60,50 60,82 18,64" [attr.fill]="excedido() ? '#E08A93' : '#CFA173'" />
              <polygon points="60,50 102,32 102,64 60,82" [attr.fill]="excedido() ? '#C8343F' : '#BA8B5C'" />
              <polygon points="40,22 49,18 82,33 73,37" [attr.fill]="excedido() ? '#991B24' : '#2F62B5'" />
            </g>
          </svg>
        </div>

        <div class="min-w-0 flex-1 text-[11px] leading-relaxed text-[var(--color-muted)]">
          <p class="font-semibold text-[var(--color-ink)] tabular-nums">
            {{ largoM() | number: '1.2-2' }} × {{ anchoM() | number: '1.2-2' }} × {{ altoM() | number: '1.2-2' }} m
          </p>
          <p>{{ categoriaEmpaque().descripcion }}</p>
          <p class="mt-0.5 tabular-nums">
            Peso vol. ref.: <strong class="text-[var(--color-ink)]">{{ pesoVolumetricoRef() | number: '1.1-1' }} kg</strong>
            @if (pesoKg() > 0) {
              · Báscula: <strong class="text-[var(--color-ink)]">{{ pesoKg() | number: '1.1-2' }} kg</strong>
            }
          </p>
        </div>
      </div>
    </div>
  `
})
export class PackageSizePreviewComponent {
  /** Largo en metros. */
  readonly largoM = input<number>(0);

  /** Ancho en metros. */
  readonly anchoM = input<number>(0);

  /** Alto en metros. */
  readonly altoM = input<number>(0);

  /** Volumen calculado en m³. */
  readonly volumenM3 = input<number>(0);

  /** Peso en kilogramos. */
  readonly pesoKg = input<number>(0);

  /** Indica si supera el límite operativo máximo. */
  readonly excedido = input<boolean>(false);

  /** Peso volumétrico referencial estándar de transporte terrestre (400 kg/m³). */
  readonly pesoVolumetricoRef = computed<number>(() => Math.round(this.volumenM3() * 400 * 10) / 10);

  /** Categoría logística de empaque derivada del volumen y límites. */
  readonly categoriaEmpaque = computed(() => {
    const vol = this.volumenM3();
    if (this.excedido()) {
      return {
        titulo: 'Fuera de capacidad (> 1.2 m³)',
        descripcion: 'Excede el volumen máximo admitido para paquetería estándar.'
      };
    }
    if (vol <= 0) {
      return {
        titulo: 'Pendiente de dimensiones',
        descripcion: 'Ingresa largo, ancho y alto en metros para estimar el empaque.'
      };
    }
    if (vol <= 0.05) {
      return {
        titulo: 'Caja Compacta / Sobre',
        descripcion: 'Ideal para documentos, electrónica menor o paquetería liviana.'
      };
    }
    if (vol <= 0.25) {
      return {
        titulo: 'Caja Estándar Mediana',
        descripcion: 'Apto para mercancía comercial mediana en furgón nacional.'
      };
    }
    if (vol <= 0.7) {
      return {
        titulo: 'Caja Grande',
        descripcion: 'Requiere estiba protegida y manipulación con dos operarios.'
      };
    }
    return {
      titulo: 'Carga Volumétrica / Estiba',
      descripcion: 'Ocupación alta dentro del límite permitido de 1.200 m³.'
    };
  });

  /** Escala visual del SVG proporcional al volumen dentro de [0.48 .. 1.05]. */
  readonly geometria = computed(() => {
    const vol = this.volumenM3();
    const factor = vol <= 0 ? 0.55 : Math.min(1.04, 0.52 + Math.cbrt(Math.min(vol, 1.2)) * 0.48);
    const tx = (60 * (1 - factor)).toFixed(1);
    const ty = (48 * (1 - factor)).toFixed(1);
    return {
      transform: `translate(${tx}, ${ty}) scale(${factor.toFixed(2)})`,
      sombraRx: Math.round(38 * factor)
    };
  });
}
