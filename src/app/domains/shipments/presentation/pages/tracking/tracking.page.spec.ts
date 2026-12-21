import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TrackingPage } from './tracking.page';

describe('TrackingPage', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TrackingPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debe mostrar "No hay envíos para mostrar" cuando la API retorna lista vacía', () => {
    const fixture = TestBed.createComponent(TrackingPage);
    fixture.detectChanges();

    const listReq = httpMock.expectOne('/api/v1/shipments?pagina=1&tamanoPagina=20');
    listReq.flush({
      elementos: [],
      pagina: 1,
      tamanoPagina: 20,
      totalRegistros: 0
    });

    fixture.detectChanges();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('No hay envíos para mostrar');
    expect(texto).toContain('Sin envíos pendientes por entregar');
  });

  it('debe mostrar "Selecciona un envío para mostrar" y luego cargar el detalle al seleccionarlo', () => {
    const fixture = TestBed.createComponent(TrackingPage);
    fixture.detectChanges();

    const listReq = httpMock.expectOne('/api/v1/shipments?pagina=1&tamanoPagina=20');
    expect(listReq.request.method).toBe('GET');
    listReq.flush({
      elementos: [
        {
          numeroRemesa: 1000001,
          ciudadOrigen: 'Bogotá, D.C.',
          direccionOrigen: 'Calle 26 # 68-35',
          ciudadDestino: 'Medellín',
          direccionDestino: 'Carrera 43A # 1-50',
          pesoKg: 4,
          volumenM3: 0.024,
          valorDeclaradoCop: 80000,
          totalPagadoCop: 54085.5,
          fechaCreacionUtc: '2026-12-20T12:00:00Z'
        }
      ],
      pagina: 1,
      tamanoPagina: 20,
      totalRegistros: 1
    });

    fixture.detectChanges();
    const textoSinSeleccion = fixture.nativeElement.textContent as string;
    expect(textoSinSeleccion).toContain('Selecciona un envío para mostrar');
    expect(textoSinSeleccion).toContain('Próximo: #1000001');

    fixture.componentInstance.seleccionarEnvio(1000001);

    const detailReq = httpMock.expectOne('/api/v1/shipments/1000001');
    expect(detailReq.request.method).toBe('GET');
    detailReq.flush({
      envioId: '00000000-0000-0000-0000-000000000001',
      numeroRemesa: 1000001,
      remitente: {
        tipoDocumento: 'CC',
        numeroDocumento: '1012345678',
        primerNombre: 'Carlos',
        segundoNombre: null,
        primerApellido: 'Mendoza',
        segundoApellido: null,
        nombreCompleto: 'Carlos Mendoza',
        codigoCiudad: '11001',
        nombreCiudad: 'Bogotá, D.C.',
        direccion: 'Calle 26 # 68-35',
        telefono: '3001234567'
      },
      destinatario: {
        tipoDocumento: 'CC',
        numeroDocumento: '1098765432',
        primerNombre: 'Laura',
        segundoNombre: null,
        primerApellido: 'Gómez',
        segundoApellido: null,
        nombreCompleto: 'Laura Gómez',
        codigoCiudad: '05001',
        nombreCiudad: 'Medellín',
        direccion: 'Carrera 43A # 1-50',
        telefono: '3009876543'
      },
      largoM: 0.4,
      anchoM: 0.3,
      altoM: 0.2,
      volumenM3: 0.024,
      pesoKg: 4,
      valorDeclaradoCop: 80000,
      liquidacion: {
        tarifaBaseCop: 45000,
        tarifaKgAdicionalCop: 0,
        valorBrutoCop: 45000,
        tasaRecargo: 0.01,
        cargoValorDeclaradoCop: 450,
        subtotalCop: 45450,
        tasaIva: 0.19,
        valorIvaCop: 8635.5,
        totalCop: 54085.5
      },
      factura: {
        numeroFactura: 'FAC-1000001',
        tipoDocumentoPagador: 'CC',
        numeroDocumentoPagador: '1012345678',
        nombreCompletoPagador: 'Carlos Mendoza',
        codigoCiudadPagador: '11001',
        nombreCiudadPagador: 'Bogotá, D.C.',
        direccionPagador: 'Calle 26 # 68-35',
        telefonoPagador: '3001234567',
        valorBrutoCop: 45000,
        cargoValorDeclaradoCop: 450,
        subtotalCop: 45450,
        valorIvaCop: 8635.5,
        valorTotalCop: 54085.5,
        fechaEmisionUtc: '2026-12-20T12:00:00Z'
      },
      fechaCreacionUtc: '2026-12-20T12:00:00Z'
    });

    fixture.detectChanges();
    const textoConSeleccion = fixture.nativeElement.textContent as string;
    expect(textoConSeleccion).toContain('Envío activo');
    expect(textoConSeleccion).toContain('1000001');
    expect(textoConSeleccion).toContain('Carlos Mendoza');
    expect(textoConSeleccion).toContain('4.00 kg');
  });

  it('debe buscar una guía por número de remesa desde el buscador y visualizarla', () => {
    const fixture = TestBed.createComponent(TrackingPage);
    fixture.detectChanges();

    httpMock.expectOne('/api/v1/shipments?pagina=1&tamanoPagina=20').flush({
      elementos: [],
      pagina: 1,
      tamanoPagina: 20,
      totalRegistros: 0
    });

    const comp = fixture.componentInstance;
    comp.busquedaRemesa.set('1000001');
    comp.buscarGuia();

    const searchReq = httpMock.expectOne('/api/v1/shipments/1000001');
    expect(searchReq.request.method).toBe('GET');
    searchReq.flush({
      envioId: '00000000-0000-0000-0000-000000000001',
      numeroRemesa: 1000001,
      remitente: {
        tipoDocumento: 'CC',
        numeroDocumento: '1012345678',
        primerNombre: 'Carlos',
        segundoNombre: null,
        primerApellido: 'Mendoza',
        segundoApellido: null,
        nombreCompleto: 'Carlos Mendoza',
        codigoCiudad: '11001',
        nombreCiudad: 'Bogotá, D.C.',
        direccion: 'Calle 26 # 68-35',
        telefono: '3001234567'
      },
      destinatario: {
        tipoDocumento: 'CC',
        numeroDocumento: '1098765432',
        primerNombre: 'Laura',
        segundoNombre: null,
        primerApellido: 'Gómez',
        segundoApellido: null,
        nombreCompleto: 'Laura Gómez',
        codigoCiudad: '05001',
        nombreCiudad: 'Medellín',
        direccion: 'Carrera 43A # 1-50',
        telefono: '3009876543'
      },
      largoM: 0.4,
      anchoM: 0.3,
      altoM: 0.2,
      volumenM3: 0.024,
      pesoKg: 4,
      valorDeclaradoCop: 80000,
      liquidacion: {
        tarifaBaseCop: 45000,
        tarifaKgAdicionalCop: 0,
        valorBrutoCop: 45000,
        tasaRecargo: 0.01,
        cargoValorDeclaradoCop: 450,
        subtotalCop: 45450,
        tasaIva: 0.19,
        valorIvaCop: 8635.5,
        totalCop: 54085.5
      },
      factura: {
        numeroFactura: 'FAC-1000001',
        tipoDocumentoPagador: 'CC',
        numeroDocumentoPagador: '1012345678',
        nombreCompletoPagador: 'Carlos Mendoza',
        codigoCiudadPagador: '11001',
        nombreCiudadPagador: 'Bogotá, D.C.',
        direccionPagador: 'Calle 26 # 68-35',
        telefonoPagador: '3001234567',
        valorBrutoCop: 45000,
        cargoValorDeclaradoCop: 450,
        subtotalCop: 45450,
        valorIvaCop: 8635.5,
        valorTotalCop: 54085.5,
        fechaEmisionUtc: '2026-12-20T12:00:00Z'
      },
      fechaCreacionUtc: '2026-12-20T12:00:00Z'
    });

    fixture.detectChanges();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('1000001');
    expect(texto).toContain('Carlos Mendoza');
  });
});
