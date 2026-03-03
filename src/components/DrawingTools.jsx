import React from 'react';
import { Pencil, Eraser, PaintBucket, Trash2 } from 'lucide-react';

const COLORS = [
    '#ffffff', '#c1c1c1', '#ef130b', '#ff7100', '#ffef00', '#00cc00', '#00b2ff', '#231fd3', '#a300ba', '#d37caa', '#a0522d', '#ff7888', '#ff8c00', '#ffe400', '#00cc77', '#00b9ff', '#8c7bff', '#dc3278', '#ff9de2', '#b5a9a9', '#1a1a1a', '#4a4a4a', '#ef4444', '#22c55e', '#3b82f6', '#a855f7'
];

export default function DrawingTools({
    currentTool, setCurrentTool,
    drawColor, setDrawColor,
    brushSize, setBrushSize,
    onClearCanvas,
    disabled
}) {
    return (
        <div style={{ ...styles.container, opacity: disabled ? 0.5 : 1, pointerEvents: disabled ? 'none' : 'auto' }}>

            {/* Tools Column */}
            <div style={styles.toolsList}>
                <button
                    className={`avatar-btn ${currentTool === 'pencil' ? 'active' : ''}`}
                    onClick={() => setCurrentTool('pencil')}
                    title="Pencil"
                >
                    <Pencil size={20} color={currentTool === 'pencil' ? '#1a1a2e' : '#1a1a2e'} />
                </button>
                <button
                    className={`avatar-btn ${currentTool === 'eraser' ? 'active' : ''}`}
                    onClick={() => setCurrentTool('eraser')}
                    title="Eraser"
                >
                    <Eraser size={20} color="#1a1a2e" />
                </button>
                <button
                    className={`avatar-btn ${currentTool === 'fill' ? 'active' : ''}`}
                    onClick={() => setCurrentTool('fill')}
                    title="Fill Bucket"
                >
                    <PaintBucket size={20} color="#1a1a2e" />
                </button>
                <button
                    className="avatar-btn"
                    style={{ background: 'var(--color-accent-red)' }}
                    onClick={onClearCanvas}
                    title="Clear Canvas"
                >
                    <Trash2 size={20} color="#fff" />
                </button>

                <div style={styles.brushSizes}>
                    {[4, 12, 24].map(size => (
                        <button
                            key={size}
                            style={{
                                ...styles.sizeBtn,
                                border: brushSize === size ? '2px solid var(--color-accent-yellow)' : '2px solid transparent'
                            }}
                            onClick={() => setBrushSize(size)}
                        >
                            <div style={{ width: size, height: size, background: '#1a1a2e', borderRadius: '50%' }} />
                        </button>
                    ))}
                </div>
            </div>

            {/* Colors Grid (Row at the bottom usually, but here flex-wrapped) */}
            <div className="card" style={{ padding: '16px', flex: 1 }}>
                <div style={styles.colorsGrid}>
                    {COLORS.map(c => (
                        <div
                            key={c}
                            className={`color-swatch ${(drawColor === c && currentTool !== 'eraser') ? 'active' : ''}`}
                            style={{ backgroundColor: c, border: c === '#ffffff' ? '1px solid #e0e0e0' : 'none' }}
                            onClick={() => {
                                setDrawColor(c);
                                if (currentTool === 'eraser') setCurrentTool('pencil');
                            }}
                        />
                    ))}
                </div>
            </div>

        </div>
    );
}

const styles = {
    container: {
        display: 'flex',
        gap: '16px',
        alignItems: 'stretch',
        marginTop: '16px'
    },
    toolsList: {
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        background: 'var(--color-bg-surface)',
        padding: '16px',
        borderRadius: '16px',
        boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
        alignItems: 'center'
    },
    brushSizes: {
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        marginTop: 'auto',
        borderTop: '2px solid var(--color-border)',
        paddingTop: '12px'
    },
    sizeBtn: {
        width: '40px',
        height: '40px',
        borderRadius: '8px',
        background: '#f4f4f4',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
    },
    colorsGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(13, 1fr)',
        gap: '8px'
    }
};
