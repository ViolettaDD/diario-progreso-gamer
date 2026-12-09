/**
 * Coach de IA (docs/specs/coach-ia.md). Funciones puras: sin Mongoose, sin fetch y sin leer la hora.
 *   armarPromptConsejo  → texto que se envía al modelo con los datos del juego
 *   extraerTextoGemini  → saca el texto de la respuesta JSON de Gemini (o null si viene vacía)
 */
import type { Resumen } from './resumen';

export const MAX_PARTIDAS_EN_PROMPT = 5;

export const INSTRUCCION_SISTEMA =
  'Eres un coach de videojuegos amable y directo. Respondes siempre en español, en máximo 80 palabras, ' +
  'sin listas ni markdown. Usa solo los datos que te dan y no inventes logros. ' +
  'Termina proponiendo UN siguiente paso concreto, de preferencia un logro pendiente.';

export interface DatosConsejo {
  juego: {
    nombre: string;
    plataforma: string;
    genero: string;
    estado: string;
    logros: ReadonlyArray<{ nombre: string; obtenido: boolean }>;
  };
  resumen: Resumen;
  /** Partidas ya ordenadas de la más reciente a la más antigua. */
  partidasRecientes: ReadonlyArray<{ dia: string; duracionMinutos: number; porcentajeAvance: number; notas?: string }>;
}

export function armarPromptConsejo({ juego, resumen, partidasRecientes }: DatosConsejo): string {
  const obtenidos = juego.logros.filter((l) => l.obtenido).map((l) => l.nombre);
  const pendientes = juego.logros.filter((l) => !l.obtenido).map((l) => l.nombre);
  const partidas = partidasRecientes.slice(0, MAX_PARTIDAS_EN_PROMPT);

  const lineasPartidas = partidas.length
    ? partidas.map((p) => {
        const notas = p.notas?.trim() ? ` · notas: "${p.notas.trim()}"` : '';
        return `- ${p.dia}: ${p.duracionMinutos} min, avance ${p.porcentajeAvance} %${notas}`;
      })
    : ['- (todavía no hay partidas registradas)'];

  return [
    `Juego: ${juego.nombre} (${juego.plataforma}, género ${juego.genero}, estado: ${juego.estado})`,
    `Logros obtenidos (${obtenidos.length}): ${obtenidos.join(', ') || 'ninguno'}`,
    `Logros pendientes (${pendientes.length}): ${pendientes.join(', ') || 'ninguno'}`,
    `Resumen: ${resumen.totalPartidas} partidas, ${resumen.horasTotales} h en total, ` +
      `avance actual ${resumen.porcentajeAvanceActual} %`,
    `Últimas partidas:`,
    ...lineasPartidas,
    '',
    'Con estos datos, dame un consejo para mi próxima sesión de juego.',
  ].join('\n');
}

/** Lee `candidates[0].content.parts[].text` de la respuesta de generateContent. Devuelve null si no hay texto. */
export function extraerTextoGemini(respuesta: unknown): string | null {
  const candidatos = (respuesta as { candidates?: unknown } | null)?.candidates;
  if (!Array.isArray(candidatos) || candidatos.length === 0) return null;
  const partes = (candidatos[0] as { content?: { parts?: unknown } })?.content?.parts;
  if (!Array.isArray(partes)) return null;
  const texto = partes
    .map((p) => (typeof (p as { text?: unknown })?.text === 'string' ? (p as { text: string }).text : ''))
    .join('')
    .trim();
  return texto || null;
}
