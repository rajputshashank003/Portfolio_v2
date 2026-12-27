import { BrowserRouter } from "react-router-dom"
import ScreenRoutes from "./components/ScreenRoutes"
import Header from "./components/Header"
import Footer from "./components/Footer"
import PointerLight from "./components/PointerLight"
import { Analytics } from '@vercel/analytics/react';

const App = () => {
    return (
        <>
            <Analytics />
            <BrowserRouter>
                <div className="fixed z-[2] bg-white">
                    <div className="h-[14px] bg-white w-full" />
                    <Header />
                </div>
                <div className="top-[58px] relative z-[1] ">
                    <ScreenRoutes />
                    <Footer />
                </div>
                <PointerLight />
            </BrowserRouter>
        </>
    )
}

export default App