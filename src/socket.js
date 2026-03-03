import { io } from 'socket.io-client';

// Pass undefined so it defaults to the window origin (the Vite server) 
// The Vite server then proxies /socket.io to the Node backend.
const URL = undefined;

export const socket = io(URL, {
    autoConnect: false, // We'll connect manually when needed
});
