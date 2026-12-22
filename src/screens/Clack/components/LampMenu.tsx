import { useEffect, useRef, useState } from 'react';
import { TbLamp2 } from 'react-icons/tb';

interface LampButtonProps {
    lamp: boolean;
    onLamp: () => void;
}

interface LampMenuProps extends LampButtonProps {
    blink: boolean;
    onBlink: () => void;
}

// v1: the lamp button switches night mode directly.
export const LampButton = ({ lamp, onLamp }: LampButtonProps) => (
    <button type="button" aria-label="Lamp, night mode" title="Lamp" aria-pressed={lamp} onClick={onLamp}><TbLamp2 /></button>
);

// v2: the lamp button opens a small menu with a switch for the lamp and one for the blinking lights.
export const LampMenu = ({ lamp, blink, onLamp, onBlink }: LampMenuProps) => {
    const [open, setOpen] = useState(false);
    const box = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onClick = (event: MouseEvent) => {
            const target = event.target as Element;
            if (box.current?.contains(target)) return;
            setOpen(false);
            // A click on the paper only closes the menu; on the results it would also start a new test.
            if (target.closest('.clack-stage') && !target.closest('button')) event.stopPropagation();
        };
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') event.stopPropagation(); // closes the menu instead of restarting the test
            else if (event.key.length > 1 || box.current?.contains(event.target as Node)) return;
            setOpen(false);
        };
        document.addEventListener('click', onClick, true);
        document.addEventListener('keydown', onKey, true);
        return () => {
            document.removeEventListener('click', onClick, true);
            document.removeEventListener('keydown', onKey, true);
        };
    }, [open]);

    return (
        <div className="clack-lamp" ref={box}>
            <button type="button" aria-label="Lights" title="Lights" aria-expanded={open} onClick={() => setOpen((now) => !now)}>
                <TbLamp2 />
            </button>
            <div className="clack-menu" role="group" aria-label="Lights" data-open={open || undefined} inert={!open}>
                <button type="button" role="switch" aria-checked={lamp} onClick={onLamp}>
                    <TbLamp2 />
                    <span>Lamp</span>
                    <i className="clack-switch" />
                </button>
                <button type="button" role="switch" aria-checked={blink} onClick={onBlink}>
                    <span className="clack-dots"><i /><i /><i /></span>
                    <span>Blinking lights</span>
                    <i className="clack-switch" />
                </button>
            </div>
        </div>
    )
}
