import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { API_ENDPOINTS, STORAGE_KEYS } from '../../../../core/constants/api.constants';
import { AuthService } from '../../../../core/services/auth.service';
import { LoginPage } from './login.page';

describe('LoginPage', () => {
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    sessionStorage.clear();

    await TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('debe mantener el botón deshabilitado cuando usuario o contraseña están vacíos', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();

    expect(fixture.componentInstance.puedeEnviar()).toBe(false);
  });

  it('debe habilitar el envío al autocompletar credenciales de prueba y autenticar contra la API', () => {
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginPage);
    const comp = fixture.componentInstance;

    comp.autocompletarPrueba();
    expect(comp.puedeEnviar()).toBe(true);

    comp.iniciarSesion(new Event('submit'));

    const req = httpMock.expectOne(`${environment.apiUrl}${API_ENDPOINTS.authLogin}`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      nombreUsuario: 'admin.logistica',
      contrasena: 'Admision2026*'
    });

    const expFuture = Math.floor(Date.now() / 1000) + 1800;
    const fakePayload = btoa(JSON.stringify({ sub: '1', unique_name: 'admin.logistica', role: 'Administrator', exp: expFuture }));
    const fakeToken = `header.${fakePayload}.sig`;

    req.flush({
      token: fakeToken,
      tipoToken: 'Bearer',
      expiraEnUtc: new Date(expFuture * 1000).toISOString(),
      nombreUsuario: 'admin.logistica',
      nombreCompleto: 'Coordinador de Admisión Logística',
      rol: 'Administrator'
    });

    expect(sessionStorage.getItem(STORAGE_KEYS.jwtToken)).toBe(fakeToken);
    expect(TestBed.inject(AuthService).isAuthenticated()).toBe(true);
    expect(navigateSpy).toHaveBeenCalledWith('/shipments');
  });

  it('debe mostrar el mensaje ProblemDetails cuando la API retorna 401', () => {
    const fixture = TestBed.createComponent(LoginPage);
    const comp = fixture.componentInstance;

    comp.autocompletarPrueba();
    comp.iniciarSesion(new Event('submit'));

    const req = httpMock.expectOne(`${environment.apiUrl}${API_ENDPOINTS.authLogin}`);
    req.flush(
      {
        status: 401,
        title: 'No Autorizado',
        detail: 'Las credenciales proporcionadas son inválidas.'
      },
      { status: 401, statusText: 'Unauthorized' }
    );

    expect(comp.errorServidor()).toBe('Las credenciales proporcionadas son inválidas.');
    expect(comp.cargando()).toBe(false);
  });
});
