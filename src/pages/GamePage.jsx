import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { socket } from '../socket';
import GameHeader from '../components/GameHeader';
import GameCanvas from '../components/GameCanvas';
import DrawingTools from '../components/DrawingTools';
import ChatPanel from '../components/ChatPanel';

export default function GamePage() {
    const { code } = useParams();
    const navigate = useNavigate();

    const [room, setRoom] = useState(null);

    // Game state
    const [currentTool, setCurrentTool] = useState('pencil');
    const [drawColor, setDrawColor] = useState('#1a1a1a');
    const [brushSize, setBrushSize] = useState(4);

    const [isChoosingWord, setIsChoosingWord] = useState(false);
    const [wordsToChoose, setWordsToChoose] = useState([]);
    const [showOverlay, setShowOverlay] = useState(false);
    const [overlayData, setOverlayData] = useState(null);

    useEffect(() => {
        if (!socket.connected) {
            navigate('/', { state: { joinCode: code } });
            return;
        }

        socket.on('room-update', (updatedRoom) => {
            setRoom(updatedRoom);

            // Check if game ended
            if (updatedRoom.status === 'results') {
                navigate(`/room/${code}/results`);
            }
        });

        socket.on('choose-word-options', (words) => {
            setIsChoosingWord(true);
            setWordsToChoose(words);
        });

        socket.on('round-started', () => {
            setIsChoosingWord(false);
            setShowOverlay(false);
            window.dispatchEvent(new Event('clear-canvas'));
        });

        socket.on('round-end', (data) => {
            setOverlayData(data);
            setShowOverlay(true);
            if (data.wasTopGuesser) {
                // Trigger confetti
                import('canvas-confetti').then((confetti) => {
                    confetti.default({
                        particleCount: 150,
                        spread: 80,
                        origin: { y: 0.6 }
                    });
                });
            }
        });

        // Request full state on mount
        socket.emit('request-room-state', code, (res) => {
            if (res && res.room) setRoom(res.room);
        });

        return () => {
            socket.off('room-update');
            socket.off('choose-word-options');
            socket.off('round-started');
            socket.off('round-end');
        };
    }, [code, navigate]);

    if (!room) return <div style={{ color: '#fff', textAlign: 'center', marginTop: '20vh', fontSize: '24px' }}>Loading...</div>;

    const myPlayer = room.players.find(p => p.id === socket.id);
    const isMyTurn = room.currentDrawer === socket.id;
    const currentDrawerPlayer = room.players.find(p => p.id === room.currentDrawer);

    const handleChooseWord = (word) => {
        socket.emit('choose-word', { roomCode: code, word });
        setIsChoosingWord(false);
    };

    const handleClearCanvas = () => {
        window.dispatchEvent(new Event('clear-canvas'));
    };

    return (
        <div style={styles.container} className="page-transition">
            <div className="responsive-layout">

                {/* Left Column: Leaderboard */}
                <div className="card responsive-sidebar-left">
                    <h3 style={{ fontSize: '18px', borderBottom: '2px solid var(--color-border)', paddingBottom: '8px', marginBottom: '8px' }}>
                        Leaderboard
                    </h3>
                    <div style={styles.playerList}>
                        {/* Sort players by score */}
                        {[...room.players].sort((a, b) => b.score - a.score).map((p, idx) => (
                            <div
                                key={p.id}
                                className="player-card"
                                style={{
                                    borderLeftColor: p.color,
                                    backgroundColor: p.id === room.currentDrawer ? 'var(--color-accent-yellow)' : 'var(--color-bg-card)',
                                    transform: p.id === room.currentDrawer ? 'scale(1.02)' : 'none',
                                    transition: '0.2s'
                                }}
                            >
                                <span style={{ fontWeight: 'bold', width: '20px' }}>#{idx + 1}</span>
                                <span style={{ fontSize: '20px' }}>{p.avatar}</span>
                                <span style={{ flex: 1, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                                    {p.name} {p.id === room.currentDrawer && '✏️'}
                                </span>
                                <span style={{ fontWeight: 'bold' }}>{p.score}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Center Column: Game Area */}
                <div className="responsive-center">
                    <GameHeader
                        currentRound={room.currentRound}
                        totalRounds={room.settings?.rounds || 3}
                        timeRemaining={room.timeRemaining}
                        maxTime={room.settings?.drawTime || 60}
                        wordHint={room.currentWordHint}
                        currentDrawerName={currentDrawerPlayer?.name || 'Waiting...'}
                    />

                    <GameCanvas
                        roomCode={code}
                        isMyTurn={isMyTurn}
                        brushSize={brushSize}
                        drawColor={drawColor}
                        currentTool={currentTool}
                    />

                    <DrawingTools
                        currentTool={currentTool}
                        setCurrentTool={setCurrentTool}
                        drawColor={drawColor}
                        setDrawColor={setDrawColor}
                        brushSize={brushSize}
                        setBrushSize={setBrushSize}
                        onClearCanvas={handleClearCanvas}
                        disabled={!isMyTurn}
                    />
                </div>

                {/* Right Column: Chat */}
                <div className="responsive-sidebar-right">
                    <ChatPanel roomCode={code} isMyTurn={isMyTurn} />
                </div>
            </div>

            {/* Word Selection Modal Overlay */}
            {isChoosingWord && isMyTurn && (
                <div style={styles.overlay}>
                    <div className="card" style={{ textAlign: 'center', maxWidth: '600px', animation: 'slide-down 0.4s ease-out' }}>
                        <h2 className="logo-font" style={{ fontSize: '32px', marginBottom: '16px' }}>Choose a Word!</h2>
                        <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
                            {wordsToChoose.map(w => (
                                <button
                                    key={w}
                                    className="btn-primary"
                                    style={{ fontSize: '24px', padding: '20px 32px' }}
                                    onClick={() => handleChooseWord(w)}
                                >
                                    {w}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Round End Overlay */}
            {showOverlay && overlayData && (
                <div style={styles.overlay}>
                    <div className="card" style={{ textAlign: 'center', minWidth: '400px', animation: 'slide-down 0.4s ease-out' }}>
                        <p style={{ fontSize: '18px', color: 'var(--color-text-muted)', fontWeight: '600' }}>The word was...</p>
                        <h2 className="logo-font" style={{ fontSize: '48px', color: 'var(--color-accent-teal)', marginBottom: '24px' }}>
                            {overlayData.word}
                        </h2>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '24px', alignItems: 'center' }}>
                            {overlayData.scores.map(s => (
                                <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', width: '200px', fontSize: '18px', fontWeight: 'bold' }}>
                                    <span>{s.name}</span>
                                    <span style={{ color: s.delta > 0 ? 'var(--color-accent-teal)' : 'inherit' }}>
                                        {s.delta > 0 ? `+${s.delta}` : '0'}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <p style={{ fontSize: '16px', color: 'var(--color-text-muted)' }}>Next round starting soon...</p>
                    </div>
                </div>
            )}

        </div>
    );
}

const styles = {
    container: {
        minHeight: '100vh',
        padding: '24px',
        maxWidth: '1400px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column'
    },
    playerList: {
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        overflowY: 'auto'
    },
    overlay: {
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(26,26,46,0.92)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100
    }
};
