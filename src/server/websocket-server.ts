import crypto from 'crypto'
import { createServer } from 'http'
import NodeRSA from 'node-rsa'
import { Server, Socket } from 'socket.io'

interface Client {
  id: string
  socket: Socket
  publicKey: string
  isAuthenticated: boolean
  challenge?: string
}

interface Operator {
  id: string
  socket: Socket
  connectedClientId?: string
}

type MessageQueueItem = {
  type: 'call-request'
  clientId: string
  timestamp: Date
}

class BlindAssistanceServer {
  private io: Server
  private clients: Map<string, Client> = new Map()
  private operators: Map<string, Operator> = new Map()
  private messageQueue: MessageQueueItem[] = []

  constructor(port: number = 3001) {
    const server = createServer()
    this.io = new Server(server, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    })

    this.setupSocketHandlers()
    
    server.listen(port, () => {
      console.log(`Blind Assistance Server running on port ${port}`)
    })
  }

  private setupSocketHandlers() {
    this.io.on('connection', (socket: Socket) => {
      console.log('New connection:', socket.id)

      // Handle client authentication
      socket.on('client-auth-init', (data: { publicKey: string }) => {
        this.handleClientAuthInit(socket, data)
      })

      // Handle client authentication response
      socket.on('client-auth-response', (data: { clientId: string, signature: string }) => {
        this.handleClientAuthResponse(socket, data)
      })

      // Handle operator connection
      socket.on('operator-connect', () => {
        this.handleOperatorConnect(socket)
      })

      // Handle operator connecting to specific client
      socket.on('operator-connect-to-client', (clientId: string) => {
        this.handleOperatorConnectToClient(socket, clientId)
      })

      // Handle audio/video controls
      socket.on('toggle-audio', (data: { clientId: string, enabled: boolean }) => {
        this.handleToggleAudio(data)
      })

      socket.on('toggle-mic', (data: { clientId: string, enabled: boolean }) => {
        this.handleToggleMic(data)
      })

      // Handle client call request (double-click)
      socket.on('client-call-request', (data: { clientId: string }) => {
        this.handleClientCallRequest(data)
      })

      // Handle client disconnect
      socket.on('disconnect', () => {
        this.handleDisconnect(socket)
      })
    })
  }

  private handleClientAuthInit(socket: Socket, data: { publicKey: string }): void {
    try {
      const clientId = this.generateClientId(data.publicKey)
      const challenge = crypto.randomBytes(32).toString('hex')

      const client: Client = {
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

      console.log(`Authentication initiated for client ${clientId}`)
    } catch (error) {
      console.error('Error in client auth init:', error)
      socket.emit('auth-error', { message: 'Authentication initialization failed' })
    }
  }

  private handleClientAuthResponse(socket: Socket, data: { clientId: string, signature: string }): void {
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

        console.log(`Client ${data.clientId} authenticated successfully`)
      } else {
        socket.emit('auth-error', { message: 'Authentication failed - invalid signature' })
        this.clients.delete(data.clientId)
      }
    } catch (error) {
      console.error('Error in client auth response:', error)
      socket.emit('auth-error', { message: 'Authentication verification failed' })
    }
  }

  private handleOperatorConnect(socket: Socket): void {
    const operatorId = socket.id
    const operator: Operator = {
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
    console.log(`Operator ${operatorId} connected`)
  }

  private handleOperatorConnectToClient(socket: Socket, clientId: string): void {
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

      console.log(`Operator ${operator.id} connected to client ${clientId}`)
    }
  }

  private handleToggleAudio(data: { clientId: string, enabled: boolean }) {
    const client = this.clients.get(data.clientId)
    if (client) {
      client.socket.emit('audio-control', { enabled: data.enabled })
    }
  }

  private handleToggleMic(data: { clientId: string, enabled: boolean }) {
    const client = this.clients.get(data.clientId)
    if (client) {
      client.socket.emit('mic-control', { enabled: data.enabled })
    }
  }

  private handleClientCallRequest(data: { clientId: string }) {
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

    console.log(`Call request from client ${data.clientId}`)
  }

  private handleDisconnect(socket: Socket): void {
    // Remove from clients
    let disconnectedClientId: string | undefined
    this.clients.forEach((client, clientId) => {
      if (!disconnectedClientId && client.socket.id === socket.id) {
        disconnectedClientId = clientId
      }
    })

    if (disconnectedClientId) {
      this.clients.delete(disconnectedClientId)
      this.notifyOperators('client-disconnected', disconnectedClientId)
      console.log(`Client ${disconnectedClientId} disconnected`)
    }

    // Remove from operators
    let disconnectedOperatorId: string | undefined
    this.operators.forEach((operator, operatorId) => {
      if (!disconnectedOperatorId && operator.socket.id === socket.id) {
        disconnectedOperatorId = operatorId
      }
    })

    if (disconnectedOperatorId) {
      this.operators.delete(disconnectedOperatorId)
      console.log(`Operator ${disconnectedOperatorId} disconnected`)
    }
  }

  private generateClientId(publicKey: string): string {
    // Use public key hash as client identifier
    return crypto.createHash('sha256').update(publicKey).digest('hex').substring(0, 16)
  }

  private verifySignature(challenge: string, signature: string, publicKey: string): boolean {
    try {
      const key = new NodeRSA(publicKey, 'public')
      const challengeHash = crypto.createHash('sha256').update(challenge).digest()
      return key.verify(challengeHash, signature, 'buffer', 'base64')
    } catch (error) {
      console.error('Signature verification error:', error)
      return false
    }
  }

  private notifyOperators<T>(event: string, data: T): void {
    this.operators.forEach((operator) => {
      operator.socket.emit(event, data)
    })
  }

  // Public method to get server statistics
  public getStats() {
    return {
      connectedClients: this.clients.size,
      authenticatedClients: Array.from(this.clients.values()).filter(c => c.isAuthenticated).length,
      connectedOperators: this.operators.size,
      messageQueueLength: this.messageQueue.length
    }
  }
}

// Start the server
new BlindAssistanceServer(3001)

// Export for potential testing or extension
export default BlindAssistanceServer
