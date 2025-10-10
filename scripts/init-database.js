const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
require('dotenv').config({ path: '.env.local' });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/blind_assistance_system';

// Simple User Schema for initialization
const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['master-admin', 'operator'], required: true },
  createdBy: { type: String, required: true },
  isActive: { type: Boolean, default: true },
  lastLogin: Date
}, { timestamps: true });

UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

const User = mongoose.model('User', UserSchema);

async function initializeDatabase() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB successfully');

    // Check if master admin exists
    const existingAdmin = await User.findOne({ username: 'master', role: 'master-admin' });
    
    if (existingAdmin) {
      console.log('✅ Master admin already exists');
    } else {
      // Create master admin
      const masterAdmin = new User({
        username: 'master',
        password: 'admin123',
        role: 'master-admin',
        createdBy: 'system',
        isActive: true
      });
      
      await masterAdmin.save();
      console.log('✅ Master admin created successfully');
      console.log('   Username: master');
      console.log('   Password: admin123');
    }

    // Create sample operator for testing
    const existingOperator = await User.findOne({ username: 'operator', role: 'operator' });
    
    if (!existingOperator) {
      const sampleOperator = new User({
        username: 'operator',
        password: 'operator123',
        role: 'operator',
        createdBy: 'master',
        isActive: true
      });
      
      await sampleOperator.save();
      console.log('✅ Sample operator created successfully');
      console.log('   Username: operator');
      console.log('   Password: operator123');
    } else {
      console.log('✅ Sample operator already exists');
    }

    console.log('\n🎉 Database initialization completed!');
    console.log('\n📊 Database Statistics:');
    
    const stats = await Promise.all([
      User.countDocuments({ role: 'master-admin' }),
      User.countDocuments({ role: 'operator' }),
      User.countDocuments({ isActive: true })
    ]);

    console.log(`   📱 Master Admins: ${stats[0]}`);
    console.log(`   👤 Operators: ${stats[1]}`);
    console.log(`   🟢 Active Users: ${stats[2]}`);

  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
    process.exit(0);
  }
}

// Run initialization
initializeDatabase();