# Plataforma Logística — Frontend (Angular 21 + Signals + Tailwind)

Podras ingresar y verla en linea aqui https://crm.jklodevs.com


Esta es la interfaz web operativa de la plataforma logística, diseñada para trabajar en entornos **On-Premise** conectada al backend .NET 9 vía REST y **SignalR** en tiempo real. Está construida 100 % con componentes **Standalone**, **Zoneless** y reactividad con **Angular Signals**.

![Arquitectura On-Premise Frontend](docs/arquitectura-onpremise-frontend.jpg)

---

## ¿Por qué se armó así el Frontend?

- **Arquitectura por Features / Dominios (`domains/auth`, `shipments`, `reports`, `admin`)**: cada módulo agrupa sus modelos, servicios HTTP/SignalR, stores con Signals y páginas, evitando mezclar responsabilidades o duplicar lógica.
- **Signals (`signal`, `computed`, `effect`) y modo Zoneless**: cuando el operador digita el largo, ancho, alto, peso o valor declarado, el resumen de liquidación recalcula al instante sin ciclos pesados de detección de cambios. Si se pasa de `1.2 m³` o `$1.500.000 COP`, salta la alerta operativa en modal y bloquea el envío.
- **Seguridad desde el teclado hasta la red**:
  - Directiva `appStrictInput` para filtrar caracteres inválidos en tiempo real según el tipo de campo (números, decimales, direcciones, nombres, usuarios).
  - Guards funcionales (`authGuard`, `coordinatorGuard`) para ocultar y proteger rutas según el rol del JWT (`OperadorLogistico` vs `CoordinadorLogistico`).
  - Interceptores HTTP funcionales para adjuntar el `Bearer` token y capturar errores `401`, `403` y `429` (RFC 7807) mostrándolos en toasts unificados.
- **Protección contra doble envío (`Idempotency-Key`)**: cada intento de creación de remesa genera un UUID (`crypto.randomUUID()`), bloquea el botón con un overlay de carga y envía el encabezado `Idempotency-Key` para evitar duplicados ante reintentos.
- **Tablero vivo con SignalR**: al iniciar sesión, `AppShellComponent` abre la conexión autenticada a `/hubs/tracking` para recibir remesas nuevas y cambios de estado sin recargar la página.

---

## Usuarios de prueba (creados por el Backend)

Una vez tengas el backend corriendo, puedes iniciar sesión con cualquiera de estos usuarios sembrados automáticamente:

| Usuario | Contraseña | Rol | Vistas habilitadas |
| :--- | :--- | :--- | :--- |
| `admin.logistica` | `Admision2026*` | `CoordinadorLogistico` | Rastreo, + Nuevo Envío, Administración (Reportes) y Parametrías / Auditoría |
| `coordinador.logistica` | `Admision2026*` | `CoordinadorLogistico` | Rastreo, + Nuevo Envío, Administración (Reportes) y Parametrías / Auditoría |
| `operador.logistica` | `Operador2026*` | `OperadorLogistico` | Rastreo (consulta y cambio de estado/dirección) y + Nuevo Envío |

---

## Despliegue rápido con Docker (Nginx + Proxy a API/SignalR)

Este repositorio trae su propio `Dockerfile`, `nginx.conf` y `docker-compose.yml` para levantarlo de forma independiente en un contenedor Nginx listo para producción:

1. Asegúrate de tener el **backend corriendo** en tu máquina o en su contenedor en el puerto `5211` (por ejemplo levantado con `docker compose up -d` en `PruebaLogisticaMasterBack` o desde Visual Studio en HTTP `5211`).
2. Desde la raíz de este proyecto (`PruebaLogisticaMasterFront`), ejecuta:

```bash
docker compose up -d --build
```

3. Abre en tu navegador: **`http://localhost:4200`**
   - Nginx sirve la SPA Angular con fallback de rutas (`try_files $uri $uri/ /index.html`).
   - Además hace proxy inverso automático de `/api/` y `/hubs/` (con soporte WebSockets para SignalR) hacia `host.docker.internal:5211`.

Para detener el contenedor:

```bash
docker compose down
```

---

## Ejecución y pruebas en local (sin Docker)

### Paso 1: Instalar dependencias
Asegúrate de tener **Node.js 20+** (recomendado 22 LTS) y ejecuta:

```bash
npm install
```

### Paso 2: Verificar el proxy hacia el Backend
El archivo `proxy.conf.json` enruta `/api` y `/hubs` (WebSockets) hacia `https://localhost:7184` por defecto. Si estás corriendo el backend en otro puerto (por ejemplo `http://localhost:5211` dentro de Docker), solo ajusta `target` en `proxy.conf.json`.

### Paso 3: Levantar el servidor de desarrollo

```bash
npm start
```

Luego entra a **`http://localhost:4200`**.

### Paso 4: Compilación y pruebas unitarias

```bash
# Compilación de producción (AOT + Tailwind v4)
npm run build

# Ejecutar pruebas unitarias (Vitest)
npm test -- --watch=false
```
