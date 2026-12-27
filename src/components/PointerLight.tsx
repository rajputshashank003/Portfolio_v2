import { useEffect, useRef } from 'react';

/** At night a soft light travels with the mouse. How it looks, and when it stays away, is in theme.css. */
const PointerLight = () => {
    const light = useRef<HTMLElement>(null);

    useEffect(() => {
        const { style, dataset } = light.current!;
        let inside = false;

        const follow = ({ pointerType, clientX, clientY }: PointerEvent) => {
            if (pointerType !== 'mouse') return;
            // the first move puts it under the mouse; from the second on it glides
            if (inside) dataset.on = '';
            inside = true;
            style.translate = `${clientX}px ${clientY}px`;
        };
        const leave = () => {
            inside = false;
            delete dataset.on;
        };

        addEventListener('pointermove', follow);
        document.documentElement.addEventListener('pointerleave', leave);
        return () => {
            removeEventListener('pointermove', follow);
            document.documentElement.removeEventListener('pointerleave', leave);
        };
    }, []);

    return <i ref={light} className="pointer-light" aria-hidden="true" />;
};

export default PointerLight;
