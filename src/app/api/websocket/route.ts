import { NextRequest, NextResponse } from 'next/server'

// This is a Next.js API route that provides information about the WebSocket server
export async function GET(request: NextRequest) {
  return NextResponse.json({
    status: 'WebSocket server should be running on port 3001',
    endpoints: {
      websocket: 'ws://localhost:3001',
      clientAuth: 'client-auth-init',
      operatorConnect: 'operator-connect'
    },
    instructions: 'Run the WebSocket server separately using: node src/server/websocket-server.js'
  })
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  
  // Handle any REST API requests here if needed
  return NextResponse.json({
    message: 'WebSocket communication is handled on port 3001',
    received: body
  })
}