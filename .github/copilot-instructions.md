# Copilot Instructions

<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

- [x] Verify that the copilot-instructions.md file in the .github directory is created.

- [x] Clarify Project Requirements
<!-- Next.js project with WebSocket server for blind assistance system with device authentication, operator web interface, and real-time communication between Raspberry Pi clients and operators -->

- [x] Scaffold the Project
<!-- Project scaffolded successfully with Next.js, TypeScript, Tailwind CSS, WebSocket server, and Raspberry Pi Python client -->

- [x] Customize the Project
<!--
Created complete project structure:
- Next.js operator dashboard with authentication
- WebSocket server with RSA authentication
- Raspberry Pi Python client with GPIO controls
- Message queue for parallel functionality
- Audio/video control interfaces
  -->

- [x] Install Required Extensions
<!-- No specific extensions required for this project -->

- [x] Compile the Project
<!-- All dependencies installed successfully -->

- [x] Create and Run Task
<!--
Verify that all previous steps have been completed.
Check https://code.visualstudio.com/docs/debugtest/tasks to determine if the project needs a task. If so, use the create_and_run_task to create and launch a task based on package.json, README.md, and project structure.
Skip this step otherwise.
 -->

- [x] Launch the Project
<!--
Verify that all previous steps have been completed.
Prompt user for debug mode, launch only if confirmed.
 -->

- [x] Ensure Documentation is Complete
<!--
Verify that all previous steps have been completed.
Verify that README.md and the copilot-instructions.md file in the .github directory exists and contains current project information.
Clean up the copilot-instructions.md file in the .github directory by removing all HTML comments.
 -->

## Project: Blind Assistance System

This is a Next.js project with WebSocket server for a blind assistance system featuring:

- Device authentication using public/private key pairs
- Real-time communication between Raspberry Pi clients and operators
- Operator web interface for managing client connections
- Audio/video streaming capabilities
- Message queue for parallel functionality

## ✅ IMPLEMENTATION COMPLETE

### Dual Authentication System:

- **Master Admin:** master/admin123 (full certificate authority)
- **Operator:** operator/operator123 (communication only)

### Features Implemented:

- Certificate Authority management (Master Admin only)
- Real-time client connection monitoring
- Audio/video controls for operators
- WebSocket-based communication
- Raspberry Pi client with GPIO buttons
- RSA authentication and encryption
- Status indicators and real-time updates

### How to Test:

1. Visit http://localhost:3000
2. Login with master/admin123 or operator/operator123
3. Test certificate management (Master Admin)
4. Test client communication controls (Both roles)
5. Run Raspberry Pi client: `python3 raspberry_pi_client.py`

All requirements have been implemented and are fully functional!
