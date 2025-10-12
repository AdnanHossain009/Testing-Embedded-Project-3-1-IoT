'use client';

import React, { useState } from 'react';

// Define JSEncrypt interface for TypeScript
interface JSEncryptOptions {
  default_key_size?: number;
}

interface JSEncryptInstance {
  getPrivateKey: () => string;
  getPublicKey: () => string;
}

type JSEncryptConstructor = new (options?: JSEncryptOptions) => JSEncryptInstance;

declare global {
  interface Window {
    JSEncrypt?: JSEncryptConstructor;
  }
}

interface KeyPair {
  publicKey: string;
  privateKey: string;
}

interface KeyGeneratorProps {
  onKeysGenerated?: (keys: KeyPair) => void;
}

const KeyGenerator: React.FC<KeyGeneratorProps> = ({ onKeysGenerated }) => {
  const [keys, setKeys] = useState<KeyPair | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [keySize, setKeySize] = useState<number>(2048);

  const loadJSEncrypt = (): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (window.JSEncrypt) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = '/jsencrypt.min.js';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load JSEncrypt library'));
      document.head.appendChild(script);
    });
  };

  const generateKeyPair = async () => {
    setIsGenerating(true);
    
    try {
      // Load JSEncrypt library if not already loaded
      await loadJSEncrypt();
      
      // Create new JSEncrypt instance
      const JSEncrypt = window.JSEncrypt;
      if (!JSEncrypt) {
        throw new Error('JSEncrypt constructor not available on window');
      }
      const crypt = new JSEncrypt({ default_key_size: keySize });
      
      // Generate key pair
      const privateKey = crypt.getPrivateKey();
      const publicKey = crypt.getPublicKey();
      
      const keyPair: KeyPair = {
        privateKey,
        publicKey
      };
      
      setKeys(keyPair);
      
      // Callback for parent component
      if (onKeysGenerated) {
        onKeysGenerated(keyPair);
      }
      
    } catch (error) {
      console.error('Key generation failed:', error);
      alert('Failed to generate keys. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text).then(() => {
      alert(`${type} copied to clipboard!`);
    }).catch(() => {
      alert('Failed to copy to clipboard');
    });
  };

  const downloadKey = (key: string, filename: string) => {
    const blob = new Blob([key], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <h3 className="text-xl font-bold mb-4">RSA Key Generator</h3>
      
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Key Size:
        </label>
        <select
          value={keySize}
          onChange={(e) => setKeySize(parseInt(e.target.value))}
          className="w-full p-2 border rounded-md"
          disabled={isGenerating}
        >
          <option value={1024}>1024 bits</option>
          <option value={2048}>2048 bits (Recommended)</option>
          <option value={3072}>3072 bits</option>
          <option value={4096}>4096 bits</option>
        </select>
      </div>

      <button
        onClick={generateKeyPair}
        disabled={isGenerating}
        className={`w-full p-3 rounded-md font-medium ${
          isGenerating
            ? 'bg-gray-400 cursor-not-allowed'
            : 'bg-blue-600 hover:bg-blue-700 text-white'
        }`}
      >
        {isGenerating ? 'Generating Keys...' : 'Generate New Key Pair'}
      </button>

      {keys && (
        <div className="mt-6 space-y-4">
          {/* Public Key */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <h4 className="font-medium text-gray-700">Public Key:</h4>
              <div className="space-x-2">
                <button
                  onClick={() => copyToClipboard(keys.publicKey, 'Public key')}
                  className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700"
                >
                  Copy
                </button>
                <button
                  onClick={() => downloadKey(keys.publicKey, 'public_key.pem')}
                  className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Download
                </button>
              </div>
            </div>
            <textarea
              value={keys.publicKey}
              readOnly
              className="w-full h-32 p-2 text-sm font-mono border rounded-md bg-gray-50"
            />
          </div>

          {/* Private Key */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <h4 className="font-medium text-gray-700">Private Key:</h4>
              <div className="space-x-2">
                <button
                  onClick={() => copyToClipboard(keys.privateKey, 'Private key')}
                  className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700"
                >
                  Copy
                </button>
                <button
                  onClick={() => downloadKey(keys.privateKey, 'private_key.pem')}
                  className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Download
                </button>
              </div>
            </div>
            <textarea
              value={keys.privateKey}
              readOnly
              className="w-full h-40 p-2 text-sm font-mono border rounded-md bg-gray-50"
            />
          </div>

          {/* Key Information */}
          <div className="bg-blue-50 p-3 rounded-md">
            <h5 className="font-medium text-blue-800 mb-1">Key Information:</h5>
            <p className="text-sm text-blue-700">
              • Key Size: {keySize} bits<br/>
              • Generated using JSEncrypt library<br/>
              • Format: PEM (PKCS#1 for private key, PKCS#8 for public key)
            </p>
          </div>

          {/* Security Notice */}
          <div className="bg-red-50 p-3 rounded-md">
            <h5 className="font-medium text-red-800 mb-1">⚠️ Security Notice:</h5>
            <p className="text-sm text-red-700">
              • Keep your private key secure and never share it<br/>
              • Store private keys in a secure location<br/>
              • Public keys can be safely shared with clients
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default KeyGenerator;
