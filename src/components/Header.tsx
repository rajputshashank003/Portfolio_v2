import BorderWrapper from "./BorderWrapper";
import SmMenu from "./SmMenu.tsx";
import { useEffect, useRef, useState } from "react";
import MenuIcon from "./MenuIcon.tsx";
import ThemeToggle from "./ThemeToggle.tsx";
import { map } from "lodash";
import { ScreensOptions } from "./utils.tsx";
import { useLocation, useNavigate } from "react-router-dom";

// Clack is new: its nav item carries a dot until the visitor has opened it once.
const CLACK_SEEN = 'clack-seen';
const clackSeen = () => {
    try {
        return localStorage.getItem(CLACK_SEEN) === '1';
    } catch {
        return false;
    }
};

const Header = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [menuOpen, setMenuOpen] = useState(false);
    const triggerClose = useRef<any>(null);
    const [seenClack, setSeenClack] = useState(clackSeen);

    useEffect(() => {
        if (seenClack || !location.pathname.toLowerCase().startsWith('/clack')) return;
        try {
            localStorage.setItem(CLACK_SEEN, '1');
        } catch {
            // storage is blocked: the dot comes back next time
        }
        setSeenClack(true);
    }, [location.pathname, seenClack]);

    const handleNavClick = (opt: string) => {
        if (opt === 'contact') {
            if (location.pathname === '/' || location.pathname === '/portfolio') {
                const el = document.getElementById('contact');
                if (el) {
                    el.scrollIntoView({ behavior: 'smooth' });
                    window.history.pushState(null, '', '#contact');
                }
            } else {
                navigate('/portfolio#contact');
            }
        } else {
            navigate(`/${opt}`);
        }
    };

    const isOptionActive = (opt: string) => {
        if (opt === 'contact') {
            return location.hash === '#contact';
        }
        if (opt === 'portfolio') {
            return (location.pathname === '/' || location.pathname === '/portfolio') && location.hash !== '#contact';
        }
        return location.pathname.toLowerCase().includes(opt.toLowerCase());
    };

    const renderSmallDisplayMenu = () => {
        return (
            <div className="md:hidden">
                <div className="w-full flex relative justify-end z-[9999]">
                    <div className="w-[30px] h-[30px] rounded-full p-[4px] flex justify-center items-center scale-[0.9]">
                        <MenuIcon triggerClose={triggerClose} onClick={() => setMenuOpen(prev => !prev)} />
                    </div>
                </div>
                <SmMenu onClose={() => triggerClose.current?.()} menuOpen={menuOpen} setMenuOpen={setMenuOpen} clackIsNew={!seenClack} />
            </div>
        )
    };

    return (
        <BorderWrapper boxClass={'flex text-[18px] justify-end gap-[12px] px-[12px] py-[8px]'}>
            {
                map(ScreensOptions, (opt: string) => (
                    <div
                        key={opt}
                        style={{
                            ...(isOptionActive(opt) && { color: 'var(--nav-active, var(--color-black))' }),
                        }}
                        onClick={() => handleNavClick(opt)}
                        className="relative text-neutral-400 max-md:hidden cursor-pointer first-letter:uppercase hover:text-neutral-700 transition-colors" >
                        {opt}
                        {opt === 'clack' && !seenClack && (
                            <i aria-label="new" className="absolute -right-[7px] top-[3px] h-[6px] w-[6px] rounded-full bg-[#d0405a] ring-2 ring-white" />
                        )}
                    </div>
                ))
            }
            <ThemeToggle />
            {renderSmallDisplayMenu()}
        </BorderWrapper>
    )
}

export default Header