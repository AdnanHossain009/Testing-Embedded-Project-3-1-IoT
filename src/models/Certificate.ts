import mongoose, { Document, Schema } from 'mongoose';

// Certificate Interface
export interface ICertificate extends Document {
  deviceName: string;
  publicKey: string;
  privateKeyFingerprint?: string;
  status: 'pending' | 'active' | 'revoked';
  issuedBy: string;
  approvedBy?: string;
  issuedDate: Date;
  approvedDate?: Date;
  revokedDate?: Date;
  revokedReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Certificate Schema
const CertificateSchema = new Schema<ICertificate>({
  deviceName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  publicKey: {
    type: String,
    required: true,
    unique: true
  },
  privateKeyFingerprint: {
    type: String,
    sparse: true // Allow null values but enforce uniqueness when present
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'revoked'],
    default: 'pending'
  },
  issuedBy: {
    type: String,
    required: true,
    ref: 'User'
  },
  approvedBy: {
    type: String,
    ref: 'User'
  },
  issuedDate: {
    type: Date,
    default: Date.now
  },
  approvedDate: {
    type: Date
  },
  revokedDate: {
    type: Date
  },
  revokedReason: {
    type: String,
    maxlength: 500
  }
}, {
  timestamps: true
});

// Indexes for better performance
CertificateSchema.index({ status: 1 });
CertificateSchema.index({ issuedBy: 1 });
CertificateSchema.index({ publicKey: 1 });
CertificateSchema.index({ createdAt: -1 });

export const Certificate = mongoose.model<ICertificate>('Certificate', CertificateSchema);