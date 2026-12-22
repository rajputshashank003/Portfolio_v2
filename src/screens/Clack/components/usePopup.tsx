import { useEffect, useRef, useState } from 'react';

// Opens and closes a menu of the button row. A click elsewhere, Esc, or typing on closes it.
export const usePopup = () => {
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
            const inside = box.current?.contains(event.target as Node);
            if (event.key === 'Escape') {
                event.stopPropagation(); // closes the menu instead of restarting the test
                if (inside) box.current?.querySelector('button')?.focus(); // the button that opened it
            } else if (event.key.length > 1 || inside) return;
            setOpen(false);
        };
        document.addEventListener('click', onClick, true);
        document.addEventListener('keydown', onKey, true);
        return () => {
            document.removeEventListener('click', onClick, true);
            document.removeEventListener('keydown', onKey, true);
        };
    }, [open]);

    return { open, setOpen, box };
};
