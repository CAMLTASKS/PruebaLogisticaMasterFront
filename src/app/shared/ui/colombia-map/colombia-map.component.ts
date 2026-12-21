import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Modos visuales del mapa editorial según el estado de la operación. */
export type ModoMapaLogistico = 'sin_envios' | 'sin_seleccion' | 'ruta_activa';

/** Coordenadas editoriales de una ciudad en el mapa SVG de Colombia. */
export interface CiudadMapa {
  readonly code: string;
  readonly name: string;
  readonly shortName: string;
  readonly x: number;
  readonly y: number;
  readonly lod: 1 | 2;
}

const CAPITALES_COLOMBIA: readonly CiudadMapa[] = [
  { code: '11001', name: 'Bogotá, D.C.', shortName: 'Bogotá', x: 432, y: 348, lod: 1 },
  { code: '05001', name: 'Medellín', shortName: 'Medellín', x: 348, y: 268, lod: 1 },
  { code: '76001', name: 'Cali', shortName: 'Cali', x: 304, y: 402, lod: 1 },
  { code: '08001', name: 'Barranquilla', shortName: 'Barranquilla', x: 382, y: 108, lod: 1 },
  { code: '13001', name: 'Cartagena de Indias', shortName: 'Cartagena', x: 350, y: 128, lod: 1 },
  { code: '68001', name: 'Bucaramanga', shortName: 'Bucaramanga', x: 472, y: 238, lod: 1 },
  { code: '47001', name: 'Santa Marta', shortName: 'Santa Marta', x: 410, y: 98, lod: 1 },
  { code: '66001', name: 'Pereira', shortName: 'Pereira', x: 350, y: 332, lod: 1 },
  { code: '17001', name: 'Manizales', shortName: 'Manizales', x: 364, y: 316, lod: 2 },
  { code: '63001', name: 'Armenia', shortName: 'Armenia', x: 354, y: 352, lod: 2 },
  { code: '73001', name: 'Ibagué', shortName: 'Ibagué', x: 384, y: 362, lod: 1 },
  { code: '50001', name: 'Villavicencio', shortName: 'Villavicencio', x: 468, y: 374, lod: 1 },
  { code: '54001', name: 'Cúcuta', shortName: 'Cúcuta', x: 518, y: 214, lod: 1 },
  { code: '52001', name: 'Pasto', shortName: 'Pasto', x: 274, y: 508, lod: 1 },
  { code: '41001', name: 'Neiva', shortName: 'Neiva', x: 378, y: 422, lod: 2 },
  { code: '19001', name: 'Popayán', shortName: 'Popayán', x: 300, y: 454, lod: 2 },
  { code: '15001', name: 'Tunja', shortName: 'Tunja', x: 464, y: 306, lod: 2 },
  { code: '23001', name: 'Montería', shortName: 'Montería', x: 334, y: 192, lod: 2 },
  { code: '70001', name: 'Sincelejo', shortName: 'Sincelejo', x: 364, y: 168, lod: 2 },
  { code: '20001', name: 'Valledupar', shortName: 'Valledupar', x: 458, y: 132, lod: 2 },
  { code: '44001', name: 'Riohacha', shortName: 'Riohacha', x: 472, y: 84, lod: 2 },
  { code: '18001', name: 'Florencia', shortName: 'Florencia', x: 366, y: 486, lod: 2 },
  { code: '27001', name: 'Quibdó', shortName: 'Quibdó', x: 296, y: 302, lod: 2 },
  { code: '85001', name: 'Yopal', shortName: 'Yopal', x: 526, y: 324, lod: 2 },
  { code: '81001', name: 'Arauca', shortName: 'Arauca', x: 582, y: 256, lod: 2 },
  { code: '86001', name: 'Mocoa', shortName: 'Mocoa', x: 318, y: 514, lod: 2 },
  { code: '88001', name: 'San Andrés', shortName: 'San Andrés', x: 96, y: 90, lod: 1 },
  { code: '91001', name: 'Leticia', shortName: 'Leticia', x: 632, y: 626, lod: 1 },
  { code: '94001', name: 'Inírida', shortName: 'Inírida', x: 682, y: 374, lod: 2 },
  { code: '95001', name: 'San José del Guaviare', shortName: 'S.J. Guaviare', x: 522, y: 448, lod: 2 },
  { code: '97001', name: 'Mitú', shortName: 'Mitú', x: 622, y: 492, lod: 2 },
  { code: '99001', name: 'Puerto Carreño', shortName: 'Pto. Carreño', x: 706, y: 306, lod: 2 }
];

function normalizarTexto(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function buscarCiudad(criterio: string | null | undefined, fallbackIndex: number): CiudadMapa {
  if (!criterio) return CAPITALES_COLOMBIA[fallbackIndex];
  const limpio = normalizarTexto(criterio);
  return (
    CAPITALES_COLOMBIA.find(
      (c) =>
        c.code === criterio.trim() ||
        normalizarTexto(c.name) === limpio ||
        normalizarTexto(c.shortName) === limpio ||
        limpio.includes(normalizarTexto(c.shortName))
    ) ?? CAPITALES_COLOMBIA[fallbackIndex]
  );
}

/**
 * Mapa editorial SVG de Colombia con las 32 capitales DANE y modos de estado operativo:
 * sin envíos, sin selección o con ruta activa trazada.
 */
@Component({
  selector: 'app-colombia-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="relative h-full min-h-[420px] w-full overflow-hidden rounded-[20px] border border-[var(--color-line)] bg-[#E3E7ED]"
    >
      <svg
        viewBox="0 0 860 680"
        preserveAspectRatio="xMidYMid slice"
        class="block h-full w-full select-none"
        role="img"
        [attr.aria-label]="etiquetaAccesible()"
      >
        <defs>
          <linearGradient id="cmap-sea" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#E3E7ED" />
            <stop offset="50%" stop-color="#EBEEF3" />
            <stop offset="100%" stop-color="#DCE1E8" />
          </linearGradient>
          <linearGradient id="cmap-land" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FFFFFF" />
            <stop offset="55%" stop-color="#FBFBF8" />
            <stop offset="100%" stop-color="#F6F7F9" />
          </linearGradient>
          <filter id="cmap-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="4" stdDeviation="3.5" flood-color="#1E293B" flood-opacity="0.16" />
          </filter>
        </defs>

        <rect x="-40" y="-40" width="940" height="760" fill="url(#cmap-sea)" />

        <!-- Países vecinos -->
        <path d="M 45 182 L 210 198 L 288 238 L 258 272 L 45 225 Z" fill="#DCE0E7" opacity="0.86" />
        <path d="M 505 70 L 770 92 L 850 315 L 706 325 L 604 248 L 518 214 Z" fill="#DCE0E7" opacity="0.78" />
        <path d="M 210 490 L 316 512 L 285 650 L 140 620 Z" fill="#DCE0E7" opacity="0.76" />
        <path d="M 510 490 L 820 445 L 860 720 L 450 720 Z" fill="#DCE0E7" opacity="0.74" />

        <text x="235" y="64" fill="#8892A2" font-size="12" font-weight="800" letter-spacing="2">
          MAR CARIBE
        </text>
        <text
          x="150"
          y="395"
          fill="#8892A2"
          font-size="11.5"
          font-weight="800"
          letter-spacing="1.8"
          transform="rotate(-74 150 395)"
        >
          OCÉANO PACÍFICO
        </text>

        <!-- Silueta de Colombia -->
        <path
          d="M 492 56 L 522 68 L 506 102 L 468 122 L 434 100 L 400 94 L 366 112 L 336 146 L 314 188 L 278 206 L 260 238 L 266 306 L 254 372 L 278 426 L 246 484 L 238 518 L 288 542 L 355 548 L 432 584 L 528 606 L 598 622 L 628 646 L 652 624 L 612 566 L 628 510 L 700 448 L 716 372 L 726 304 L 642 258 L 582 232 L 518 214 L 502 164 L 488 122 Z"
          fill="url(#cmap-land)"
          stroke="#FFFFFF"
          stroke-width="4.5"
          stroke-linejoin="round"
          filter="url(#cmap-shadow)"
        />

        <!-- Relieve de las 3 Cordilleras -->
        <g fill="none" stroke="#E4E7EC" stroke-width="7" stroke-linecap="round" opacity="0.85">
          <path d="M 278 485 Q 305 390 318 290" />
          <path d="M 320 465 Q 362 365 362 255" />
          <path d="M 382 440 Q 436 350 478 232" />
        </g>

        <!-- Ríos Magdalena, Cauca y Meta -->
        <g fill="none" stroke="#C9D3E3" stroke-linecap="round">
          <path d="M 382 108 Q 402 188 416 274 Q 402 356 382 432" stroke-width="4.5" />
          <path d="M 370 182 Q 350 254 342 328 Q 318 382 294 454" stroke-width="3" opacity="0.85" />
          <path d="M 468 374 Q 555 342 706 306" stroke-width="3" opacity="0.8" />
        </g>

        <!-- Inset San Andrés y Providencia -->
        <g transform="translate(26, 48)">
          <rect
            x="0"
            y="0"
            width="136"
            height="84"
            rx="14"
            fill="rgba(255,255,255,0.28)"
            stroke="#FFFFFF"
            stroke-width="1.8"
            stroke-dasharray="4 3"
          />
          <text x="10" y="16" fill="#8892A2" font-size="8.5" font-weight="800">SAN ANDRÉS Y PROV.</text>
          <path d="M 62 36 Q 74 30 78 42 Q 72 56 60 50 Z" fill="#FBFBF8" stroke="#FFFFFF" stroke-width="1.5" />
          <circle cx="94" cy="30" r="3.5" fill="#FBFBF8" stroke="#FFFFFF" stroke-width="1.2" />
        </g>

        <!-- Capitales -->
        @for (ciudad of ciudades; track ciudad.code) {
          <g [attr.transform]="'translate(' + ciudad.x + ',' + ciudad.y + ')'">
            <circle
              [attr.r]="ciudad.lod === 1 ? 4 : 2.8"
              fill="#FFFFFF"
              stroke="#5E6470"
              stroke-width="1.5"
            />
            @if (ciudad.lod === 1) {
              <text
                [attr.x]="ciudad.lod === 1 ? 8 : 6"
                y="3.5"
                fill="#2E3830"
                font-size="10.2"
                font-weight="700"
                style="paint-order:stroke;stroke:#F4F5F7;stroke-width:3px;"
              >
                {{ ciudad.shortName }}
              </text>
            }
          </g>
        }

        <!-- Ruta activa (solo cuando existe una remesa seleccionada) -->
        @if (modo() === 'ruta_activa') {
          <path
            [attr.d]="rutaPath()"
            fill="none"
            stroke="#FFFFFF"
            stroke-width="10"
            stroke-linecap="round"
            opacity="0.9"
          />
          <path
            [attr.d]="rutaPath()"
            fill="none"
            stroke="#2F62B5"
            stroke-width="5"
            stroke-linecap="round"
          />

          <!-- Pin Origen -->
          <g [attr.transform]="'translate(' + origen().x + ',' + origen().y + ')'">
            <circle r="10" fill="#121212" stroke="#FFFFFF" stroke-width="2.6" />
            <circle r="3.5" fill="#2F62B5" />
            <g transform="translate(0, -18)">
              <rect x="-46" y="-14" width="92" height="20" rx="10" fill="#121212" opacity="0.92" />
              <text x="0" y="-1" fill="#FFFFFF" font-size="9.5" font-weight="700" text-anchor="middle">
                {{ origen().shortName }}
              </text>
            </g>
          </g>

          <!-- Pin Destino -->
          <g [attr.transform]="'translate(' + destino().x + ',' + destino().y + ')'">
            <circle r="14" fill="#2F62B5" opacity="0.22" />
            <circle r="8.5" fill="#2F62B5" stroke="#FFFFFF" stroke-width="2.6" />
            <g transform="translate(0, -18)">
              <rect x="-46" y="-14" width="92" height="20" rx="10" fill="#2F62B5" opacity="0.95" />
              <text x="0" y="-1" fill="#FFFFFF" font-size="9.5" font-weight="700" text-anchor="middle">
                {{ destino().shortName }}
              </text>
            </g>
          </g>
        }
      </svg>

      <!-- Estado visual flotante según modo operativo -->
      @if (modo() === 'ruta_activa') {
        <div
          class="pointer-events-none absolute bottom-4 left-4 flex items-center gap-3 rounded-full border border-[var(--color-line)] bg-white/95 px-3.5 py-1.5 text-xs font-medium text-[var(--color-ink)] shadow-sm backdrop-blur-sm"
        >
          <span class="inline-flex items-center gap-1.5">
            <span class="h-2 w-2 rounded-full bg-[var(--color-ink)]"></span>
            {{ origen().shortName }}
          </span>
          <span class="text-[var(--color-subtle)]">→</span>
          <span class="inline-flex items-center gap-1.5">
            <span class="h-2 w-2 rounded-full bg-[var(--color-brand)]"></span>
            {{ destino().shortName }}
          </span>
          <span class="border-l border-[var(--color-line)] pl-3 tabular-nums text-[var(--color-muted)]">
            {{ distanciaEstimadaKm() }} km
          </span>
        </div>
      } @else {
        <div
          class="pointer-events-none absolute inset-x-4 bottom-4 flex justify-center sm:inset-x-auto sm:left-4 sm:justify-start"
        >
          <div
            class="flex items-center gap-3 rounded-2xl border border-[var(--color-line)] bg-white/95 px-4 py-2.5 shadow-sm backdrop-blur-sm"
          >
            <span
              class="h-2.5 w-2.5 shrink-0 rounded-full"
              [class.bg-[var(--color-subtle)]]="modo() === 'sin_envios'"
              [class.bg-[var(--color-brand)]]="modo() === 'sin_seleccion'"
            ></span>
            <div>
              <p class="text-xs font-bold text-[var(--color-ink)]">
                {{
                  modo() === 'sin_envios'
                    ? 'No hay envíos para mostrar'
                    : 'Selecciona un envío para mostrar'
                }}
              </p>
              <p class="text-[11px] text-[var(--color-muted)]">
                {{
                  modo() === 'sin_envios'
                    ? 'Registra la primera remesa para trazar la ruta nacional.'
                    : 'Elige una remesa de la bandeja operativa para ver su corredor.'
                }}
              </p>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class ColombiaMapComponent {
  /** Modo operativo del mapa: sin envíos, sin selección o ruta activa. */
  readonly modo = input<ModoMapaLogistico>('sin_envios');

  /** Código DANE o nombre de la ciudad de origen. */
  readonly ciudadOrigen = input<string | null>(null);

  /** Código DANE o nombre de la ciudad de destino. */
  readonly ciudadDestino = input<string | null>(null);

  /** Catálogo estático de las 32 capitales para el renderizado SVG. */
  readonly ciudades = CAPITALES_COLOMBIA;

  /** Ciudad de origen resuelta en coordenadas del mapa. */
  readonly origen = computed<CiudadMapa>(() => buscarCiudad(this.ciudadOrigen(), 0));

  /** Ciudad de destino resuelta en coordenadas del mapa. */
  readonly destino = computed<CiudadMapa>(() => buscarCiudad(this.ciudadDestino(), 1));

  /** Trayectoria curva cuadrática entre origen y destino. */
  readonly rutaPath = computed<string>(() => {
    const o = this.origen();
    const d = this.destino();
    const mx = (o.x + d.x) / 2;
    const my = (o.y + d.y) / 2;
    const dx = d.x - o.x;
    const dy = d.y - o.y;
    const cx = mx - dy * 0.16;
    const cy = my + dx * 0.16;
    return `M ${o.x} ${o.y} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${d.x} ${d.y}`;
  });

  /** Distancia logística estimada en kilómetros entre origen y destino. */
  readonly distanciaEstimadaKm = computed<number>(() => {
    const o = this.origen();
    const d = this.destino();
    const distPx = Math.hypot(d.x - o.x, d.y - o.y);
    return Math.max(45, Math.round(distPx * 3.6));
  });

  /** Descripción accesible del mapa según su estado actual. */
  readonly etiquetaAccesible = computed<string>(() => {
    if (this.modo() === 'sin_envios') return 'Mapa de Colombia sin envíos para mostrar';
    if (this.modo() === 'sin_seleccion') return 'Mapa de Colombia: selecciona un envío para mostrar su ruta';
    return `Mapa de ruta logística de ${this.origen().shortName} a ${this.destino().shortName}`;
  });
}
