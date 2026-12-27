import { TbLamp2 } from 'react-icons/tb';
import { toggleTheme, useTheme } from '../theme/theme';

const ThemeToggle = () => {
    const night = useTheme() === 'dark';

    return (
        <button
            type="button"
            title="Dark mode"
            aria-label="Dark mode"
            aria-pressed={night}
            onMouseDown={(event) => event.preventDefault()} // the typing on /clack keeps the focus
            onClick={(event) => toggleTheme(event.currentTarget)}
            className="-my-[8px] -mr-[7px] flex w-[44px] flex-none cursor-pointer items-center justify-center border-x border-neutral-200 text-zinc-950 transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2 md:-mr-[12px] md:w-[35px] md:border-r-0 md:text-neutral-500 min-[50rem]:w-[44px] dark:text-lamp"
        >
            <TbLamp2 size={20} className="lamp" />
        </button>
    );
};

export default ThemeToggle;
