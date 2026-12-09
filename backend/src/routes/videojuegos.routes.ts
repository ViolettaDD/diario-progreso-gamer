import { Router } from 'express';
import * as c from '../controllers/videojuegos.controller';

export const router = Router();

// CRUD de Videojuego
router.get('/', c.listar); // ?estado=jugando (filtro opcional)
router.post('/', c.crear);
router.get('/:id', c.obtener);
router.put('/:id', c.actualizar);
router.delete('/:id', c.eliminar);

// Relaciones y cálculo
router.get('/:id/partidas', c.listarPartidas); // ruta anidada
router.get('/:id/resumen', c.resumen); // resumen calculado en el servicio
router.get('/:id/metas', c.listarMetas); // historial de metas del juego (E2)
router.get('/:id/progreso-semanal', c.progresoSemanal); // semana lunes-domingo en America/Guayaquil (E2)
router.patch('/:id/logros/:logroId', c.actualizarLogro); // actualización de sub-documento embebido

// IA (Code & Tell)
router.post('/:id/consejo', c.consejo); // consejo del coach de IA con Gemini (docs/specs/coach-ia.md)
