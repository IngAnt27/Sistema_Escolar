# KORA — Sistema Integral de Gestión Escolar

Plataforma web diseñada para la administración académica, financiera y operativa de centros educativos. Permite gestionar estudiantes, control de asistencia, tareas por bloque académico, cuadros de calificaciones oficiales, solvencia de pagos, alertas automatizadas por WhatsApp y bitácora de auditoría con control de acceso basado en roles (`director` y `docente`).

---

## Tecnologías Utilizadas

### Frontend y Framework Full-Stack
* **Next.js (App Router & Server Actions):** Renderizado híbrido (Server Components y Client Components), rutas protegidas y mutaciones seguras en el servidor.
* **React:** Interfaces interactivas, filtrado en tiempo real y vistas modales.
* **TypeScript:** Tipado estático end-to-end para componentes, acciones de servidor y esquemas de datos.
* **Tailwind CSS:** Diseño responsivo con arquitectura Bento UI, tarjetas KPI y estilos optimizados para impresión oficial (`@media print`).
* **Lucide React:** Iconografía moderna y consistente en toda la interfaz.

### Backend, Base de Datos y Autenticación
* **Supabase (PostgreSQL):** Base de datos relacional con consultas concurrentes, integridad referencial y control de acceso.
* **Supabase Auth:** Autenticación de usuarios y verificación de roles en servidor (`director` con acceso global y `docente` filtrado por grados asignados).

### Formularios, Validación e Integraciones
* **React Hook Form + Zod:** Validación estricta de esquemas en formularios de registro de pagos, tareas y expedientes.
* **Integración WhatsApp:** Notificaciones automatizadas a padres de familia y encargados ante inasistencias o incumplimiento de tareas.
* **Despliegue:** Preparado para integración continua y despliegue en **Vercel**.

---

## Módulos Principales

1. **Control de Acceso y Roles (`Director` / `Docente`)**
   * **Director:** Visibilidad completa de todos los grados, gestión de usuarios/docentes, finanzas y reportes institucionales.
   * **Docente:** Acceso segmentado exclusivamente a los grados asignados a su perfil.

2. **Gestión de Estudiantes y Asistencia**
   * Registro de alumnos activos con código personal, grado y contacto del encargado.
   * Toma de asistencia diaria (`Presente`, `Tarde`, `Ausente`) con notificaciones y seguimiento.

3. **Tareas por Bloques Académicos**
   * Creación, edición y calificación de tareas organizadas por grado y unidad académica (**Bloque I al IV**).
   * Control de entregas individuales y envío masivo de alertas por incumplimiento.

4. **Cuadro de Notas y Boletas Oficiales**
   * Navegación estructurada en **4 Bloques Académicos** más un consolidado de **Promedio General Anual** (escala de 0 a 100 pts, aprobación con 61 pts).
   * Generación e impresión oficial de cuadros de calificaciones con encabezado institucional (logos de la institución y MINEDUC) y espacio para firmas y sello.

5. **Pagos, Solvencia y Reporte de Morosidad**
   * Emisión de recibos por concepto (`Colegiatura`, `Inscripción`, `Derecho de examen`, `Uniforme`, `Otro`) y método de pago.
   * Cálculo automático e impresión de **Listado de Alumnos Morosos** con desglose detallado de rubros adeudados y saldo total en Quetzales (`GTQ`).

6. **Informes y Bitácora de Auditoría**
   * Reportes de asistencia e incumplimientos por período (semanal, mensual y trimestral) por grado.
   * Registro automático en bitácora de creación, edición y eliminación de registros críticos.

---

## Estructura del Proyecto

```text
├── app/
│   ├── actions/          # Server Actions (tareas, pagos, asistencia, bitácora)
│   ├── dashboard/        # Vistas protegidas (estudiantes, asistencia, tareas, notas, pagos, informes, usuarios, bitácora)
│   └── login/            # Autenticación con Supabase
├── components/
│   ├── informes/         # Reportes periódicos por grado e impresión compacta
│   ├── notas/            # Navegación por bloques, promedio anual y boletas oficiales
│   ├── pagos/            # Registro de cobros y reporte imprimible de morosos
│   └── tareas/           # Gestión y filtrado de tareas por grado y bloque
├── lib/
│   ├── supabase/         # Clientes de Supabase (servidor y navegador)
│   ├── validations/      # Esquemas de validación con Zod
│   ├── bitacora.ts       # Utilidad de auditoría de acciones
│   └── whatsapp.ts       # Generación y envío de alertas a encargados
└── public/               # Recursos estáticos y logos institucionales