import { Component, useRef, useState } from "../../core/ui_runtime.js";
import { ASSET_URLS } from "../../data/mansmith_catalog.js";
import { mansmithStore } from "../../services/mansmith_store_service.js";

const SHOPEE_STORE_URL =
    "https://shopee.ph/search?keyword=Mansmith%20and%20Fielders%20Books";

const COLLECTION_HIGHLIGHTS = [
    {
        label: "Marketing",
        titles: "Principles & Practices in Marketing · The 8 P's of Marketing",
    },
    {
        label: "Sales & Trade",
        titles: "Key Account Management · Trade Marketing · Distributor Management",
    },
    {
        label: "Innovation",
        titles: "The Mavericks · The Rainmakers · Marketing Breakthroughs",
    },
    {
        label: "Entrepreneurship",
        titles: "RISING · The WE Entrepreneur · Entrepreneurship",
    },
];

export class PublicationsShowcase extends Component {
    static template = "mansmith_v2.PublicationsShowcase";
    static props = {
        inquiryUrl: { type: String, optional: true },
    };

    setup() {
        this.frameRef = useRef("galleryFrame");
        this.store = useState(mansmithStore);
        this.collectionHighlights = COLLECTION_HIGHLIGHTS;
        this.booksImageUrl = ASSET_URLS.booksTote;
        this.shopeeStoreUrl = SHOPEE_STORE_URL;

        this.reducedMotion =
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        this.state = useState({
            imageFailed: false,
            tiltRx: 0,
            tiltRy: 0,
            auraX: 0,
            auraY: 0,
        });
    }

    get galleryFrameStyle() {
        if (this.reducedMotion) return "";
        return `transform: perspective(1200px) rotateX(${this.state.tiltRx}deg) rotateY(${this.state.tiltRy}deg);`;
    }

    get auraStyle() {
        if (this.reducedMotion) return "";
        return `transform: translate3d(${this.state.auraX}px, ${this.state.auraY}px, 0);`;
    }

    onImageError() {
        this.state.imageFailed = true;
    }

    onMouseMove(ev) {
        if (this.reducedMotion) return;
        const rect = ev.currentTarget.getBoundingClientRect();
        const nx = ((ev.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
        const ny = ((ev.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
        this.state.tiltRx = (-ny * 3).toFixed(2);
        this.state.tiltRy = (nx * 4).toFixed(2);
        this.state.auraX = Math.round(nx * 26);
        this.state.auraY = Math.round(ny * 16);
    }

    onMouseLeave() {
        this.state.tiltRx = 0;
        this.state.tiltRy = 0;
        this.state.auraX = 0;
        this.state.auraY = 0;
    }

    onOpenBookStore() {
        this.store.openBookStore();
    }

    onBulkOrdersClick() {
        const inquiriesEl = document.getElementById("inquiries");
        if (inquiriesEl) {
            this.store.jumpToInquiry("Mansmith Mentor Books (Bulk / Corporate Order)");
        } else if (this.props.inquiryUrl) {
            window.location.assign(this.props.inquiryUrl);
        }
    }
}

