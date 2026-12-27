export const fullstack = [
    {
        img: "/costop.svg",
        title: "CostOp",
        link: "https://costop.in",
        description: [
            "Inspired by Razorpay's 'Fix My Itch' initiative ('How can companies eliminate unused SaaS subscriptions efficiently?'), solving the critical industry problem of wasteful software spend, inactive user seats, and lack of centralized visibility.",
            "Architected a multi-tenant SaaS subscription and seat optimization platform with Go (Gin, GORM v2) and React (Vite, Tailwind CSS v4, React Router v7).",
            "Integrated Razorpay payment gateway for CostOp Pro subscriptions, implementing secure checkout flows, webhook signature verification, and automated workspace tier upgrades.",
            "Designed a robust PostgreSQL (Neon DB) schema isolating workspaces by org_id, separating access policy (subscription_teams) from seat materialization (subscription_assignments).",
            "Prevented concurrent seat over-allocations using transaction-level pessimistic locking (SELECT FOR UPDATE) to guarantee atomic database updates.",
            "Eliminated N+1 query overhead in GORM through in-memory batch mapping and bulk SQL queries, achieving O(1) query complexity for complex dashboard loads.",
            "Implemented custom GORM/PostgreSQL JSON serializers in Go to scan and marshal array slices (e.g. renewal offsets) directly into relational columns.",
            "Built a proactive multi-offset renewal alerting system using daily background cron jobs, in-app notifications, and Resend SMTP email integration."
        ],
        small_description: "A SaaS subscription and seat optimization platform that prevents license waste, manages team seat allocations, and predicts multi-month run-rates.",
        duration: "Jan 2026 - Present",
        roles: 'Lead FullStack developer',
        techStack: ['React', 'Go (Golang)', 'Gin', 'GORM', 'PostgreSQL', 'Neon DB', 'Docker', 'Tailwind CSS v4', 'Framer Motion', 'TypeScript', 'Razorpay'],
    },
    {
        img: "https://res.cloudinary.com/db8sjqkbg/image/upload/v1766167743/AIKSAVA_nlrlvm.png",
        needsWhite: true,
        title: "Aiksava",
        link: "https://Aiksava.vercel.app",
        description: [
            "Payment integration using Golang(Gin), payment sessions, redirects, and secure webhook handling with consistent database state updates.",
            "Shiprocket logistics integration covering delivery serviceability checks, pickup scheduling, and shipment tracking.",
            "Microservices based backend architecture with Node.js, handling core business logic and a separate Golang service dedicated to payments.",
            "Asynchronous webhook processing with signature verification to reliably sync payment, delivery and order statuses in DB.",
            "Integrated Google authentication, role-based access control and dockerized backend services enabling isolated deployments.",
            "Designed a responsive, animation-rich UI with smooth interactions across devices, focusing on UX and performance.",
        ],
        small_description: "Bharatpups is a dog selling website where i developed admin and user dashboard.",
        duration: "Sep 2025 - Infinity",
        roles: 'FullStack developer',
        techStack: ['React', 'Go (Golang)', 'Webhook', "Redis", 'TypeScript', 'Javascript', 'MongoDB', 'Docker', 'framer-motion', 'GSAP'],
    },
    {
        img: "/bharatpups.png",
        title: "Bharatpups",
        link: "https://Bharatpups.vercel.app",
        description: [
            "Developed Bharatpups, a full-stack online dog-selling platform with separate admin and user dashboards.",
            "Implemented event-driven webhooks and optimized APIs to reduce latency and ensure real-time data consistency.",
            "Designed a responsive, animation-rich UI with smooth interactions across devices, focusing on UX and performance.",
            "Integrated Google authentication, role-based access control, and containerized the backend using Docker for deployment on Render."
        ],
        small_description: "Bharatpups is a dog selling website where i developed admin and user dashboard.",
        duration: "Jul 2025 - Sept 2025",
        roles: 'FullStack developer',
        techStack: ['React', 'TypeScript', 'Javascript', 'MongoDB', 'Docker', 'framer-motion', 'GSAP'],
    },
    {
        img: "https://github.com/rajputshashank003/Chess.v.0.2.1/blob/main/image.png?raw=true",
        title: "ChessV",
        link: "https://chessv.netlify.app",
        description: [
            "Developed ChessV, a real-time multiplayer chess platform using React, Node.js, Socket.io, and Chess.js.",
            "Engineered low-latency real-time gameplay with move synchronization, spectators, in-game chat, and custom match rooms.",
            "Integrated WebRTC-based audio/video calling for live player communication and enhanced multiplayer experience.",
            "Implemented Solana-based betting matches, secure game state handling, and a fully responsive, animation-smooth UI across devices.",
            "Integrated generative AI to provide real-time move suggestions, strategic hints, and gameplay guidance during matches."
        ],
        small_description: "ChessV is an online chess game contains features like real-time gameplay , calling etc.",
        duration: "June 2025 - Aug 2025",
        roles: 'FullStack developer',
        techStack: ['React', 'Blockchain', 'Javascript', 'WebRTC', 'WebSocket', 'Tailwind', 'GenAi', 'Three.js'],
    },
    {
        img: "/Foodybro.png",
        title: "FoodyBro",
        link: "https://foodybro.vercel.app",
        description: [
            "Developed FoodyBro, a full-stack food ordering platform using the MERN stack (MongoDB, Express.js, React, Node.js).",
            "Implemented core features including food browsing, cart management, order tracking, and a seamless checkout flow.",
            "Integrated generative AI to deliver personalized food recommendations based on user preferences and behavior.",
            "Built secure authentication, personalized email notifications, and Solana Pay integration for secure bill payments.",
            "Designed a highly interactive and responsive UI using Three.js, GSAP, and Framer Motion for smooth, animation-rich user experiences across devices."
        ],
        small_description: "A comprehensive food ordering application.",
        duration: "July 2024 - Dec 2024",
        roles: 'FullStack developer',
        techStack: ['React', 'TypeScript', 'MongoDB', 'Docker', 'Three.js', 'framer-motion', 'GSAP'],

    },
    {
        img: "/ratsi.png",
        title: "RATSI - AI Tutor",
        link: "https://ratsi.vercel.app",
        description: [
            "Built RATSI, an AI-powered learning platform focused on teaching Data Structures and Algorithms (DSA).",
            "Integrated AI to provide clear explanations, step-by-step problem solving, and conceptual guidance.",
            "Designed interactive learning flows to help users understand complex DSA topics more effectively.",
            "Created a user-friendly and responsive interface to enhance the overall learning experience.",
            "Enabled personalized learning by allowing users to ask questions and receive instant AI-driven feedback."
        ]
        , small_description: "RATSI - AI Turor can teach people DSA.",
        duration: "Jan 2025 - Mar 2025",
        roles: 'FullStack developer',
        techStack: ['React', 'TypeScript', 'PostgreSQL', 'GenAi', 'Tailwind'],

    },
    {
        img: "https://github.com/rajputshashank003/Airbnb-MajorProject/raw/main/image.png",
        title: "Airbnb",
        link: "https://1airbnb.vercel.app",
        description: [
            "Developed an Airbnb-like web application replicating core features such as property listings, bookings, and user authentication.",
            "Built the frontend using EJS templates and the backend using Node.js and Express.js with a MongoDB database.",
            "Integrated Cloudinary for efficient image storage and management of property photos.",
            "Used the Bing Maps API to display property locations and provide a map-based browsing experience.",
            "Implemented features like user registration, listing management, search functionality, and responsive design."
        ]
        , small_description: "Airbnb Clone project, a web application built to replicate key features of Airbnb.",
        duration: "Dec 2023 - Jan 2024",
        roles: 'FullStack developer',
        techStack: ['EJS', 'Javascript', 'MongoDB', 'Bootstrap'],
    },
];

export const web3 = [
    {
        img: "/justdoswap.png",
        title: "Just Do Swap",
        link: "https://justdoswap.vercel.app",
        description: "JustDoSwap is a blockchain-based web app that enables users to seamlessly swap tokens like Solana to USDC, ensuring secure and efficient transactions.",
        small_description: "JustDoSwap is a blockchain-based web app that enables users to swap tokens."
    },
    {
        img: "/justtoken.png",
        title: "Just Token",
        link: "https://justtoken.vercel.app",
        description: "Just Token is a blockchain-based web app that enables users to seamlessly create coins like Bonk coin etc.",
        small_description: "Just Token is a blockchain-based web app enables users to create coins like Bonk coin etc."
    }
];

export const design = [
    {
        img: "/tbh1.png",
        title: "TBH",
        link: "https://tbh1.vercel.app",
        description: "Inspired from Tbh.us",
        small_description: "Inspired from tbh.us",
    },
    {
        img: "/yourblogs.jpg",
        title: "Your Blogs",
        link: "https://yourblogs1.vercel.app",
        description: "Your Blogs is website where you can read blogs and know about new tech.",
        small_description: "YourBlogs is website where you can know about new tech."
    },
    {
        img: "/elasticgsap.png",
        title: "Elastic GSAP",
        link: "https://elasticgsap.vercel.app",
        description: "This website is inspired by wethinkelastic.com",
        small_description: "This website is inspired by wethinkelastic.com"
    },
    {
        img: "/weathermap.png",
        title: "Weather Map",
        link: "https://awm1.netlify.app",
        description: "A sleek weather web app with interactive maps, allowing users to explore and get real-time weather updates by tapping anywhere on the map or by search.",
        small_description: "A sleek weather web app with interactive maps."
    },
    {
        img: "/boat_web_design.png",
        title: "Boat Design",
        link: "https://bldesign.vercel.app",
        description: "This website is inspired by Boat website",
        small_description: "This website is inspired by Boat website",
    },
    {
        img: "/animatedcardspage.png",
        title: "Boat Design",
        link: "https://animatedcardspage.vercel.app",
        description: "Multiple cards with animated design",
        small_description: "Multiple cards with animated design",
    },
    {
        img: "/ScrollRunCar.png",
        title: "Car Scroll run",
        link: "https://runningcarscroll.vercel.app",
        description: "Run car on scroll",
        small_description: "Run car on scroll",
    },
    {
        img: "/interiordesignweb.png",
        title: "Interior Design web",
        link: "https://interiordesignweb.vercel.app",
        description: "Interior designer website",
        small_description: "Interior designer website",
    },
    {
        img: "/clothing-web-animation.png",
        title: "Clothing website design",
        link: "https://clothing-web-animation.vercel.app",
        description: "Interior website design",
        small_description: "Clothing website design",
    }
];

export const web_components = [
    {
        img: "/searchbox1.png",
        title: "Discovery Bar",
        link: "https://searchBox1.vercel.app",
        description: "Discovery Bar microinteration",
        small_description: "Animated Discovery Bar",
    },
    {
        img: "/imgcard1.png",
        title: "Image card",
        link: "https://imgcard1.vercel.app",
        description: "Image card microinteration",
        small_description: "Image card microinteration",
    },
    {
        img: "/scroll-icon.png",
        title: "Icon scroll aniamtion",
        link: "https://scroll-icon.vercel.app/",
        description: "Icon scroll trigger animation design",
        small_description: "Icon scroll trigger animation design",
    },
    {
        img: "/bill-animation.png",
        title: "Bill animation design",
        link: "https://bill-animation.vercel.app",
        description: "Bill animation design",
        small_description: "Bill animation design",
    },
    {
        img: "/animatedbutton1.png",
        title: "Successful animation design",
        link: "https://animatedbutton1.vercel.app",
        description: "Successful animation design",
        small_description: "Successful animation design",
    },
    {
        img: "/quick-delete-interaction.png",
        title: "Quick delete interaction",
        link: "https://quick-delete-interaction.vercel.app",
        description: "Quick delete interaction animation design",
        small_description: "Quick delete interaction animation design",
    },
    {
        img: "/imghoverscroll.png",
        title: "Image hover scroll ",
        link: "https://imghoverscroll.vercel.app",
        description: "Image hover scroll effect design",
        small_description: "Image hover scroll effect design",
    },
    {
        img: "/imgscroll.png",
        title: "Image scroll ",
        link: "https://imgscroll.vercel.app",
        description: "Image scroll effect design",
        small_description: "Image scroll effect design",
    },
    {
        img: "/limiteddiscount.png",
        title: "Limited Discount ",
        link: "https://limiteddiscount.vercel.app",
        description: "Limited Discount effect design",
        small_description: "Limited Discount effect design",
    }
];