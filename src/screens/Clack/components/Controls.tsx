import type { ReactNode } from 'react';
import { TbRefresh } from 'react-icons/tb';
import { LIMITS } from '../engine.ts';

interface ControlsProps {
    limit: number;
    onRestart: () => void;
    onLimit: (seconds: number) => void;
    children: ReactNode; // what comes after the times
}

// New words comes first, so Tab then Enter restarts from the keyboard.
const Controls = ({ limit, onRestart, onLimit, children }: ControlsProps) => {
    return (
        <div className="clack-pill" role="toolbar" aria-label="Typing test">
            <button type="button" aria-label="New words" title="New words (esc)" onClick={onRestart}><TbRefresh /></button>
            <hr />
            {LIMITS.map((seconds) => (
                <button key={seconds} type="button" className="clack-time" aria-label={`${seconds} seconds`} aria-pressed={seconds === limit} onClick={() => onLimit(seconds)}>
                    <span className="clack-number">{seconds}</span>
                </button>
            ))}
            <hr />
            {children}
        </div>
    )
}

export default Controls;
