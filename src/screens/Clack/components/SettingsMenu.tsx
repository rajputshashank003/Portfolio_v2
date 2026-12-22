import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { TbAdjustmentsHorizontal, TbChevronLeft, TbChevronRight, TbKeyboard, TbLamp2, TbNumber123, TbPaint, TbQuestionMark, TbVolume, TbVolumeOff } from 'react-icons/tb';
import type { WordStyle } from '../engine.ts';
import { PAPERS, type Paper } from '../papers.ts';
import SwitchRow, { Dots } from './SwitchRow';
import { usePopup } from './usePopup';

type View = 'main' | 'paper' | 'typing';

interface SettingsMenuProps {
    lamp: boolean;
    muted: boolean;
    blink: boolean;
    paper: Paper;
    tint: boolean;
    style: WordStyle;
    onLamp: () => void;
    onSound: () => void;
    onBlink: () => void;
    onPaper: (paper: Paper) => void;
    onTint: () => void;
    onStyle: (style: WordStyle) => void;
}

// v3: one button for everything. What is used often is a switch on the first view; the rest has a view of its own.
const SettingsMenu = ({ lamp, muted, blink, paper, tint, style, onLamp, onSound, onBlink, onPaper, onTint, onStyle }: SettingsMenuProps) => {
    const { open, setOpen, box } = usePopup();
    const [view, setView] = useState<View>('main');
    const menu = useRef<HTMLDivElement>(null);
    const moveFocus = useRef(false);

    // The views share one place, so the menu takes the height of the one that shows. The focus follows the keyboard user.
    useLayoutEffect(() => {
        const shown = menu.current!.querySelector<HTMLElement>(`[data-view='${view}']`)!;
        menu.current!.style.setProperty('--tall', `${shown.offsetHeight}px`);
        if (moveFocus.current) shown.querySelector('button')?.focus();
        moveFocus.current = false;
    }, [view]);

    const go = (next: View) => {
        moveFocus.current = menu.current!.contains(document.activeElement);
        setView(next);
    };
    const toggle = () => {
        if (!open) setView('main');
        setOpen(!open);
    };

    const page = (name: View, title: string, children: ReactNode) => (
        <div className="clack-view" data-view={name} data-shown={view === name || undefined} inert={view !== name} role="group" aria-label={title}>
            {name !== 'main' && (
                <button type="button" className="clack-row clack-back" aria-label={`${title}, back to settings`} onClick={() => go('main')}>
                    <TbChevronLeft />
                    <span>{title}</span>
                </button>
            )}
            {children}
        </div>
    );

    return (
        <div className="clack-settings" ref={box}>
            <button type="button" aria-label="Settings" title="Settings" aria-expanded={open} onClick={toggle}>
                <TbAdjustmentsHorizontal />
            </button>
            <div className="clack-menu" ref={menu} role="group" aria-label="Settings" data-open={open || undefined} inert={!open}>
                {page('main', 'Settings', <>
                    <SwitchRow icon={<TbLamp2 />} label="Lamp" on={lamp} onToggle={onLamp} />
                    <SwitchRow icon={muted ? <TbVolumeOff /> : <TbVolume />} label="Sound" on={!muted} onToggle={onSound} />
                    <SwitchRow icon={<Dots />} label="Blinking lights" on={blink} onToggle={onBlink} />
                    <button type="button" className="clack-row" onClick={() => go('paper')}>
                        <i className="clack-sheet" data-clack-paper={paper} />
                        <span>Paper</span>
                        <TbChevronRight />
                    </button>
                    <button type="button" className="clack-row" onClick={() => go('typing')}>
                        <TbKeyboard />
                        <span>Typing</span>
                        <TbChevronRight />
                    </button>
                </>)}
                {page('paper', 'Paper', <>
                    <div className="clack-sheets" role="group" aria-label="Colour">
                        {PAPERS.map((name) => (
                            <button key={name} type="button" aria-label={`${name} paper`} title={name} aria-pressed={name === paper} onClick={() => onPaper(name)}>
                                <i className="clack-sheet" data-clack-paper={name} />
                            </button>
                        ))}
                    </div>
                    <SwitchRow icon={<TbPaint />} label="Tint the page" on={tint} onToggle={onTint} />
                </>)}
                {page('typing', 'Typing', <>
                    <SwitchRow icon={<TbQuestionMark />} label="Punctuation" on={style.punctuation} onToggle={() => onStyle({ ...style, punctuation: !style.punctuation })} />
                    <SwitchRow icon={<TbNumber123 />} label="Numbers" on={style.numbers} onToggle={() => onStyle({ ...style, numbers: !style.numbers })} />
                </>)}
            </div>
        </div>
    )
}

export default SettingsMenu;
