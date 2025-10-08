const { createServer } = require('http')
const { Server } = require('socket.io')
const crypto = require('crypto')
const NodeRSA = require('node-rsa')

class BlindAssistanceServer {
  constructor(port = 3001) {
    this.clients = new Map()
    this.operators = new Map()
    this.messageQueue = []

    const server = createServer()
    this.io = new Server(server, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    })

    this.setupSocketHandlers()
    
    server.listen(port, () => {
      console.log(`🚀 Blind Assistance WebSocket Server running on port ${port}`)
      console.log(`📡 Operator Dashboard: http://localhost:3000`)
      console.log(`🔌 WebSocket Endpoint: ws://localhost:${port}`)
    })
  }

  setupSocketHandlers() {
    this.io.on('connection', (socket) => {
      console.log('📱 New connection:', socket.id)

      // Handle client authentication
      socket.on('client-auth-init', (data) => {
        this.handleClientAuthInit(socket, data)
      })

      // Handle client authentication response
      socket.on('client-auth-response', (data) => {
        this.handleClientAuthResponse(socket, data)
      })

      // Handle operator connection
      socket.on('operator-connect', () => {
        this.handleOperatorConnect(socket)
      })

      // Handle operator connecting to specific client
      socket.on('operator-connect-to-client', (clientId) => {
        this.handleOperatorConnectToClient(socket, clientId)
      })

      // Handle audio/video controls
      socket.on('toggle-audio', (data) => {
        this.handleToggleAudio(data)
      })

      socket.on('toggle-mic', (data) => {
        this.handleToggleMic(data)
      })

      // Handle client call request (double-click)
      socket.on('client-call-request', (data) => {
        this.handleClientCallRequest(data)
      })

      // Handle client disconnect
      socket.on('disconnect', () => {
        this.handleDisconnect(socket)
      })
    })
  }

  handleClientAuthInit(socket, data) {
    try {
      const clientId = this.generateClientId(data.publicKey)
      const challenge = crypto.randomBytes(32).toString('hex')

      const client = {
        id: clientId,
        socket: socket,
        publicKey: data.publicKey,
        isAuthenticated: false,
        challenge: challenge
      }

      this.clients.set(clientId, client)
      
      // Send challenge to client for signing
      socket.emit('auth-challenge', { 
        clientId: clientId, 
        challenge: challenge 
      })

      console.log(`🔐 Authentication initiated for client ${clientId}`)
    } catch (error) {
      console.error('❌ Error in client auth init:', error)
      socket.emit('auth-error', { message: 'Authentication initialization failed' })
    }
  }

  handleClientAuthResponse(socket, data) {
    try {
      const client = this.clients.get(data.clientId)
      if (!client || !client.challenge) {
        socket.emit('auth-error', { message: 'Invalid client or challenge' })
        return
      }

      // Verify the signature using the client's public key
      const isValid = this.verifySignature(client.challenge, data.signature, client.publicKey)
      
      if (isValid) {
        client.isAuthenticated = true
        client.challenge = undefined
        
        socket.emit('auth-success', { 
          message: 'You are connected and authenticated',
          clientId: data.clientId 
        })

        // Notify operators about new authenticated client
        this.notifyOperators('client-connected', {
          id: client.id,
          publicKey: client.publicKey,
          isAuthenticated: true,
          isConnected: true,
          timestamp: new Date()
        })

        console.log(`✅ Client ${data.clientId} authenticated successfully`)
      } else {
        socket.emit('auth-error', { message: 'Authentication failed - invalid signature' })
        this.clients.delete(data.clientId)
        console.log(`❌ Authentication failed for client ${data.clientId}`)
      }
    } catch (error) {
      console.error('❌ Error in client auth response:', error)
      socket.emit('auth-error', { message: 'Authentication verification failed' })
    }
  }

  handleOperatorConnect(socket) {
    const operatorId = socket.id
    const operator = {
      id: operatorId,
      socket: socket
    }

    this.operators.set(operatorId, operator)
    
    // Send current client list to operator
    const clientList = Array.from(this.clients.values()).map(client => ({
      id: client.id,
      publicKey: client.publicKey,
      isAuthenticated: client.isAuthenticated,
      isConnected: true,
      timestamp: new Date()
    }))

    socket.emit('client-list', clientList)
    console.log(`👨‍💼 Operator ${operatorId} connected`)
  }

  handleOperatorConnectToClient(socket, clientId) {
    const operator = this.operators.get(socket.id)
    const client = this.clients.get(clientId)

    if (operator && client && client.isAuthenticated) {
      operator.connectedClientId = clientId
      
      // Notify client that operator is connecting
      client.socket.emit('operator-connected', {
        operatorId: operator.id,
        message: 'An operator has connected to assist you'
      })

      // Confirm connection to operator
      socket.emit('client-connection-established', {
        clientId: clientId,
        message: 'Connected to client successfully'
      })

      console.log(`🔗 Operator ${operator.id} connected to client ${clientId}`)
    }
  }

  handleToggleAudio(data) {
    const client = this.clients.get(data.clientId)
    if (client) {
      client.socket.emit('audio-control', { enabled: data.enabled })
      console.log(`🔊 Audio ${data.enabled ? 'enabled' : 'disabled'} for client ${data.clientId}`)
    }
  }

  handleToggleMic(data) {
    const client = this.clients.get(data.clientId)
    if (client) {
      client.socket.emit('mic-control', { enabled: data.enabled })
      console.log(`🎤 Microphone ${data.enabled ? 'enabled' : 'disabled'} for client ${data.clientId}`)
    }
  }

  handleClientCallRequest(data) {
    // Add call request to message queue for parallel processing
    this.messageQueue.push({
      type: 'call-request',
      clientId: data.clientId,
      timestamp: new Date()
    })

    // Notify all operators about the call request
    this.notifyOperators('call-request', {
      clientId: data.clientId,
      timestamp: new Date()
    })

    console.log(`📞 Call request from client ${data.clientId}`)
  }

  handleDisconnect(socket) {
    // Remove from clients
    for (const [clientId, client] of this.clients.entries()) {
      if (client.socket.id === socket.id) {
        this.clients.delete(clientId)
        this.notifyOperators('client-disconnected', clientId)
        console.log(`📱 Client ${clientId} disconnected`)
        break
      }
    }

    // Remove from operators
    for (const [operatorId, operator] of this.operators.entries()) {
      if (operator.socket.id === socket.id) {
        this.operators.delete(operatorId)
        console.log(`👨‍💼 Operator ${operatorId} disconnected`)
        break
      }
    }
  }

  generateClientId(publicKey) {
    // Use public key hash as client identifier
    return crypto.createHash('sha256').update(publicKey).digest('hex').substring(0, 16)
  }

  verifySignature(challenge, signature, publicKey) {
    try {
      const key = new NodeRSA(publicKey, 'public')
      const challengeHash = crypto.createHash('sha256').update(challenge).digest()
      return key.verify(challengeHash, signature, 'buffer', 'base64')
    } catch (error) {
      console.error('❌ Signature verification error:', error)
      return false
    }
  }

  notifyOperators(event, data) {
    for (const operator of this.operators.values()) {
      operator.socket.emit(event, data)
    }
  }

  // Public method to get server statistics
  getStats() {
    return {
      connectedClients: this.clients.size,
      authenticatedClients: Array.from(this.clients.values()).filter(c => c.isAuthenticated).length,
      connectedOperators: this.operators.size,
      messageQueueLength: this.messageQueue.length
    }
  }
}

// Start the server
console.log('🚀 Starting Blind Assistance WebSocket Server...')
const server = new BlindAssistanceServer(3001)

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\\n🛑 Shutting down server...')
  process.exit(0)
})

module.exports = BlindAssistanceServer