import { useEffect, useState } from 'react';
import { pedirConsejo } from '../api/videojuegosApi';
import { mensajeDeError } from '../tipos';
import type { Consejo } from '../tipos';

/**
 * Coach de IA (docs/specs/coach-ia.md). Solo llama al backend cuando se presiona el botón,
 * porque la cuota gratuita de Gemini es pequeña. Estados: inicial, cargando, error y consejo.
 */
export function CoachIA({ videojuegoId }: { videojuegoId: string }) {
  const [consejo, setConsejo] = useState<Consejo | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Al cambiar de juego se limpia el consejo anterior.
  useEffect(() => {
    setConsejo(null);
    setError(null);
  }, [videojuegoId]);

  async function pedir() {
    setCargando(true);
    setError(null);
    try {
      setConsejo(await pedirConsejo(videojuegoId));
    } catch (e) {
      setError(mensajeDeError(e, 'No se pudo obtener el consejo.'));
    } finally {
      setCargando(false);
    }
  }

  return (
    <section className="panel coach" aria-labelledby="titulo-coach" aria-busy={cargando}>
      <div className="encabezado-panel">
        <h2 id="titulo-coach">Coach IA</h2>
        <button type="button" className="boton boton-secundario" disabled={cargando} onClick={pedir}>
          {cargando ? 'Pensando…' : consejo ? 'Otro consejo' : 'Pedir consejo'}
        </button>
      </div>

      {!consejo && !error && !cargando && (
        <p className="estado estado-vacio">
          El coach lee tus logros y tus últimas partidas y te sugiere qué hacer en tu próxima sesión.
        </p>
      )}

      {cargando && (
        <p className="estado estado-carga" role="status">
          El coach está revisando tus partidas…
        </p>
      )}

      {error && !cargando && (
        <div className="estado estado-error" role="alert">
          <p>{error}</p>
        </div>
      )}

      {consejo && !cargando && (
        <>
          <p className="coach-consejo" aria-live="polite">
            {consejo.consejo}
          </p>
          <p className="nota">Generado por IA ({consejo.modelo}) con tus datos. Puede equivocarse.</p>
        </>
      )}
    </section>
  );
}
