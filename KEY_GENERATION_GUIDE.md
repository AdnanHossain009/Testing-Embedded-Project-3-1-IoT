# RSA Key Generation with JSEncrypt

## Overview

The blind assistance system now includes a comprehensive RSA key generation utility using the JSEncrypt library. This feature allows Master Administrators to generate secure key pairs for device authentication.

## Key Features

### 🔐 RSA Key Generation

- **Multiple Key Sizes**: Support for 1024, 2048, 3072, and 4096-bit keys
- **PEM Format**: Industry-standard key format for maximum compatibility
- **Client-Side Generation**: Keys are generated locally for enhanced security

### 🛡️ Security Features

- **Local Generation**: Private keys never leave the client browser
- **Secure Random**: Uses cryptographically secure random number generation
- **PKCS Standards**: Follows PKCS#1 (private key) and PKCS#8 (public key) standards

### 👤 Access Control

- **Master Admin Only**: Key generation is restricted to Master Administrator role
- **Role-Based UI**: Different interfaces for Master Admin vs Operator roles
- **Permission Indicators**: Clear visual indicators of user permissions

## How to Use

### 1. Access Key Management

1. Login as Master Administrator (username: `master`, password: `admin123`)
2. Navigate to the **Settings** tab
3. Click on the **Key Management** sub-tab

### 2. Generate Key Pairs

1. Select desired key size (2048 bits recommended for security/performance balance)
2. Click **Generate New Key Pair**
3. Wait for generation to complete (larger keys take longer)

### 3. Use Generated Keys

- **Copy**: Use the copy buttons to copy keys to clipboard
- **Download**: Download keys as .pem files for secure storage
- **Certificate Creation**: Generated public keys can be used directly in certificate forms

## Key Management Workflow

### For New Device Registration

1. **Generate Keys**: Create a new RSA key pair in Key Management
2. **Provide Private Key**: Securely transfer the private key to the device
3. **Create Certificate**: Use the public key to create a device certificate
4. **Approve Access**: Approve the certificate to allow device connections

### Integration with Certificate Authority

- Generated public keys automatically populate certificate forms
- Seamless workflow from key generation to certificate issuance
- Centralized key management for all system devices

## Technical Implementation

### JSEncrypt Library Integration

```typescript
// Library loaded dynamically from /public/jsencrypt.min.js
const crypt = new JSEncrypt({ default_key_size: keySize });
const privateKey = crypt.getPrivateKey();
const publicKey = crypt.getPublicKey();
```

### Key Formats

- **Private Key**: PKCS#1 PEM format (`-----BEGIN RSA PRIVATE KEY-----`)
- **Public Key**: PKCS#8 PEM format (`-----BEGIN PUBLIC KEY-----`)
- **Compatibility**: Works with existing RSA authentication system

### Security Considerations

- Keys are generated using browser's crypto API when available
- Falls back to mathematical random for older browsers
- Private keys are only stored temporarily in component state
- No server-side key storage or transmission

## File Structure

```*
src/
├── components/
│   └── KeyGenerator.tsx          # Main key generation component
├── app/
│   └── admin-page.tsx           # Admin dashboard with key management
public/
└── jsencrypt.min.js             # JSEncrypt library (client-side)
```

## Component Features

### KeyGenerator Component Props

```typescript
interface KeyGeneratorProps {
  onKeysGenerated?: (keys: KeyPair) => void; // Callback when keys are ready
}

interface KeyPair {
  publicKey: string; // PEM formatted public key
  privateKey: string; // PEM formatted private key
}
```

### User Interface Features

- **Progress Indicators**: Shows generation status
- **Key Size Selection**: Dropdown for different key sizes
- **Copy to Clipboard**: One-click copying functionality
- **File Downloads**: Automatic .pem file downloads
- **Key Information**: Technical details about generated keys
- **Security Notices**: Important security reminders

## Best Practices

### For Administrators

1. **Use 2048-bit keys** for optimal security/performance balance
2. **Store private keys securely** using password managers or secure storage
3. **Never share private keys** over insecure channels
4. **Generate unique keys** for each device
5. **Regularly rotate keys** for high-security environments

### For Device Setup

1. Generate keys using the Key Management interface
2. Securely transfer private key to device
3. Store private key in device's secure storage
4. Use public key to create device certificate
5. Test authentication before deploying device

## Troubleshooting

### Common Issues

- **Key Generation Fails**

- Ensure JSEncrypt library is loaded (`/public/jsencrypt.min.js`)
- Check browser console for JavaScript errors
- Try refreshing the page and generating again

- **Keys Not Copying**

- Ensure browser supports clipboard API
- Grant clipboard permissions when prompted
- Use manual copy/paste as fallback

- **Permission Denied**

- Verify you're logged in as Master Administrator
- Check that role-based permissions are working
- Operators cannot access key generation features

### Browser Compatibility

- **Modern Browsers**: Full support with crypto API
- **Older Browsers**: Fallback to mathematical random
- **Mobile Browsers**: Full functionality maintained
- **Security**: HTTPS recommended for production use

## API Integration

### Generated Keys Usage

```javascript
// Example: Using generated key in certificate creation
const handleKeyGeneration = (keys) => {
  // Auto-populate certificate form
  setNewCertificate((prev) => ({
    ...prev,
    publicKey: keys.publicKey,
  }));
};
```

### WebSocket Authentication

```javascript
// Device-side: Use generated private key for authentication
const privateKey = loadStoredPrivateKey();
const signature = signChallenge(challenge, privateKey);
socket.emit("authenticate", { deviceId, signature });
```

## Security Notes

⚠️ **Important Security Reminders:**

1. **Private Key Security**: Private keys should never be transmitted over insecure channels
2. **Key Storage**: Use secure storage mechanisms for private keys on devices
3. **Access Control**: Key generation is restricted to Master Administrators only
4. **Audit Trail**: Consider logging key generation activities for security audits
5. **Key Rotation**: Implement regular key rotation for high-security environments

## Future Enhancements

### Planned Features

- **Key Import/Export**: Support for importing existing keys
- **Key Validation**: Built-in key format validation
- **Batch Generation**: Generate multiple key pairs at once
- **Key Templates**: Predefined configurations for different device types
- **Key History**: Track generated keys and their usage

### Security Enhancements

- **Hardware Security Module (HSM)** integration
- **Key escrow** for enterprise environments
- **Certificate signing requests (CSR)** generation
- **Advanced key management** features

---

**System Status**: ✅ Fully Implemented and Operational

The RSA key generation system is now fully integrated into the blind assistance system, providing a complete certificate authority solution with secure key management capabilities.
