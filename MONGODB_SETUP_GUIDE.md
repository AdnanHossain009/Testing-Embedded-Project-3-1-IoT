# MongoDB Setup Guide for Blind Assistance System

## 🎯 Overview

This guide will help you install MongoDB on D drive and set up the database for the blind assistance system with multi-operator support.

## 📋 Prerequisites

- Windows 10/11
- Administrator privileges
- Node.js installed
- Project dependencies installed (`npm install`)

## 🛠️ Installation Steps

### Step 1: Install MongoDB on D Drive

1. **Run the automated setup script:**
   ```bash
   npm run install-mongodb
   ```
   OR manually run:
   ```bash
   install-mongodb-d-drive.bat
   ```

2. **Download MongoDB Community Server:**
   - Go to: https://www.mongodb.com/try/download/community
   - Select: Windows x64
   - Download the `.msi` installer

3. **Install MongoDB:**
   - Run the downloaded `.msi` file as Administrator
   - Choose **"Custom"** installation
   - Set installation path to: `D:\MongoDB\Server\7.0`
   - **Uncheck** "Install MongoDB as a Service" (we'll do it manually)
   - **Uncheck** "Install MongoDB Compass" (optional)

4. **Add MongoDB to System PATH:**
   - Open System Properties → Environment Variables
   - Add to System PATH: `D:\MongoDB\Server\7.0\bin`

5. **Install MongoDB as Windows Service:**
   ```bash
   mongod --config "D:\MongoDB\config\mongod.conf" --install --serviceName "MongoDB"
   ```

6. **Start MongoDB Service:**
   ```bash
   net start MongoDB
   ```

### Step 2: Initialize Database

1. **Initialize the database with default users:**
   ```bash
   npm run init-db
   ```

2. **Verify installation:**
   ```bash
   mongo
   ```
   ```javascript
   show dbs
   use blind_assistance_system
   show collections
   db.users.find()
   ```

## 🏗️ Project Structure

```
📁 Database Structure (MongoDB):
├── 📊 Collections:
│   ├── users (operators + master admin)
│   ├── certificates (device certificates)
│   ├── clientsessions (active client connections)
│   └── operatorsessions (operator activity logs)
│
📁 File Structure:
├── src/
│   ├── models/           # Mongoose schemas
│   │   ├── User.ts
│   │   ├── Certificate.ts
│   │   ├── ClientSession.ts
│   │   └── OperatorSession.ts
│   └── lib/              # Database services
│       ├── mongodb.ts    # Connection management
│       └── database-service.ts  # CRUD operations
├── scripts/
│   └── init-database.js  # Database initialization
└── .env.local           # Environment configuration
```

## 🔐 Default Authentication

After initialization, these accounts will be available:

### Master Administrator
- **Username:** `master`
- **Password:** `admin123`
- **Permissions:** Full system control + operator management

### Sample Operator
- **Username:** `operator`
- **Password:** `operator123`
- **Permissions:** Client communication only

## 🎯 Multi-Operator Features

### Master Admin Capabilities:
- ✅ Create new operators
- ✅ Activate/deactivate operators
- ✅ Delete operators
- ✅ Generate RSA keys
- ✅ Issue/manage certificates
- ✅ View system statistics
- ✅ All operator permissions

### Operator Capabilities:
- ✅ View connected clients
- ✅ Communicate with clients
- ✅ Control audio/video settings
- ❌ Cannot create other operators
- ❌ Cannot manage certificates
- ❌ No administrative access

### Security Features:
- 🔒 **No signup functionality** - only Master Admin can create operators
- 🔒 **Password hashing** with bcrypt (12 rounds)
- 🔒 **Role-based access control**
- 🔒 **Session management**
- 🔒 **Audit trails** for operator activities

## 🚀 Usage

1. **Start the application:**
   ```bash
   npm run dev-full
   ```

2. **Access the dashboard:**
   - Open: http://localhost:3000
   - Login as master admin or operator

3. **Create new operators (Master Admin only):**
   - Navigate to Settings → User Management
   - Add new operators with custom credentials

## 📊 Database Schema

### Users Collection
```javascript
{
  _id: ObjectId,
  username: String (unique),
  password: String (hashed),
  role: "master-admin" | "operator",
  createdBy: String,
  isActive: Boolean,
  lastLogin: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### Certificates Collection
```javascript
{
  _id: ObjectId,
  deviceName: String,
  publicKey: String (unique),
  status: "pending" | "active" | "revoked",
  issuedBy: String,
  approvedBy: String,
  issuedDate: Date,
  approvedDate: Date,
  revokedDate: Date,
  revokedReason: String
}
```

### Client Sessions Collection
```javascript
{
  _id: ObjectId,
  clientId: String (unique),
  certificateId: ObjectId (ref: Certificate),
  publicKey: String,
  deviceName: String,
  ipAddress: String,
  isAuthenticated: Boolean,
  isConnected: Boolean,
  status: "online" | "calling" | "in-call" | "offline",
  connectedAt: Date,
  disconnectedAt: Date,
  lastActivity: Date
}
```

## 🔧 Configuration

### Environment Variables (.env.local)
```bash
MONGODB_URI=mongodb://localhost:27017/blind_assistance_system
NODE_ENV=development
PORT=3000
WEBSOCKET_PORT=3001
BCRYPT_ROUNDS=12
```

### MongoDB Configuration (D:\MongoDB\config\mongod.conf)
```yaml
storage:
  dbPath: "D:\\MongoDB\\data\\db"
  journal:
    enabled: true

systemLog:
  destination: file
  path: "D:\\MongoDB\\logs\\mongod.log"
  logAppend: true

net:
  bindIp: 127.0.0.1
  port: 27017
```

## 🛠️ Troubleshooting

### MongoDB Service Issues
```bash
# Check service status
sc query MongoDB

# Stop service
net stop MongoDB

# Start service
net start MongoDB

# Restart service
net stop MongoDB && net start MongoDB
```

### Database Connection Issues
```bash
# Test connection
mongo mongodb://localhost:27017/blind_assistance_system

# Check logs
type "D:\MongoDB\logs\mongod.log"
```

### Reset Database
```bash
# Stop MongoDB
net stop MongoDB

# Delete data directory
rmdir /s "D:\MongoDB\data\db"
mkdir "D:\MongoDB\data\db"

# Start MongoDB and reinitialize
net start MongoDB
npm run init-db
```

## 🚀 Next Steps

1. **Install MongoDB using the provided script**
2. **Initialize the database**
3. **Test login with master admin**
4. **Create your first operator**
5. **Test multi-operator functionality**

The system is now ready for production use with secure multi-operator support! 🎉

---

**Note:** Keep your MongoDB installation secure by regularly updating passwords and monitoring access logs.