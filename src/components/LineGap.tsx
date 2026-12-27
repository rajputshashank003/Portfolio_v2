import BorderWrapper from "./BorderWrapper"

const LineGap = () => {
    return (
        <BorderWrapper 
            boxClass="h-[32px]"
            containerClass="[background-image:repeating-linear-gradient(45deg,_var(--hatch)_0px,_var(--hatch)_1px,_var(--color-white)_1px,_var(--color-white)_7px)]"
        />
    )
}

export default LineGap