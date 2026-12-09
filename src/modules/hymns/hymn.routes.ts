import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import {
  hymnNumberParamSchema,
  hymnQuerySchema,
  hymnUpdateByNumberSchema,
  hymnUpsertSchema,
} from './hymn.schema';
import {
  createHymnController,
  deleteHymnController,
  getHymnByNumberController,
  listHymnsController,
  randomHymnController,
  relatedHymnsController,
  updateHymnController,
} from './hymn.controller';

const router = Router();

// Public read routes (no sign-in required)
router.get('/', validate(hymnQuerySchema), listHymnsController);
router.get('/random', randomHymnController);
router.get('/:number/related', validate(hymnNumberParamSchema), relatedHymnsController);
router.get('/:number', validate(hymnNumberParamSchema), getHymnByNumberController);

// Admin-only write routes
router.post('/', authenticate, authorize('admin'), validate(hymnUpsertSchema), createHymnController);
router.put(
  '/:number',
  authenticate,
  authorize('admin'),
  validate(hymnUpdateByNumberSchema),
  updateHymnController,
);
router.delete(
  '/:number',
  authenticate,
  authorize('admin'),
  validate(hymnNumberParamSchema),
  deleteHymnController,
);

export default router;
