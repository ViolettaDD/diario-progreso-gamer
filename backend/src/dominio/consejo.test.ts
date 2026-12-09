import { describe, expect, it } from 'vitest';
import { armarPromptConsejo, extraerTextoGemini, type DatosConsejo } from './consejo';

const base: DatosConsejo = {
  juego: {
    nombre: 'Hollow Knight',
    plataforma: 'Switch',
    genero: 'accion',
    estado: 'jugando',
    logros: [
      { nombre: 'Vencer al Falso Caballero', obtenido: true },
      { nombre: 'Llegar a Ciudad de Lágrimas', obtenido: false },
    ],
  },
  resumen: { totalPartidas: 2, horasTotales: 3.5, ultimaPartida: '2026-12-07T00:00:00.000Z', porcentajeAvanceActual: 40 },
  partidasRecientes: [
    { dia: '2026-12-07', duracionMinutos: 120, porcentajeAvance: 40, notas: 'Me trabé con un jefe' },
    { dia: '2026-12-05', duracionMinutos: 90, porcentajeAvance: 25 },
  ],
};

describe('armarPromptConsejo', () => {
  it('incluye el juego, los logros separados y el resumen', () => {
    const prompt = armarPromptConsejo(base);
    expect(prompt).toContain('Juego: Hollow Knight (Switch, género accion, estado: jugando)');
    expect(prompt).toContain('Logros obtenidos (1): Vencer al Falso Caballero');
    expect(prompt).toContain('Logros pendientes (1): Llegar a Ciudad de Lágrimas');
    expect(prompt).toContain('2 partidas, 3.5 h en total, avance actual 40 %');
  });

  it('lista las partidas con sus notas y omite las notas vacías', () => {
    const prompt = armarPromptConsejo(base);
    expect(prompt).toContain('- 2026-12-07: 120 min, avance 40 % · notas: "Me trabé con un jefe"');
    expect(prompt).toContain('- 2026-12-05: 90 min, avance 25 %\n');
  });

  it('envía como máximo 5 partidas', () => {
    const muchas = Array.from({ length: 8 }, (_, i) => ({
      dia: `2026-12-0${i + 1}`,
      duracionMinutos: 30,
      porcentajeAvance: i * 10,
    }));
    const prompt = armarPromptConsejo({ ...base, partidasRecientes: muchas });
    expect(prompt.match(/^- 2026-12-0/gm)).toHaveLength(5);
  });

  it('avisa cuando no hay partidas ni logros', () => {
    const prompt = armarPromptConsejo({
      ...base,
      juego: { ...base.juego, logros: [] },
      partidasRecientes: [],
    });
    expect(prompt).toContain('Logros obtenidos (0): ninguno');
    expect(prompt).toContain('(todavía no hay partidas registradas)');
  });
});

describe('extraerTextoGemini', () => {
  it('une el texto de todas las partes del primer candidato', () => {
    const respuesta = { candidates: [{ content: { parts: [{ text: 'Hola ' }, { text: 'gamer.' }] } }] };
    expect(extraerTextoGemini(respuesta)).toBe('Hola gamer.');
  });

  it('devuelve null si la respuesta no trae texto', () => {
    expect(extraerTextoGemini({ candidates: [] })).toBeNull();
    expect(extraerTextoGemini({ candidates: [{ content: { parts: [{ text: '   ' }] } }] })).toBeNull();
    expect(extraerTextoGemini(null)).toBeNull();
    expect(extraerTextoGemini({ error: { code: 400 } })).toBeNull();
  });
});
