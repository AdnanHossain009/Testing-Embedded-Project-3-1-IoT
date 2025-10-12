'use client'

import { useEffect, useState } from 'react'
import { io, Socket } from 'socket.io-client'
import KeyGenerator from '../components/KeyGenerator'
import OperatorManagement from '../components/OperatorManagement'

interface Client {
  id: string
  publicKey: string
  isAuthenticated: boolean
  isConnected: boolean
  timestamp: Date
  deviceName?: string
  status?: 'online' | 'calling' | 'in-call' | 'offline'
}

interface Certificate {
  id: string
  deviceName: string
  publicKey: string
  issuedDate: Date
  status: 'active' | 'revoked' | 'pending'
  approvedBy: string
}

type UserRole = 'master-admin' | 'operator' | null

export default function AdminDashboard() {
  const [socket, setSocket] = useState<Socket | null>(null)
  const [clients, setClients] = useState<Client[]>([])
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [selectedClient, setSelectedClient] = useState<string | null>(null)
  const [isOperatorAudioEnabled, setIsOperatorAudioEnabled] = useState(false)
  const [isOperatorMicEnabled, setIsOperatorMicEnabled] = useState(false)
  const [isClientAudioVisible, setIsClientAudioVisible] = useState(true)
  const [isClientVideoVisible, setIsClientVideoVisible] = useState(true)
  const [userRole, setUserRole] = useState<UserRole>(null)
  const [loginCredentials, setLoginCredentials] = useState({ username: '', password: '' })
  const [currentUser, setCurrentUser] = useState<{ username: string; role: UserRole } | null>(null)
  const [activeTab, setActiveTab] = useState<'clients' | 'certificates' | 'operators' | 'settings'>('clients')
  const [settingsTab, setSettingsTab] = useState<'general' | 'keys'>('general')
  const [newCertificate, setNewCertificate] = useState({ deviceName: '', publicKey: '' })

  useEffect(() => {
    if (userRole) {
      // Initialize Socket.IO connection
      const newSocket = io('http://localhost:3001')
      setSocket(newSocket)

      // Listen for client connections
      newSocket.on('client-connected', (clientData: Client) => {
        setClients(prev => [...prev.filter(c => c.id !== clientData.id), {
          ...clientData,
          status: 'online' as const
        }])
      })

      // Listen for client disconnections
      newSocket.on('client-disconnected', (clientId: string) => {
        setClients(prev => prev.filter(c => c.id !== clientId))
      })

      // Listen for call requests
      newSocket.on('call-request', (data: { clientId: string, timestamp: Date }) => {
        setClients(prev => prev.map(c => 
          c.id === data.clientId ? { ...c, status: 'calling' as const } : c
        ))
      })

      // Listen for authentication updates
      newSocket.on('authentication-status', (data: { clientId: string, authenticated: boolean }) => {
        setClients(prev => prev.map(c => 
          c.id === data.clientId ? { ...c, isAuthenticated: data.authenticated } : c
        ))
      })

      return () => {
        newSocket.close()
      }
    }
  }, [userRole])

  const handleLogin = async () => {
    const { username, password } = loginCredentials
    
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();
      
      if (data.success) {
        setUserRole(data.user.role as UserRole);
        setCurrentUser({
          username: data.user.username,
          role: data.user.role as UserRole
        });
      } else {
        alert(data.message || 'Invalid credentials');
      }
    } catch (error) {
      console.error('Login error:', error);
      alert('Login failed. Please try again.');
    }
  }

  const handleClientSelect = (clientId: string) => {
    setSelectedClient(clientId)
    if (socket) {
      socket.emit('operator-connect-to-client', clientId)
      // Update client status to in-call
      setClients(prev => prev.map(c => 
        c.id === clientId ? { ...c, status: 'in-call' as const } : c
      ))
    }
  }

  const toggleOperatorAudio = () => {
    setIsOperatorAudioEnabled(!isOperatorAudioEnabled)
    if (socket && selectedClient) {
      socket.emit('toggle-operator-audio', { 
        clientId: selectedClient, 
        enabled: !isOperatorAudioEnabled 
      })
    }
  }

  const toggleOperatorMic = () => {
    setIsOperatorMicEnabled(!isOperatorMicEnabled)
    if (socket && selectedClient) {
      socket.emit('toggle-operator-mic', { 
        clientId: selectedClient, 
        enabled: !isOperatorMicEnabled 
      })
    }
  }

  const approveCertificate = (certId: string) => {
    setCertificates(prev => prev.map(cert => 
      cert.id === certId 
        ? { ...cert, status: 'active' as const, approvedBy: loginCredentials.username }
        : cert
    ))
    
    if (socket) {
      socket.emit('certificate-approved', { certificateId: certId })
    }
  }

  const revokeCertificate = (certId: string) => {
    setCertificates(prev => prev.map(cert => 
      cert.id === certId ? { ...cert, status: 'revoked' as const } : cert
    ))
    
    if (socket) {
      socket.emit('certificate-revoked', { certificateId: certId })
    }
  }

  const addNewCertificate = () => {
    const newCert: Certificate = {
      id: Date.now().toString(),
      deviceName: newCertificate.deviceName,
      publicKey: newCertificate.publicKey,
      issuedDate: new Date(),
      status: 'pending',
      approvedBy: ''
    }
    
    setCertificates(prev => [...prev, newCert])
    setNewCertificate({ deviceName: '', publicKey: '' })
  }

  // Login Screen
  if (!userRole) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 to-purple-900 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-2xl w-96">
          <h1 className="text-3xl font-bold text-center mb-6 text-gray-800">
            Blind Assistance System
          </h1>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2">
              Username
            </label>
            <input
              type="text"
              placeholder="master / operator"
              value={loginCredentials.username}
              onChange={(e) => setLoginCredentials(prev => ({ ...prev, username: e.target.value }))}
              className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-bold mb-2">
              Password
            </label>
            <input
              type="password"
              placeholder="Enter password"
              value={loginCredentials.password}
              onChange={(e) => setLoginCredentials(prev => ({ ...prev, password: e.target.value }))}
              className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:border-blue-500"
              onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
            />
          </div>
          <button
            onClick={handleLogin}
            className="w-full bg-blue-600 text-white p-3 rounded hover:bg-blue-700 transition-colors"
          >
            Login
          </button>
          <div className="mt-4 text-sm text-gray-600">
            <p><strong>Master Admin:</strong> master / admin123</p>
            <p><strong>Operator:</strong> operator / operator123</p>
          </div>
        </div>
      </div>
    )
  }

  // Admin/Operator Dashboard
  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-gray-800">
              {userRole === 'master-admin' ? 'Master Admin Panel' : 'Operator Dashboard'}
            </h1>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                Logged in as: <strong>{loginCredentials.username}</strong>
              </span>
              <button
                onClick={() => setUserRole(null)}
                className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b">
        <div className="container mx-auto px-6">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('clients')}
              className={`py-4 px-2 border-b-2 font-medium text-sm ${
                activeTab === 'clients'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Client Management
            </button>
            {userRole === 'master-admin' && (
              <button
                onClick={() => setActiveTab('certificates')}
                className={`py-4 px-2 border-b-2 font-medium text-sm ${
                  activeTab === 'certificates'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Certificate Authority
              </button>
            )}
            {userRole === 'master-admin' && (
              <button
                onClick={() => setActiveTab('operators')}
                className={`py-4 px-2 border-b-2 font-medium text-sm ${
                  activeTab === 'operators'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Operator Management
              </button>
            )}
            <button
              onClick={() => setActiveTab('settings')}
              className={`py-4 px-2 border-b-2 font-medium text-sm ${
                activeTab === 'settings'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Settings
            </button>
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto p-6">
        {activeTab === 'clients' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Client List */}
            <div className="lg:col-span-1 bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold mb-4">Connected Clients</h2>
              <div className="space-y-3">
                {clients.map((client) => (
                  <div
                    key={client.id}
                    className={`p-3 border rounded cursor-pointer transition-colors ${
                      selectedClient === client.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => handleClientSelect(client.id)}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{client.deviceName || `Client ${client.id.slice(0, 8)}`}</span>
                      <div className="flex space-x-2">
                        <span className={`w-3 h-3 rounded-full ${
                          client.status === 'online' ? 'bg-green-500' :
                          client.status === 'calling' ? 'bg-yellow-500' :
                          client.status === 'in-call' ? 'bg-blue-500' : 'bg-red-500'
                        }`}></span>
                        <span className={`w-3 h-3 rounded-full ${
                          client.isAuthenticated ? 'bg-blue-500' : 'bg-yellow-500'
                        }`}></span>
                      </div>
                    </div>
                    <div className="text-sm text-gray-500 mt-1">
                      Status: {client.status || 'offline'} | {client.isAuthenticated ? 'Authenticated' : 'Pending Auth'}
                    </div>
                  </div>
                ))}
                {clients.length === 0 && (
                  <div className="text-gray-500 text-center py-4">
                    No clients connected
                  </div>
                )}
              </div>
            </div>

            {/* Communication Area */}
            <div className="lg:col-span-2 bg-white rounded-lg shadow-md p-6">
              {selectedClient ? (
                <div>
                  <h2 className="text-xl font-semibold mb-4">
                    Communication with {clients.find(c => c.id === selectedClient)?.deviceName || `Client ${selectedClient.slice(0, 8)}`}
                  </h2>
                  
                  {/* Operator Controls */}
                  <div className="bg-gray-50 p-4 rounded-lg mb-6">
                    <h3 className="font-medium mb-3">Operator Controls</h3>
                    <div className="flex space-x-4">
                      <button
                        onClick={toggleOperatorAudio}
                        className={`px-4 py-2 rounded font-medium ${
                          isOperatorAudioEnabled 
                            ? 'bg-green-600 text-white hover:bg-green-700' 
                            : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
                        }`}
                      >
                        My Audio: {isOperatorAudioEnabled ? 'ON' : 'OFF'}
                      </button>
                      <button
                        onClick={toggleOperatorMic}
                        className={`px-4 py-2 rounded font-medium ${
                          isOperatorMicEnabled 
                            ? 'bg-red-600 text-white hover:bg-red-700' 
                            : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
                        }`}
                      >
                        My Microphone: {isOperatorMicEnabled ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  </div>

                  {/* Client Media Controls */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    {/* Client Video Feed */}
                    <div className="bg-gray-900 rounded-lg h-64 flex items-center justify-center">
                      {isClientVideoVisible ? (
                        <div className="text-white text-center">
                          <div className="text-lg mb-2">📹 Client Video Feed</div>
                          <div className="text-sm text-gray-300">Real-time video stream</div>
                        </div>
                      ) : (
                        <div className="text-gray-500">Video Hidden</div>
                      )}
                    </div>

                    {/* Client Audio Visualizer */}
                    <div className="bg-gray-800 rounded-lg h-64 flex items-center justify-center">
                      {isClientAudioVisible ? (
                        <div className="text-white text-center">
                          <div className="text-lg mb-2">🎵 Client Audio</div>
                          <div className="flex space-x-1 justify-center">
                            {[...Array(8)].map((_, i) => (
                              <div
                                key={i}
                                className="w-2 bg-green-500 rounded animate-pulse"
                                style={{ height: `${Math.random() * 40 + 20}px` }}
                              ></div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="text-gray-500">Audio Muted</div>
                      )}
                    </div>
                  </div>

                  {/* Media Visibility Controls */}
                  <div className="flex space-x-4">
                    <button
                      onClick={() => setIsClientVideoVisible(!isClientVideoVisible)}
                      className={`px-4 py-2 rounded font-medium ${
                        isClientVideoVisible 
                          ? 'bg-blue-600 text-white hover:bg-blue-700' 
                          : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
                      }`}
                    >
                      Client Video: {isClientVideoVisible ? 'VISIBLE' : 'HIDDEN'}
                    </button>
                    <button
                      onClick={() => setIsClientAudioVisible(!isClientAudioVisible)}
                      className={`px-4 py-2 rounded font-medium ${
                        isClientAudioVisible 
                          ? 'bg-blue-600 text-white hover:bg-blue-700' 
                          : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
                      }`}
                    >
                      Client Audio: {isClientAudioVisible ? 'AUDIBLE' : 'MUTED'}
                    </button>
                  </div>

                  {/* Connection Status */}
                  <div className="mt-6 bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
                    ✅ Connected to client. Real-time communication active.
                  </div>
                </div>
              ) : (
                <div className="text-center text-gray-500 py-12">
                  <h2 className="text-xl font-semibold mb-2">Select a Client</h2>
                  <p>Choose a client from the list to start communication</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'certificates' && userRole === 'master-admin' && (
          <div className="space-y-6">
            {/* Key Generator Notice */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-blue-700">
                    <strong>Certificate Management:</strong> Use "Add New Certificate" for existing keys or "Issue New Certificate" to generate keys and create certificates in one step.
                  </p>
                </div>
              </div>
            </div>

            {/* Add New Certificate */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold mb-4">Add New Certificate</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Device Name
                  </label>
                  <input
                    type="text"
                    value={newCertificate.deviceName}
                    onChange={(e) => setNewCertificate(prev => ({ ...prev, deviceName: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                    placeholder="e.g., John's Assistance Device"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Public Key
                  </label>
                  <textarea
                    value={newCertificate.publicKey}
                    onChange={(e) => setNewCertificate(prev => ({ ...prev, publicKey: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:border-blue-500"
                    placeholder="Paste RSA public key here..."
                    rows={3}
                  />
                </div>
              </div>
              <button
                onClick={addNewCertificate}
                className="mt-4 bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700"
                disabled={!newCertificate.deviceName || !newCertificate.publicKey}
              >
                Issue Certificate
              </button>
            </div>

            {/* Issue New Certificate with Key Generator */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold mb-4">Issue New Certificate</h2>
              <p className="text-gray-600 mb-6">
                Generate new RSA key pairs and create certificates for device authentication. 
                Generated keys will automatically populate the certificate form.
              </p>
              <KeyGenerator 
                onKeysGenerated={(keys) => {
                  // Auto-fill the certificate form with generated public key
                  setNewCertificate(prev => ({
                    ...prev,
                    publicKey: keys.publicKey
                  }));
                }}
              />
            </div>

            {/* Certificate List */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold mb-4">Certificate Management</h2>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Device Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Issued Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Approved By
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {certificates.map((cert) => (
                      <tr key={cert.id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {cert.deviceName}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            cert.status === 'active' ? 'bg-green-100 text-green-800' :
                            cert.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {cert.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {cert.issuedDate.toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {cert.approvedBy || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                          {cert.status === 'pending' && (
                            <button
                              onClick={() => approveCertificate(cert.id)}
                              className="text-green-600 hover:text-green-900"
                            >
                              Approve
                            </button>
                          )}
                          {cert.status === 'active' && (
                            <button
                              onClick={() => revokeCertificate(cert.id)}
                              className="text-red-600 hover:text-red-900"
                            >
                              Revoke
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {certificates.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    No certificates issued yet
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'operators' && userRole === 'master-admin' && (
          <OperatorManagement currentUser={currentUser} />
        )}

        {activeTab === 'settings' && (
          <div className="space-y-6">
            {/* Settings Navigation */}
            <div className="bg-white rounded-lg shadow-md">
              <div className="border-b border-gray-200">
                <nav className="-mb-px flex space-x-8 px-6">
                  <button
                    onClick={() => setSettingsTab('general')}
                    className={`py-4 px-1 border-b-2 font-medium text-sm ${
                      settingsTab === 'general'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    General Settings
                  </button>
                  {userRole === 'master-admin' && (
                    <button
                      onClick={() => setSettingsTab('keys')}
                      className={`py-4 px-1 border-b-2 font-medium text-sm ${
                        settingsTab === 'keys'
                          ? 'border-blue-500 text-blue-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      Key Management
                    </button>
                  )}
                </nav>
              </div>

              {/* General Settings Tab */}
              {settingsTab === 'general' && (
                <div className="p-6">
                  <h2 className="text-xl font-semibold mb-4">System Settings</h2>
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-medium mb-2">User Role</h3>
                      <p className="text-gray-600">
                        Current role: <strong>{userRole === 'master-admin' ? 'Master Administrator' : 'Operator'}</strong>
                      </p>
                    </div>
                    <div>
                      <h3 className="font-medium mb-2">Permissions</h3>
                      <ul className="text-gray-600 space-y-1">
                        {userRole === 'master-admin' ? (
                          <>
                            <li>✅ Issue and manage certificates</li>
                            <li>✅ Generate RSA key pairs</li>
                            <li>✅ View all client connections</li>
                            <li>✅ Approve/revoke device access</li>
                            <li>✅ Full system administration</li>
                          </>
                        ) : (
                          <>
                            <li>✅ View connected clients</li>
                            <li>✅ Communicate with clients</li>
                            <li>✅ Control audio/video settings</li>
                            <li>❌ Certificate management (Master Admin only)</li>
                            <li>❌ Key generation (Master Admin only)</li>
                          </>
                        )}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Key Management Tab */}
              {settingsTab === 'keys' && userRole === 'master-admin' && (
                <div className="p-6">
                  <h2 className="text-xl font-semibold mb-4">RSA Key Management</h2>
                  <p className="text-gray-600 mb-6">
                    Generate new RSA key pairs for device authentication. Use these keys to create 
                    certificates for new devices connecting to the system.
                  </p>
                  <KeyGenerator 
                    onKeysGenerated={(keys) => {
                      // Optionally auto-fill the certificate form
                      setNewCertificate(prev => ({
                        ...prev,
                        publicKey: keys.publicKey
                      }));
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}