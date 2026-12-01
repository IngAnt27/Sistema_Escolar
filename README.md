# KORA — Sistema Integral de Gestión Escolar

Plataforma web diseñada para la administración académica, financiera y operativa de centros educativos en Guatemala (MINEDUC). Permite gestionar ciclos escolares, expedientes estudiantiles, control de asistencia, tareas por bloque académico, boletas y cuadros de calificaciones oficiales, tarifas por grado, becas, solvencia de pagos, exportación a Excel (`.xlsx`), alertas automatizadas por WhatsApp y bitácora de auditoría con control de acceso basado en roles (`director` y `docente`).

---

## Tecnologías Utilizadas

### Frontend y Framework Full-Stack
- **Next.js (App Router & Server Actions):** Renderizado híbrido (Server Components y Client Components), rutas protegidas y mutaciones seguras en el servidor.
- **React (React 19 + React Compiler):** Interfaces interactivas, filtrado en tiempo real y vistas modales optimizadas.
- **TypeScript:** Tipado estático end-to-end para componentes, acciones de servidor y esquemas de datos.
- **Tailwind CSS:** Diseño responsivo con arquitectura Bento UI, tarjetas KPI y estilos optimizados para impresión oficial (`@media print`).
- **Lucide React:** Iconografía moderna y consistente en toda la interfaz.

### Backend, Base de Datos y Autenticación
- **Supabase (PostgreSQL):** Base de datos relacional con consultas concurrentes, políticas RLS, integridad referencial y control de acceso.
- **Supabase Auth:** Autenticación de usuarios y verificación de roles en servidor (`director` con acceso global y `docente` filtrado por grados asignados).

### Formularios, Exportación e Integraciones
- **React Hook Form + Zod:** Validación estricta de esquemas en formularios de registro de pagos, tareas, cuotas y expedientes.
- **ExcelJS:** Generación y descarga de archivos `.xlsx` nativos con formato institucional (encabezados estilizados, bordes, filtros automáticos y ancho de columnas autoajustado).
- **Integración WhatsApp:** Notificaciones automatizadas a padres de familia y encargados ante inasistencias o incumplimiento de tareas.
- **Despliegue:** Preparado para integración continua y despliegue en **Vercel**.

---

## Módulos Principales

1. **Control de Acceso y Roles (`Director` / `Docente`)**
   - **Director:** Visibilidad completa de todos los grados, gestión de usuarios/docentes, configuración financiera, promoción anual y reportes institucionales.
   - **Docente:** Acceso segmentado exclusivamente a los grados asignados a su perfil (validado tanto en interfaz como en servidor).

2. **Gestión de Estudiantes, Ciclo Escolar y Asistencia**
   - Registro de alumnos con código personal, fotografía, grado, ciclo escolar, porcentaje de beca (`0%` a `100%`) y contacto del encargado.
   - **Promoción de Grado y Ciclo Escolar:** Migración controlada de estudiantes al siguiente grado y registro histórico de ciclos (`historial_ciclos`).
   - Toma de asistencia diaria (`Presente`, `Tarde`, `Ausente`) con notificaciones y seguimiento.
   - Emisión de carnets con código QR y exportación del directorio a Excel (`.xlsx`).

3. **Tareas por Bloques Académicos**
   - Creación, edición y calificación de tareas organizadas por grado y unidad académica (**Bloque I al IV**).
   - Control de entregas individuales y envío masivo de alertas por incumplimiento.

4. **Cuadro de Notas y Boletas Oficiales**
   - Navegación estructurada en **4 Bloques Académicos** más un consolidado de **Promedio General Anual** (escala de 0 a 100 pts, aprobación mínima de 61 pts).
   - **Boleta de Calificaciones Individual:** Matriz consolidada de los 4 bloques por materia, promedio final, porcentaje de asistencia y estado de aprobación por curso.
   - Impresión oficial con encabezado institucional (logos del establecimiento y MINEDUC), espacio para firmas y sello, además de exportación a Excel (`.xlsx`) por grado o consolidado general.

5. **Pagos, Tarifas por Grado, Becas y Solvencia**
   - **Tarifas Automáticas por Grado (`configuracion_cuotas`):** Configuración de montos en Quetzales (`GTQ`) para inscripción, colegiatura y derecho de examen, con autocompletado inteligente al registrar cobros.
   - **Gestión de Becas:** Asignación directa de descuentos por estudiante (`0%` a `100%`) aplicados automáticamente en el formulario de cobro y en el cálculo de saldos.
   - **Recibos y Estado de Cuenta:** Correlativo automático anual (`REC-YYYY-0001`), impresión de recibo individual por movimiento y **Estado de Cuenta Anual** detallado por estudiante.
   - **Listado de Alumnos Morosos:** Cálculo automático de saldos reales según la tarifa del grado y beca del estudiante, con vista imprimible y exportación del historial financiero a Excel (`.xlsx`).

6. **Informes y Bitácora de Auditoría**
   - Reportes de asistencia e incumplimientos por período (semanal, mensual y trimestral) por grado.
   - Registro automático en bitácora (`auditoria_logs`) de creación, edición, asignación de cuotas/becas y eliminación de registros críticos.

---

## Estructura del Proyecto

```text
├── app/
│   ├── actions/          # Server Actions (tareas, pagos, cuotas/becas, asistencia, bitácora)
│   ├── dashboard/        # Vistas protegidas (estudiantes, asistencia, tareas, notas/[estudianteId], pagos, informes, usuarios, bitácora)
│   └── login/            # Autenticación con Supabase
├── components/
│   ├── estudiantes/      # Directorio, formularios, carnets QR y promoción de ciclo escolar
│   ├── informes/         # Reportes periódicos por grado e impresión compacta
│   ├── notas/            # Navegación por bloques, promedio anual y boletas oficiales
│   ├── pagos/            # Cobros, recibos, estado de cuenta, cuotas, becas y reporte de morosos
│   ├── tareas/           # Gestión y filtrado de tareas por grado y bloque
│   └── ui/               # Componentes reutilizables (ej. BotonExportarCsv / exportación Excel)
├── lib/
│   ├── supabase/         # Clientes de Supabase (servidor y navegador)
│   ├── utils/            # Utilidades (exportación a Excel .xlsx con ExcelJS)
│   ├── validations/      # Esquemas de validación con Zod
│   ├── bitacora.ts       # Utilidad de auditoría de acciones
│   └── whatsapp.ts       # Generación y envío de alertas a encargados
└── public/               # Recursos estáticos y logos institucionales