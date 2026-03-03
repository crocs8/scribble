import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import { defaultWords } from './words.js';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

const rooms = new Map();

// Helper to broadcast room state
const broadcastRoom = (roomCode) => {
    const room = rooms.get(roomCode);
    if (!room) return;

    // Create a sanitized copy of the room to avoid sending the `timer` object
    // which contains circular references and causes a RangeError in socket.io-parser
    const sanitizedRoom = {
        ...room,
        timer: null // Remove the actual timer object!
    };

    io.to(roomCode).emit('room-update', sanitizedRoom);
};

// Timer logic
const runTimer = (roomCode) => {
    const room = rooms.get(roomCode);
    if (!room) return;

    room.timer = setInterval(() => {
        const r = rooms.get(roomCode);
        if (!r || r.status !== 'playing') {
            clearInterval(room.timer);
            return;
        }

        r.timeRemaining--;
        broadcastRoom(roomCode);

        if (r.timeRemaining <= 0) {
            endRound(roomCode);
        }
    }, 1000);
};

const endRound = (roomCode) => {
    const room = rooms.get(roomCode);
    if (!room || room.status !== 'playing') return;

    clearInterval(room.timer);

    // Send round end event
    io.to(roomCode).emit('round-end', {
        word: room.currentWord,
        scores: room.players.map(p => ({
            id: p.id,
            name: p.name,
            delta: p.roundScoreDelta || 0
        })),
        wasTopGuesser: false // Simplified: handled via frontend
    });

    // Calculate top guesser for confetti
    const topDelta = Math.max(...room.players.map(p => p.roundScoreDelta || 0));
    if (topDelta > 0) {
        room.players.forEach(p => {
            if (p.roundScoreDelta === topDelta) {
                io.to(p.id).emit('round-end', { word: room.currentWord, scores: [], wasTopGuesser: true });
            }
        });
    }

    // Add deltas to total scores
    room.players.forEach(p => {
        p.score += (p.roundScoreDelta || 0);
        p.roundScoreDelta = 0;
    });

    setTimeout(() => {
        nextTurn(roomCode);
    }, 4000); // 4 seconds delay for round end screen
};

const nextTurn = (roomCode) => {
    const room = rooms.get(roomCode);
    if (!room) return;

    room.guessedCorrectlyCount = 0;
    room.currentWord = null;
    room.currentWordHint = null;

    if (room.turnQueue.length === 0) {
        // Round is over
        room.currentRound++;
        if (room.currentRound > room.settings.rounds) {
            // Game over
            room.status = 'results';
            broadcastRoom(roomCode);
            return;
        }
        // Repopulate turn queue
        room.turnQueue = [...room.players.map(p => p.id)];
    }

    room.currentDrawer = room.turnQueue.shift();
    room.timeRemaining = room.settings.drawTime;

    // Pick 3 random words
    const wordsSource = room.settings.customWords.length > 0 ? room.settings.customWords : defaultWords;
    const shuffled = [...wordsSource].sort(() => 0.5 - Math.random());
    room.wordsToChoose = shuffled.slice(0, 3);

    io.to(roomCode).emit('round-started');
    broadcastRoom(roomCode);

    // Send choices to drawer
    io.to(room.currentDrawer).emit('choose-word-options', room.wordsToChoose);

    // Start a 15s timer for choosing a word
    room.timeRemaining = 15;
    room.timer = setInterval(() => {
        const r = rooms.get(roomCode);
        if (!r || r.status !== 'playing') {
            clearInterval(room.timer);
            return;
        }
        r.timeRemaining--;
        broadcastRoom(roomCode);
        if (r.timeRemaining <= 0) {
            clearInterval(room.timer);
            // Auto pick word
            if (!r.currentWord) {
                startGameTimer(roomCode, r.wordsToChoose[0]);
            }
        }
    }, 1000);
};

const startGameTimer = (roomCode, word) => {
    const room = rooms.get(roomCode);
    if (!room) return;
    clearInterval(room.timer);

    room.currentWord = word.toLowerCase();
    room.currentWordHint = word.replace(/[a-zA-Z]/g, '_');
    room.timeRemaining = room.settings.drawTime;

    // Tell everyone the game is afoot
    io.to(roomCode).emit('chat-message', { type: 'system', text: 'Drawer has chosen a word!' });
    broadcastRoom(roomCode);

    // Tell drawer the word
    io.to(room.currentDrawer).emit('chat-message', { type: 'system', text: `You are drawing: ${word}` });

    runTimer(roomCode);
};


io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('create-room', (playerInfo, callback) => {
        const roomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        const hostPlayer = {
            id: socket.id,
            name: playerInfo.name,
            avatar: playerInfo.avatar,
            color: playerInfo.color,
            score: 0,
            roundScoreDelta: 0,
            isHost: true
        };
        rooms.set(roomCode, {
            host: socket.id,
            players: [hostPlayer],
            settings: { rounds: 3, drawTime: 60, customWords: [] },
            status: 'lobby',
            currentRound: 0,
            turnQueue: [],
            currentDrawer: null,
            currentWord: null,
            currentWordHint: null,
            wordsToChoose: [],
            timer: null,
            timeRemaining: 0,
            guessedCorrectlyCount: 0
        });
        socket.join(roomCode);
        callback({ success: true, roomCode });
    });

    socket.on('join-room', ({ roomCode, playerInfo }, callback) => {
        roomCode = roomCode.toUpperCase();
        const room = rooms.get(roomCode);
        if (!room) return callback({ success: false, message: 'Room not found' });
        if (room.status !== 'lobby') return callback({ success: false, message: 'Game already in progress' });

        const existingPlayer = room.players.find(p => p.id === socket.id);
        if (!existingPlayer) {
            room.players.push({
                id: socket.id,
                name: playerInfo.name,
                avatar: playerInfo.avatar,
                color: playerInfo.color,
                score: 0,
                roundScoreDelta: 0,
                isHost: false
            });
        }
        socket.join(roomCode);
        broadcastRoom(roomCode);
        callback({ success: true, roomCode });
    });

    socket.on('request-room-state', (roomCode, callback) => {
        const room = rooms.get(roomCode);
        if (room) {
            callback({ room: { ...room, timer: null } });
        } else {
            callback({ room: null });
        }
    });

    socket.on('start-game', ({ roomCode, settings }) => {
        const room = rooms.get(roomCode);
        if (!room || room.host !== socket.id) return;

        room.settings = settings;
        room.status = 'playing';
        room.currentRound = 1;

        // reset scores
        room.players.forEach(p => p.score = 0);
        room.turnQueue = [...room.players.map(p => p.id)];

        io.to(roomCode).emit('game-started');
        nextTurn(roomCode);
    });

    socket.on('choose-word', ({ roomCode, word }) => {
        const room = rooms.get(roomCode);
        if (!room || room.currentDrawer !== socket.id) return;
        startGameTimer(roomCode, word);
    });

    socket.on('draw-event', (data) => {
        const { roomCode, ...drawData } = data;
        const room = rooms.get(roomCode);
        // Only the current drawer can draw
        if (room && room.currentDrawer === socket.id) {
            socket.to(roomCode).emit('draw-event', drawData);
        }
    });

    socket.on('chat-message', ({ roomCode, text }) => {
        const room = rooms.get(roomCode);
        if (!room) return;

        const player = room.players.find(p => p.id === socket.id);
        if (!player) return;

        if (room.currentDrawer === socket.id) return; // Drawer cannot chat

        if (room.currentWord && player.roundScoreDelta > 0) {
            // Already guessed
            return socket.emit('chat-message', { type: 'system', text: 'You already guessed correctly!' });
        }

        const isCorrect = room.currentWord && text.trim().toLowerCase() === room.currentWord;

        if (isCorrect) {
            room.guessedCorrectlyCount++;
            // Score calculation
            const timeRatio = room.timeRemaining / room.settings.drawTime; // 0.0 to 1.0
            player.roundScoreDelta = Math.floor(100 + (300 * timeRatio));

            // Drawer gets points too
            const drawer = room.players.find(p => p.id === room.currentDrawer);
            if (drawer) {
                drawer.roundScoreDelta += 50;
            }

            io.to(roomCode).emit('correct-guess', { playerInfo: player, points: player.roundScoreDelta });

            // Check if everyone guessed
            if (room.guessedCorrectlyCount >= room.players.length - 1) {
                endRound(roomCode);
            }
        } else {
            // Normal chat
            io.to(roomCode).emit('chat-message', { sender: player, text });
        }
    });

    socket.on('play-again', (roomCode) => {
        const room = rooms.get(roomCode);
        if (!room || room.host !== socket.id) return;
        room.status = 'lobby';
        room.currentRound = 0;
        room.players.forEach(p => { p.score = 0; p.roundScoreDelta = 0; });
        broadcastRoom(roomCode);
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
        for (const [roomCode, room] of rooms.entries()) {
            const playerIndex = room.players.findIndex(p => p.id === socket.id);
            if (playerIndex !== -1) {
                room.players.splice(playerIndex, 1);
                if (room.players.length === 0) {
                    clearInterval(room.timer);
                    rooms.delete(roomCode);
                } else {
                    if (room.host === socket.id) {
                        room.host = room.players[0].id;
                        room.players[0].isHost = true;
                    }
                    if (room.currentDrawer === socket.id) {
                        // Drawer disconnected, end turn
                        endRound(roomCode);
                    } else {
                        broadcastRoom(roomCode);
                    }
                }
            }
        }
    });
});

// Serve static files from the React app
app.use(express.static(path.join(__dirname, '../dist')));

// The "catchall" handler: for any request that doesn't
// match one above, send back React's index.html file.
app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/socket.io')) {
        res.sendFile(path.join(__dirname, '../dist/index.html'));
    } else {
        next();
    }
});

const PORT = process.env.PORT || 3000;
httpServer.listen(PORT, () => {
    let localIp = 'localhost';
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                localIp = iface.address;
                break;
            }
        }
        if (localIp !== 'localhost') break;
    }

    console.log(`Socket.IO Server running on port ${PORT}`);
    console.log(`\n==============================================`);
    console.log(`🌍 LAN Multiplayer IP: http://${localIp}:5173`);
    console.log(`==============================================\n`);
    console.log(`(Share the above link with your friends on the same Wi-Fi)`);
});
