import { Component, onMounted, onWillUnmount, useRef, useState } from "../../core/ui_runtime.js";
import { ASSET_URLS } from "../../data/mansmith_catalog.js";
import { mansmithStore } from "../../services/mansmith_store_service.js";

export class MansmithNavbar extends Component {
    static template = "mansmith_v2.Navbar";
    static props = {};

    setup() {
        this.navbarRootRef = useRef("navbarRoot");
        this.topBandRef = useRef("topBandRef");
        this.headerRef = useRef("headerRoot");
        this.store = useState(mansmithStore);
        this.logoUrl = ASSET_URLS.logo;

        this.state = useState({
            bannerVisible: true,
            activeNav: "home",
            mobileMenuOpen: false,
            isScrolled: false,
            isMobileStuck: false,
            navHeight: 62,
            mobileBandHeight: 64,
        });

        this.navItems = [
            { key: "home", label: "Home", targetId: "top", path: "#home" },
            { key: "about", label: "About Us", page: "about", path: "#about-us" },
            { key: "conferences", label: "Conferences", page: "conferences", path: "#conferences" },
            { key: "awards", label: "Awards", page: "awards", path: "#awards" },
            { key: "events", label: "Public Schedule", page: "events", path: "#public-schedule" },
            { key: "in-house", label: "In House", page: "in-house", path: "#in-house" },
            { key: "books", label: "Books", page: "books", path: "#books" },
            { key: "articles", label: "Articles", href: "https://josiahgo.com/" },
            { key: "privacy", label: "Privacy Policy", page: "privacy", path: "#privacy-policy" },
        ];

        this._manualNavLockUntil = 0;
        this._resizeObserver = null;
        this._topBandHeight = 0;

        this._measureLayout = () => {
            const topEl = this.topBandRef.el;
            const hdrEl = this.headerRef.el;
            if (topEl && !this.state.isMobileStuck) {
                this._topBandHeight = topEl.offsetHeight || 0;
                if (window.innerWidth < 1024 && this._topBandHeight > 0) {
                    this.state.mobileBandHeight = this._topBandHeight;
                }
            }
            if (hdrEl && hdrEl.offsetHeight > 0) {
                this.state.navHeight = hdrEl.offsetHeight;
            }
        };

        this._updateScrollState = () => {
            const isDesktop = window.innerWidth >= 1024;
            const y = window.scrollY || window.pageYOffset || 0;
            if (isDesktop) {
                if (!this._topBandHeight && this.topBandRef.el) {
                    this._topBandHeight = this.topBandRef.el.offsetHeight || 0;
                }
                const threshold = Math.max(1, this._topBandHeight);
                this.state.isScrolled = y >= threshold;
                this.state.isMobileStuck = false;
            } else {
                this.state.isScrolled = false;
                this.state.isMobileStuck = y > 4;
            }

            if (
                this.store.activePage === "about" ||
                this.store.activePage === "who-we-are" ||
                this.store.activePage === "conferences" ||
                this.store.activePage === "awards" ||
                this.store.activePage === "events" ||
                this.store.activePage === "in-house" ||
                this.store.activePage === "books" ||
                this.store.activePage === "privacy"
            ) {
                this.store.activeNav =
                    this.store.activePage === "who-we-are" ? "about" : this.store.activePage;
                return;
            }

            if (Date.now() >= this._manualNavLockUntil && y < 60) {
                this.store.activeNav = "home";
            }
        };

        this._onResize = () => {
            this._measureLayout();
            this._updateScrollState();
        };

        this._onKeyDown = (e) => {
            if (e.key === "Escape") {
                this.state.mobileMenuOpen = false;
            }
        };

        this._onDocMouseDown = (e) => {
            const root = this.navbarRootRef.el;
            if (root && !root.contains(e.target)) {
                this.state.mobileMenuOpen = false;
            }
        };

        onMounted(() => {
            document.addEventListener("keydown", this._onKeyDown);
            document.addEventListener("mousedown", this._onDocMouseDown);
            window.addEventListener("scroll", this._updateScrollState, { passive: true });
            window.addEventListener("resize", this._onResize, { passive: true });

            this._measureLayout();
            this._updateScrollState();

            if (typeof ResizeObserver !== "undefined") {
                this._resizeObserver = new ResizeObserver(() => {
                    this._measureLayout();
                    this._updateScrollState();
                });
                if (this.topBandRef.el) this._resizeObserver.observe(this.topBandRef.el);
                if (this.headerRef.el) this._resizeObserver.observe(this.headerRef.el);
            }
        });

        onWillUnmount(() => {
            document.removeEventListener("keydown", this._onKeyDown);
            document.removeEventListener("mousedown", this._onDocMouseDown);
            window.removeEventListener("scroll", this._updateScrollState);
            window.removeEventListener("resize", this._onResize);
            this._resizeObserver?.disconnect();
        });
    }

    get memberFirstName() {
        if (!this.store.isSignedIn || !this.store.memberName) return "Sign in";
        return this.store.memberName.split(" ")[0] || "Member";
    }

    get isLightMode() {
        return this.store.theme !== "dark";
    }

    get themeToggleLabel() {
        return this.isLightMode ? "Switch to dark mode" : "Switch to light mode";
    }

    get spacerStyle() {
        return `height: ${this.state.navHeight}px;`;
    }

    get mobileSpacerStyle() {
        return `height: ${this.state.mobileBandHeight}px;`;
    }

    isNavItemActive(item) {
        if (item.href) return false;
        if (this.store.activePage === "home") {
            return item.key === (this.store.activeNav || "home");
        }
        if (this.store.activePage === "who-we-are") {
            return item.key === "about";
        }
        return item.key === this.store.activePage;
    }

    getNavItemClass(item) {
        const classes = ["ms-nav-item"];
        if (item.featured) classes.push("is-featured");
        if (this.isNavItemActive(item)) classes.push("is-active");
        return classes.join(" ");
    }

    getMobileNavItemClass(item) {
        const classes = ["ms-mobile-nav-item"];
        if (item.featured) classes.push("is-featured");
        if (this.isNavItemActive(item)) classes.push("is-active");
        return classes.join(" ");
    }

    getNavHref(item) {
        if (item.href) return item.href;
        if (item.path) return item.path;
        return `#${String(item.label || item.key || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
    }

    onExternalNavClick() {
        this.state.mobileMenuOpen = false;
    }

    onNavClick(item) {
        if (item.page) {
            this.navigateToPage(item.page, item.path);
            return;
        }
        this.navigateTo(item.key, item.targetId, item.path);
    }

    navigateToPage(page, hashOverride = null) {
        this._manualNavLockUntil = Date.now() + 800;
        this.state.mobileMenuOpen = false;
        this.store.openPage(page, null, hashOverride);
    }

    navigateTo(key, sectionId, hashOverride = null) {
        this._manualNavLockUntil = Date.now() + 800;
        this.store.activeNav = key;
        this.state.mobileMenuOpen = false;
        this.store.openPage("home", sectionId, hashOverride);
    }

    onToggleMobileMenu() {
        this.state.mobileMenuOpen = !this.state.mobileMenuOpen;
    }

    onOpenSearch() {
        this.store.searchOpen = true;
    }

    onOpenCart() {
        this.store.cartOpen = true;
    }

    onOpenAccount() {
        this.store.accountOpen = true;
    }

    get activeBanner() {
        return this.store.eventBanner;
    }

    get bannerWhenLabel() {
        const banner = this.activeBanner || {};
        const start = String(banner.startLabel || "").trim();
        const end = String(banner.endLabel || "").trim();
        if (!start) return end;
        if (!end || start === end) return start;

        const [startDate, startTime] = start.split("·").map((s) => s.trim());
        const [endDate, endTime] = end.split("·").map((s) => s.trim());
        if (startDate && endDate && startDate === endDate && startTime && endTime) {
            return `${startDate} · ${startTime} – ${endTime}`;
        }
        return `${start} – ${end}`;
    }

    get isBannerOpen() {
        return Boolean(this.activeBanner?.enabled !== false && this.state.bannerVisible);
    }

    onBannerCta() {
        const banner = this.activeBanner;
        if (banner?.programId) {
            this.store.openOutline(banner.programId);
            return;
        }
        this.navigateTo("home", "featured-events");
    }

    onToggleBanner() {
        this.state.bannerVisible = !this.state.bannerVisible;
    }

    onToggleTheme() {
        this.store.toggleTheme();
    }
}

