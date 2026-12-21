import { Component, onMounted, onWillUnmount, useRef, useState } from "../../core/ui_runtime.js";
import { mansmithStore } from "../../services/mansmith_store_service.js";
import { createHorizontalMomentumController } from "../../services/motion_utils.js";

const INSTITUTION_FACTS = [
    { label: "Established", value: "1990" },
    { label: "Headquarters", value: "Philippines · Serving Asia" },
    { label: "Faculty Model", value: "Facilitators-Practitioners" },
    { label: "Core Disciplines", value: "Marketing, Sales, Strategy & Innovation" },
];

const METHODOLOGY_DESIGN_ITEMS = [
    {
        index: "01",
        label: "Abstract-conceptual",
        shortTag: "Frameworks",
        detail: "Grounded frameworks, strategic models, and structured decision principles.",
    },
    {
        index: "02",
        label: "Visual",
        shortTag: "Case Mapping",
        detail: "Structured case visuals, diagrams, and practical market illustrations.",
    },
    {
        index: "03",
        label: "Auditory",
        shortTag: "Dialogue",
        detail: "Interactive facilitator-practitioner lectures and guided executive dialogue.",
    },
    {
        index: "04",
        label: "Learning-by-doing",
        shortTag: "Application",
        detail: "Hands-on workshops, simulations, and industry-ready action plans.",
    },
];

const VISION_MISSION_PILLARS = [
    {
        index: "01",
        text: "Inspiring Purpose",
    },
    {
        index: "02",
        text: "Empowering proficiencies",
    },
    {
        index: "03",
        text: "Transforming people into a highly valued human resource base for globally competitive, cutting edge organizations.",
    },
];

const CORE_VALUES = [
    {
        index: "01",
        title: "Leadership & Integrity",
        description:
            "A role model in the field of business education. Respected and trusted by clients to maintain confidentiality of information.",
    },
    {
        index: "02",
        title: "Excellence",
        description:
            "Always ahead of the curve. Consistently better than competition in teachings, service and output/results.",
    },
    {
        index: "03",
        title: "Agility",
        description:
            "Fast, flexible, constantly anticipating and adapting to changes in the marketplace.",
    },
    {
        index: "04",
        title: "Discovering",
        description:
            "Continually updating learnings; course offerings. Curious about changes in the marketplace and how they impact Mansmith and its clients.",
    },
    {
        index: "05",
        title: "Sharing",
        description:
            "A genuine love for sharing knowledge and desire to improve the lives of others.",
    },
];

const MANAGING_PARTNERS = [
    {
        index: "01",
        name: "Josiah Go",
        email: "info@mansmith.net",
        focus: "Innovation & Market Strategy",
        role: "Chairman and Chief Innovation Strategist",
        bio: "Guiding C-suite leaders across Asia on market-driving innovation, business models, and competitive strategy.",
        cropClass: "ms-about-partner-img is-josiah",
        inquiryTopic: "Executive Advisory with Josiah Go",
    },
    {
        index: "02",
        name: "Chiqui Escareal-Go",
        email: "info@mansmith.net",
        focus: "Behavioral & Consumer Strategy",
        role: "CEO and Chief Behavioral Strategist",
        bio: "Translating deep consumer behavior and organizational insight into high-impact executive capability.",
        cropClass: "ms-about-partner-img is-chiqui",
        inquiryTopic: "Executive Advisory with Chiqui Escareal-Go",
    },
];

const SPEAKERS_BUREAU = [
    {
        index: "01",
        name: "Quennie Cua",
        email: "info@mansmith.net",
        role: "Chief Marketing Strategist",
        cropClass: "ms-speaker-img is-r1-c1",
        delayStyle: "--sb-delay: 0.4s; --sb-dist: 60px;",
        inquiryTopic: "Speakers Bureau Inquiry: Quennie Cua (Chief Marketing Strategist)",
    },
    {
        index: "02",
        name: "Ronnie Traballo",
        email: "info@mansmith.net",
        role: "Chief Sales Strategist",
        cropClass: "ms-speaker-img is-r1-c2",
        delayStyle: "--sb-delay: 0.5s; --sb-dist: 60px;",
        inquiryTopic: "Speakers Bureau Inquiry: Ronnie Traballo (Chief Sales Strategist)",
    },
    {
        index: "03",
        name: "Gary De Ocampo",
        email: "info@mansmith.net",
        role: "Chief Insight Strategist",
        cropClass: "ms-speaker-img is-r1-c3",
        delayStyle: "--sb-delay: 0.6s; --sb-dist: 60px;",
        inquiryTopic: "Speakers Bureau Inquiry: Gary De Ocampo (Chief Insight Strategist)",
    },
    {
        index: "04",
        name: "Malu Dy Buncio",
        email: "info@mansmith.net",
        role: "Chief Business Development Strategist",
        cropClass: "ms-speaker-img is-r1-c4",
        delayStyle: "--sb-delay: 0.7s; --sb-dist: 60px;",
        inquiryTopic: "Speakers Bureau Inquiry: Malu Dy Buncio (Chief Business Development Strategist)",
    },
    {
        index: "05",
        name: "Donald Patrick Lim",
        email: "info@mansmith.net",
        role: "Chief Digital Marketing Strategist",
        cropClass: "ms-speaker-img is-r2-c1",
        delayStyle: "--sb-delay: 0.8s; --sb-dist: 60px;",
        inquiryTopic: "Speakers Bureau Inquiry: Donald Patrick Lim (Chief Digital Marketing Strategist)",
    },
    {
        index: "06",
        name: "Albet Buddahim",
        email: "info@mansmith.net",
        role: "Chief Marketing Capability Strategist",
        cropClass: "ms-speaker-img is-r2-c2",
        delayStyle: "--sb-delay: 0.9s; --sb-dist: 60px;",
        inquiryTopic: "Speakers Bureau Inquiry: Albet Buddahim (Chief Marketing Capability Strategist)",
    },
    {
        index: "07",
        name: "Ramon Barredo",
        email: "info@mansmith.net",
        role: "Chief Alliance Strategist",
        cropClass: "ms-speaker-img is-r2-c3",
        delayStyle: "--sb-delay: 1s; --sb-dist: 60px;",
        inquiryTopic: "Speakers Bureau Inquiry: Ramon Barredo (Chief Alliance Strategist)",
    },
];

export class AboutPage extends Component {
    static template = "mansmith_v2.AboutPage";
    static props = {};

    setup() {
        this.store = useState(mansmithStore);
        this.institutionFacts = INSTITUTION_FACTS;
        this.methodologyItems = METHODOLOGY_DESIGN_ITEMS;
        this.visionMissionPillars = VISION_MISSION_PILLARS;
        this.coreValues = CORE_VALUES;
        this.partners = MANAGING_PARTNERS;
        this.speakers = SPEAKERS_BUREAU;
        this.photoUrl = "/mansmith_v2/static/src/img/about_workshop_collage.png";
        this.partnersPhotoUrl = "/mansmith_v2/static/src/img/about_partners_portraits.png";
        this.speakersPhotoUrl = "/mansmith_v2/static/src/img/about_speakers_portraits.png";

        this.sbShowcaseRef = useRef("sbShowcase");
        this.sbTrackRef = useRef("sbTrack");

        this.state = useState({
            imageError: false,
            speakersInView: false,
            sbDragging: false,
            sbCanScrollPrev: false,
            sbCanScrollNext: true,
            sbProgressPct: 45,
        });

        this._sbObserver = null;
        this._sbFallbackTimer = null;
        this._sbMomentum = createHorizontalMomentumController(
            () => this.sbTrackRef.el,
            {
                onDragStateChange: (dragging) => {
                    this.state.sbDragging = dragging;
                },
                onMetricsSync: () => this.onSbScroll(),
            }
        );

        onMounted(() => {
            this._initSpeakersReveal();
            this.onSbScroll();
        });

        onWillUnmount(() => {
            this._sbMomentum.destroy();
            if (this._sbObserver) {
                this._sbObserver.disconnect();
                this._sbObserver = null;
            }
            if (this._sbFallbackTimer) {
                window.clearTimeout(this._sbFallbackTimer);
                this._sbFallbackTimer = null;
            }
        });
    }

    _initSpeakersReveal() {
        const el = this.sbShowcaseRef.el;
        if (!el) {
            this.state.speakersInView = true;
            return;
        }
        if (typeof IntersectionObserver === "undefined") {
            this.state.speakersInView = true;
            return;
        }
        this._sbObserver = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) {
                        this.state.speakersInView = true;
                        if (this._sbObserver) {
                            this._sbObserver.disconnect();
                            this._sbObserver = null;
                        }
                        break;
                    }
                }
            },
            { rootMargin: "0px 0px -80px 0px", threshold: 0.05 }
        );
        this._sbObserver.observe(el);

        this._sbFallbackTimer = window.setTimeout(() => {
            const rect = el.getBoundingClientRect();
            if (rect.top < window.innerHeight + 120) {
                this.state.speakersInView = true;
            }
        }, 450);
    }

    onSbScroll() {
        const track = this.sbTrackRef.el;
        if (!track) return;
        const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
        const cur = track.scrollLeft;
        this.state.sbCanScrollPrev = cur > 8;
        this.state.sbCanScrollNext = maxScroll > 8 && cur < maxScroll - 8;
        if (maxScroll <= 0) {
            this.state.sbProgressPct = 100;
        } else {
            const ratio = Math.min(1, Math.max(0, cur / maxScroll));
            this.state.sbProgressPct = Math.round(28 + ratio * 72);
        }
    }

    onScrollSpeakers(dir) {
        const track = this.sbTrackRef.el;
        if (!track) return;
        const card = track.querySelector(".ms-sb-card");
        const step = card ? card.getBoundingClientRect().width + 36 : track.clientWidth * 0.72;
        this._sbMomentum.scrollByDelta(dir * step, 460);
    }

    onSbPointerDown(ev) {
        this._sbMomentum.onPointerDown(ev);
    }

    onSbPointerMove(ev) {
        this._sbMomentum.onPointerMove(ev);
    }

    onSbPointerUp(ev) {
        this._sbMomentum.onPointerUp(ev);
    }

    onSbPointerCancel(ev) {
        this._sbMomentum.onPointerCancel(ev);
    }

    onImageError() {
        this.state.imageError = true;
    }

    onBackHome() {
        this.store.openPage("home", "top");
    }

    onOpenWhoWeArePage() {
        this.store.openPage("who-we-are");
    }

    onContactDesk(topic) {
        if (this._sbMomentum.wasRecentlyDragged()) return;
        this.store.jumpToInquiry(
            typeof topic === "string" && topic
                ? topic
                : "In-House Training & Consultancy Inquiry"
        );
    }
}

