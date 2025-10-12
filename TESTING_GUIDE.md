# Testing Guide - Blind Assistance System

## 🧪 How to Test All Implemented Features

This guide will help you test all the features that have been implemented in the Blind Assistance System.

## 📋 Prerequisites

1. **Ensure both servers are running:**

   - WebSocket Server: `http://localhost:3001` ✅
   - Next.js Frontend: `http://localhost:3000` ✅

2. **Open browser and navigate to:** `http://localhost:3000`

## 🔐 1. Testing Login System

### Master Admin Login

- **Username:** `master`
- **Password:** `admin123`
- **Expected Result:** Access to Master Admin Panel with Certificate Authority tab

### Operator Login

- **Username:** `operator`
- **Password:** `operator123`
- **Expected Result:** Access to Operator Dashboard (no Certificate Authority tab)

### Invalid Login

- Try any other credentials
- **Expected Result:** "Invalid credentials" alert

## 👨‍💼 2. Testing Master Admin Features

### Certificate Authority Management

1. **Login as Master Admin** (master/admin123)
2. **Click "Certificate Authority" tab**
3. **Test Add Certificate:**

   - Device Name: `Test Device 1`
   - Public Key: `-----BEGIN PUBLIC KEY----- (paste sample key)`
   - Click "Issue Certificate"
   - **Expected:** Certificate appears in pending status

4. **Test Approve Certificate:**

   - Click "Approve" on pending certificate
   - **Expected:** Status changes to "ACTIVE", Approved By shows "master"

5. **Test Revoke Certificate:**
   - Click "Revoke" on active certificate
   - **Expected:** Status changes to "REVOKED"

### Client Management (Master Admin)

1. **Click "Client Management" tab**
2. **View Connected Clients:** List of any connected Raspberry Pi clients
3. **Select Client:** Click on a client to establish communication
4. **Test Communication Features:** Same as operator (see below)

## 👨‍💻 3. Testing Operator Features

### Client Management

1. **Login as Operator** (operator/operator123)
2. **View Client List:** See connected clients with status indicators

   - Green dot: Online
   - Yellow dot: Calling
   - Blue dot: In call
   - Red dot: Offline
   - Second indicator: Authentication status

3. **Select Client:** Click on a client to connect

### Communication Controls

1. **Operator Audio Control:**

   - Click "My Audio: OFF" → Should turn to "My Audio: ON" (green)
   - Click again to toggle off (gray)

2. **Operator Microphone Control:**

   - Click "My Microphone: OFF" → Should turn to "My Microphone: ON" (red)
   - Click again to toggle off (gray)

3. **Client Media Visibility:**

   - **Client Video Toggle:** "Client Video: VISIBLE" ↔ "Client Video: HIDDEN"
   - **Client Audio Toggle:** "Client Audio: AUDIBLE" ↔ "Client Audio: MUTED"

4. **Visual Feedback:**
   - Video area shows/hides based on visibility setting
   - Audio visualizer shows/disappears based on audio setting
   - Animated audio bars when audio is visible

## 🤖 4. Testing WebSocket Server Features

### Check Server Status

```bash
# In terminal, the WebSocket server should show:
🚀 Blind Assistance WebSocket Server running on port 3001
📡 Operator Dashboard: http://localhost:3000
🔌 WebSocket Endpoint: ws://localhost:3001
```

### Test WebSocket API Endpoint

```bash
# Open browser to: http://localhost:3000/api/websocket
# Expected JSON response with server status and endpoints
```

## 📱 5. Testing Raspberry Pi Client (Simulation)

### Option 1: Test with Python Client

```bash
# Install Python dependencies
pip install websockets cryptography

# Run the Python client (simulates Raspberry Pi)
python3 raspberry_pi_client.py
```

**Expected Console Output:**

```*
🚀 Starting Blind Assistance Client for Raspberry Pi
🔑 Generating new RSA key pair...
✅ RSA key pair generated and saved
🔘 GPIO buttons setup completed
🔌 Connecting to server: ws://localhost:3001
✅ Connected to WebSocket server
🔐 Sent authentication initialization
🔐 Received challenge for client ID: [client_id]
🔐 Sent authentication response
✅ Authentication successful! Client ID: [client_id]
```

### Option 2: Simulate Client Connection (Browser Console)

1. **Open browser developer tools (F12)**
2. **Go to Console tab**
3. **Paste this code to simulate a client:**

```javascript
// Simulate Raspberry Pi client connection
const socket = io("http://localhost:3001");

// Generate fake public key for testing
const fakePublicKey = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA1234567890...
-----END PUBLIC KEY-----`;

socket.emit("client-auth-init", { publicKey: fakePublicKey });

socket.on("auth-challenge", (data) => {
  console.log("Received challenge:", data);
  // Simulate signing (fake signature for testing)
  socket.emit("client-auth-response", {
    clientId: data.clientId,
    signature: "fake_signature_for_testing",
  });
});

socket.on("auth-success", (data) => {
  console.log("Authentication successful:", data);
});

socket.on("auth-error", (data) => {
  console.log("Authentication failed:", data);
});

// Simulate call request
setTimeout(() => {
  socket.emit("client-call-request", {
    clientId: "test-client-id",
    timestamp: new Date(),
  });
}, 5000);
```

## 📊 6. Testing Real-time Features

### Client Status Updates

1. **Connect a simulated client** (using method above)
2. **In admin dashboard:** Client should appear in the list
3. **Disconnect client:** Client should disappear from list
4. **Multiple clients:** Test with multiple browser tabs simulating different clients

### Call Request Simulation

1. **Simulate call request** from client
2. **In dashboard:** Client status should change to "calling" (yellow dot)
3. **Operator connects:** Status should change to "in-call" (blue dot)

### Real-time Communication

1. **Select a client in dashboard**
2. **Toggle operator controls** → Check WebSocket messages in browser console
3. **Audio/Video controls** → Verify UI updates immediately

## 🔍 7. Testing Security Features

### Authentication Flow

1. **Invalid Public Key:** Try connecting with malformed key
2. **Invalid Signature:** Simulate wrong signature response
3. **Unauthorized Access:** Try accessing admin features without login

### Certificate Management

1. **Revoked Certificate:** Test that revoked certificates can't authenticate
2. **Pending Certificate:** Verify pending certificates require approval
3. **Expired Sessions:** Test session handling and logout

## 📝 8. Expected Test Results

### ✅ Successful Test Indicators

**Login System:**

- Both user types can login with correct credentials
- Invalid credentials are rejected
- Appropriate UI is shown for each role

**Master Admin:**

- Certificate Authority tab is visible
- Can issue, approve, and revoke certificates
- Certificate status updates correctly

**Operator:**

- No Certificate Authority tab
- Can view and connect to clients
- Audio/video controls work properly

**WebSocket Server:**

- Shows connection/disconnection logs
- Handles authentication flow
- Processes client call requests

**Real-time Features:**

- UI updates immediately when client status changes
- WebSocket messages are sent/received correctly
- Multiple clients are handled properly

## 🐛 9. Common Issues and Solutions

### Issue: "Cannot connect to WebSocket server"

**Solution:** Ensure WebSocket server is running on port 3001

### Issue: "Invalid credentials" for correct login

**Solution:** Check for typos in username/password (case-sensitive)

### Issue: Client doesn't appear in dashboard

**Solution:** Check browser console for WebSocket connection errors

### Issue: Audio/video controls don't work

**Solution:** Verify WebSocket connection and check browser console

### Issue: Certificate approval doesn't work

**Solution:** Ensure logged in as Master Admin, not Operator

## 📈 10. Performance Testing

### Load Testing

- Test with multiple clients (5-10 simulated connections)
- Check memory usage and response times
- Monitor WebSocket server logs

### Stress Testing

- Rapid connect/disconnect cycles
- Multiple rapid authentication attempts
- Concurrent operator sessions

## 📷 11. Visual Testing Checklist

### UI Elements

- [ ] Login form displays correctly
- [ ] Navigation tabs work properly
- [ ] Client list updates in real-time
- [ ] Audio/video controls toggle correctly
- [ ] Certificate table displays properly
- [ ] Status indicators show correct colors
- [ ] Audio visualizer animates
- [ ] Responsive design works on different screen sizes

### Status Indicators

- [ ] Green dot = Online
- [ ] Yellow dot = Calling
- [ ] Blue dot = In-call
- [ ] Red dot = Offline
- [ ] Second dot = Authentication status

This comprehensive testing guide covers all implemented features. Run through each section to verify the system is working correctly!
