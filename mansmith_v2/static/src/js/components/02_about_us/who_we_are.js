import { Component, onMounted, onWillUnmount, useEffect, useRef, useState } from "../../core/ui_runtime.js";
import { mansmithStore } from "../../services/mansmith_store_service.js";
import { setScrollLock } from "../../services/motion_utils.js";

const WHO_WE_ARE_PDF_URL = "/mansmith_v2/static/src/doc/Mansmith_-_Who_We_Are_3fb031ca.pdf";
const HERO_WORKSHOP_PHOTO = "/mansmith_v2/static/src/img/about_workshop_collage.png";
const HERO_COVER_SLIDE = "/mansmith_v2/static/src/img/who_we_are/slide-01.jpg";
const DECK_CRUISE_SPEED_PX_PER_SEC = 36;

function dampValue(current, target, lambda, dt) {
    return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

const HERO_METRICS = [
    { value: "1990", label: "Established" },
    { value: "35", label: "Official Deck Pages" },
    { value: "12", label: "National Advocacies" },
    { value: "4", label: "Facilitating Partners" },
];

const DECK_CHAPTER_DEFS = [
    { key: "all", label: "All 35 Slides" },
    { key: "foundation", label: "Foundation (01–03)" },
    { key: "adv-1-6", label: "Advocacies 1–6 (04–18)" },
    { key: "adv-7-12", label: "Advocacies 7–12 (19–33)" },
    { key: "leadership", label: "Partners & IP (34–35)" },
];

const ADVOCACY_FILTER_DEFS = [
    { key: "all", label: "All Pillars" },
    { key: "awards", label: "Awards & Mentorship" },
    { key: "summits", label: "Conferences & Public Sector" },
    { key: "learning", label: "Digital & Youth Learning" },
    { key: "strategy", label: "Books, Strategy & Research" },
];

const LEADS_CORE_VALUES = [
    {
        index: "01",
        letter: "L",
        title: "Leadership & Integrity",
        description:
            "A role model in the field of business education. Respected and trusted by clients to maintain confidentiality of information.",
    },
    {
        index: "02",
        letter: "E",
        title: "Excellence",
        description:
            "Always ahead of the curve. Consistently better than competition in teachings, service and output/results.",
    },
    {
        index: "03",
        letter: "A",
        title: "Agility",
        description:
            "Fast, flexible, constantly anticipating and adapting to changes in the marketplace.",
    },
    {
        index: "04",
        letter: "D",
        title: "Discovering",
        description:
            "Continually updating learnings; course offerings. Curious about changes in the marketplace and how they impact Mansmith and its clients.",
    },
    {
        index: "05",
        letter: "S",
        title: "Sharing",
        description:
            "A genuine love for sharing knowledge and desire to improve the lives of others.",
    },
];

const ADVOCACIES_LIST = [
    {
        number: "01",
        filterKey: "awards",
        category: "Awards & Innovation",
        title: "Mansmith Innovation Awards",
        subtitle: "The Mansmith Innovation Summit and Awards",
        meta: "March 3–4, 2021 · 1:30 PM – 5:00 PM · www.mansmithinnovation.com",
        defaultSlideNum: 5,
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-05.jpg",
        slideUrl: "/mansmith_v2/static/src/img/who_we_are/slide-05.jpg",
        slideLabel: "Slides 04–05 · Innovation Summit & Awards",
        slides: [
            { slideNum: 4, shortLabel: "Slide 04", label: "Slide 04 · Advocacy 1 Title", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-04.jpg" },
            { slideNum: 5, shortLabel: "Slide 05", label: "Slide 05 · Innovation Summit & Awards Poster", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-05.jpg" },
        ],
        imageFit: "contain",
        summary:
            "Celebrating Filipino innovators transforming industries while inspiring the next wave of creators across business and design.",
        highlights: [
            {
                label: "Endorsed By",
                text: "Department of Trade and Industry (DTI), Go Negosyo, and PCCI.",
            },
            {
                label: "Featured Speakers",
                text: "Leaders from UnionBank, QBO, Kenneth Cobonpue, MobileOptima, Mega Global, Bea Valdes, CHG Global Inc., Vigormin, Philusa Corporation, and Mercato Centrale Group.",
            },
            {
                label: "Summit Partners",
                text: "Platinum: Bounty and Phoenix · Institutional: Abenson and Waters Philippines · Gold: Unitrade Merchandise Inc. and Bayad.",
            },
            {
                label: "Staging, Media & Trophy Partners",
                text: "Online Staging: Vici · Research: Nielsen · Print Media: Philippine Daily Inquirer · Trophy Design: Juan Sajid · 3D Printing Partner.",
            },
        ],
    },
    {
        number: "02",
        filterKey: "awards",
        category: "Youth Recognition",
        title: "Mansmith YMMA",
        subtitle: "Mansmith Young Market Masters Awards",
        meta: "14th YMMA (2019) · www.youngmarketmasters.com",
        defaultSlideNum: 7,
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-07.jpg",
        slideUrl: "/mansmith_v2/static/src/img/who_we_are/slide-07.jpg",
        slideLabel: "Slides 06–07 · 14th YMMA Winners",
        slides: [
            { slideNum: 6, shortLabel: "Slide 06", label: "Slide 06 · Advocacy 2 Title", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-06.jpg" },
            { slideNum: 7, shortLabel: "Slide 07", label: "Slide 07 · 14th YMMA (2019) Showcase", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-07.jpg" },
        ],
        imageFit: "contain",
        summary:
            "Recognizing the next generation of young Filipino marketing rockstars excelling in marketing, sales, and entrepreneurship.",
        highlights: [
            {
                label: "14th YMMA Cohort",
                text: "2019 national awards recognizing high-performing young Filipino marketing, sales, and entrepreneurial leaders.",
            },
            {
                label: "Campaign Call",
                text: "\"Do you want to be the next Young Marketing Rockstar?\" hosted at www.youngmarketmasters.com.",
            },
            {
                label: "Mentorship Ecosystem",
                text: "YMMA winners' senior mentors are honored under MMMA (Advocacy 11), while alumni mentor MSMEs in Marketing Rescue (Advocacy 10).",
            },
        ],
    },
    {
        number: "03",
        filterKey: "summits",
        category: "Thought Leadership",
        title: "Conferences",
        subtitle: "Executive Summits & Inspiration Festivals",
        meta: "2020–2021 Virtual Summits · www.marketmastersconference.com",
        defaultSlideNum: 10,
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-10.jpg",
        slideUrl: "/mansmith_v2/static/src/img/who_we_are/slide-10.jpg",
        slideLabel: "Slides 08–10 · Conferences & MMIF",
        slides: [
            { slideNum: 8, shortLabel: "Slide 08", label: "Slide 08 · Advocacy 3 Title", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-08.jpg" },
            { slideNum: 9, shortLabel: "Slide 09", label: "Slide 09 · Cutback to Comeback & MMIF", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-09.jpg" },
            { slideNum: 10, shortLabel: "Slide 10", label: "Slide 10 · 17 CEOs & 12th Conference", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-10.jpg" },
        ],
        imageFit: "contain",
        summary:
            "Large-scale practitioner summits uniting CEO thought leaders, founders, and displaced employees around crisis recovery and transformation.",
        highlights: [
            {
                label: "From Cutback to Comeback (Jun 12, 2020)",
                text: "Free Continuum Academy conference (P2,888 reg.) for COVID-displaced owners & staff—6 Seeking Balance sessions (Louie Migne, Imelda Lim, Josiah Go, Malu Dy Buncio, Rowen Untivero, Donald Lim) & 6 Next Moves sessions (Quennie Cua, Ronnie Traballo, Albet Buddahim, Chiqui Escareal-Go, Ramon Barredo, Emilio Macasaet III).",
            },
            {
                label: "MMIF: RISING (30th Year, 1990–2020)",
                text: "Mansmith Marketing Inspiration Festival featuring 30 Stories of Hope, Inspiration and Resilience streaming at www.continuum-edu.com.",
            },
            {
                label: "Mansmith Market Masters (Nov 16–20, 2020)",
                text: "17 CEO Thought Leaders from Unilab, UnionBank, Wilcon Depot, Bounty, Kantar, UBS, Francorp, EastWest, IPG MB, CDO, 7-Eleven, Suy Sing, Primer Group, Max's Group, PNB, SteelAsia, and Unilever, chaired by Josiah Go.",
            },
            {
                label: "12th Market Masters Conf. (Jun 15–16, 2021)",
                text: "Trends, Treasures & Transformations featuring executives from Reckitt Benckiser, The French Baker, Syngenta, Century Pacific Food, Alfamart, Bayer, UnionBank, Genting Malaysia, Lazada, Nestlé, Facebook, and SM Supermalls.",
            },
        ],
    },
    {
        number: "04",
        filterKey: "learning",
        category: "SME Digital Learning",
        title: "SMEs — Day 8 Business Academy Foundation",
        subtitle: "24/7 Digital Learning Platform for Entrepreneurs",
        meta: "13 Mentors · 11 Featured Courses · From P1,688 · www.day8.org",
        defaultSlideNum: 12,
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-12.jpg",
        slideUrl: "/mansmith_v2/static/src/img/who_we_are/slide-12.jpg",
        slideLabel: "Slides 11–13 · Day 8 Mentors & Courses",
        slides: [
            { slideNum: 11, shortLabel: "Slide 11", label: "Slide 11 · Advocacy 4 Title", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-11.jpg" },
            { slideNum: 12, shortLabel: "Slide 12", label: "Slide 12 · 13 Day 8 Mentors", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-12.jpg" },
            { slideNum: 13, shortLabel: "Slide 13", label: "Slide 13 · 11 Day 8 Course Posters", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-13.jpg" },
        ],
        imageFit: "contain",
        summary:
            "Accessible 24/7 online business education giving SMEs one full year of practical mentoring and 90+ learning videos at an accessible rate.",
        highlights: [
            {
                label: "Platform Access & Rate",
                text: "13 Mentors and 1 Year to Learn 24/7 with 90+ learning videos starting as low as P1,688 at www.day8.org.",
            },
            {
                label: "Strategy & Growth (Josiah Go — 3 Courses)",
                text: "Business Model Shift · 40 Ways to Drive Business Growth with 8 Elements · How to Innovate While Cutting Costs.",
            },
            {
                label: "Sales & Marketing (4 Courses)",
                text: "Crisis Proofing Your Sales Territory (Emilio Macasaet) · New Marketing Strategies in the New Normal (Quennie Cua) · Recover Revenues Using New Selling Science (Rowen Untivero, P2,988) · Using Sales Promotion to Accelerate Recovery (Ramon Barredo).",
            },
            {
                label: "Digital, Channels & Operations (4 Courses)",
                text: "Low Cost Social Media Advertising (Albet Buddahim) · Direct Selling (Malu Dy Buncio) · Leaders Coping in the New Normal with EQ (Louie Migne) · Operations Management for Remote Teams (Imelda Lim).",
            },
        ],
    },
    {
        number: "05",
        filterKey: "learning",
        category: "Youth & Education",
        title: "SENSEI for High School",
        subtitle: "SENSEI Academy Youth Capability Tracks",
        meta: "6 Student Tracks · High School & College · www.senseiacademy.net",
        defaultSlideNum: 15,
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-15.jpg",
        slideUrl: "/mansmith_v2/static/src/img/who_we_are/slide-15.jpg",
        slideLabel: "Slides 14–15 · SENSEI Youth Tracks",
        slides: [
            { slideNum: 14, shortLabel: "Slide 14", label: "Slide 14 · Advocacy 5 Title", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-14.jpg" },
            { slideNum: 15, shortLabel: "Slide 15", label: "Slide 15 · 6 SENSEI Academy Tracks", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-15.jpg" },
        ],
        imageFit: "contain",
        summary:
            "Equipping high school and college students early with persuasion, innovation, leadership, decision-making, and project execution skills.",
        highlights: [
            {
                label: "Influencing Skills — Rowen Untivero",
                text: "Calibrating interpersonal communication, probing, non-verbal persuasion, and influencing strategies.",
            },
            {
                label: "Innovation Skills — Josiah Go",
                text: "Value chain innovation, processes & tools, value proposition, marketing efforts, and innovation tournament.",
            },
            {
                label: "Leadership Skills — Ramon Barredo",
                text: "Personal branding, forming & building teams, strategic planning basics, project management, and sponsorships.",
            },
            {
                label: "Thinkstart Workshop — Quennie Cua",
                text: "Goal setting & problem identification, insighting & research, concept development, and communications strategy.",
            },
            {
                label: "Problem Solving & Decision-Making — Emilio Macasaet III",
                text: "Understanding cognitive biases, identifying real problems, decision-making process, and asking power questions.",
            },
            {
                label: "Events Planning & Goal-Setting — Tessa Gayanes",
                text: "Co-presented with Continuum Academy Inc.—setting objectives, realistic timetables, anticipating problems, and marketing events.",
            },
        ],
    },
    {
        number: "06",
        filterKey: "strategy",
        category: "Philanthropic Publishing",
        title: "Business Model of Mansmith Books",
        subtitle: "100% for Charity Since 1992",
        meta: "Since 1992 · 2019 Best Business Book · www.day8.org",
        defaultSlideNum: 17,
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-17.jpg",
        slideUrl: "/mansmith_v2/static/src/img/who_we_are/slide-17.jpg",
        slideLabel: "Slides 16–18 · Charity Books & Ebook",
        slides: [
            { slideNum: 16, shortLabel: "Slide 16", label: "Slide 16 · Advocacy 6 Title", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-16.jpg" },
            { slideNum: 17, shortLabel: "Slide 17", label: "Slide 17 · 100% for Charity Books", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-17.jpg" },
            { slideNum: 18, shortLabel: "Slide 18", label: "Slide 18 · Free #EntrepRescue Ebook", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-18.jpg" },
        ],
        imageFit: "contain",
        summary:
            "Since 1992, 100% of book proceeds have supported charitable causes—spanning bestselling CEO anthologies, textbooks, and free crisis playbooks.",
        highlights: [
            {
                label: "The Rainmakers (Josiah Go)",
                text: "Author's 25th Anniversary Special distilling marketing and strategy lessons from 25 top CEOs.",
            },
            {
                label: "Principles and Practices in Marketing (Josiah Go & Chiqui Escareal-Go)",
                text: "Philippine marketing textbook featuring insights from Unilever, Bistro Group, P&G, Kantar, Bayad Center, Asia Brewery, Suy Sing, Nielsen, and Dentsu Aegis.",
            },
            {
                label: "The Mavericks (Josiah Go)",
                text: "2019 Best Business Book of the Year—how 35 marketing rockstars think, strategize, and execute.",
            },
            {
                label: "Entrepreneurship (Josiah Go & Chiqui Escareal-Go)",
                text: "Starting an enterprise with an innovation mindset (Foreword by Joey Concepcion & DTI Sec. Ramon Lopez).",
            },
            {
                label: "Free Ebook: #EntrepRescue Vol. 1 (Aug 11, 2021)",
                text: "Marketing Tips for Entrepreneurs compiled by Josiah Go—free access via www.day8.org (bit.ly/entresbook1).",
            },
        ],
    },
    {
        number: "07",
        filterKey: "strategy",
        category: "Executive Curriculum",
        title: "Advanced Courses",
        subtitle: "8 Specialized Executive Innovation Courses",
        meta: "Slides 19–20 · Strategy, Value Chain & Channel Innovation",
        defaultSlideNum: 20,
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-20.jpg",
        slideUrl: "/mansmith_v2/static/src/img/who_we_are/slide-20.jpg",
        slideLabel: "Slides 19–20 · 8 Innovation Courses",
        slides: [
            { slideNum: 19, shortLabel: "Slide 19", label: "Slide 19 · Advocacy 7 Title", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-19.jpg" },
            { slideNum: 20, shortLabel: "Slide 20", label: "Slide 20 · 8 Innovation Courses", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-20.jpg" },
        ],
        imageFit: "contain",
        summary:
            "Specialized executive programs helping corporate and growth teams systematically design new business models, services, and channels.",
        highlights: [
            {
                label: "Courses 1–2 · Model & Marketing",
                text: "Business Model Design and Innovation · Marketing Innovation.",
            },
            {
                label: "Courses 3–4 · Market & Service",
                text: "Market-Driving Strategy (Innovating for the Unserved / Underserved Markets) · Service Innovation.",
            },
            {
                label: "Courses 5–6 · Opportunity & Cost",
                text: "Discovering, Innovating, Shortlisting Opportunities · How to Innovate While Cutting Costs.",
            },
            {
                label: "Courses 7–8 · Sector & Channel",
                text: "Bank Innovation · Channel Innovation.",
            },
        ],
    },
    {
        number: "08",
        filterKey: "summits",
        category: "Public Sector Impact",
        title: "Government and NGO Mentoring",
        subtitle: "Public-Private MSME & Inventor Enablement",
        meta: "Jan – Sep 2021 · DTI · IPOPHL · DOST MIMAROPA",
        defaultSlideNum: 22,
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-22.jpg",
        slideUrl: "/mansmith_v2/static/src/img/who_we_are/slide-22.jpg",
        slideLabel: "Slides 21–22 · DTI, IPOPHL & DOST",
        slides: [
            { slideNum: 21, shortLabel: "Slide 21", label: "Slide 21 · Advocacy 8 Title", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-21.jpg" },
            { slideNum: 22, shortLabel: "Slide 22", label: "Slide 22 · DTI, IPOPHL & DOST Forums", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-22.jpg" },
        ],
        imageFit: "contain",
        summary:
            "Partnering with national agencies and NGOs to bring business model and innovation literacy to Filipino MSMEs and inventors nationwide.",
        highlights: [
            {
                label: "DTI PTTC Global MSME Academy (Jan 14, 2021)",
                text: "Business Model Webinar (9:30 AM – 12:00 NN) with Resource Speaker Josiah Go via pttc.gov.ph.",
            },
            {
                label: "IPOPHL Webinar (Mar 1, 2021)",
                text: "From Invention to Innovation: Understanding the 11 Blocks of a Business Model (2:00 – 5:00 PM via Zoom).",
            },
            {
                label: "DOST MIMAROPA & Mansmith (Sep 21, 2021)",
                text: "Forum on Invention to Innovation: Understanding the 11 Building Blocks of Business Model (9:00 AM – 12:00 PM via Zoom).",
            },
        ],
    },
    {
        number: "09",
        filterKey: "learning",
        category: "Flagship Digital Course",
        title: "Business Model Course",
        subtitle: "55 Videos in 4K Quality · First in the Philippines, First in Asia",
        meta: "USD 30 · 16 C-Suite Execs · www.continuum-edu.com",
        defaultSlideNum: 24,
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-24.jpg",
        slideUrl: "/mansmith_v2/static/src/img/who_we_are/slide-24.jpg",
        slideLabel: "Slides 23–27 · Business Model Course",
        slides: [
            { slideNum: 23, shortLabel: "Slide 23", label: "Slide 23 · Advocacy 9 Title", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-23.jpg" },
            { slideNum: 24, shortLabel: "Slide 24", label: "Slide 24 · Business Model Course", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-24.jpg" },
            { slideNum: 25, shortLabel: "Slide 25", label: "Slide 25 · 1st Business Model Conf", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-25.jpg" },
            { slideNum: 26, shortLabel: "Slide 26", label: "Slide 26 · 11-Block Map", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-26.jpg" },
            { slideNum: 27, shortLabel: "Slide 27", label: "Slide 27 · Scholarship Pipeline", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-27.jpg" },
        ],
        imageFit: "contain",
        summary:
            "Continuum Academy flagship powered by Mansmith and endorsed by DTI Go Negosyo—turning the 11-Block Map into 1,200 DTI counselor scholarships.",
        highlights: [
            {
                label: "Course Format (Slide 24)",
                text: "55 videos in 4K quality at book price (USD 30), featuring 16 C-Suite executives, 12 case study maps, and 11 building blocks (with 2 new Value Chain Reconfiguration blocks).",
            },
            {
                label: "1st Business Model Conf. (Jan 19–20, 2021)",
                text: "Decision-maker summit with leaders from FILA, Concepcion Industrial, UnionBank, Cignal, Acro, BPI Philam, Chooks-to-Go, Mega Global, Bayad Center, and Converge ICT.",
            },
            {
                label: "11-Block Map — Marketing & Profit",
                text: "Marketing: 1. Target Market, 2. Value Proposition, 3. Channel, 4. Customer Bonding · Profit: 5. Revenue Model, 11. Cost.",
            },
            {
                label: "11-Block Map — Execution",
                text: "6. Value Chain, 7. Processes, 8. Resources, 9. Complementors, 10. Reconfiguration.",
            },
            {
                label: "Social Impact Pipeline (Slide 27)",
                text: "Course → 55 Videos → Conference → Scholarships to 1,200 DTI's Go Negosyo Counselors (P4 million+).",
            },
        ],
    },
    {
        number: "10",
        filterKey: "summits",
        category: "Pro Bono Advisory",
        title: "Free Marketing / Business Mentoring",
        subtitle: "Marketing Rescue: Free 1-on-1 Marketing Consulting",
        meta: "Dec 12, 2020 & May 22, 2021 · 30-Min via Zoom",
        defaultSlideNum: 29,
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-29.jpg",
        slideUrl: "/mansmith_v2/static/src/img/who_we_are/slide-29.jpg",
        slideLabel: "Slides 28–29 · Marketing Rescue",
        slides: [
            { slideNum: 28, shortLabel: "Slide 28", label: "Slide 28 · Advocacy 10 Title", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-28.jpg" },
            { slideNum: 29, shortLabel: "Slide 29", label: "Slide 29 · Marketing Rescue Mentors", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-29.jpg" },
        ],
        imageFit: "contain",
        summary:
            "Volunteer 30-minute 1-on-1 Zoom marketing consultations pairing Mansmith mentors and YMMA awardees directly with MSMEs needing guidance.",
        highlights: [
            {
                label: "Batch 1 · Dec 12, 2020 (Saturday)",
                text: "Free 30-minute 1-on-1 marketing consulting via Zoom with volunteer mentors (bit.ly/KAYANATIN).",
            },
            {
                label: "Batch 2 · May 22, 2021 (Saturday)",
                text: "Second nationwide cohort of free 30-minute 1-on-1 Zoom diagnostics (bit.ly/MarketingRescue2021).",
            },
            {
                label: "Co-Organizing Partners",
                text: "Joint initiative of Mansmith and Fielders, Inc., Go Negosyo, Mansmith YMMA, and Day 8 Business Academy.",
            },
        ],
    },
    {
        number: "11",
        filterKey: "awards",
        category: "Mentorship Legacy",
        title: "Honoring Senior Mentors",
        subtitle: "Mansmith Market Masters Awards (MMMA)",
        meta: "2015 · 2017 · 2019 · www.marketmasters.com.ph",
        defaultSlideNum: 31,
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-31.jpg",
        slideUrl: "/mansmith_v2/static/src/img/who_we_are/slide-31.jpg",
        slideLabel: "Slides 30–31 · MMMA Honorees",
        slides: [
            { slideNum: 30, shortLabel: "Slide 30", label: "Slide 30 · Advocacy 11 Title", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-30.jpg" },
            { slideNum: 31, shortLabel: "Slide 31", label: "Slide 31 · MMMA Honorees (2015–2019)", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-31.jpg" },
        ],
        imageFit: "contain",
        summary:
            "The first and only industry recognition for senior marketers based not just on corporate performance, but on mentoring YMMA winners.",
        highlights: [
            {
                label: "1st MMMA (Jul 7, 2015 · Hotel InterContinental Makati)",
                text: "Didith Morales (Roche Philippines, Inc.), John Concepcion (Unilever RFM Ice Cream Inc.), Margot Torres (Golden Arches Development Corp.), Noel Lorenzana (Mediaquest, Inc.).",
            },
            {
                label: "2nd MMMA (Jun 1, 2017 · Edsa Shangri-La Manila)",
                text: "Raffy Fajardo (Procter & Gamble), Gina Lorenzana (Unilever Philippines), Rene Reinoso (Philippine Daily Inquirer), Edwin Totanes (Universal Robina Corporation).",
            },
            {
                label: "3rd MMMA (Mar 1, 2019 · Edsa Shangri-La Manila)",
                text: "Dennis Balajadia (Dragon Edge Group), Kenneth Lingan (Google Philippines), Rosa Simba (Nestlé Philippines), Robert Trota (Max's Group, Inc.).",
            },
        ],
    },
    {
        number: "12",
        filterKey: "strategy",
        category: "Industry Research",
        title: "Surveys",
        subtitle: "What Keeps PH Business Owners Up at Night?",
        meta: "Inquirer Business · Oct 8, 2021 · ~300 SMEs · www.day8.org",
        defaultSlideNum: 33,
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-33.jpg",
        slideUrl: "/mansmith_v2/static/src/img/who_we_are/slide-33.jpg",
        slideLabel: "Slides 32–33 · Inquirer SME Survey",
        slides: [
            { slideNum: 32, shortLabel: "Slide 32", label: "Slide 32 · Advocacy 12 Title", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-32.jpg" },
            { slideNum: 33, shortLabel: "Slide 33", label: "Slide 33 · Inquirer SME Survey", imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-33.jpg" },
        ],
        imageFit: "contain",
        summary:
            "Day 8 Business Academy Foundation study by Josiah Go (June–August 2021) measuring business continuity, mental health, and resilience across ~300 SMEs.",
        highlights: [
            {
                label: "Finding 17 · Closure & Employment",
                text: "30% of business owners considered closing and seeking employment if conditions did not improve, closely tied to migration intent.",
            },
            {
                label: "Finding 18 · Mental Health Impact",
                text: "57% experienced mental health issues (23% \"very often\", 34% \"occasionally\"); only 17% reported never having any mental health issue.",
            },
            {
                label: "Finding 19 · Founder Personal Traits",
                text: "88% open-minded, 80% courageous, 76% moral consciousness, 76% optimistic, 65% spiritual, 61% personal purpose (only 45% social support groups, 35% role models, 31% exercise).",
            },
        ],
    },
];

const ADVOCACY_FILTERS = ADVOCACY_FILTER_DEFS.map((def) => ({
    ...def,
    count:
        def.key === "all"
            ? ADVOCACIES_LIST.length
            : ADVOCACIES_LIST.filter((adv) => adv.filterKey === def.key).length,
}));

const KEY_FACILITATING_PARTNERS = [
    {
        index: "01",
        name: "Josiah Go",
        role: "Chairman & Chief Innovation Strategist",
        initials: "JG",
        photoUrl: "/mansmith_v2/static/src/img/who_we_are/partner-josiah.jpg",
        credentials: [
            "Record-breaking, best-selling marketing author of 19 books",
            "Most awarded business educator of the Philippines",
        ],
    },
    {
        index: "02",
        name: "Chiqui Escareal-Go",
        role: "CEO & Chief Behavioral Strategist",
        initials: "CG",
        photoUrl: "/mansmith_v2/static/src/img/who_we_are/partner-chiqui.jpg",
        credentials: [
            "Chair, Women Business Council of the Philippines (2018–2020)",
            "ASEAN Women Entrepreneurs Network Award (2015)",
            "Took advanced business courses in Kellogg, Harvard, etc.",
        ],
    },
    {
        index: "03",
        name: "Rowen Untivero",
        role: "Principal Strategist & Sales Mentor",
        initials: "RU",
        photoUrl: "/mansmith_v2/static/src/img/who_we_are/partner-rowen.jpg",
        credentials: [
            "Former Country Manager of Alcatel",
            "Took advanced business course in University of Chicago Booth",
        ],
    },
    {
        index: "04",
        name: "Emilio Macasaet III",
        role: "Principal Strategist & Sales Leadership",
        initials: "EM",
        photoUrl: "/mansmith_v2/static/src/img/who_we_are/partner-emilio.jpg",
        credentials: [
            "Former VP Sales of RFM",
            "Author of 3 bestselling sales, trade marketing and distribution books",
            "Took advanced sales courses in Kellogg and Burke",
        ],
    },
];

const LIGHTBOX_DECK_ITEMS = [
    {
        slideNum: 1,
        chapterKey: "foundation",
        chapterLabel: "Foundation",
        title: "Mansmith and Fielders Inc — Who We Are",
        subtitle: "Official 35-Page Institutional Profile Cover · www.mansmith.net",
        meta: "Slide 01 of 35 · Profile Cover",
        imageUrl: HERO_COVER_SLIDE,
        aliases: ["hero-workshop"],
    },
    {
        slideNum: 2,
        chapterKey: "foundation",
        chapterLabel: "Foundation",
        title: "Mansmith 4I's Advocacies in Marketing, Sales & Innovation",
        subtitle: "Information · Ideas · Inspiration · Infrastructure",
        meta: "Slide 02 of 35 · 4I's Strategic Framework",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-02.jpg",
    },
    {
        slideNum: 3,
        chapterKey: "foundation",
        chapterLabel: "Foundation",
        title: "Our Core Values (LEADS)",
        subtitle: "Leadership & Integrity · Excellence · Agility · Discovering · Sharing",
        meta: "Slide 03 of 35 · Institutional Ethos",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-03.jpg",
    },
    {
        slideNum: 4,
        chapterKey: "adv-1-6",
        chapterLabel: "Advocacies 1–6",
        title: "Advocacy 1: Mansmith Innovation Awards",
        subtitle: "Section Title · Celebrating Filipino Innovators",
        meta: "Slide 04 of 35 · Advocacy 01",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-04.jpg",
    },
    {
        slideNum: 5,
        chapterKey: "adv-1-6",
        chapterLabel: "Advocacies 1–6",
        title: "The Mansmith Innovation Summit and Awards",
        subtitle: "March 3–4, 2021 · Endorsed by DTI, Go Negosyo, and PCCI",
        meta: "Slide 05 of 35 · Advocacy 01 Exhibit",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-05.jpg",
        aliases: ["adv-01"],
    },
    {
        slideNum: 6,
        chapterKey: "adv-1-6",
        chapterLabel: "Advocacies 1–6",
        title: "Advocacy 2: Mansmith YMMA",
        subtitle: "Section Title · Young Market Masters Awards",
        meta: "Slide 06 of 35 · Advocacy 02",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-06.jpg",
    },
    {
        slideNum: 7,
        chapterKey: "adv-1-6",
        chapterLabel: "Advocacies 1–6",
        title: "14th Mansmith Young Market Masters Awards (2019)",
        subtitle: "Honoring Top Young Filipino Marketing & Sales Rockstars",
        meta: "Slide 07 of 35 · Advocacy 02 Exhibit",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-07.jpg",
        aliases: ["adv-02"],
    },
    {
        slideNum: 8,
        chapterKey: "adv-1-6",
        chapterLabel: "Advocacies 1–6",
        title: "Advocacy 3: Conferences",
        subtitle: "Section Title · National & Virtual Executive Summits",
        meta: "Slide 08 of 35 · Advocacy 03",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-08.jpg",
    },
    {
        slideNum: 9,
        chapterKey: "adv-1-6",
        chapterLabel: "Advocacies 1–6",
        title: "From Cutback to Comeback & MMIF Inspiration Festival",
        subtitle: "June 12, 2020 Virtual Conference & RISING 30th Year Festival",
        meta: "Slide 09 of 35 · Advocacy 03 Exhibit",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-09.jpg",
    },
    {
        slideNum: 10,
        chapterKey: "adv-1-6",
        chapterLabel: "Advocacies 1–6",
        title: "Mansmith Market Masters: 17 CEOs & 12th Conference",
        subtitle: "Nov 2020 CEO Thought Leaders & June 2021 Trends, Treasures & Transformations",
        meta: "Slide 10 of 35 · Advocacy 03 Exhibit",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-10.jpg",
        aliases: ["adv-03"],
    },
    {
        slideNum: 11,
        chapterKey: "adv-1-6",
        chapterLabel: "Advocacies 1–6",
        title: "Advocacy 4: SMEs — Day 8 Business Academy Foundation",
        subtitle: "Section Title · Digital Learning Platform for Entrepreneurs",
        meta: "Slide 11 of 35 · Advocacy 04",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-11.jpg",
    },
    {
        slideNum: 12,
        chapterKey: "adv-1-6",
        chapterLabel: "Advocacies 1–6",
        title: "Day 8 Business Academy — 13 Mentors, 1 Year to Learn",
        subtitle: "24/7 SME Digital Learning · www.day8.org",
        meta: "Slide 12 of 35 · Advocacy 04 Exhibit",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-12.jpg",
        aliases: ["adv-04"],
    },
    {
        slideNum: 13,
        chapterKey: "adv-1-6",
        chapterLabel: "Advocacies 1–6",
        title: "Day 8 Business Academy Course Catalog",
        subtitle: "11 Featured Courses Covering Sales Territory, EQ, Business Models & Growth",
        meta: "Slide 13 of 35 · Advocacy 04 Exhibit",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-13.jpg",
    },
    {
        slideNum: 14,
        chapterKey: "adv-1-6",
        chapterLabel: "Advocacies 1–6",
        title: "Advocacy 5: SENSEI for High School",
        subtitle: "Section Title · Youth Leadership & Innovation Academy",
        meta: "Slide 14 of 35 · Advocacy 05",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-14.jpg",
    },
    {
        slideNum: 15,
        chapterKey: "adv-1-6",
        chapterLabel: "Advocacies 1–6",
        title: "SENSEI Academy Courses for High School & College",
        subtitle: "Influencing, Innovation, Leadership, Thinkstart, Problem Solving & Events Planning",
        meta: "Slide 15 of 35 · Advocacy 05 Exhibit",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-15.jpg",
        aliases: ["adv-05"],
    },
    {
        slideNum: 16,
        chapterKey: "adv-1-6",
        chapterLabel: "Advocacies 1–6",
        title: "Advocacy 6: Business Model of Mansmith Books",
        subtitle: "Section Title · Philanthropic Publishing Since 1992",
        meta: "Slide 16 of 35 · Advocacy 06",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-16.jpg",
    },
    {
        slideNum: 17,
        chapterKey: "adv-1-6",
        chapterLabel: "Advocacies 1–6",
        title: "100% for Charity Since 1992 — Mansmith Books",
        subtitle: "The Rainmakers, Principles & Practices in Marketing, The Mavericks & Entrepreneurship",
        meta: "Slide 17 of 35 · Advocacy 06 Exhibit",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-17.jpg",
        aliases: ["adv-06"],
    },
    {
        slideNum: 18,
        chapterKey: "adv-1-6",
        chapterLabel: "Advocacies 1–6",
        title: "FREE Access to Josiah Go's Ebook #EntrepRescue",
        subtitle: "Marketing Tips for Entrepreneurs Vol. 1 · Launching Aug 11, 2021 via Day 8",
        meta: "Slide 18 of 35 · Advocacy 06 Exhibit",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-18.jpg",
    },
    {
        slideNum: 19,
        chapterKey: "adv-7-12",
        chapterLabel: "Advocacies 7–12",
        title: "Advocacy 7: Advanced Courses",
        subtitle: "Section Title · Executive Strategy & Capability Building",
        meta: "Slide 19 of 35 · Advocacy 07",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-19.jpg",
    },
    {
        slideNum: 20,
        chapterKey: "adv-7-12",
        chapterLabel: "Advocacies 7–12",
        title: "8 Specialized Innovation Courses",
        subtitle: "Business Model Design, Marketing, Market-Driving, Service, Bank & Channel Innovation",
        meta: "Slide 20 of 35 · Advocacy 07 Exhibit",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-20.jpg",
        aliases: ["adv-07"],
    },
    {
        slideNum: 21,
        chapterKey: "adv-7-12",
        chapterLabel: "Advocacies 7–12",
        title: "Advocacy 8: Government and NGO Mentoring",
        subtitle: "Section Title · Public-Private MSME & Inventor Enablement",
        meta: "Slide 21 of 35 · Advocacy 08",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-21.jpg",
    },
    {
        slideNum: 22,
        chapterKey: "adv-7-12",
        chapterLabel: "Advocacies 7–12",
        title: "DTI, IPOPHL & DOST MIMAROPA Business Model Forums",
        subtitle: "From Invention to Innovation: Understanding the 11 Blocks of a Business Model",
        meta: "Slide 22 of 35 · Advocacy 08 Exhibit",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-22.jpg",
        aliases: ["adv-08"],
    },
    {
        slideNum: 23,
        chapterKey: "adv-7-12",
        chapterLabel: "Advocacies 7–12",
        title: "Advocacy 9: Business Model Course",
        subtitle: "Section Title · 55 Videos, 4K Quality",
        meta: "Slide 23 of 35 · Advocacy 09",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-23.jpg",
    },
    {
        slideNum: 24,
        chapterKey: "adv-7-12",
        chapterLabel: "Advocacies 7–12",
        title: "Josiah Go's Business Model Course — First in Asia",
        subtitle: "55 Videos in 4K Quality · 16 C-Suite Executives · 12 Case Studies · 11 Blocks",
        meta: "Slide 24 of 35 · Advocacy 09 Exhibit",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-24.jpg",
        aliases: ["adv-09"],
    },
    {
        slideNum: 25,
        chapterKey: "adv-7-12",
        chapterLabel: "Advocacies 7–12",
        title: "1st Business Model Conference for Key Decision-Makers",
        subtitle: "January 19–20, 2021 · Strategy, Marketing 5.0, Ecosystem, Value Chain & Systems",
        meta: "Slide 25 of 35 · Advocacy 09 Exhibit",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-25.jpg",
    },
    {
        slideNum: 26,
        chapterKey: "adv-7-12",
        chapterLabel: "Advocacies 7–12",
        title: "Mansmith Business Model Map — 11 Building Blocks",
        subtitle: "Execution (6–10) · Marketing (1–4) · Profit (5, 11)",
        meta: "Slide 26 of 35 · Business Model Architecture",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-26.jpg",
        aliases: ["bm-map"],
    },
    {
        slideNum: 27,
        chapterKey: "adv-7-12",
        chapterLabel: "Advocacies 7–12",
        title: "Business Model Course to DTI Counselor Scholarships",
        subtitle: "Course → 55 Videos → Conference → 1,200 DTI Counselor Scholarships (P4M+)",
        meta: "Slide 27 of 35 · Social Impact Pipeline",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-27.jpg",
        aliases: ["bm-pipeline"],
    },
    {
        slideNum: 28,
        chapterKey: "adv-7-12",
        chapterLabel: "Advocacies 7–12",
        title: "Advocacy 10: Free Marketing / Business Mentoring",
        subtitle: "Section Title · Pro Bono MSME Advisory",
        meta: "Slide 28 of 35 · Advocacy 10",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-28.jpg",
    },
    {
        slideNum: 29,
        chapterKey: "adv-7-12",
        chapterLabel: "Advocacies 7–12",
        title: "Marketing Rescue — Free 1-on-1 Marketing Consulting",
        subtitle: "Dec 12, 2020 & May 22, 2021 · Mansmith, Go Negosyo, YMMA & Day 8",
        meta: "Slide 29 of 35 · Advocacy 10 Exhibit",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-29.jpg",
        aliases: ["adv-10"],
    },
    {
        slideNum: 30,
        chapterKey: "adv-7-12",
        chapterLabel: "Advocacies 7–12",
        title: "Advocacy 11: Honoring Senior Mentors",
        subtitle: "Section Title · Celebrating Mentors Behind YMMA Winners",
        meta: "Slide 30 of 35 · Advocacy 11",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-30.jpg",
    },
    {
        slideNum: 31,
        chapterKey: "adv-7-12",
        chapterLabel: "Advocacies 7–12",
        title: "1st, 2nd & 3rd Mansmith Market Masters Awards (MMMA)",
        subtitle: "2015, 2017 & 2019 Honorees Recognized for Mentoring Young Marketers",
        meta: "Slide 31 of 35 · Advocacy 11 Exhibit",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-31.jpg",
        aliases: ["adv-11"],
    },
    {
        slideNum: 32,
        chapterKey: "adv-7-12",
        chapterLabel: "Advocacies 7–12",
        title: "Advocacy 12: Surveys",
        subtitle: "Section Title · Primary SME Resilience Research",
        meta: "Slide 32 of 35 · Advocacy 12",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-32.jpg",
    },
    {
        slideNum: 33,
        chapterKey: "adv-7-12",
        chapterLabel: "Advocacies 7–12",
        title: "What Keeps PH Business Owners Up at Night?",
        subtitle: "Inquirer Business Commentary by Josiah Go (Oct 8, 2021) · ~300 SME Respondents",
        meta: "Slide 33 of 35 · Advocacy 12 Exhibit",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-33.jpg",
        aliases: ["adv-12"],
    },
    {
        slideNum: 34,
        chapterKey: "leadership",
        chapterLabel: "Partners & IP",
        title: "Key Facilitating Partners",
        subtitle: "Josiah Go · Chiqui Escareal-Go · Rowen Untivero · Emilio Macasaet III",
        meta: "Slide 34 of 35 · Institutional Faculty",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-34.jpg",
        aliases: ["partners-slide"],
    },
    {
        slideNum: 35,
        chapterKey: "leadership",
        chapterLabel: "Partners & IP",
        title: "Intellectual Property Notice",
        subtitle: "All rights reserved · Mansmith and Fielders Inc.",
        meta: "Slide 35 of 35 · Rights & Permissions",
        imageUrl: "/mansmith_v2/static/src/img/who_we_are/slide-35.jpg",
        aliases: ["ip-notice"],
    },
].map((item) => ({
    ...item,
    id: `slide-${String(item.slideNum).padStart(2, "0")}`,
    num: String(item.slideNum).padStart(2, "0"),
}));

const DECK_CHAPTER_FILTERS = DECK_CHAPTER_DEFS.map((def) => ({
    ...def,
    count:
        def.key === "all"
            ? LIGHTBOX_DECK_ITEMS.length
            : LIGHTBOX_DECK_ITEMS.filter((slide) => slide.chapterKey === def.key).length,
}));

export class WhoWeArePage extends Component {
    static template = "mansmith_v2.WhoWeArePage";
    static props = {};

    setup() {
        this.store = useState(mansmithStore);
        this.whoWeArePdfUrl = WHO_WE_ARE_PDF_URL;
        this.heroWorkshopPhoto = HERO_WORKSHOP_PHOTO;
        this.heroMetrics = HERO_METRICS;
        this.advocacyFilters = ADVOCACY_FILTERS;
        this.deckChapterFilters = DECK_CHAPTER_FILTERS;
        this.coreValues = LEADS_CORE_VALUES;
        this.advocacies = ADVOCACIES_LIST;
        this.keyPartners = KEY_FACILITATING_PARTNERS;
        this.lightboxDeck = LIGHTBOX_DECK_ITEMS;

        this.lightboxStripRef = useRef("lightboxStrip");
        this.deckViewportRef = useRef("deckViewport");
        this.deckTrackRef = useRef("deckTrack");
        this.deckScrubberRef = useRef("deckScrubber");

        this.reducedMotion =
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        this.state = useState({
            activeAdvFilter: "all",
            activeAdvSlides: {},
            activeDeckChapter: "all",
            activeDeckIndex: 0,
            expandedAdvs: {},
            lightboxIndex: -1,
            imageErrors: {},
            showPdfPreview: false,
        });

        // Spatial Deck Carousel state
        this._deckViewportWidth = 0;
        this._deckCardWidth = 560;
        this._deckStride = 584;
        this._deckSetWidth = 0;
        this._deckCenterOffset0 = 0;
        this._deckScrollPos = 0;
        this._deckTargetScrollPos = null;
        this._deckCurrentSpeed = 0;
        this._deckPauseUntil = 0;
        this._deckIsHovered = false;
        this._deckIsFocused = false;
        this._deckIsVisible = false;
        this._deckIsDragging = false;
        this._deckDragPointerId = null;
        this._deckDragStartX = 0;
        this._deckDragStartY = 0;
        this._deckDragStartScroll = 0;
        this._deckDragSamples = [];
        this._deckGlideVelocity = 0;
        this._deckSuppressClick = false;
        this._deckRafId = 0;
        this._deckLastFrameTime = 0;
        this._deckResizeObserver = null;
        this._deckIntersectionObserver = null;

        this._onKeyDown = (ev) => {
            if (this.state.lightboxIndex < 0) return;
            if (ev.key === "Escape") {
                this.onCloseLightbox();
            } else if (ev.key === "ArrowRight") {
                this.onStepLightbox(1);
            } else if (ev.key === "ArrowLeft") {
                this.onStepLightbox(-1);
            }
        };

        useEffect(
            () => {
                setScrollLock("wwa-lightbox", this.state.lightboxIndex >= 0);
                if (this.state.lightboxIndex >= 0 && typeof window !== "undefined") {
                    window.requestAnimationFrame(() => {
                        const strip = this.lightboxStripRef?.el;
                        const activeBtn = strip?.querySelector(".ms-wwa-lightbox-pill.is-active");
                        if (strip && activeBtn) {
                            const targetLeft =
                                activeBtn.offsetLeft -
                                (strip.clientWidth - activeBtn.clientWidth) / 2;
                            strip.scrollTo({
                                left: Math.max(0, targetLeft),
                                behavior: "smooth",
                            });
                        }
                    });
                }
            },
            () => [this.state.lightboxIndex]
        );

        useEffect(
            () => {
                if (typeof window === "undefined") return;
                window.requestAnimationFrame(() => {
                    this._measureDeckTrack(true);
                    this._applyDeckTrackTransform();
                    this._ensureDeckLoopRunning();
                });
            },
            () => [this.state.activeDeckChapter]
        );

        useEffect(
            () => {
                if (typeof window === "undefined") return;
                window.requestAnimationFrame(() => {
                    const scrubber = this.deckScrubberRef?.el;
                    const activeBtn = scrubber?.querySelector(".ms-wwa-deck-index-btn.is-active");
                    if (scrubber && activeBtn) {
                        const targetLeft =
                            activeBtn.offsetLeft -
                            (scrubber.clientWidth - activeBtn.clientWidth) / 2;
                        scrubber.scrollTo({
                            left: Math.max(0, targetLeft),
                            behavior: "smooth",
                        });
                    }
                });
            },
            () => [this.state.activeDeckIndex, this.state.activeDeckChapter]
        );

        onMounted(() => {
            if (typeof window !== "undefined") {
                window.addEventListener("keydown", this._onKeyDown);
            }

            this._measureDeckTrack(true);
            this._applyDeckTrackTransform();

            const deckViewport = this.deckViewportRef.el;
            if (deckViewport && typeof ResizeObserver !== "undefined") {
                this._deckResizeObserver = new ResizeObserver(() => {
                    const prevIdx = this.state.activeDeckIndex;
                    const wasTargeting = this._deckTargetScrollPos !== null;
                    this._measureDeckTrack(false);
                    if (this.reducedMotion || wasTargeting) {
                        this._deckScrollPos = prevIdx * this._deckStride;
                        this._deckTargetScrollPos = null;
                    }
                    this._applyDeckTrackTransform();
                });
                this._deckResizeObserver.observe(deckViewport);
            }

            if (deckViewport && typeof IntersectionObserver !== "undefined") {
                this._deckIntersectionObserver = new IntersectionObserver(
                    (entries) => {
                        const entry = entries[0];
                        if (!entry) return;
                        this._deckIsVisible = entry.isIntersecting;
                        if (this._deckIsVisible) {
                            this._ensureDeckLoopRunning();
                        } else {
                            this._stopDeckLoop();
                        }
                    },
                    { threshold: 0.02 }
                );
                this._deckIntersectionObserver.observe(deckViewport);
            }

        });

        onWillUnmount(() => {
            if (typeof window !== "undefined") {
                window.removeEventListener("keydown", this._onKeyDown);
            }
            this._stopDeckLoop();
            if (this._deckResizeObserver) {
                this._deckResizeObserver.disconnect();
                this._deckResizeObserver = null;
            }
            if (this._deckIntersectionObserver) {
                this._deckIntersectionObserver.disconnect();
                this._deckIntersectionObserver = null;
            }
            setScrollLock("wwa-lightbox", false);
        });
    }

    get filteredAdvocacies() {
        if (this.state.activeAdvFilter === "all") {
            return this.advocacies;
        }
        return this.advocacies.filter(
            (adv) => adv.filterKey === this.state.activeAdvFilter
        );
    }

    get hasAnyExpandableVisibleAdvs() {
        return this.filteredAdvocacies.some((adv) => this.hasOverflowHighlights(adv));
    }

    get areAllVisibleAdvsExpanded() {
        const expandable = this.filteredAdvocacies.filter((adv) =>
            this.hasOverflowHighlights(adv)
        );
        if (!expandable.length) return false;
        return expandable.every((adv) => this.isAdvExpanded(adv.number));
    }

    get activeLightboxItem() {
        if (
            this.state.lightboxIndex < 0 ||
            this.state.lightboxIndex >= this.lightboxDeck.length
        ) {
            return null;
        }
        return this.lightboxDeck[this.state.lightboxIndex];
    }

    isAdvExpanded(advNumber) {
        return Boolean(this.state.expandedAdvs[advNumber]);
    }

    hasOverflowHighlights(adv) {
        return Array.isArray(adv?.highlights) && adv.highlights.length > 2;
    }

    getVisibleHighlights(adv) {
        if (!adv || !Array.isArray(adv.highlights)) return [];
        if (this.isAdvExpanded(adv.number) || adv.highlights.length <= 2) {
            return adv.highlights;
        }
        return adv.highlights.slice(0, 2);
    }

    getHiddenHighlightCount(adv) {
        if (!adv || !Array.isArray(adv.highlights)) return 0;
        return Math.max(0, adv.highlights.length - 2);
    }

    onToggleAdvExpand(advNumber) {
        if (!advNumber) return;
        this.state.expandedAdvs[advNumber] = !this.state.expandedAdvs[advNumber];
    }

    onToggleExpandAllVisibleAdvs() {
        const targetState = !this.areAllVisibleAdvsExpanded;
        for (const adv of this.filteredAdvocacies) {
            if (this.hasOverflowHighlights(adv)) {
                this.state.expandedAdvs[adv.number] = targetState;
            }
        }
    }

    onSelectAdvFilter(filterKey) {
        this.state.activeAdvFilter = filterKey;
    }

    onAdvFilterKeyDown(ev, currentIndex) {
        const len = this.advocacyFilters.length;
        if (!len) return;
        let nextIdx = -1;
        if (ev.key === "ArrowRight") nextIdx = (currentIndex + 1) % len;
        else if (ev.key === "ArrowLeft") nextIdx = (currentIndex - 1 + len) % len;
        else if (ev.key === "Home") nextIdx = 0;
        else if (ev.key === "End") nextIdx = len - 1;
        if (nextIdx < 0) return;
        ev.preventDefault();
        const nextFilter = this.advocacyFilters[nextIdx];
        this.onSelectAdvFilter(nextFilter.key);
        const btn = document.getElementById(`ms-wwa-adv-tab-${nextFilter.key}`);
        btn?.focus();
    }

    get filteredDeckSlides() {
        if (this.state.activeDeckChapter === "all") {
            return this.lightboxDeck;
        }
        return this.lightboxDeck.filter(
            (slide) => slide.chapterKey === this.state.activeDeckChapter
        );
    }

    get deckTrackItems() {
        const slides = this.filteredDeckSlides;
        const count = slides.length;
        if (!count) return [];
        const copyCount = count <= 3 ? 5 : 3;
        const centerCopy = Math.floor(copyCount / 2);
        const items = [];
        for (let copy = 0; copy < copyCount; copy++) {
            for (let i = 0; i < count; i++) {
                const slide = slides[i];
                items.push({
                    ...slide,
                    sourceIndex: i,
                    trackKey: `${this.state.activeDeckChapter}-${copy}-${slide.id}`,
                    isClone: copy !== centerCopy,
                });
            }
        }
        return items;
    }

    get deckCounterLabel() {
        const total = this.filteredDeckSlides.length;
        if (!total) return "00 / 00";
        const idx = Math.min(Math.max(0, this.state.activeDeckIndex), total - 1);
        return `${String(idx + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
    }

    get activeDeckSlide() {
        const slides = this.filteredDeckSlides;
        if (!slides.length) return this.lightboxDeck[0];
        const idx = Math.min(Math.max(0, this.state.activeDeckIndex), slides.length - 1);
        return slides[idx];
    }

    _measureDeckTrack(resetScroll) {
        const viewport = this.deckViewportRef.el;
        const track = this.deckTrackRef.el;
        const slides = this.filteredDeckSlides;
        const count = slides.length;
        if (!viewport || !track || !count) return;

        const cards = track.children;
        const firstCard = cards[0];
        const secondCard = cards[1];
        if (!firstCard) return;

        const copyCount = count <= 3 ? 5 : 3;
        const centerCopy = Math.floor(copyCount / 2);

        this._deckViewportWidth = viewport.clientWidth;
        this._deckCardWidth = firstCard.offsetWidth || 560;
        this._deckStride = secondCard
            ? Math.max(1, secondCard.offsetLeft - firstCard.offsetLeft)
            : this._deckCardWidth + 24;
        this._deckSetWidth = this._deckStride * count;
        this._deckCenterOffset0 =
            this._deckViewportWidth * 0.5 -
            (centerCopy * count * this._deckStride + this._deckCardWidth * 0.5);

        if (resetScroll) {
            this._deckScrollPos = 0;
            this._deckTargetScrollPos = null;
            this._deckGlideVelocity = 0;
            this.state.activeDeckIndex = 0;
        } else if (this._deckSetWidth > 0) {
            this._deckScrollPos =
                ((this._deckScrollPos % this._deckSetWidth) + this._deckSetWidth) %
                this._deckSetWidth;
        }
    }

    _normalizeDeckScroll() {
        if (this._deckSetWidth <= 0) return;
        while (this._deckScrollPos >= this._deckSetWidth) {
            this._deckScrollPos -= this._deckSetWidth;
            if (this._deckTargetScrollPos !== null) {
                this._deckTargetScrollPos -= this._deckSetWidth;
            }
        }
        while (this._deckScrollPos < 0) {
            this._deckScrollPos += this._deckSetWidth;
            if (this._deckTargetScrollPos !== null) {
                this._deckTargetScrollPos += this._deckSetWidth;
            }
        }
    }

    _syncDeckActiveIndex() {
        if (this._deckStride <= 0) return;
        const count = this.filteredDeckSlides.length;
        if (!count) return;
        const nearest =
            ((Math.round(this._deckScrollPos / this._deckStride) % count) + count) % count;
        if (nearest !== this.state.activeDeckIndex) {
            this.state.activeDeckIndex = nearest;
        }
    }

    _applyDeckTrackTransform() {
        const track = this.deckTrackRef.el;
        if (!track) return;
        const tx = this._deckCenterOffset0 - this._deckScrollPos;
        track.style.transform = `translate3d(${tx.toFixed(2)}px, 0, 0)`;
    }

    _ensureDeckLoopRunning() {
        if (this._deckRafId || this.reducedMotion || !this._deckIsVisible) return;
        this._deckLastFrameTime = performance.now();
        const step = (now) => {
            if (!this._deckIsVisible || this.reducedMotion) {
                this._deckRafId = 0;
                return;
            }
            const dt = Math.min(0.05, Math.max(0.001, (now - this._deckLastFrameTime) / 1000));
            this._deckLastFrameTime = now;

            if (!this._deckIsDragging) {
                if (this._deckTargetScrollPos !== null) {
                    this._deckScrollPos = dampValue(
                        this._deckScrollPos,
                        this._deckTargetScrollPos,
                        9.5,
                        dt
                    );
                    this._deckCurrentSpeed = 0;
                    this._deckGlideVelocity = 0;
                    if (Math.abs(this._deckTargetScrollPos - this._deckScrollPos) < 0.6) {
                        this._deckScrollPos = this._deckTargetScrollPos;
                        this._deckTargetScrollPos = null;
                        this._deckPauseUntil = now + 3200;
                    }
                } else if (Math.abs(this._deckGlideVelocity) > 8) {
                    this._deckScrollPos += this._deckGlideVelocity * dt;
                    this._deckGlideVelocity *= Math.exp(-4.8 * dt);
                    this._deckCurrentSpeed = 0;
                    if (Math.abs(this._deckGlideVelocity) <= 8) {
                        this._deckGlideVelocity = 0;
                        this._deckPauseUntil = now + 2200;
                    }
                } else {
                    this._deckGlideVelocity = 0;
                    const shouldPause =
                        this._deckIsHovered ||
                        this._deckIsFocused ||
                        this.state.lightboxIndex >= 0 ||
                        now < this._deckPauseUntil;
                    const targetSpeed = shouldPause ? 0 : DECK_CRUISE_SPEED_PX_PER_SEC;
                    this._deckCurrentSpeed = dampValue(
                        this._deckCurrentSpeed,
                        targetSpeed,
                        5.2,
                        dt
                    );
                    if (Math.abs(this._deckCurrentSpeed) > 0.1) {
                        this._deckScrollPos += this._deckCurrentSpeed * dt;
                    }
                }
            }

            this._normalizeDeckScroll();
            this._syncDeckActiveIndex();
            this._applyDeckTrackTransform();

            this._deckRafId = window.requestAnimationFrame(step);
        };
        this._deckRafId = window.requestAnimationFrame(step);
    }

    _stopDeckLoop() {
        if (this._deckRafId) {
            window.cancelAnimationFrame(this._deckRafId);
            this._deckRafId = 0;
        }
    }

    _glideDeckToTarget(targetPos, pauseMs = 3200) {
        this._deckGlideVelocity = 0;
        if (this.reducedMotion) {
            this._deckScrollPos = targetPos;
            this._deckTargetScrollPos = null;
            this._normalizeDeckScroll();
            this._syncDeckActiveIndex();
            this._applyDeckTrackTransform();
            return;
        }
        this._deckTargetScrollPos = targetPos;
        this._deckCurrentSpeed = 0;
        this._deckPauseUntil = performance.now() + pauseMs;
        this._ensureDeckLoopRunning();
    }

    onDeckPrev() {
        const count = this.filteredDeckSlides.length;
        if (!count || this._deckSetWidth <= 0) return;
        const base =
            this._deckTargetScrollPos !== null
                ? this._deckTargetScrollPos
                : this._deckScrollPos;
        const prevIdx = (this.state.activeDeckIndex - 1 + count) % count;
        const desired = prevIdx * this._deckStride;
        let delta = (((base - desired) % this._deckSetWidth) + this._deckSetWidth) % this._deckSetWidth;
        if (delta < 8) delta += this._deckStride;
        this._glideDeckToTarget(base - delta);
    }

    onDeckNext() {
        const count = this.filteredDeckSlides.length;
        if (!count || this._deckSetWidth <= 0) return;
        const base =
            this._deckTargetScrollPos !== null
                ? this._deckTargetScrollPos
                : this._deckScrollPos;
        const nextIdx = (this.state.activeDeckIndex + 1) % count;
        const desired = nextIdx * this._deckStride;
        let delta = (((desired - base) % this._deckSetWidth) + this._deckSetWidth) % this._deckSetWidth;
        if (delta < 8) delta += this._deckStride;
        this._glideDeckToTarget(base + delta);
    }

    onJumpToDeckIndex(idx) {
        const count = this.filteredDeckSlides.length;
        if (!count || idx < 0 || idx >= count || this._deckSetWidth <= 0) return;
        const desired = idx * this._deckStride;
        let diff =
            (((desired - this._deckScrollPos) % this._deckSetWidth) + this._deckSetWidth) %
            this._deckSetWidth;
        if (diff > this._deckSetWidth * 0.5) diff -= this._deckSetWidth;
        this._glideDeckToTarget(this._deckScrollPos + diff);
    }

    onSelectDeckSlideCard(idx, slideNum) {
        if (this._deckSuppressClick) {
            this._deckSuppressClick = false;
            return;
        }
        if (idx === this.state.activeDeckIndex) {
            this.onOpenLightboxBySlide(slideNum);
            return;
        }
        this.onJumpToDeckIndex(idx);
    }

    onDeckMouseEnter() {
        this._deckIsHovered = true;
    }

    onDeckMouseLeave() {
        this._deckIsHovered = false;
    }

    onDeckFocusIn() {
        this._deckIsFocused = true;
    }

    onDeckFocusOut(ev) {
        const viewport = this.deckViewportRef.el;
        if (viewport && ev.relatedTarget && viewport.contains(ev.relatedTarget)) {
            return;
        }
        this._deckIsFocused = false;
    }

    onDeckStageKeyDown(ev) {
        if (ev.key === "ArrowLeft") {
            ev.preventDefault();
            this.onDeckPrev();
        } else if (ev.key === "ArrowRight") {
            ev.preventDefault();
            this.onDeckNext();
        }
    }

    onDeckPointerDown(ev) {
        if (ev.pointerType === "mouse" && ev.button !== 0) return;
        if (ev.target && ev.target.closest("a, button")) return;
        this._deckIsDragging = true;
        this._deckDragPointerId = ev.pointerId;
        this._deckTargetScrollPos = null;
        this._deckCurrentSpeed = 0;
        this._deckGlideVelocity = 0;
        this._deckDragStartX = ev.clientX;
        this._deckDragStartY = ev.clientY;
        this._deckDragStartScroll = this._deckScrollPos;
        this._deckDragSamples = [{ x: ev.clientX, t: performance.now() }];
        this._deckSuppressClick = false;
        this.deckViewportRef.el?.classList.add("is-dragging");
        try {
            this.deckViewportRef.el?.setPointerCapture?.(ev.pointerId);
        } catch {
            /* ignore */
        }
    }

    onDeckPointerMove(ev) {
        if (!this._deckIsDragging || ev.pointerId !== this._deckDragPointerId) return;
        const dx = ev.clientX - this._deckDragStartX;
        const dy = ev.clientY - this._deckDragStartY;
        if (!this._deckSuppressClick && Math.abs(dx) > 6 && Math.abs(dx) >= Math.abs(dy)) {
            this._deckSuppressClick = true;
        }
        this._deckScrollPos = this._deckDragStartScroll - dx;
        const now = performance.now();
        this._deckDragSamples.push({ x: ev.clientX, t: now });
        while (this._deckDragSamples.length > 2 && now - this._deckDragSamples[0].t > 95) {
            this._deckDragSamples.shift();
        }
        this._normalizeDeckScroll();
        this._syncDeckActiveIndex();
        this._applyDeckTrackTransform();
    }

    onDeckPointerUp(ev) {
        if (!this._deckIsDragging || ev.pointerId !== this._deckDragPointerId) return;
        this._deckIsDragging = false;
        this.deckViewportRef.el?.classList.remove("is-dragging");
        try {
            if (this.deckViewportRef.el?.hasPointerCapture?.(ev.pointerId)) {
                this.deckViewportRef.el.releasePointerCapture(ev.pointerId);
            }
        } catch {
            /* ignore */
        }

        const dx = ev.clientX - this._deckDragStartX;
        if (Math.abs(dx) > 24) {
            this._deckSuppressClick = true;
        }

        let releaseVelocity = 0;
        if (!this.reducedMotion && this._deckDragSamples.length >= 2) {
            const first = this._deckDragSamples[0];
            const last = this._deckDragSamples[this._deckDragSamples.length - 1];
            const dt = (last.t - first.t) / 1000;
            if (dt > 0.008 && dt < 0.16) {
                releaseVelocity = Math.max(-2200, Math.min(2200, -(last.x - first.x) / dt));
            }
        }

        this._deckDragPointerId = null;
        this._deckDragSamples = [];

        if (Math.abs(releaseVelocity) > 85) {
            this._deckGlideVelocity = releaseVelocity;
            this._deckPauseUntil = performance.now() + 3000;
        } else {
            this._deckPauseUntil = performance.now() + 2600;
        }
        this._ensureDeckLoopRunning();
    }

    onDeckPointerCancel(ev) {
        if (!this._deckIsDragging) return;
        this._deckIsDragging = false;
        this.deckViewportRef.el?.classList.remove("is-dragging");
        try {
            if (ev?.pointerId != null && this.deckViewportRef.el?.hasPointerCapture?.(ev.pointerId)) {
                this.deckViewportRef.el.releasePointerCapture(ev.pointerId);
            }
        } catch {
            /* ignore */
        }
        this._deckDragPointerId = null;
        this._deckDragSamples = [];
        this._deckPauseUntil = performance.now() + 1800;
    }

    onDeckWheel(ev) {
        const delta =
            Math.abs(ev.deltaX) > Math.abs(ev.deltaY)
                ? ev.deltaX
                : ev.shiftKey
                  ? ev.deltaY
                  : 0;
        if (!delta) return;
        ev.preventDefault();
        this._deckTargetScrollPos = null;
        this._deckCurrentSpeed = 0;
        if (this.reducedMotion) {
            this._deckScrollPos += delta;
            this._normalizeDeckScroll();
            this._syncDeckActiveIndex();
            this._applyDeckTrackTransform();
        } else {
            this._deckGlideVelocity = Math.max(
                -2200,
                Math.min(2200, this._deckGlideVelocity + delta * 5.2)
            );
            this._ensureDeckLoopRunning();
        }
        this._deckPauseUntil = performance.now() + 2600;
    }

    getActiveAdvSlide(adv) {
        const slides = Array.isArray(adv?.slides) ? adv.slides : [];
        if (!slides.length) {
            return {
                slideNum: 1,
                num: "01",
                shortLabel: "Slide 01",
                label: adv?.slideLabel || "",
                imageUrl: adv?.imageUrl || "",
            };
        }
        const selectedNum = this.state.activeAdvSlides[adv.number] || adv.defaultSlideNum;
        const matched = slides.find((s) => s.slideNum === selectedNum) || slides[0];
        return {
            ...matched,
            num: matched.num || String(matched.slideNum).padStart(2, "0"),
        };
    }

    onSelectAdvSlide(advNumber, slideNum) {
        if (!advNumber || !slideNum) return;
        this.state.activeAdvSlides[advNumber] = slideNum;
    }

    onSelectDeckChapter(chapterKey) {
        this.state.activeDeckChapter = chapterKey;
        this.state.activeDeckIndex = 0;
    }

    onDeckChapterKeyDown(ev, currentIndex) {
        const len = this.deckChapterFilters.length;
        if (!len) return;
        let nextIdx = -1;
        if (ev.key === "ArrowRight") nextIdx = (currentIndex + 1) % len;
        else if (ev.key === "ArrowLeft") nextIdx = (currentIndex - 1 + len) % len;
        else if (ev.key === "Home") nextIdx = 0;
        else if (ev.key === "End") nextIdx = len - 1;
        if (nextIdx < 0) return;
        ev.preventDefault();
        const nextChapter = this.deckChapterFilters[nextIdx];
        this.onSelectDeckChapter(nextChapter.key);
        const btn = document.getElementById(`ms-wwa-deck-tab-${nextChapter.key}`);
        btn?.focus();
    }

    onOpenLightboxBySlide(slideNum) {
        const idx = this.lightboxDeck.findIndex((item) => item.slideNum === Number(slideNum));
        this.state.lightboxIndex = idx >= 0 ? idx : 0;
    }

    onOpenLightboxById(itemId) {
        const idx = this.lightboxDeck.findIndex(
            (item) =>
                item.id === itemId ||
                (Array.isArray(item.aliases) && item.aliases.includes(itemId))
        );
        this.state.lightboxIndex = idx >= 0 ? idx : 0;
    }

    onSelectLightboxIndex(index) {
        if (index < 0 || index >= this.lightboxDeck.length) return;
        this.state.lightboxIndex = index;
    }

    onStepLightbox(delta) {
        const len = this.lightboxDeck.length;
        if (!len) return;
        const curr = this.state.lightboxIndex < 0 ? 0 : this.state.lightboxIndex;
        this.state.lightboxIndex = (curr + delta + len) % len;
    }

    onCloseLightbox() {
        this.state.lightboxIndex = -1;
    }

    onImageError(errorKey) {
        if (!errorKey) return;
        this.state.imageErrors[errorKey] = true;
    }

    onBackHome() {
        this.store.openPage("home", "top");
    }

    onBackToAbout() {
        this.store.openPage("about");
    }

    onInquire() {
        this.store.jumpToInquiry("Mansmith Institutional Profile & Advocacy Inquiry");
    }

    onScrollToSection(sectionId) {
        if (!sectionId || typeof document === "undefined") return;
        const target = document.getElementById(sectionId);
        if (target) {
            target.scrollIntoView({
                behavior: this.reducedMotion ? "auto" : "smooth",
                block: "start",
            });
        }
    }

    onTogglePdfPreview() {
        this.state.showPdfPreview = !this.state.showPdfPreview;
    }
}

