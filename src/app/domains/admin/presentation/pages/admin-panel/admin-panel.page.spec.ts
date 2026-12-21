import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { AdminPanelPage } from './admin-panel.page';
import { AdminStore } from '../../../application/admin.store';
import {
  ParametroTarifarioAdmin,
  RangoAdmin,
  UsuarioAdmin
} from '../../../domain/models/admin.model';

describe('AdminPanelPage', () => {
  let fixture: ComponentFixture<AdminPanelPage>;
  let componente: AdminPanelPage;

  let cargarTodoLlamado = false;

  const storeMock = {
    parametros: signal<ParametroTarifarioAdmin[]>([
      {
        clave: 'BASE_FARE_COP',
        valorDecimal: 45000,
        descripcion: 'Tarifa base hasta 5kg',
        fechaActualizacionUtc: '2026-01-01T00:00:00Z'
      }
    ]),
    rangos: signal<RangoAdmin[]>([
      {
        id: 1,
        montoMinimoExclusivo: 0,
        montoMaximoInclusivo: 500000,
        tasaRecargo: 0.01,
        activo: true
      }
    ]),
    usuarios: signal<UsuarioAdmin[]>([
      {
        id: 'u-1',
        nombreUsuario: 'operador1',
        correo: 'operador1@interrapidisimo.com',
        nombreCompleto: 'Operador Uno',
        rol: 'OperadorLogistico',
        activo: true
      }
    ]),
    auditoria: signal([]),
    cargando: signal(false),
    guardando: signal(false),
    error: signal<string | null>(null),
    cargarTodo: (): void => {
      cargarTodoLlamado = true;
    },
    actualizarParametro: (): void => undefined,
    actualizarRango: (): void => undefined,
    crearUsuario: (): void => undefined,
    actualizarUsuario: (): void => undefined
  };

  beforeEach(async () => {
    cargarTodoLlamado = false;
    await TestBed.configureTestingModule({
      imports: [AdminPanelPage],
      providers: [{ provide: AdminStore, useValue: storeMock }]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminPanelPage);
    componente = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('debe crearse y cargar la configuración inicial', () => {
    expect(componente).toBeTruthy();
    expect(cargarTodoLlamado).toBe(true);
  });

  it('debe renderizar los parámetros tarifarios en la pestaña inicial', () => {
    const contenido = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(contenido).toContain('BASE_FARE_COP');
    expect(contenido).toContain('Tarifa base hasta 5kg');
  });
});
