import React from 'react';

export default function GameHeader({
    currentRound,
    totalRounds,
    timeRemaining,
    maxTime,
    wordHint,
    currentDrawerName
}) {

    const r = 24;
    const circumference = 2 * Math.PI * r;
    const pct = timeRemaining > 0 ? (timeRemaining / maxTime) : 0;
    const strokeDashoffset = circumference - pct * circumference;

    const isWarning = timeRemaining <= 10;
    const timerColor = isWarning ? 'var(--color-accent-red)' : 'var(--color-accent-yellow)';

    return (
        <div className="card" style={styles.container}>

            {/* Left: Round Info */}
            <div style={styles.sideBlock}>
                <div style={styles.roundText}>Round {currentRound} / {totalRounds}</div>
                <div style={styles.drawerText}>🎨 {currentDrawerName} is drawing!</div>
            </div>

            {/* Center: Word Hint */}
            <div style={styles.centerBlock}>
                {wordHint ? (
                    <div style={styles.wordWrapper}>
                        <div className="logo-font" style={styles.wordText}>
                            {wordHint.split('').map((char, i) => (
                                <span key={i} style={styles.char}>{char}</span>
                            ))}
                        </div>
                        <div style={styles.wordLength}>({wordHint.replace(/\s/g, '').length} letters)</div>
                    </div>
                ) : (
                    <div style={styles.waitingText}>Waiting...</div>
                )}
            </div>

            {/* Right: Timer Ring */}
            <div style={styles.timerBlock}>
                <div style={styles.timerWrapper}>
                    <svg style={styles.svg} width="60" height="60" viewBox="0 0 60 60">
                        {/* Background ring */}
                        <circle cx="30" cy="30" r={r} fill="none" stroke="var(--color-border)" strokeWidth="6" />
                        {/* Progress ring */}
                        <circle
                            cx="30" cy="30" r={r}
                            fill="none"
                            stroke={timerColor}
                            strokeWidth="6"
                            strokeDasharray={circumference}
                            strokeDashoffset={strokeDashoffset}
                            strokeLinecap="round"
                            style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.3s' }}
                            transform="rotate(-90 30 30)"
                        />
                    </svg>
                    <div style={{ ...styles.timerText, color: isWarning ? 'var(--color-accent-red)' : 'var(--color-text-dark)' }}>
                        {timeRemaining}
                    </div>
                </div>
            </div>

        </div>
    );
}

const styles = {
    container: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 24px',
        marginBottom: '16px'
    },
    sideBlock: {
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        gap: '4px'
    },
    roundText: {
        fontSize: '14px',
        fontWeight: '700',
        color: 'var(--color-text-muted)',
        textTransform: 'uppercase'
    },
    drawerText: {
        fontSize: '16px',
        fontWeight: 'bold',
        color: 'var(--color-text-dark)'
    },
    centerBlock: {
        flex: 2,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center'
    },
    wordWrapper: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '4px'
    },
    wordText: {
        fontSize: '32px',
        letterSpacing: '4px',
        color: 'var(--color-text-dark)',
        display: 'flex',
        gap: '4px'
    },
    char: {
        minWidth: '24px',
        textAlign: 'center'
    },
    wordLength: {
        fontSize: '12px',
        color: 'var(--color-text-muted)',
        fontWeight: '600'
    },
    waitingText: {
        fontSize: '20px',
        color: 'var(--color-text-muted)',
        fontStyle: 'italic'
    },
    timerBlock: {
        flex: 1,
        display: 'flex',
        justifyContent: 'flex-end',
        alignItems: 'center'
    },
    timerWrapper: {
        position: 'relative',
        width: '60px',
        height: '60px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
    },
    svg: {
        position: 'absolute',
        top: 0,
        left: 0
    },
    timerText: {
        fontSize: '20px',
        fontWeight: '700',
        fontVariantNumeric: 'tabular-nums',
        zIndex: 1
    }
};
