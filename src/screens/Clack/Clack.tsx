import './clack.css';
import Controls from './components/Controls';
import { LampButton, LampMenu } from './components/LampMenu';
import Machine from './components/Machine';
import Report from './components/Report';
import { useClack } from './useClack';

// Which lamp control the page shows: 'v1' is the plain on/off button, 'v2' the menu with animated switches for the lamp
// and the blinking lights.
const LAMP_CONTROL = 'v2' as 'v1' | 'v2';

// What to do next, worded for a keyboard and for a touch screen. CSS shows the one that fits the device.
const HINTS = {
    ready: ['start typing', 'tap the paper, then type'],
    typing: ['', ''],
    done: ['press enter for new words', 'tap the paper for new words'],
    away: ['press any key to carry on', 'tap the paper to carry on'],
};

const Clack = () => {
    const { stage, field, phase, limit, left, result, away, caps, lamp, blink, muted, chooseLimit, restart, toggleLamp, toggleBlink, toggleSound } = useClack();
    const [keyboard, touch] = HINTS[away ? 'away' : phase];

    return (
        <main className="clack">
            <i className="clack-sky" />
            <i className="clack-horizon clack-horizon-page" />
            <h1 className="sr-only">Clack, a typing speed test</h1>
            <div
                className="clack-stage"
                ref={stage}
                data-phase={phase}
                data-away={away || undefined}
                data-blink={(LAMP_CONTROL === 'v2' && blink) || undefined}
            >
                <Machine>{result && <Report score={result} limit={limit} />}</Machine>
                <div className="clack-meter">
                    <span role="timer" aria-label="Seconds left">{left}</span>
                    {caps && <span className="clack-caps">caps lock is on</span>}
                </div>
                <textarea
                    ref={field}
                    className="clack-field"
                    aria-label="Type the words on the paper"
                    rows={1}
                    autoCapitalize="none"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    data-gramm="false"
                    data-1p-ignore=""
                    data-lpignore="true"
                />
                <p className="clack-hint"><span>{keyboard}</span><span>{touch}</span></p>
                <Controls limit={limit} muted={muted} onRestart={restart} onLimit={chooseLimit} onSound={toggleSound}>
                    {LAMP_CONTROL === 'v1' && <LampButton lamp={lamp} onLamp={toggleLamp} />}
                    {LAMP_CONTROL === 'v2' && <LampMenu lamp={lamp} blink={blink} onLamp={toggleLamp} onBlink={toggleBlink} />}
                </Controls>
            </div>
        </main>
    )
}

export default Clack;
