#!/usr/bin/env python3
"""
Raspberry Pi Client for Blind Assistance System
This script handles device authentication and WebSocket communication
"""

import asyncio
import json
import ssl
import websockets
import base64
import hashlib
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.primitives.serialization import load_pem_private_key, load_pem_public_key
import RPi.GPIO as GPIO
import time
import threading
from datetime import datetime

class BlindAssistanceClient:
    def __init__(self, server_url="ws://localhost:3001"):
        self.server_url = server_url
        self.websocket = None
        self.private_key = None
        self.public_key = None
        self.client_id = None
        self.is_authenticated = False
        self.is_connected = False
        
        # GPIO setup for buttons
        self.call_button_pin = 18  # GPIO pin for call button
        self.end_call_button_pin = 19  # GPIO pin for end call button
        
        # Button state tracking
        self.call_button_last_press = 0
        self.end_call_button_last_press = 0
        self.double_click_threshold = 0.5  # 500ms for double-click
        
        # Initialize crypto keys
        self.generate_or_load_keys()
        
        # Setup GPIO
        self.setup_gpio()
        
    def generate_or_load_keys(self):
        """Generate RSA key pair or load existing ones"""
        try:
            # Try to load existing keys
            with open('/home/pi/blind_assistance/private_key.pem', 'rb') as f:
                self.private_key = load_pem_private_key(f.read(), password=None)
            
            with open('/home/pi/blind_assistance/public_key.pem', 'rb') as f:
                self.public_key = load_pem_public_key(f.read())
                
            print("🔑 Loaded existing RSA key pair")
            
        except FileNotFoundError:
            # Generate new key pair
            print("🔑 Generating new RSA key pair...")
            self.private_key = rsa.generate_private_key(
                public_exponent=65537,
                key_size=2048,
            )
            self.public_key = self.private_key.public_key()
            
            # Save keys to files
            import os
            os.makedirs('/home/pi/blind_assistance', exist_ok=True)
            
            # Save private key
            private_pem = self.private_key.private_bytes(
                encoding=serialization.Encoding.PEM,
                format=serialization.PrivateFormat.PKCS8,
                encryption_algorithm=serialization.NoEncryption()
            )
            with open('/home/pi/blind_assistance/private_key.pem', 'wb') as f:
                f.write(private_pem)
                
            # Save public key
            public_pem = self.public_key.public_bytes(
                encoding=serialization.Encoding.PEM,
                format=serialization.PublicFormat.SubjectPublicKeyInfo
            )
            with open('/home/pi/blind_assistance/public_key.pem', 'wb') as f:
                f.write(public_pem)
                
            print("✅ RSA key pair generated and saved")
            
    def setup_gpio(self):
        """Setup GPIO pins for buttons"""
        GPIO.setmode(GPIO.BCM)
        GPIO.setup(self.call_button_pin, GPIO.IN, pull_up_down=GPIO.PUD_UP)
        GPIO.setup(self.end_call_button_pin, GPIO.IN, pull_up_down=GPIO.PUD_UP)
        
        # Add event detection for button presses
        GPIO.add_event_detect(self.call_button_pin, GPIO.FALLING, 
                            callback=self.call_button_pressed, bouncetime=200)
        GPIO.add_event_detect(self.end_call_button_pin, GPIO.FALLING, 
                            callback=self.end_call_button_pressed, bouncetime=200)
        
        print("🔘 GPIO buttons setup completed")
        
    def call_button_pressed(self, channel):
        """Handle call button press (double-click to call)"""
        current_time = time.time()
        
        if (current_time - self.call_button_last_press) < self.double_click_threshold:
            print("📞 Double-click detected - Initiating call request")
            self.send_call_request()
        
        self.call_button_last_press = current_time
        
    def end_call_button_pressed(self, channel):
        """Handle end call button press (double-click to end call)"""
        current_time = time.time()
        
        if (current_time - self.end_call_button_last_press) < self.double_click_threshold:
            print("📞 Double-click detected - Ending call")
            self.send_end_call_request()
        
        self.end_call_button_last_press = current_time
        
    def get_public_key_string(self):
        """Get public key as PEM string"""
        public_pem = self.public_key.public_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PublicFormat.SubjectPublicKeyInfo
        )
        return public_pem.decode('utf-8')
        
    def sign_challenge(self, challenge):
        """Sign challenge with private key"""
        challenge_bytes = challenge.encode('utf-8')
        challenge_hash = hashlib.sha256(challenge_bytes).digest()
        
        signature = self.private_key.sign(
            challenge_hash,
            padding.PKCS1v15(),
            hashes.SHA256()
        )
        
        return base64.b64encode(signature).decode('utf-8')
        
    async def connect_to_server(self):
        """Connect to WebSocket server and authenticate"""
        try:
            print(f"🔌 Connecting to server: {self.server_url}")
            
            # Create SSL context for secure connection (if needed)
            # ssl_context = ssl.create_default_context()
            # self.websocket = await websockets.connect(self.server_url, ssl=ssl_context)
            
            self.websocket = await websockets.connect(self.server_url)
            self.is_connected = True
            
            print("✅ Connected to WebSocket server")
            
            # Start authentication process
            await self.authenticate()
            
            # Start listening for messages
            await self.listen_for_messages()
            
        except Exception as e:
            print(f"❌ Connection error: {e}")
            self.is_connected = False
            
    async def authenticate(self):
        """Authenticate with the server using RSA keys"""
        try:
            public_key_string = self.get_public_key_string()
            
            # Send public key to initiate authentication
            auth_init_message = {
                "type": "client-auth-init",
                "publicKey": public_key_string
            }
            
            await self.websocket.send(json.dumps(auth_init_message))
            print("🔐 Sent authentication initialization")
            
        except Exception as e:
            print(f"❌ Authentication error: {e}")
            
    async def handle_auth_challenge(self, data):
        """Handle authentication challenge from server"""
        try:
            client_id = data.get('clientId')
            challenge = data.get('challenge')
            
            if not client_id or not challenge:
                print("❌ Invalid authentication challenge")
                return
                
            self.client_id = client_id
            print(f"🔐 Received challenge for client ID: {client_id}")
            
            # Sign the challenge
            signature = self.sign_challenge(challenge)
            
            # Send signed response
            auth_response = {
                "type": "client-auth-response",
                "clientId": client_id,
                "signature": signature
            }
            
            await self.websocket.send(json.dumps(auth_response))
            print("🔐 Sent authentication response")
            
        except Exception as e:
            print(f"❌ Challenge handling error: {e}")
            
    async def handle_auth_success(self, data):
        """Handle successful authentication"""
        self.is_authenticated = True
        self.client_id = data.get('clientId')
        print(f"✅ Authentication successful! Client ID: {self.client_id}")
        print(f"📱 Message: {data.get('message')}")
        
    async def handle_auth_error(self, data):
        """Handle authentication error"""
        print(f"❌ Authentication failed: {data.get('message')}")
        self.is_authenticated = False
        
    async def handle_operator_connected(self, data):
        """Handle operator connection"""
        print(f"👨‍💼 Operator connected: {data.get('message')}")
        
    async def handle_audio_control(self, data):
        """Handle audio control from operator"""
        enabled = data.get('enabled', False)
        print(f"🔊 Audio control: {'ON' if enabled else 'OFF'}")
        # TODO: Implement actual audio control
        
    async def handle_mic_control(self, data):
        """Handle microphone control from operator"""
        enabled = data.get('enabled', False)
        print(f"🎤 Microphone control: {'ON' if enabled else 'OFF'}")
        # TODO: Implement actual microphone control
        
    async def send_call_request(self):
        """Send call request to server"""
        if self.is_authenticated and self.websocket:
            try:
                call_request = {
                    "type": "client-call-request",
                    "clientId": self.client_id,
                    "timestamp": datetime.now().isoformat()
                }
                
                await self.websocket.send(json.dumps(call_request))
                print("📞 Call request sent to server")
                
            except Exception as e:
                print(f"❌ Error sending call request: {e}")
        else:
            print("❌ Cannot send call request - not authenticated or connected")
            
    async def send_end_call_request(self):
        """Send end call request to server"""
        if self.is_authenticated and self.websocket:
            try:
                end_call_request = {
                    "type": "client-end-call-request",
                    "clientId": self.client_id,
                    "timestamp": datetime.now().isoformat()
                }
                
                await self.websocket.send(json.dumps(end_call_request))
                print("📞 End call request sent to server")
                
            except Exception as e:
                print(f"❌ Error sending end call request: {e}")
        else:
            print("❌ Cannot send end call request - not authenticated or connected")
            
    async def listen_for_messages(self):
        """Listen for incoming WebSocket messages"""
        try:
            async for message in self.websocket:
                data = json.loads(message)
                message_type = data.get('type')
                
                if message_type == 'auth-challenge':
                    await self.handle_auth_challenge(data)
                elif message_type == 'auth-success':
                    await self.handle_auth_success(data)
                elif message_type == 'auth-error':
                    await self.handle_auth_error(data)
                elif message_type == 'operator-connected':
                    await self.handle_operator_connected(data)
                elif message_type == 'audio-control':
                    await self.handle_audio_control(data)
                elif message_type == 'mic-control':
                    await self.handle_mic_control(data)
                else:
                    print(f"📨 Received unknown message type: {message_type}")
                    
        except websockets.exceptions.ConnectionClosed:
            print("🔌 WebSocket connection closed")
            self.is_connected = False
            self.is_authenticated = False
        except Exception as e:
            print(f"❌ Message listening error: {e}")
            
    async def disconnect(self):
        """Disconnect from server"""
        if self.websocket:
            await self.websocket.close()
            print("🔌 Disconnected from server")
            
        # Cleanup GPIO
        GPIO.cleanup()
        print("🔘 GPIO cleanup completed")
        
    async def run(self):
        """Main run loop with reconnection logic"""
        while True:
            try:
                await self.connect_to_server()
            except Exception as e:
                print(f"❌ Connection failed: {e}")
                
            print("🔄 Attempting to reconnect in 5 seconds...")
            await asyncio.sleep(5)

def main():
    """Main function"""
    print("🚀 Starting Blind Assistance Client for Raspberry Pi")
    print("🔘 Press the call button twice quickly to request assistance")
    print("🔘 Press the end call button twice quickly to end the call")
    
    # Create client instance
    client = BlindAssistanceClient()
    
    try:
        # Run the client
        asyncio.run(client.run())
    except KeyboardInterrupt:
        print("\\n🛑 Shutting down client...")
        asyncio.run(client.disconnect())
    except Exception as e:
        print(f"❌ Client error: {e}")
        asyncio.run(client.disconnect())

if __name__ == "__main__":
    main()