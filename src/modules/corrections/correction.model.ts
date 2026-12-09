import mongoose, { Schema, model, type InferSchemaType } from 'mongoose';

const correctionSchema = new Schema(
  {
    hymnNumber: { type: Number, index: true },
    hymnTitle: { type: String, trim: true },
    type: {
      type: String,
      enum: ['lyrics', 'title', 'chorus', 'other'],
      default: 'lyrics',
    },
    currentText: { type: String, trim: true },
    suggestedText: { type: String, trim: true },
    message: { type: String, required: true, trim: true },
    submittedBy: { type: String, default: 'Worshipper', trim: true },
    status: {
      type: String,
      enum: ['pending', 'reviewing', 'accepted', 'rejected'],
      default: 'pending',
      index: true,
    },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

export type CorrectionDocument = InferSchemaType<typeof correctionSchema> & {
  _id: mongoose.Types.ObjectId;
};

const Correction = model<CorrectionDocument>('Correction', correctionSchema);

export default Correction;
