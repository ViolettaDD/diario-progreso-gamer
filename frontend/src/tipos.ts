export const PLATAFORMAS = ['PC', 'PlayStation', 'Xbox', 'Switch', 'Movil'] as const;
export const GENEROS = ['accion', 'rol', 'estrategia', 'puzzle', 'deportes', 'otro'] as const;
export const ESTADOS = ['jugando', 'pausado', 'completado', 'abandonado'] as const;

export type Plataforma = (typeof PLATAFORMAS)[number];
export type Genero = (typeof GENEROS)[number];
export type Estado = (typeof ESTADOS)[number];

export const ETIQUETAS_PLATAFORMA: Record<Plataforma, string> = {
  PC: 'PC',
  PlayStation: 'PlayStation',
  Xbox: 'Xbox',
  Switch: 'Switch',
  Movil: 'Móvil',
};

export const ETIQUETAS_GENERO: Record<Genero, string> = {
  accion: 'Acción',
  rol: 'Rol',
  estrategia: 'Estrategia',
  puzzle: 'Puzzle',
  deportes: 'Deportes',
  otro: 'Otro',
};

export const ETIQUETAS_ESTADO: Record<Estado, string> = {
  jugando: 'Jugando',
  pausado: 'Pausado',
  completado: 'Completado',
  abandonado: 'Abandonado',
};

export interface Logro {
  _id: string;
  nombre: string;
  obtenido: boolean;
}

export interface Videojuego {
  _id: string;
  nombre: string;
  plataforma: Plataforma;
  genero: Genero;
  estado: Estado;
  logros: Logro[];
  createdAt: string;
  updatedAt: string;
}

export interface LogroInput {
  _id?: string;
  nombre: string;
  obtenido: boolean;
}

export interface VideojuegoInput {
  nombre: string;
  plataforma: Plataforma;
  genero: Genero;
  estado: Estado;
  logros: LogroInput[];
}

export interface Partida {
  _id: string;
  /** Objeto cuando la API hace populate; id cuando no; null si el videojuego ya no existe. */
  videojuego: Videojuego | string | null;
  fecha: string;
  duracionMinutos: number;
  porcentajeAvance: number;
  notas?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PartidaInput {
  videojuego: string;
  fecha: string;
  duracionMinutos: number;
  porcentajeAvance: number;
  notas: string;
}

/** Forma exacta de GET /api/videojuegos/:id/resumen */
export interface Resumen {
  totalPartidas: number;
  horasTotales: number;
  ultimaPartida: string | null;
  porcentajeAvanceActual: number;
}

/** Forma de POST /api/videojuegos/:id/consejo (coach de IA, docs/specs/coach-ia.md) */
export interface Consejo {
  consejo: string;
  modelo: string;
}

/* ── E2 · Metas y progreso semanal ── */

/** Hito de avance de una meta (embebido; sin _id propio). */
export interface Hito {
  descripcion: string;
  porcentajeObjetivo: number;
}

/** Meta tal como la devuelve la API (GET /api/metas/:id, GET /api/videojuegos/:id/metas). */
export interface Meta {
  _id: string;
  videojuego: string;
  horasSemanales: number;
  diasPorSemana: number;
  activa: boolean;
  hitos: Hito[];
  createdAt: string;
  updatedAt: string;
}

/** Cuerpo de POST /api/metas (con videojuego) y de PUT /api/metas/:id (sin videojuego). */
export interface MetaInput {
  videojuego?: string;
  horasSemanales: number;
  diasPorSemana: number;
  hitos: Hito[];
  activa?: boolean;
}

/** Forma exacta de GET /api/videojuegos/:id/progreso-semanal. El frontend solo la muestra, no calcula nada. */
export interface ProgresoSemanal {
  semana: { inicio: string; fin: string };
  meta: { horasSemanales: number; diasPorSemana: number } | null;
  horasSemana: number;
  porcentajeHoras: number | null;
  diasJugadosSemana: number;
  rachaActual: number;
  mejorRacha: number;
  hitos: Array<Hito & { alcanzado: boolean }>;
}

const formatoHoras = new Intl.NumberFormat('es-EC', { maximumFractionDigits: 1 });

/** Horas con coma decimal y como máximo 1 decimal: 3.5 → «3,5 h». */
export function formatearHoras(horas: number): string {
  return `${formatoHoras.format(horas)} h`;
}

/** Día de creación de una meta en America/Guayaquil: «2 de noviembre». */
export function formatearDiaCreacion(iso: string): string {
  return new Date(iso).toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil', day: 'numeric', month: 'long' });
}

export function nombreVideojuego(v: Partida['videojuego']): string {
  if (v === null) return 'Videojuego eliminado';
  return typeof v === 'string' ? `Videojuego ${v}` : v.nombre;
}

export function idVideojuego(v: Partida['videojuego']): string {
  if (v === null) return '';
  return typeof v === 'string' ? v : v._id;
}

/** Las fechas se guardan como medianoche UTC; se muestran en UTC para no correr el día. */
export function formatearFecha(iso: string): string {
  return new Date(iso).toLocaleDateString('es-EC', {
    timeZone: 'UTC',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Fecha de hoy en America/Guayaquil, en formato AAAA-MM-DD (valor por defecto del formulario de partida).
 * No depende de la zona horaria del equipo: el «hoy» del Diario siempre es el de Ecuador (D-P2.5).
 */
export function hoyISO(): string {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Guayaquil',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const valor = (tipo: Intl.DateTimeFormatPartTypes) => partes.find((p) => p.type === tipo)?.value ?? '';
  return `${valor('year')}-${valor('month')}-${valor('day')}`;
}

export function mensajeDeError(e: unknown, porDefecto: string): string {
  return e instanceof Error ? e.message : porDefecto;
}
