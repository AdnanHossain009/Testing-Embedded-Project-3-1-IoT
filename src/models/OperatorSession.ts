import mongoose, { Document, Schema } from 'mongoose';

// Operator Session Interface
export interface IOperatorSession extends Document {
  operatorUsername: string;
  clientId?: string;
  sessionStart: Date;
  sessionEnd?: Date;
  durationSeconds?: number;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Operator Session Schema
const OperatorSessionSchema = new Schema<IOperatorSession>({
  operatorUsername: {
    type: String,
    required: true,
    ref: 'User'
  },
  clientId: {
    type: String,
    ref: 'ClientSession'
  },
  sessionStart: {
    type: Date,
    default: Date.now
  },
  sessionEnd: {
    type: Date
  },
  durationSeconds: {
    type: Number,
    min: 0
  },
  notes: {
    type: String,
    maxlength: 1000
  }
}, {
  timestamps: true
});

// Indexes for better performance
OperatorSessionSchema.index({ operatorUsername: 1 });
OperatorSessionSchema.index({ sessionStart: -1 });
OperatorSessionSchema.index({ clientId: 1 });

// Calculate duration before saving
OperatorSessionSchema.pre('save', function(next) {
  if (this.sessionEnd && this.sessionStart) {
    this.durationSeconds = Math.floor((this.sessionEnd.getTime() - this.sessionStart.getTime()) / 1000);
  }
  next();
});

export const OperatorSession = mongoose.model<IOperatorSession>('OperatorSession', OperatorSessionSchema);