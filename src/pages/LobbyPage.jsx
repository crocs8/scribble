import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { socket } from '../socket';

export default function LobbyPage() {
    const { code } = useParams();
    const navigate = useNavigate();
    const [room, setRoom] = useState(null);

    // Host settings state
    const [rounds, setRounds] = useState(3);
    const [drawTime, setDrawTime] = useState(60);
    const [customWords, setCustomWords] = useState('');

    useEffect(() => {
        if (!socket.connected) {
            // If user refreshes on this page, they need to go back to home to enter name
            // Or we could show a name prompt here, but for simplicity, redirect to home
            navigate('/', { state: { joinCode: code } });
            return;
        }

        // Listen for room updates
        socket.on('room-update', (updatedRoom) => {
            setRoom(updatedRoom);
            setRounds(updatedRoom.settings.rounds);
            setDrawTime(updatedRoom.settings.drawTime);
        });

        socket.on('game-started', () => {
            navigate(`/room/${code}/game`);
        });

        return () => {
            socket.off('room-update');
            socket.off('game-started');
        };
    }, [code, navigate]);

    if (!room) {
        return (
            <div style={styles.container}>
                <div style={styles.loading}>Connecting to Room {code}...</div>
            </div>
        );
    }

    const myPlayer = room.players.find(p => p.id === socket.id);
    const isHost = myPlayer?.isHost;

    const handleStartGame = () => {
        if (room.players.length < 2) {
            return alert("Need at least 2 players to start!");
        }
        socket.emit('start-game', { roomCode: code, settings: { rounds, drawTime, customWords: customWords.split(',').map(w => w.trim()).filter(Boolean) } });
    };

    const copyLink = () => {
        navigator.clipboard.writeText(window.location.href);
        alert("Link copied!");
    };

    return (
        <div className="page-container page-transition">
            <div style={styles.header}>
                <h2 className="logo-font" style={{ fontSize: '32px', color: 'var(--color-bg-surface)' }}>DoodleRoom Lobby</h2>
                <div style={styles.roomBadgeWrapper}>
                    <div style={styles.roomBadge} className="mono-font">{code}</div>
                    <button className="btn-outline" style={{ padding: '8px 16px', fontSize: '14px' }} onClick={copyLink}>Copy Link</button>
                </div>
            </div>

            <div className="lobby-layout">
                {/* Left Column: Players */}
                <div className="card lobby-column">
                    <h3 style={styles.sectionTitle}>Players ({room.players.length}/8)</h3>
                    <div style={styles.playerList}>
                        {room.players.map(p => (
                            <div key={p.id} className="player-card" style={{ borderLeftColor: p.color }}>
                                <span style={{ fontSize: '20px' }}>{p.avatar}</span>
                                <span style={{ flex: 1 }}>{p.name} {p.isHost && '(Host)'}</span>
                            </div>
                        ))}
                        {/* Empty slots */}
                        {Array.from({ length: Math.max(0, 8 - room.players.length) }).map((_, i) => (
                            <div key={`empty-${i}`} style={styles.emptySlot}>
                                Waiting for player...
                            </div>
                        ))}
                    </div>
                </div>

                {/* Center Column: Settings */}
                <div className="card lobby-column-wide">
                    <h3 style={styles.sectionTitle}>Game Settings</h3>

                    <div style={styles.settingRow}>
                        <label style={styles.label}>Rounds</label>
                        <div style={styles.stepper}>
                            <button
                                className="btn-outline"
                                style={styles.stepBtn}
                                disabled={!isHost || rounds <= 2}
                                onClick={() => setRounds(r => r - 1)}>-</button>
                            <span style={styles.stepValue}>{rounds}</span>
                            <button
                                className="btn-outline"
                                style={styles.stepBtn}
                                disabled={!isHost || rounds >= 10}
                                onClick={() => setRounds(r => r + 1)}>+</button>
                        </div>
                    </div>

                    <div style={styles.settingRow}>
                        <label style={styles.label}>Draw Time (s)</label>
                        <div style={styles.stepper}>
                            {[30, 60, 90, 120].map(time => (
                                <button
                                    key={time}
                                    className={drawTime === time ? 'btn-primary' : 'btn-outline'}
                                    style={{ ...styles.timeBtn, padding: '8px 12px' }}
                                    disabled={!isHost}
                                    onClick={() => setDrawTime(time)}
                                >
                                    {time}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div style={{ ...styles.settingRow, flexDirection: 'column', alignItems: 'flex-start', gap: '8px', marginTop: '16px' }}>
                        <label style={styles.label}>Custom Words (comma separated)</label>
                        <textarea
                            className="input-field"
                            rows={4}
                            placeholder="e.g. react, socket, component"
                            disabled={!isHost}
                            value={customWords}
                            onChange={(e) => setCustomWords(e.target.value)}
                            style={{ resize: 'vertical' }}
                        />
                    </div>
                </div>

                {/* Right Column: CTA & Invite */}
                <div className="lobby-column" style={{ gap: '24px' }}>
                    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <h3 style={styles.sectionTitle}>Invite Friends</h3>
                        <p style={{ fontSize: '14px', color: 'var(--color-text-muted)' }}>
                            Share this room code with friends on the same network to join!
                        </p>
                        <div style={{ ...styles.roomBadge, fontSize: '32px', textAlign: 'center', padding: '16px' }} className="mono-font">
                            {code}
                        </div>
                    </div>

                    <div style={{ marginTop: 'auto' }}>
                        {isHost ? (
                            <button
                                className="btn-primary"
                                style={{ width: '100%', padding: '20px', fontSize: '20px' }}
                                onClick={handleStartGame}
                                disabled={room.players.length < 2}
                            >
                                Start Game
                            </button>
                        ) : (
                            <div style={styles.waitingBadge}>
                                Waiting for host to start...
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

const styles = {
    container: {
        minHeight: '100vh',
        padding: '32px',
        display: 'flex',
        flexDirection: 'column',
        maxWidth: '1200px',
        margin: '0 auto',
        gap: '24px'
    },
    header: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: 'rgba(255,255,255,0.05)',
        padding: '16px 24px',
        borderRadius: '16px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
    },
    roomBadgeWrapper: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px'
    },
    roomBadge: {
        background: 'var(--color-accent-blue)',
        color: '#fff',
        padding: '8px 16px',
        borderRadius: '8px',
        fontSize: '20px',
        letterSpacing: '2px'
    },
    sectionTitle: {
        fontSize: '18px',
        marginBottom: '8px',
        borderBottom: '2px solid var(--color-border)',
        paddingBottom: '8px'
    },
    playerList: {
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        overflowY: 'auto',
        maxHeight: '400px'
    },
    emptySlot: {
        padding: '10px 12px',
        borderRadius: '12px',
        border: '2px dashed var(--color-border)',
        color: 'var(--color-text-muted)',
        fontSize: '14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '45px'
    },
    settingRow: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '8px 0'
    },
    label: {
        fontSize: '16px',
        fontWeight: '600'
    },
    stepper: {
        display: 'flex',
        alignItems: 'center',
        gap: '16px'
    },
    stepBtn: {
        padding: '4px 12px',
        fontSize: '18px',
        minWidth: '40px'
    },
    stepValue: {
        fontSize: '18px',
        fontWeight: '700',
        width: '30px',
        textAlign: 'center'
    },
    waitingBadge: {
        background: 'rgba(255,255,255,0.1)',
        padding: '20px',
        borderRadius: '12px',
        textAlign: 'center',
        fontSize: '18px',
        fontWeight: '600',
        color: 'var(--color-accent-yellow)',
        animation: 'pulse 1.5s infinite'
    },
    loading: {
        fontSize: '24px',
        color: 'var(--color-accent-yellow)',
        textAlign: 'center',
        marginTop: '20vh'
    }
};
