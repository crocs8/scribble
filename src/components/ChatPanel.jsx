import React, { useState, useEffect, useRef } from 'react';
import { socket } from '../socket';

export default function ChatPanel({ roomCode, isMyTurn }) {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const messagesEndRef = useRef(null);

    useEffect(() => {
        socket.on('chat-message', (msg) => {
            setMessages(prev => [...prev, msg]);
        });

        socket.on('correct-guess', ({ playerInfo, points }) => {
            setMessages(prev => [...prev, {
                type: 'system-success',
                text: `${playerInfo.name} guessed the word! (+${points} pts)`
            }]);
        });

        return () => {
            socket.off('chat-message');
            socket.off('correct-guess');
        };
    }, []);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!input.trim() || isMyTurn) return;

        socket.emit('chat-message', { roomCode, text: input });
        setInput('');
    };

    return (
        <div className="card" style={styles.container}>
            <h3 style={styles.header}>Chat</h3>

            <div style={styles.messageList}>
                {messages.map((msg, i) => {
                    if (msg.type === 'system-success') {
                        return (
                            <div key={i} style={styles.successMsg}>
                                {msg.text}
                            </div>
                        );
                    }
                    if (msg.type === 'system') {
                        return (
                            <div key={i} style={styles.systemMsg}>
                                {msg.text}
                            </div>
                        );
                    }
                    return (
                        <div key={i} style={styles.message}>
                            <span style={{ fontWeight: 'bold', color: msg.sender.color }}>
                                {msg.sender.name}:
                            </span>{' '}
                            {msg.text}
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSubmit} style={styles.inputArea}>
                <input
                    type="text"
                    className="input-field"
                    placeholder={isMyTurn ? "You cannot guess while drawing!" : "Type your guess here..."}
                    disabled={isMyTurn}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    maxLength={50}
                />
            </form>
        </div>
    );
}

const styles = {
    container: {
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        padding: '0',
        overflow: 'hidden'
    },
    header: {
        padding: '16px',
        borderBottom: '2px solid var(--color-border)',
        background: 'var(--color-bg-card)',
        fontSize: '18px',
        margin: 0
    },
    messageList: {
        flex: 1,
        padding: '16px',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px'
    },
    message: {
        fontSize: '14px',
        wordBreak: 'break-word',
        background: '#f4f4f4',
        padding: '8px 12px',
        borderRadius: '12px'
    },
    successMsg: {
        fontSize: '14px',
        fontWeight: 'bold',
        background: 'var(--color-accent-teal)',
        color: '#fff',
        padding: '8px 12px',
        borderRadius: '12px',
        textAlign: 'center'
    },
    systemMsg: {
        fontSize: '14px',
        color: 'var(--color-text-muted)',
        fontStyle: 'italic',
        textAlign: 'center',
        padding: '4px'
    },
    inputArea: {
        padding: '16px',
        borderTop: '2px solid var(--color-border)',
        background: 'var(--color-bg-card)'
    }
};
