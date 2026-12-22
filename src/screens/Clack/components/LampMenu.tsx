import { TbLamp2, TbVolume, TbVolumeOff } from 'react-icons/tb';
import SwitchRow, { Dots } from './SwitchRow';
import { usePopup } from './usePopup';

interface LampButtonProps {
    lamp: boolean;
    onLamp: () => void;
}

interface LampMenuProps extends LampButtonProps {
    blink: boolean;
    onBlink: () => void;
}

interface SoundButtonProps {
    muted: boolean;
    onSound: () => void;
}

// v1 and v2 have the sound on a button of its own.
export const SoundButton = ({ muted, onSound }: SoundButtonProps) => (
    <button type="button" aria-label="Sound" title="Sound" aria-pressed={!muted} onClick={onSound}>{muted ? <TbVolumeOff /> : <TbVolume />}</button>
);

// v1: the lamp button switches night mode directly.
export const LampButton = ({ lamp, onLamp }: LampButtonProps) => (
    <button type="button" aria-label="Lamp, night mode" title="Lamp" aria-pressed={lamp} onClick={onLamp}><TbLamp2 /></button>
);

// v2: the lamp button opens a small menu with a switch for the lamp and one for the blinking lights.
export const LampMenu = ({ lamp, blink, onLamp, onBlink }: LampMenuProps) => {
    const { open, setOpen, box } = usePopup();

    return (
        <div className="clack-lamp" ref={box}>
            <button type="button" aria-label="Lights" title="Lights" aria-expanded={open} onClick={() => setOpen(!open)}>
                <TbLamp2 />
            </button>
            <div className="clack-menu" role="group" aria-label="Lights" data-open={open || undefined} inert={!open}>
                <SwitchRow icon={<TbLamp2 />} label="Lamp" on={lamp} onToggle={onLamp} />
                <SwitchRow icon={<Dots />} label="Blinking lights" on={blink} onToggle={onBlink} />
            </div>
        </div>
    )
}
