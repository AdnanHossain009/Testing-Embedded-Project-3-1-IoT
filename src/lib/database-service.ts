import { Certificate, ClientSession, ICertificate, IClientSession, IOperatorSession, IUser, OperatorSession, User } from '../models';
import connectDB from './mongodb';

const isDuplicateKeyError = (error: unknown): error is { code: number } =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  typeof (error as { code: unknown }).code === 'number';

type ClientStatus = 'online' | 'calling' | 'in-call' | 'offline';

type ClientSessionUpdate = {
  status: ClientStatus;
  lastActivity: Date;
  isAuthenticated?: boolean;
  isConnected?: boolean;
  disconnectedAt?: Date;
};

interface SystemStats {
  operators: {
    total: number;
    active: number;
  };
  certificates: {
    total: number;
    active: number;
  };
  clients: {
    connected: number;
  };
  sessions: {
    total: number;
  };
}

class DatabaseService {
  constructor() {
    this.initialize();
  }

  private async initialize(): Promise<void> {
    await connectDB();
    await this.createDefaultAdmin();
  }

  private async createDefaultAdmin(): Promise<void> {
    try {
      const existingAdmin = await User.findOne({ username: 'master', role: 'master-admin' });
      
      if (!existingAdmin) {
        await User.create({
          username: 'master',
          password: 'admin123', // Will be hashed by the pre-save hook
          role: 'master-admin',
          createdBy: 'system',
          isActive: true
        });
        console.log('✅ Default master admin created');
      } else {
        console.log('✅ Default master admin already exists');
      }
    } catch (error) {
      console.error('❌ Error creating default admin:', error);
    }
  }

  // User Management
  async authenticateUser(username: string, password: string): Promise<IUser | null> {
    try {
      const user = await User.findOne({ 
        username, 
        isActive: true 
      });

      if (!user) return null;

      const isValidPassword = await user.comparePassword(password);
      if (!isValidPassword) return null;

      // Update last login
      user.lastLogin = new Date();
      await user.save();

      return user;
    } catch (error) {
      console.error('Authentication error:', error);
      return null;
    }
  }

  async createOperator(username: string, password: string, createdBy: string): Promise<IUser> {
    try {
      const operator = await User.create({
        username,
        password, // Will be hashed by pre-save hook
        role: 'operator',
        createdBy,
        isActive: true
      });

      return operator;
    } catch (error) {
      if (isDuplicateKeyError(error) && error.code === 11000) {
        throw new Error('Username already exists');
      }
      throw error;
    }
  }

  async getAllOperators(): Promise<IUser[]> {
    try {
      return await User.find({ 
        role: 'operator' 
      }).sort({ createdAt: -1 });
    } catch (error) {
      console.error('Error fetching operators:', error);
      return [];
    }
  }

  async updateOperatorStatus(operatorId: string, isActive: boolean): Promise<IUser | null> {
    try {
      return await User.findByIdAndUpdate(
        operatorId,
        { isActive },
        { new: true }
      );
    } catch (error) {
      console.error('Error updating operator status:', error);
      return null;
    }
  }

  async deleteOperator(operatorId: string): Promise<boolean> {
    try {
      const result = await User.findByIdAndDelete(operatorId);
      return !!result;
    } catch (error) {
      console.error('Error deleting operator:', error);
      return false;
    }
  }

  // Certificate Management
  async createCertificate(deviceName: string, publicKey: string, issuedBy: string): Promise<ICertificate> {
    try {
      return await Certificate.create({
        deviceName,
        publicKey,
        issuedBy,
        status: 'pending'
      });
    } catch (error) {
      if (isDuplicateKeyError(error) && error.code === 11000) {
        throw new Error('Public key already exists');
      }
      throw error;
    }
  }

  async getAllCertificates(): Promise<ICertificate[]> {
    try {
      return await Certificate.find({}).sort({ createdAt: -1 });
    } catch (error) {
      console.error('Error fetching certificates:', error);
      return [];
    }
  }

  async approveCertificate(certificateId: string, approvedBy: string): Promise<ICertificate | null> {
    try {
      return await Certificate.findByIdAndUpdate(
        certificateId,
        {
          status: 'active',
          approvedBy,
          approvedDate: new Date()
        },
        { new: true }
      );
    } catch (error) {
      console.error('Error approving certificate:', error);
      return null;
    }
  }

  async revokeCertificate(certificateId: string, reason?: string): Promise<ICertificate | null> {
    try {
      return await Certificate.findByIdAndUpdate(
        certificateId,
        {
          status: 'revoked',
          revokedDate: new Date(),
          revokedReason: reason
        },
        { new: true }
      );
    } catch (error) {
      console.error('Error revoking certificate:', error);
      return null;
    }
  }

  async getCertificateByPublicKey(publicKey: string): Promise<ICertificate | null> {
    try {
      return await Certificate.findOne({ publicKey, status: 'active' });
    } catch (error) {
      console.error('Error finding certificate by public key:', error);
      return null;
    }
  }

  // Client Session Management
  async createOrUpdateClientSession(
    clientId: string, 
    publicKey: string, 
    deviceName?: string, 
    ipAddress?: string
  ): Promise<IClientSession> {
    try {
      // Check if certificate exists for this public key
      const certificate = await this.getCertificateByPublicKey(publicKey);

      const sessionData = {
        clientId,
        publicKey,
        deviceName,
        ipAddress,
        certificateId: certificate?._id,
        isConnected: true,
        connectedAt: new Date(),
        lastActivity: new Date()
      };

      return await ClientSession.findOneAndUpdate(
        { clientId },
        sessionData,
        { 
          upsert: true, 
          new: true,
          setDefaultsOnInsert: true
        }
      );
    } catch (error) {
      console.error('Error creating/updating client session:', error);
      throw error;
    }
  }

  async updateClientStatus(
    clientId: string, 
    status: ClientStatus,
    isAuthenticated?: boolean
  ): Promise<IClientSession | null> {
    try {
      const updateData: ClientSessionUpdate = {
        status,
        lastActivity: new Date()
      };

      if (isAuthenticated !== undefined) {
        updateData.isAuthenticated = isAuthenticated;
      }

      if (status === 'offline') {
        updateData.isConnected = false;
        updateData.disconnectedAt = new Date();
      }

      return await ClientSession.findOneAndUpdate(
        { clientId },
        updateData,
        { new: true }
      );
    } catch (error) {
      console.error('Error updating client status:', error);
      return null;
    }
  }

  async getActiveClients(): Promise<IClientSession[]> {
    try {
      return await ClientSession.find({
        isConnected: true
      })
      .populate('certificateId')
      .sort({ lastActivity: -1 });
    } catch (error) {
      console.error('Error fetching active clients:', error);
      return [];
    }
  }

  async getAllClients(): Promise<IClientSession[]> {
    try {
      return await ClientSession.find({})
      .populate('certificateId')
      .sort({ lastActivity: -1 });
    } catch (error) {
      console.error('Error fetching all clients:', error);
      return [];
    }
  }

  // Operator Session Management
  async createOperatorSession(operatorUsername: string, clientId?: string): Promise<IOperatorSession> {
    try {
      return await OperatorSession.create({
        operatorUsername,
        clientId,
        sessionStart: new Date()
      });
    } catch (error) {
      console.error('Error creating operator session:', error);
      throw error;
    }
  }

  async endOperatorSession(sessionId: string, notes?: string): Promise<IOperatorSession | null> {
    try {
      return await OperatorSession.findByIdAndUpdate(
        sessionId,
        {
          sessionEnd: new Date(),
          notes
        },
        { new: true }
      );
    } catch (error) {
      console.error('Error ending operator session:', error);
      return null;
    }
  }

  async getOperatorSessions(operatorUsername?: string): Promise<IOperatorSession[]> {
    try {
      const query = operatorUsername ? { operatorUsername } : {};
      return await OperatorSession.find(query).sort({ sessionStart: -1 });
    } catch (error) {
      console.error('Error fetching operator sessions:', error);
      return [];
    }
  }

  // Analytics and Statistics
  async getSystemStats(): Promise<SystemStats | null> {
    try {
      const [
        totalOperators,
        activeOperators,
        totalCertificates,
        activeCertificates,
        connectedClients,
        totalSessions
      ] = await Promise.all([
        User.countDocuments({ role: 'operator' }),
        User.countDocuments({ role: 'operator', isActive: true }),
        Certificate.countDocuments(),
        Certificate.countDocuments({ status: 'active' }),
        ClientSession.countDocuments({ isConnected: true }),
        OperatorSession.countDocuments()
      ]);

      return {
        operators: {
          total: totalOperators,
          active: activeOperators
        },
        certificates: {
          total: totalCertificates,
          active: activeCertificates
        },
        clients: {
          connected: connectedClients
        },
        sessions: {
          total: totalSessions
        }
      };
    } catch (error) {
      console.error('Error fetching system stats:', error);
      return null;
    }
  }
}

export const dbService = new DatabaseService();
export { DatabaseService };
