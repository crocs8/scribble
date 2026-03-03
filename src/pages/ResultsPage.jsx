import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { socket } from '../socket';

export default function ResultsPage() {
    const { code } = useParams();
    const navigate = useNavigate();
    const [room, setRoom] = useState(null);

    useEffect(() => {
        if (!socket.connected) {
            navigate('/', { state: { joinCode: code } });
            return;
        }

        socket.on('room-update', (updatedRoom) => {
            setRoom(updatedRoom);
            if (updatedRoom.status === 'lobby') {
                navigate(`/room/${code}`);
            }
        });

        socket.emit('request-room-state', code, (res) => {
            if (res && res.room) setRoom(res.room);
        });

        return () => socket.off('room-update');
    }, [code, navigate]);

    if (!room) return null;

    const sortedPlayers = [...room.players].sort((a, b) => b.score - a.score);
    const myPlayer = room.players.find(p => p.id === socket.id);
    const isHost = myPlayer?.isHost;

    const handlePlayAgain = () => {
        socket.emit('play-again', code);
    };

    const handleLeave = () => {
        socket.disconnect(); // or custom emit
        navigate('/');
        setTimeout(() => socket.connect(), 100);
    };

    return (
        <div style={styles.container} className="page-transition">
            <h1 className="logo-font" style={{ fontSize: '56px', marginBottom: '48px', color: 'var(--color-bg-surface)' }}>
                Final Results
            </h1>

            {/* Podium */}
            <div style={styles.podium}>
                {sortedPlayers[1] && (
                    <div style={{ ...styles.podiumStep, height: '140px', background: 'silver' }}>
                        <div style={{ fontSize: '48px', marginBottom: '8px' }}>{sortedPlayers[1].avatar}</div>
                        <div style={{ fontWeight: 'bold' }}>{sortedPlayers[1].name}</div>
                        <div>{sortedPlayers[1].score} pts</div>
                        <div style={{ fontSize: '32px', marginTop: 'auto' }}>2nd</div>
                    </div>
                )}

                {sortedPlayers[0] && (
                    <div style={{ ...styles.podiumStep, height: '200px', background: 'gold', zIndex: 10, transform: 'scale(1.1)' }}>
                        <div style={{ fontSize: '64px', marginBottom: '8px' }}>👑<br />{sortedPlayers[0].avatar}</div>
                        <div style={{ fontWeight: 'bold' }}>{sortedPlayers[0].name}</div>
                        <div>{sortedPlayers[0].score} pts</div>
                        <div style={{ fontSize: '48px', marginTop: 'auto' }}>1st</div>
                    </div>
                )}

                {sortedPlayers[2] && (
                    <div style={{ ...styles.podiumStep, height: '100px', background: '#cd7f32' }}>
                        <div style={{ fontSize: '40px', marginBottom: '8px' }}>{sortedPlayers[2].avatar}</div>
                        <div style={{ fontWeight: 'bold' }}>{sortedPlayers[2].name}</div>
                        <div>{sortedPlayers[2].score} pts</div>
                        <div style={{ fontSize: '24px', marginTop: 'auto' }}>3rd</div>
                    </div>
                )}
            </div>

            {/* Full Scoreboard */}
            <div className="card" style={{ width: '100%', maxWidth: '600px', marginTop: '48px' }}>
                <h3 style={{ borderBottom: '2px solid var(--color-border)', paddingBottom: '16px', marginBottom: '16px' }}>All Scores</h3>
                {sortedPlayers.map((p, i) => (
                    <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid #e0e0e0', fontSize: '18px' }}>
                        <span style={{ fontWeight: 'bold', width: '32px' }}>#{i + 1}</span>
                        <span style={{ fontSize: '24px', marginRight: '16px' }}>{p.avatar}</span>
                        <span style={{ flex: 1 }}>{p.name}</span>
                        <span style={{ fontWeight: 'bold' }}>{p.score} pts</span>
                    </div>
                ))}

                <div style={{ display: 'flex', gap: '16px', marginTop: '32px', justifyContent: 'center' }}>
                    {isHost ? (
                        <button className="btn-primary" onClick={handlePlayAgain}>Play Again</button>
                    ) : (
                        <span style={{ padding: '14px', color: 'var(--color-text-muted)' }}>Waiting for host...</span>
                    )}
                    <button className="btn-outline" onClick={handleLeave}>Leave Room</button>
                </div>
            </div>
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
        padding: '48px 24px'
    },
    podium: {
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        gap: '16px',
        height: '350px'
    },
    podiumStep: {
        width: '140px',
        borderRadius: '16px 16px 0 0',
        color: '#1a1a2e',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        paddingTop: '16px',
        paddingBottom: '16px',
        boxShadow: '0 -8px 24px rgba(0,0,0,0.2)'
    }
};
