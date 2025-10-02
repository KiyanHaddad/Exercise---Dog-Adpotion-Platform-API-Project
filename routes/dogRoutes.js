import { Router } from 'express';
import { authRequired } from '../middlewares/auth.js';
import { createDog, adoptDog, removeDog, listMyDogs, listMyAdoptions } from '../controllers/dogController.js';

const router = Router();
router.post('/', authRequired, createDog);
router.delete('/:id', authRequired, removeDog);
router.post('/:id/adopt', authRequired, adoptDog);
router.get('/me', authRequired, listMyDogs);
router.get('/me/adopted', authRequired, listMyAdoptions);
export default router;
