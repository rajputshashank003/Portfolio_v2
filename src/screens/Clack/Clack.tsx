import './clack.css';
import Controls from './components/Controls';
import { LampButton, LampMenu, SoundButton } from './components/LampMenu';
import Machine from './components/Machine';
import Report from './components/Report';
import SettingsMenu from './components/SettingsMenu';
import { useClack } from './useClack';

// What stands to the right of the times:
//   'v1' a sound button and a plain lamp button
//   'v2' a sound button and a menu with switches for the lamp and the blinking lights
//   'v3' one settings button for all of these, the paper and the kind of words
const CONTROLS = 'v3' as 'v1' | 'v2' | 'v3';

// What to do next, worded for a keyboard and for a touch screen. CSS shows the one that fits the device.
const HINTS = {
    ready: ['start typing', 'tap the paper, then type'],
    typing: ['', ''],
    done: ['press enter for new words', 'tap the paper for new words'],
    away: ['press any key to carry on', 'tap the paper to carry on'],
};

const Clack = () => {
    const {
        stage, field, phase, limit, left, result, away, caps, lamp, blink, muted, paper, tint, style,
        chooseLimit, restart, toggleLamp, toggleBlink, toggleSound, setPaper, toggleTint, setStyle,
    } = useClack(CONTROLS === 'v3');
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
                data-blink={(CONTROLS !== 'v1' && blink) || undefined}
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
                <Controls limit={limit} onRestart={restart} onLimit={chooseLimit}>
                    {CONTROLS !== 'v3' && <SoundButton muted={muted} onSound={toggleSound} />}
                    {CONTROLS === 'v1' && <LampButton lamp={lamp} onLamp={toggleLamp} />}
                    {CONTROLS === 'v2' && <LampMenu lamp={lamp} blink={blink} onLamp={toggleLamp} onBlink={toggleBlink} />}
                    {CONTROLS === 'v3' && (
                        <SettingsMenu
                            lamp={lamp} muted={muted} blink={blink} paper={paper} tint={tint} style={style}
                            onLamp={toggleLamp} onSound={toggleSound} onBlink={toggleBlink}
                            onPaper={setPaper} onTint={toggleTint} onStyle={setStyle}
                        />
                    )}
                </Controls>
            </div>
        </main>
    )
}

export default Clack;
