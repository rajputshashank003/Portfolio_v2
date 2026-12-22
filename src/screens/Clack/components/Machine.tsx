import type { ReactNode } from 'react';

// The still parts of the typewriter. machine.ts finds them by data-part and moves them; React never touches them again.
const Machine = ({ children }: { children?: ReactNode }) => {
    return (
        <>
            <div className="clack-paper">
                <i className="clack-day" />
                <i className="clack-dusk" />
                <i className="clack-horizon" />
                <div className="clack-text clack-under" data-part="under" aria-hidden="true" />
                <div className="clack-beam" data-part="beam"><i /></div>
                <i className="clack-grain" />
                <div className="clack-text" data-part="print" aria-hidden="true" />
                <i className="clack-caret" data-part="caret" />
                {children}
            </div>
            <div className="clack-rod"><i /><i /></div>
            <div className="clack-carriage" data-part="carriage">
                <div className="clack-arm" data-part="arm"><i /><i /></div>
                <div className="clack-body">
                    <i className="clack-slot" />
                    <i className="clack-light" data-part="busy" />
                    <i className="clack-light" />
                    <i className="clack-light" data-part="oops" />
                </div>
            </div>
        </>
    )
}

export default Machine;
