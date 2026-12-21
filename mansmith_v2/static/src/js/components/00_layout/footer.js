import { Component, onWillUnmount, useState } from "../../core/ui_runtime.js";
import { ASSET_URLS } from "../../data/mansmith_catalog.js";
import { mansmithStore } from "../../services/mansmith_store_service.js";

const QUICK_LINKS = [
    { label: "Home", targetId: "top" },
    { label: "Featured Events", targetId: "featured-events" },
    { label: "Courses Offered", targetId: "courses" },
    { label: "Articles", targetId: "testimonials" },
];

const COMPANY_LINKS = [
    { label: "About Us", page: "about", targetId: "about-us" },
    { label: "Conferences", page: "conferences", targetId: "conferences" },
    { label: "Awards", page: "awards", targetId: "awards" },
    { label: "Training Group", targetId: "training-group" },
    { label: "Partners", targetId: "partners" },
];

const SOCIAL_ITEMS = [
    {
        id: "facebook",
        label: "Follow Mansmith on Facebook",
        handle: "Mansmith and Fielders, Inc.",
        href: "https://www.facebook.com/MansmithAndFielders/",
    },
    {
        id: "linkedin",
        label: "Follow Mansmith on LinkedIn",
        handle: "Mansmith and Fielders, Inc.",
        href: "https://www.linkedin.com/company/mansmith-and-fielders",
    },
    {
        id: "youtube",
        label: "Follow Mansmith on YouTube",
        handle: "@MansmithandFieldersInc",
        href: "https://www.youtube.com/@MansmithandFieldersInc",
    },
    {
        id: "instagram",
        label: "Follow Mansmith on Instagram",
        handle: "@mansmithandfielders",
        href: "https://www.instagram.com/mansmithandfielders/",
    },
];

export class FooterCinema extends Component {
    static template = "mansmith_v2.FooterCinema";
    static props = {};

    setup() {
        this.store = useState(mansmithStore);
        this.logoUrl = ASSET_URLS.logo;
        this.quickLinks = QUICK_LINKS;
        this.companyLinks = COMPANY_LINKS;
        this.socialItems = SOCIAL_ITEMS;

        this._copiedTimer = null;

        this.state = useState({
            copiedLabel: "",
        });

        onWillUnmount(() => {
            if (this._copiedTimer) window.clearTimeout(this._copiedTimer);
        });
    }

    onNavLinkClick(target) {
        if (target && typeof target === "object" && target.page) {
            this.store.openPage(target.page);
            return;
        }
        const targetId = typeof target === "string" ? target : target?.targetId;
        this.store.scrollToSection(targetId);
    }

    onOpenPrivacy() {
        this.store.privacyOpen = true;
    }

    onOpenPrivacyPage() {
        this.store.openPage("privacy");
    }

    async onSocialClick(item) {
        try {
            await navigator.clipboard?.writeText(item.handle);
        } catch {
            // Clipboard access may be unavailable in restricted contexts
        }
        this.state.copiedLabel = item.handle;
        if (this._copiedTimer) {
            window.clearTimeout(this._copiedTimer);
        }
        this._copiedTimer = window.setTimeout(() => {
            this.state.copiedLabel = "";
            this._copiedTimer = null;
        }, 2000);
    }
}

