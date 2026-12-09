/**
 * Coach de IA (docs/specs/coach-ia.md). Funciones puras: sin Mongoose, sin fetch y sin leer la hora.
 *   armarPromptConsejo  → texto que se envía al modelo con los datos del juego
 *   extraerTextoGemini  → saca el texto de la respuesta JSON de Gemini (o null si viene vacía)
 */
import type { Resumen } from './resumen';

export const MAX_PARTIDAS_EN_PROMPT = 5;

/** Instrucción de sistema: define el tono y qué puede sugerir el coach (docs/specs/coach-ia.md, regla 5). */
export const INSTRUCCION_SISTEMA = [
  'Eres un coach de videojuegos. Respondes siempre en español, en máximo 90 palabras, en texto plano sin listas ni markdown.',
  'Tono directo y concreto: sin saludos, sin halagos, sin frases motivacionales ni relleno. Empieza directo con el consejo.',
  'Usa los datos del jugador (logros, avance y notas de las partidas) para decidir qué le conviene hacer en su próxima sesión.',
  'Además, usa lo que sabes del juego para sugerir 1 o 2 actividades, retos o logros que existan en ese juego y que el',
  'jugador no tenga registrados. Nómbralos por su nombre real y explica en una frase por qué valen la pena.',
  'No repitas logros que ya aparecen en los datos. No inventes contenido: si no conoces bien el juego, dilo en pocas',
  'palabras y basa el consejo solo en los datos.',
].join(' ');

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
