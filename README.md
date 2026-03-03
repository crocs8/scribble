# DoodleRoom

DoodleRoom is a local-network multiplayer drawing and guessing game, operating as a self-hosted Skribbl.io clone. It uses a React (Vite) frontend and Node.js + Socket.IO backend to provide a fully offline-capable but networked experience based entirely on WebSockets.

## Requirements & Scope
- **Frontend**: React (Vite)
- **Backend**: Node.js, Express, Socket.IO
- **Styling**: Vanilla CSS matching the detailed Visual Language spec (fonts: Fredoka One, Nunito; exact color palettes)

## LAN Deploy Instructions

To run this on a local network for friends to join:

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Start the Application**:
   Run the full-stack development script which starts both the Vite frontend and Node backend:
   ```bash
   npm run dev
   ```

3. **Share your Local IP**:
   Find your computer's local network IP address (e.g. `192.168.1.X`).
   Share the link `http://192.168.1.X:5173` with your friends on the same network.
   When they create or join a room, they will connect to your local Socket.IO server automatically!

Have fun! 🎨
