import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { TbArrowRight, TbDeviceMobile, TbLamp2, TbPaint } from 'react-icons/tb';
import BorderWrapper from '../../../components/BorderWrapper';
import { PAPERS, type Paper } from '../../Clack/papers';
import { createSound } from '../../Clack/sound';
import { toggleTheme, useTheme } from '../../../theme/theme';
import ClackTeaser from './ClackTeaser';

// Clack's launch on the home page. The choices made here are the ones /clack remembers (clack-paper and clack-sound in
// localStorage), so the full test opens on the paper picked here. The lamp is the whole site's: see src/theme.
const recall = (name: string) => {
    try {
        return localStorage.getItem(`clack-${name}`);
    } catch {
        return null;
    }
};
const remember = (name: string, value: string) => {
    try {
        localStorage.setItem(`clack-${name}`, value);
    } catch {
        // storage is blocked: the choice lasts until the page is closed
    }
};

const Row = ({ icon, label, children }: { icon: React.ReactNode; label: string; children?: React.ReactNode }) => (
    <div className="flex min-h-[52px] items-center justify-between gap-[12px] border-t-[1px] border-neutral-200 px-[16px] py-[10px]">
        <div className="flex items-center gap-[12px] text-zinc-800">
            <span className="flex h-[30px] w-[30px] flex-none items-center justify-center rounded-[8px] border-[1px] border-neutral-200 text-zinc-700">
                {icon}
            </span>
            <span className="text-[15px]">{label}</span>
        </div>
        {children}
    </div>
);

const ClackLaunch = () => {
    const sound = useRef<ReturnType<typeof createSound> | null>(null);
    if (!sound.current) sound.current = createSound();
    const [paper, setPaper] = useState<Paper>(() => PAPERS.find((name) => name === recall('paper')) ?? 'pink');
    const night = useTheme() === 'dark';
    const [muted, setMuted] = useState(() => recall('sound') === 'off');

    useEffect(() => {
        sound.current!.setMuted(muted);
    }, [muted]);

    useEffect(() => () => sound.current?.close(), []);

    const wake = () => {
        if (!muted) sound.current!.wake();
    };

    const choosePaper = (name: Paper) => {
        setPaper(name);
        remember('paper', name);
    };

    const toggleLamp = (event: MouseEvent<HTMLButtonElement>) => {
        wake();
        sound.current!.play('lamp', 0.3);
        toggleTheme(event.currentTarget);
    };

    const toggleSound = () => {
        setMuted((off) => {
            remember('sound', off ? 'on' : 'off');
            if (off) {
                sound.current!.setMuted(false);
                sound.current!.wake();
            }
            return !off;
        });
    };

    return (
        <section className="ct-scope" data-clack-paper={paper} aria-labelledby="clack-launch">
            <BorderWrapper boxClass="flex flex-wrap items-center justify-between gap-x-[12px] px-[12px] h-fit">
                <div className="flex items-center gap-[12px]">
                    <h2 id="clack-launch" className="text-[36px] leading-10 font-[500]">
                        Clack
                    </h2>
                    <span className="ct-new">new</span>
                </div>
                <span className="text-[14px] text-neutral-400">Released 23 Dec 2026</span>
            </BorderWrapper>
            <BorderWrapper boxClass="grid md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
                <div className="min-w-0 border-b-[1px] border-neutral-200 md:border-b-0 md:border-r-[1px]">
                    <ClackTeaser sound={sound.current} night={night} muted={muted} onMute={toggleSound} wake={wake} />
                </div>
                <div className="flex flex-col">
                    <div className="px-[16px] pt-[16px] pb-[14px]">
                        <p className="text-[22px] leading-[1.2] font-[600] text-zinc-950">A typing test that sounds like a typewriter.</p>
                        <p className="mt-[8px] text-[15px] leading-relaxed text-zinc-500">
                            Every key strikes the paper with its own sound, made in code. Type for 15, 30 or 60 seconds, and your
                            score is typed on the same sheet.
                        </p>
                    </div>
                    <Row icon={<TbPaint size={16} />} label="Six papers to type on">
                        <div className="flex items-center gap-[7px]" role="group" aria-label="Paper">
                            {PAPERS.map((name) => (
                                <button
                                    key={name}
                                    type="button"
                                    className="ct-sheet"
                                    data-clack-paper={name}
                                    aria-label={`${name[0].toUpperCase()}${name.slice(1)} paper`}
                                    aria-pressed={name === paper}
                                    onClick={() => choosePaper(name)}
                                />
                            ))}
                        </div>
                    </Row>
                    <Row icon={<TbLamp2 size={16} />} label="A lamp for late nights">
                        <button type="button" role="switch" aria-checked={night} aria-label="Dark mode" className="ct-toggle" onClick={toggleLamp}>
                            <i className="ct-switch block" />
                        </button>
                    </Row>
                    <Row icon={<TbDeviceMobile size={16} />} label="Works on your phone too" />
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-[12px] border-t-[1px] border-neutral-200 px-[16px] py-[14px]">
                        <Link
                            to="/clack"
                            className="group inline-flex items-center gap-[8px] rounded-[10px] bg-zinc-950 px-[16px] py-[9px] text-[15px] text-white transition-colors hover:bg-zinc-800">
                            Take the test
                            <TbArrowRight size={16} className="transition-transform group-hover:translate-x-[3px]" />
                        </Link>
                        <span className="text-[13px] text-neutral-400">No sign-up. Best with sound on.</span>
                    </div>
                </div>
            </BorderWrapper>
        </section>
    );
};

export default ClackLaunch;
