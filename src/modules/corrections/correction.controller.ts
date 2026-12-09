import type { NextFunction, Request, Response } from 'express';
import {
  createCorrection,
  listCorrections,
  updateCorrectionStatus,
} from './correction.service';

export const createCorrectionController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const correction = await createCorrection(req.body);
    res.status(201).json({ success: true, data: correction });
  } catch (error) {
    next(error);
  }
};

export const listCorrectionsController = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const items = await listCorrections();
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

export const updateCorrectionStatusController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = String(req.params.id);
    const updated = await updateCorrectionStatus(id, req.body.status, req.user?.id);
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};
