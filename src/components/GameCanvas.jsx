import React, { useRef, useEffect, useState } from 'react';
import { socket } from '../socket';

export default function GameCanvas({ drawColor, brushSize, currentTool, isMyTurn, roomCode }) {
    const canvasRef = useRef(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [lastPos, setLastPos] = useState({ x: 0, y: 0 });

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        // Set white background initially
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const handleDrawEvent = (data) => {
            if (data.type === 'clear') {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                return;
            }
            if (data.type === 'fill') {
                ctx.fillStyle = data.color;
                ctx.fillRect(0, 0, canvas.width, canvas.height); // Simplified fill bucket
                return;
            }

            ctx.beginPath();
            ctx.strokeStyle = data.color;
            ctx.lineWidth = data.size;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            if (data.type === 'begin') {
                ctx.moveTo(data.x, data.y);
                ctx.lineTo(data.x, data.y);
            } else if (data.type === 'draw') {
                ctx.moveTo(data.lastX, data.lastY);
                ctx.lineTo(data.x, data.y);
            }
            ctx.stroke();
        };

        socket.on('draw-event', handleDrawEvent);

        return () => {
            socket.off('draw-event', handleDrawEvent);
        };
    }, []);

    const getPos = (e) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        // Touch support mapping
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;

        return {
            x: Number((clientX - rect.left) * scaleX),
            y: Number((clientY - rect.top) * scaleY)
        };
    };

    const startDrawing = (e) => {
        if (!isMyTurn) return;
        const pos = getPos(e);
        setIsDrawing(true);
        setLastPos(pos);

        if (currentTool === 'fill') {
            const color = drawColor;
            const canvas = canvasRef.current;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            socket.emit('draw-event', { roomCode, type: 'fill', color });
            setIsDrawing(false);
            return;
        }

        const color = currentTool === 'eraser' ? '#ffffff' : drawColor;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = brushSize;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.moveTo(pos.x, pos.y);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();

        socket.emit('draw-event', {
            roomCode,
            type: 'begin',
            x: pos.x,
            y: pos.y,
            color,
            size: brushSize
        });
    };

    const draw = (e) => {
        if (!isDrawing || !isMyTurn) return;
        if (currentTool === 'fill') return;

        e.preventDefault(); // Prevent scrolling on touch devices

        const pos = getPos(e);
        const color = currentTool === 'eraser' ? '#ffffff' : drawColor;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = brushSize;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.moveTo(lastPos.x, lastPos.y);
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();

        socket.emit('draw-event', {
            roomCode,
            type: 'draw',
            lastX: lastPos.x,
            lastY: lastPos.y,
            x: pos.x,
            y: pos.y,
            color,
            size: brushSize
        });

        setLastPos(pos);
    };

    const endDrawing = () => {
        if (!isDrawing) return;
        setIsDrawing(false);
    };

    // Expose clear function for the parent to pass down to tools
    useEffect(() => {
        const handleClearCanvas = () => {
            const canvas = canvasRef.current;
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            if (isMyTurn) {
                socket.emit('draw-event', { roomCode, type: 'clear' });
            }
        };

        window.addEventListener('clear-canvas', handleClearCanvas);
        return () => window.removeEventListener('clear-canvas', handleClearCanvas);
    }, [isMyTurn, roomCode]);

    // Handle cursor style
    let cursorStyle = 'default';
    if (isMyTurn) {
        if (currentTool === 'pencil') {
            const cursorColor = encodeURIComponent(drawColor === '#ffffff' ? '#e0e0e0' : drawColor);
            cursorStyle = `url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="${Math.max(2, brushSize / 2)}" fill="${cursorColor}" stroke="black" stroke-width="1.5"/></svg>') 12 12, crosshair`;
        }
        if (currentTool === 'eraser') {
            cursorStyle = `url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><rect x="${12 - brushSize / 2}" y="${12 - brushSize / 2}" width="${brushSize}" height="${brushSize}" fill="white" stroke="black" stroke-width="1.5"/></svg>') 12 12, cell`;
        }
        if (currentTool === 'fill') cursorStyle = 'pointer';
    }

    return (
        <div style={{ ...styles.canvasWrapper, cursor: cursorStyle }}>
            <canvas
                ref={canvasRef}
                width={800}
                height={600}
                style={styles.canvas}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={endDrawing}
                onMouseLeave={endDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={endDrawing}
            />
        </div>
    );
}

const styles = {
    canvasWrapper: {
        width: '100%',
        maxWidth: '800px',
        aspectRatio: '4/3',
        background: '#fff',
        borderRadius: '12px',
        border: '3px solid var(--color-border)',
        overflow: 'hidden',
        boxShadow: '0 8px 24px rgba(0,0,0,0.1)'
    },
    canvas: {
        width: '100%',
        height: '100%',
        display: 'block',
        touchAction: 'none' // Prevent browser scrolling
    }
};
