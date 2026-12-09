import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import {
  createCorrectionSchema,
  updateCorrectionStatusSchema,
} from './correction.schema';
import {
  createCorrectionController,
  listCorrectionsController,
  updateCorrectionStatusController,
} from './correction.controller';

const router = Router();

// Public — any worshipper can submit a correction without signing in
router.post('/', validate(createCorrectionSchema), createCorrectionController);

// Admin only — view and update submitted corrections
router.get('/', authenticate, authorize('admin'), listCorrectionsController);
router.patch(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(updateCorrectionStatusSchema),
  updateCorrectionStatusController,
);

export default router;
