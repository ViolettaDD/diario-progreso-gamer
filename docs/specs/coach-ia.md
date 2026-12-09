# Spec — Coach de IA (Code & Tell)

## Contexto y alcance

Funcionalidad extra para la presentación «Code & Tell» de Desarrollo Web 3: IA dentro de una app MERN.
En el detalle de un videojuego hay un botón **«Pedir consejo»**. El backend junta los datos del juego desde MongoDB,
se los envía a un modelo de lenguaje (Gemini, nivel gratuito) y devuelve un consejo corto en español.

**No cubre:** historial de consejos (no se guardan), streaming de la respuesta ni otros proveedores de IA.

## Contrato

`POST /api/videojuegos/:id/consejo` (sin cuerpo)

| Caso | Status | Respuesta |
|---|---|---|
| Éxito | 200 | `{ consejo: string, modelo: string, requestId }` |
| Id mal formado | 400 | `id_mal_formado` |
| Juego inexistente | 404 | `no_encontrado` |
| Falta `GEMINI_API_KEY` | 503 | `ia_no_disponible` |
| Gemini sin cuota (429) | 429 | `ia_no_disponible` |
| Gemini falla, tarda más de 30 s, no hay conexión o responde vacío | 503 | `ia_no_disponible` |

## Reglas

### DEBE

1. Capas: ruta → controlador → `services/consejo.service.ts`. Armar el prompt y leer la respuesta de Gemini son
   funciones puras en `backend/src/dominio/consejo.ts`, con tests.
2. Datos que se envían al modelo: nombre, plataforma, género y estado del juego; logros obtenidos y pendientes;
   el resumen calculado (`calcularResumen`); y las últimas 5 partidas hasta hoy (día, minutos, avance, notas).
3. Gemini se llama con `fetch` nativo de Node (sin dependencias nuevas). La llave va en el header `x-goog-api-key`,
   nunca en la URL ni en los logs.
4. La llave y el modelo se leen de `GEMINI_API_KEY` y `GEMINI_MODEL` (por defecto `gemini-flash-lite-latest`,
   porque `gemini-flash-latest` superó los 30 s en las pruebas). Solo se documentan en `.env.example`.
5. El consejo es en español, de máximo 90 palabras, con tono directo (sin saludos, halagos ni relleno).
   Usa los datos del jugador y, con lo que el modelo sabe del juego, sugiere 1 o 2 actividades o logros reales
   que el jugador no tenga registrados. Si el modelo no conoce el juego, lo dice y se basa solo en los datos.
6. Frontend: el componente `CoachIA` muestra los estados inicial, cargando, error (con «Reintentar») y consejo.
   El fetch vive en `frontend/src/api/`. Estilos solo con variables de `:root`.

### NO DEBE

- Guardar el consejo en la base.
- Exponer la llave al frontend ni llamar a Gemini desde el navegador.
- Llamar a Gemini al abrir la página: solo al presionar el botón (la cuota gratuita es pequeña).
