# Blind Assistance System

A real-time communication platform for assisting blind individuals through WebSocket-based connectivity between Raspberry Pi clients and web-based operators.

## 🎯 Features

- **Device Authentication**: RSA public/private key pair authentication
- **Real-time Communication**: WebSocket-based bidirectional communication
- **Operator Dashboard**: Web interface for operators to manage client connections
- **Audio/Video Controls**: Toggle audio and microphone for communication
- **Message Queue**: Parallel processing for call requests
- **Raspberry Pi Integration**: Python client with GPIO button controls

## 🏗️ Architecture

### Server Components
- **Next.js Frontend**: Operator dashboard (port 3000)
- **WebSocket Server**: Real-time communication hub (port 3001)
- **Authentication System**: RSA-based device verification

### Client Components
- **Raspberry Pi Client**: Python-based client with GPIO controls
- **Double-click Detection**: Call and end-call button functionality

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Python 3.8+ (for Raspberry Pi client)
- Raspberry Pi with GPIO access (for hardware client)

### Installation

1. **Clone and setup the server:**
   ```bash
   cd "D:\\varsity imp files all\\Testing Web Socket"
   npm install
   ```

2. **Install Python dependencies (for Raspberry Pi):**
   ```bash
   pip install -r requirements.txt
   ```

### Running the System

#### Option 1: Run both servers simultaneously
```bash
npm run dev-full
```

#### Option 2: Run servers separately

**Terminal 1 - WebSocket Server:**
```bash
npm run websocket-server
```

**Terminal 2 - Next.js Frontend:**
```bash
npm run dev
```

#### Option 3: Run Raspberry Pi Client
```bash
python3 raspberry_pi_client.py
```

## 🔐 Authentication Flow

1. **Device Registration**: 
   - Raspberry Pi generates RSA key pair
   - Public key used as device identifier
   - Private key securely stored on device

2. **Authentication Process**:
   - Device sends public key to server
   - Server sends cryptographic challenge
   - Device signs challenge with private key
   - Server verifies signature with public key
   - Connection established upon successful verification

## 🎮 Usage

### For Operators

1. **Access Dashboard**: Navigate to `http://localhost:3000`
2. **Login**: Use password `operator123` 
3. **View Clients**: See list of connected/authenticated devices
4. **Connect to Client**: Click on a client to establish communication
5. **Control Audio**: Toggle audio and microphone as needed

### For Clients (Raspberry Pi)

1. **Hardware Setup**: Connect buttons to GPIO pins 18 and 19
2. **Start Client**: Run `python3 raspberry_pi_client.py`
3. **Request Help**: Double-click call button (GPIO 18)
4. **End Call**: Double-click end call button (GPIO 19)

## 📡 WebSocket Events

### Client Events
- `client-auth-init`: Initiate authentication with public key
- `client-auth-response`: Respond to server challenge
- `client-call-request`: Request operator assistance
- `client-end-call-request`: End current call

### Server Events  
- `auth-challenge`: Send cryptographic challenge
- `auth-success`: Confirm successful authentication
- `auth-error`: Report authentication failure
- `operator-connected`: Notify client of operator connection
- `audio-control`: Control client audio
- `mic-control`: Control client microphone

### Operator Events
- `operator-connect`: Register as operator
- `operator-connect-to-client`: Connect to specific client
- `toggle-audio`: Control audio for client
- `toggle-mic`: Control microphone for client

## 🔧 Configuration

### Server Configuration
- **WebSocket Port**: 3001 (configurable in `server.js`)
- **Frontend Port**: 3000 (Next.js default)
- **CORS**: Currently allows all origins (modify in production)

### Raspberry Pi Configuration
- **Call Button**: GPIO Pin 18
- **End Call Button**: GPIO Pin 19
- **Double-click Threshold**: 500ms
- **Key Storage**: `/home/pi/blind_assistance/`

## 🛡️ Security Features

- **RSA Encryption**: 2048-bit key pairs for device authentication
- **Challenge-Response**: Prevents replay attacks
- **Unique Device IDs**: Generated from public key hash
- **Secure Key Storage**: Private keys stored locally on device

## 📁 Project Structure

```
Testing Web Socket/
├── .github/
│   └── copilot-instructions.md
├── src/
│   ├── app/
│   │   ├── api/websocket/
│   │   │   └── route.ts
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   └── server/
│       └── websocket-server.ts
├── server.js                    # WebSocket server (production)
├── raspberry_pi_client.py       # Python client for Raspberry Pi
├── requirements.txt             # Python dependencies
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── postcss.config.js
├── next.config.js
└── README.md
```

## 🐛 Troubleshooting

### Common Issues

1. **WebSocket Connection Failed**
   - Ensure server is running on port 3001
   - Check firewall settings
   - Verify WebSocket URL in client

2. **Authentication Failed**
   - Check RSA key pair generation
   - Verify signature creation/verification
   - Ensure challenge is properly handled

3. **GPIO Errors (Raspberry Pi)**
   - Run with sudo privileges
   - Check GPIO pin connections
   - Verify RPi.GPIO installation

4. **Frontend Not Loading**
   - Ensure Next.js server is running on port 3000
   - Check for dependency installation issues
   - Verify TypeScript compilation

### Debugging

**Enable verbose logging:**
```bash
DEBUG=* npm run websocket-server
```

**Check server status:**
```bash
curl http://localhost:3000/api/websocket
```

## 🔮 Future Enhancements

- [ ] Video streaming integration
- [ ] Audio processing and enhancement
- [ ] Mobile app for operators
- [ ] Database integration for call history
- [ ] Advanced encryption protocols
- [ ] Multi-language support
- [ ] Voice commands for clients
- [ ] Emergency alert system
- [ ] GPS location sharing
- [ ] Call recording functionality

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 📞 Support

For technical support or questions:
- Create an issue in the repository
- Review the troubleshooting section
- Check WebSocket server logs for debugging

---

**Built with ❤️ for accessibility and assistance**