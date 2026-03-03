import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { socket } from '../socket';

const AVATARS = ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼'];
const COLORS = [
    '#ef130b', '#ff7100', '#ffef00', '#00cc00', '#00b2ff', '#231fd3', '#a300ba', '#d37caa'
];

export default function HomePage() {
    const [name, setName] = useState('');
    const [avatar, setAvatar] = useState(AVATARS[0]);
    const [color, setColor] = useState(COLORS[0]);
    const [showJoinField, setShowJoinField] = useState(false);
    const [joinCode, setJoinCode] = useState('');
    const [isCreating, setIsCreating] = useState(false);

    const navigate = useNavigate();

    const handleCreateRoom = () => {
        if (!name.trim()) return alert("Please enter your name!");
        setIsCreating(true);

        if (!socket.connected) {
            socket.connect();
        }

        socket.emit('create-room', { name, avatar, color }, (response) => {
            setIsCreating(false);
            if (response.success) {
                navigate(`/room/${response.roomCode}`);
            } else {
                alert("Failed to create room.");
            }
        });
    };

    const handleJoinRoom = () => {
        if (!showJoinField) {
            setShowJoinField(true);
            return;
        }
        if (!name.trim()) return alert("Please enter your name!");
        if (!joinCode.trim()) return alert("Please enter a room code!");

        if (!socket.connected) {
            socket.connect();
        }

        socket.emit('join-room', { roomCode: joinCode, playerInfo: { name, avatar, color } }, (response) => {
            if (response.success) {
                navigate(`/room/${response.roomCode}`);
            } else {
                alert(response.message || "Failed to join room.");
            }
        });
    };

    return (
        <div style={styles.container}>
            <div style={styles.hero}>
                <h1 className="logo-font home-title">DoodleRoom 🎨</h1>
                <p style={styles.subtitle}>Draw. Guess. Destroy your friends.</p>
            </div>

            <div className="card" style={styles.card}>
                <div style={styles.section}>
                    <input
                        type="text"
                        className="input-field"
                        placeholder="Your Name (max 20 chars)"
                        maxLength={20}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />
                </div>

                <div style={styles.section}>
                    <label style={styles.label}>Choose Avatar</label>
                    <div style={styles.avatarGrid}>
                        {AVATARS.map(a => (
                            <button
                                key={a}
                                className={`avatar-btn ${avatar === a ? 'active' : ''}`}
                                onClick={() => setAvatar(a)}
                            >
                                {a}
                            </button>
                        ))}
                    </div>
                </div>

                <div style={styles.section}>
                    <label style={styles.label}>Choose Color</label>
                    <div style={styles.colorGrid}>
                        {COLORS.map(c => (
                            <div
                                key={c}
                                className={`color-swatch ${color === c ? 'active' : ''}`}
                                style={{ backgroundColor: c }}
                                onClick={() => setColor(c)}
                            />
                        ))}
                    </div>
                </div>
            </div>

            <div style={styles.actions}>
                <button
                    className="btn-primary"
                    onClick={handleCreateRoom}
                    disabled={isCreating}
                >
                    {isCreating ? 'Creating...' : 'Create Private Room'}
                </button>

                <div style={styles.joinWrapper}>
                    <button className="btn-outline" onClick={handleJoinRoom} style={{ width: '100%' }}>
                        Join Room
                    </button>
                    {showJoinField && (
                        <input
                            type="text"
                            className="input-field font-mono"
                            placeholder="Enter 6-digit Code"
                            maxLength={6}
                            value={joinCode}
                            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                            style={{ marginTop: '8px', textAlign: 'center', letterSpacing: '2px' }}
                        />
                    )}
                </div>
            </div>

            <p style={styles.footer}>No signup needed. Works on LAN. 🖊️</p>

            {/* Background decoration SVG */}
            <svg style={styles.bgDecorLeft} width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 19l7-7 3 3-7 7-3-3z"></path>
                <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path>
                <path d="M2 2l7.586 7.586"></path>
                <circle cx="11" cy="11" r="2"></circle>
            </svg>
        </div>
    );
}

const styles = {
    container: {
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        position: 'relative',
        overflow: 'hidden'
    },
    hero: {
        textAlign: 'center',
        marginBottom: '32px',
        zIndex: 1
    },
    title: {
        fontSize: '56px',
        color: 'var(--color-bg-surface)',
        marginBottom: '8px',
        textShadow: '0 4px 12px rgba(0,0,0,0.3)'
    },
    subtitle: {
        fontSize: '18px',
        fontWeight: '600',
        color: 'var(--color-text-muted)'
    },
    card: {
        width: '100%',
        maxWidth: '480px',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px',
        marginBottom: '32px',
        zIndex: 1
    },
    section: {
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
    },
    label: {
        fontSize: '14px',
        fontWeight: '700',
        color: 'var(--color-text-muted)',
        textTransform: 'uppercase',
        letterSpacing: '0.5px'
    },
    avatarGrid: {
        display: 'flex',
        gap: '12px',
        flexWrap: 'wrap',
        justifyContent: 'center'
    },
    colorGrid: {
        display: 'flex',
        gap: '12px',
        flexWrap: 'wrap',
        justifyContent: 'center'
    },
    actions: {
        display: 'flex',
        gap: '16px',
        width: '100%',
        maxWidth: '480px',
        zIndex: 1,
        flexWrap: 'wrap',
        justifyContent: 'center'
    },
    joinWrapper: {
        display: 'flex',
        flexDirection: 'column',
        flex: '1 1 200px'
    },
    footer: {
        marginTop: '48px',
        fontSize: '12px',
        color: 'var(--color-text-muted)',
        zIndex: 1
    },
    bgDecorLeft: {
        position: 'absolute',
        top: '10%',
        left: '10%',
        transform: 'rotate(-20deg)'
    }
};
