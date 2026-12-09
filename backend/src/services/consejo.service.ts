import { Partida } from '../modelos/Partida.model';
import { ApiError } from '../apiError';
import { obtener } from './videojuegos.service';
import { partidasDiaDeVideojuego } from './partidas.service';
import { hoyEnEcuador } from '../dominio/fechas';
import { calcularResumen } from '../dominio/resumen';
import { armarPromptConsejo, extraerTextoGemini, INSTRUCCION_SISTEMA, MAX_PARTIDAS_EN_PROMPT } from '../dominio/consejo';

/**
 * POST /api/videojuegos/:id/consejo (docs/specs/coach-ia.md).
 * Junta los datos del juego en MongoDB, arma el prompt (función pura) y llama a Gemini con fetch nativo.
 */
const URL_GEMINI = 'https://generativelanguage.googleapis.com/v1beta/models';
const MODELO_POR_DEFECTO = 'gemini-flash-lite-latest';
const LIMITE_MS = 30_000;

export async function consejoDeVideojuego(videojuegoId: string) {
  const juego = await obtener(videojuegoId); // id mal formado → 400, inexistente → 404
  const hoy = hoyEnEcuador(new Date());

  const [partidasDia, recientes] = await Promise.all([
    partidasDiaDeVideojuego(videojuegoId),
    Partida.find({ videojuego: videojuegoId, fecha: { $lte: new Date(`${hoy}T00:00:00.000Z`) } })
      .sort({ fecha: -1, createdAt: -1 })
      .limit(MAX_PARTIDAS_EN_PROMPT)
      .lean(),
  ]);

  const prompt = armarPromptConsejo({
    juego: {
      nombre: juego.nombre,
      plataforma: juego.plataforma,
      genero: juego.genero,
      estado: juego.estado ?? 'jugando',
      logros: juego.logros.map((l) => ({ nombre: l.nombre, obtenido: Boolean(l.obtenido) })),
    },
    resumen: calcularResumen(partidasDia, hoy),
    partidasRecientes: recientes.map((p) => ({
      dia: new Date(p.fecha).toISOString().slice(0, 10),
      duracionMinutos: p.duracionMinutos ?? 0,
      porcentajeAvance: p.porcentajeAvance ?? 0,
      notas: p.notas ?? '',
    })),
  });

  const modelo = process.env.GEMINI_MODEL?.trim() || MODELO_POR_DEFECTO;
  const consejo = await pedirAGemini(prompt, modelo);
  return { consejo, modelo };
}

async function pedirAGemini(prompt: string, modelo: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new ApiError(
      503,
      'El coach de IA no está configurado (falta GEMINI_API_KEY en el servidor)',
      'ia_no_disponible',
    );
  }

  let respuesta: Response;
  try {
    respuesta = await fetch(`${URL_GEMINI}/${encodeURIComponent(modelo)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: INSTRUCCION_SISTEMA }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      }),
      signal: AbortSignal.timeout(LIMITE_MS),
    });
  } catch (e) {
    // Solo en el servidor: separa «Gemini tardó» de «no hubo conexión» (DNS, red, proxy). Nunca se imprime la llave.
    const nombre = e instanceof Error ? e.name : 'Desconocido';
    const causa = (e as { cause?: { code?: unknown; message?: unknown } })?.cause;
    console.error({ origen: 'gemini', modelo, error: nombre, causa: causa?.code ?? causa?.message ?? String(e) });
    if (nombre === 'TimeoutError' || nombre === 'AbortError') {
      throw new ApiError(503, 'El coach de IA tardó demasiado en responder. Inténtalo de nuevo.', 'ia_no_disponible');
    }
    throw new ApiError(503, 'El servidor no pudo conectarse con el coach de IA. Revisa la red.', 'ia_no_disponible');
  }

  if (respuesta.status === 429) {
    throw new ApiError(
      429,
      'El coach de IA alcanzó su límite gratuito. Espera un minuto e inténtalo otra vez.',
      'ia_no_disponible',
    );
  }
  if (!respuesta.ok) {
    // Solo en el servidor: el status ayuda a depurar (p. ej. 404 = nombre de modelo incorrecto). Nunca se imprime la llave.
    console.error({ origen: 'gemini', status: respuesta.status, modelo });
    throw new ApiError(503, 'El coach de IA no pudo responder ahora. Inténtalo de nuevo.', 'ia_no_disponible');
  }

  const texto = extraerTextoGemini(await respuesta.json().catch(() => null));
  if (!texto) throw new ApiError(503, 'El coach de IA respondió vacío. Inténtalo de nuevo.', 'ia_no_disponible');
  return texto;
}
