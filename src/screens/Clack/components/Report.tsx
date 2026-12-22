import type { Score } from '../engine.ts';
import { REPORT } from '../machine.ts';

const Report = ({ score, limit }: { score: Score; limit: number }) => {
    const wrong = score.incorrect + score.extra + score.missed;
    const lines = [
        <><b>{Math.round(score.wpm)}</b> wpm</>,
        <>{Math.floor(score.accuracy)}% accuracy</>,
        <>raw {Math.round(score.raw)} · consistency {Math.round(score.consistency)}%</>,
        <>{score.correct} right · {wrong} wrong · {limit}s</>,
    ];

    return (
        <div className="clack-report" role="status">
            {lines.map((line, i) => (
                <p key={i} style={{ animationDelay: `${REPORT.wait + i * REPORT.line}ms`, animationDuration: `${REPORT.line * 0.8}ms` }}>
                    {line}
                </p>
            ))}
        </div>
    )
}

export default Report;
