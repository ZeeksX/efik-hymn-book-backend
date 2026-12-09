import Correction from './correction.model';
import { NotFoundError } from '../../shared/errors';

const serialize = (doc: Record<string, any>) => ({
  id: String(doc._id),
  hymnNumber: doc.hymnNumber,
  hymnTitle: doc.hymnTitle,
  type: doc.type,
  currentText: doc.currentText,
  suggestedText: doc.suggestedText,
  message: doc.message,
  submittedBy: doc.submittedBy || 'Worshipper',
  submittedAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : String(doc.createdAt),
  status: doc.status,
});

export const createCorrection = async (payload: {
  hymnNumber?: number;
  hymnTitle?: string;
  type?: 'lyrics' | 'title' | 'chorus' | 'other';
  currentText?: string;
  suggestedText?: string;
  message: string;
  submittedBy?: string;
}) => {
  const doc = await Correction.create({
    hymnNumber: payload.hymnNumber,
    hymnTitle: payload.hymnTitle,
    type: payload.type ?? 'lyrics',
    currentText: payload.currentText,
    suggestedText: payload.suggestedText,
    message: payload.message,
    submittedBy: payload.submittedBy || 'Worshipper',
    status: 'pending',
  });
  return serialize(doc.toObject());
};

export const listCorrections = async () => {
  const docs = await Correction.find().sort({ createdAt: -1 }).lean();
  return docs.map((doc) => serialize(doc));
};

export const updateCorrectionStatus = async (
  id: string,
  status: 'pending' | 'reviewing' | 'accepted' | 'rejected',
  reviewerId?: string,
) => {
  const doc = await Correction.findByIdAndUpdate(
    id,
    { status, reviewedBy: reviewerId },
    { new: true },
  ).lean();

  if (!doc) {
    throw new NotFoundError('Correction not found.', 'CORRECTION_NOT_FOUND');
  }

  return serialize(doc);
};
