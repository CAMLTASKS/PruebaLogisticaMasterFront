import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ShipmentFormPage } from './shipment-form.page';

const CONFIG_MOCK = {
  pesoBaseKg: 5,
  tarifaBaseCop: 45000,
  tarifaKgAdicionalCop: 2000,
  valorDeclaradoMaximoCop: 1500000,
  volumenMaximoM3: 1.2,
  tasaIva: 0.19,
  rangos: [
    { montoMinimoExclusivo: 0, montoMaximoInclusivo: 100000, tasaRecargo: 0.01 },
    { montoMinimoExclusivo: 100000, montoMaximoInclusivo: 500000, tasaRecargo: 0.015 },
    { montoMinimoExclusivo: 500000, montoMaximoInclusivo: 750000, tasaRecargo: 0.025 },
    { montoMinimoExclusivo: 750000, montoMaximoInclusivo: 1000000, tasaRecargo: 0.03 },
    { montoMinimoExclusivo: 1000000, montoMaximoInclusivo: 1500000, tasaRecargo: 0.04 }
  ]
};

describe('ShipmentFormPage', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ShipmentFormPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  function cargarCatalogosIniciales(): ReturnType<typeof TestBed.createComponent<ShipmentFormPage>> {
    const fixture = TestBed.createComponent(ShipmentFormPage);
    fixture.detectChanges();

    httpMock.expectOne('/api/v1/cities').flush([
      { codigo: '11001', nombre: 'Bogotá, D.C.', departamento: 'Bogotá D.C.' },
      { codigo: '05001', nombre: 'Medellín', departamento: 'Antioquia' }
    ]);
    httpMock.expectOne('/api/v1/pricing/configuration').flush(CONFIG_MOCK);
    fixture.detectChanges();
    return fixture;
  }

  it('debe liquidar reactivamente los 3 escenarios oficiales de la prueba técnica', () => {
    const fixture = cargarCatalogosIniciales();
    const comp = fixture.componentInstance;

    // Escenario 1: 4 kg, 0.4x0.3x0.2 m, $80.000 -> Total $54.085,50
    comp.formulario.controls.paquete.patchValue({
      largoM: '0.4',
      anchoM: '0.3',
      altoM: '0.2',
      pesoKg: '4',
      valorDeclaradoCop: '80000'
    });
    comp.sincronizarPaquete();
    expect(comp['shipmentStore'].liquidacion().totalCop).toBe(54085.5);

    // Escenario 2: 8 kg, 0.5x0.5x0.4 m, $600.000 -> Total $62.207,25
    comp.formulario.controls.paquete.patchValue({
      largoM: '0.5',
      anchoM: '0.5',
      altoM: '0.4',
      pesoKg: '8',
      valorDeclaradoCop: '600000'
    });
    comp.sincronizarPaquete();
    expect(comp['shipmentStore'].liquidacion().totalCop).toBe(62207.25);

    // Escenario 3: 15 kg, 1x1x1 m, $1.200.000 -> Total $80.444,00
    comp.formulario.controls.paquete.patchValue({
      largoM: '1',
      anchoM: '1',
      altoM: '1',
      pesoKg: '15',
      valorDeclaradoCop: '1200000'
    });
    comp.sincronizarPaquete();
    expect(comp['shipmentStore'].liquidacion().totalCop).toBe(80444);
  });

  it('debe bloquear la admisión, mantener el cálculo y abrir alerta modal al superar límites', () => {
    const fixture = cargarCatalogosIniciales();
    const comp = fixture.componentInstance;

    comp.formulario.controls.paquete.patchValue({
      largoM: '12',
      anchoM: '12',
      altoM: '12',
      pesoKg: '12',
      valorDeclaradoCop: '450000'
    });
    comp.sincronizarPaquete();
    fixture.detectChanges();

    expect(comp['shipmentStore'].volumenExcedido()).toBe(true);
    expect(comp['shipmentStore'].liquidacion().totalCop).toBeGreaterThan(0);
    expect(comp['shipmentStore'].alertaModal()?.codigo).toBe('VOLUMEN');
    expect(comp.formularioBloqueado()).toBe(true);

    comp.formulario.controls.paquete.patchValue({
      largoM: '0.5',
      anchoM: '0.5',
      altoM: '0.4',
      pesoKg: '5',
      valorDeclaradoCop: '1500001'
    });
    comp.sincronizarPaquete();
    fixture.detectChanges();

    expect(comp['shipmentStore'].valorDeclaradoExcedido()).toBe(true);
    expect(comp['shipmentStore'].alertaModal()?.codigo).toBe('VALOR_DECLARADO');
    expect(comp.formularioBloqueado()).toBe(true);

    comp.confirmarEnvio();
    expect(comp.esCampoInvalido('remitente', 'primerNombre')).toBe(true);
  });
});
