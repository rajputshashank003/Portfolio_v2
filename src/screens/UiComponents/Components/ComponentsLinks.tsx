import { map, size } from "lodash"
import { useNavigate } from "react-router-dom";
import { web_components } from "../../../components/projectData";
import { HoverChip } from "../../../components/HoverChip";

const ComponentsLinks = () => {
    const navigate = useNavigate();

    const npm_components = [
        { label: 'animated-motion-counter', title: "Animated Motion Counter", handle: "@iamncdai", img: '/animated-motion-counter.png' },
        { label: 'feedback-animated-box', title: "Feedback Animated Box", handle: "ncdai", img: '/feedback-animated-box.png' },
    ];

    const render_grid_box = (s: any, i: any, is_npm: boolean) => (
        <div
            onClick={() => {
                is_npm
                    ? navigate(`/components/${s.label}`)
                    : window.open(s.link, '_blank');
            }}
            style={{
                ...(i % 2 !== 0) ? { borderRight: '0px' } : { borderLeft: '0px' },
                ...((window.innerWidth < 600 ? i < 1 : i <= 1) && { borderTop: '0px' }),
                ...(i > size(npm_components) + size(web_components) && { borderBottom: '0px' }),
            }}
            key={i}
            className="flex items-center relative border-1 border-neutral-200 justify-between px-3 py-4 hover:bg-neutral-50 transition-colors"
        >
            <div className="flex items-center gap-[12px]">
                {is_npm && s?.icon
                    ? <div className="w-12 h-12 flex items-center justify-center bg-tile rounded-[12px] overflow-hidden thumb">
                        {s.icon}
                    </div>
                    : <img src={`/componentImages/${s.img}`} className="w-12 h-12 rounded-[12px] object-cover thumb" />
                }
                <div className="font-medium text-[16px]">{s.title}</div>
            </div>
            <HoverChip label="Component link">
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2.5}
                    stroke="currentColor"
                    className="w-[18px] cursor-pointer h-[18px] text-neutral-400 -rotate-[45deg]"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L21 10.5m0 0l-3.75 3.75M21 10.5H8" />
                </svg>
            </HoverChip>
            <div className="border-1 border-neutral-200 h-[13.5px] w-[13.5px] absolute -bottom-[13.5px] -left-[13.5px] "></div>
        </div>
    );

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-[12px] overflow-hidden bg-white">
            {map(npm_components, (s, i) => (
                render_grid_box(s, i, true)
            ))}
            {map(web_components, (s, i) => (
                render_grid_box(s, i + size(npm_components), false)
            ))}
        </div>
    )
}

export default ComponentsLinks