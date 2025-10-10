import mongoose, { Document, Schema } from 'mongoose';

// Client Session Interface
export interface IClientSession extends Document {
  clientId: string;
  certificateId?: mongoose.Types.ObjectId;
  publicKey: string;
  deviceName?: string;
  ipAddress?: string;
  isAuthenticated: boolean;
  isConnected: boolean;
  status: 'online' | 'calling' | 'in-call' | 'offline';
  connectedAt?: Date;
  disconnectedAt?: Date;
  lastActivity: Date;
  createdAt: Date;
  updatedAt: Date;
}

// Client Session Schema
const ClientSessionSchema = new Schema<IClientSession>({
  clientId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  certificateId: {
    type: Schema.Types.ObjectId,
    ref: 'Certificate'
  },
  publicKey: {
    type: String,
    required: true
  },
  deviceName: {
    type: String,
    maxlength: 100
  },
  ipAddress: {
    type: String,
    maxlength: 45 // IPv6 compatible
  },
  isAuthenticated: {
    type: Boolean,
    default: false
  },
  isConnected: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['online', 'calling', 'in-call', 'offline'],
    default: 'offline'
  },
  connectedAt: {
    type: Date
  },
  disconnectedAt: {
    type: Date
  },
  lastActivity: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for better performance
ClientSessionSchema.index({ clientId: 1 });
ClientSessionSchema.index({ isConnected: 1 });
ClientSessionSchema.index({ status: 1 });
ClientSessionSchema.index({ lastActivity: -1 });

// Update lastActivity on save
ClientSessionSchema.pre('save', function(next) {
  this.lastActivity = new Date();
  next();
});

export const ClientSession = mongoose.model<IClientSession>('ClientSession', ClientSessionSchema);