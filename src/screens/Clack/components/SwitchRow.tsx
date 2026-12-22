import type { ReactNode } from 'react';

interface SwitchRowProps {
    icon: ReactNode;
    label: string;
    on: boolean;
    onToggle: () => void;
}

const SwitchRow = ({ icon, label, on, onToggle }: SwitchRowProps) => (
    <button type="button" className="clack-row" role="switch" aria-checked={on} onClick={onToggle}>
        {icon}
        <span>{label}</span>
        <i className="clack-switch" />
    </button>
);

export const Dots = () => <span className="clack-dots"><i /><i /><i /></span>;

export default SwitchRow;
