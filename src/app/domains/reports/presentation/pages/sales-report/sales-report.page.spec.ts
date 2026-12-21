import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SalesReportPage } from './sales-report.page';

describe('SalesReportPage', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SalesReportPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debe listar las ventas registradas y filtrar por número de remesa o ciudad', () => {
    const fixture = TestBed.createComponent(SalesReportPage);
    fixture.detectChanges();

    const req = httpMock.expectOne('/api/v1/shipments?pagina=1&tamanoPagina=10');
    expect(req.request.method).toBe('GET');
    req.flush({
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
        },
        {
          numeroRemesa: 1000002,
          ciudadOrigen: 'Cali',
          direccionOrigen: 'Av. 6N # 23-40',
          ciudadDestino: 'Barranquilla',
          direccionDestino: 'Calle 72 # 54-12',
          pesoKg: 8,
          volumenM3: 0.1,
          valorDeclaradoCop: 600000,
          totalPagadoCop: 62207.25,
          fechaCreacionUtc: '2026-12-20T13:00:00Z'
        }
      ],
      pagina: 1,
      tamanoPagina: 10,
      totalRegistros: 3
    });

    // El store auto-selecciona el primero para el inspector
    httpMock.expectOne('/api/v1/shipments/1000001').flush({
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
    expect(fixture.componentInstance['reportsStore'].enviosFiltrados().length).toBe(2);

    fixture.componentInstance['reportsStore'].terminoBusqueda.set('1000002');
    expect(fixture.componentInstance['reportsStore'].enviosFiltrados().length).toBe(1);
    expect(fixture.componentInstance['reportsStore'].enviosFiltrados()[0].ciudadDestino).toBe('Barranquilla');

    fixture.componentInstance['reportsStore'].terminoBusqueda.set('');
    expect(fixture.componentInstance['reportsStore'].hayMasRegistros()).toBe(true);
    fixture.componentInstance['reportsStore'].cargarMas();
    const page2Req = httpMock.expectOne('/api/v1/shipments?pagina=2&tamanoPagina=10');
    page2Req.flush({
      elementos: [
        {
          numeroRemesa: 1000003,
          ciudadOrigen: 'Medellín',
          direccionOrigen: 'Calle 10 # 40-20',
          ciudadDestino: 'Cali',
          direccionDestino: 'Calle 5 # 30-15',
          pesoKg: 15,
          volumenM3: 1,
          valorDeclaradoCop: 1200000,
          totalPagadoCop: 80444,
          fechaCreacionUtc: '2026-12-20T14:00:00Z'
        }
      ],
      pagina: 2,
      tamanoPagina: 10,
      totalRegistros: 3
    });
    expect(fixture.componentInstance['reportsStore'].envios().length).toBe(3);
    expect(fixture.componentInstance['reportsStore'].hayMasRegistros()).toBe(false);
  });
});
