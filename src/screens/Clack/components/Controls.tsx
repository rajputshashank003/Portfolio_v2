import type { ReactNode } from 'react';
import { TbRefresh, TbVolume, TbVolumeOff } from 'react-icons/tb';
import { LIMITS } from '../engine.ts';

interface ControlsProps {
    limit: number;
    muted: boolean;
    onRestart: () => void;
    onLimit: (seconds: number) => void;
    onSound: () => void;
    children: ReactNode; // the lamp control
}

// New words comes first, so Tab then Enter restarts from the keyboard.
const Controls = ({ limit, muted, onRestart, onLimit, onSound, children }: ControlsProps) => {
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
            <button type="button" aria-label="Sound" title="Sound" aria-pressed={!muted} onClick={onSound}>{muted ? <TbVolumeOff /> : <TbVolume />}</button>
            {children}
        </div>
    )
}

export default Controls;
