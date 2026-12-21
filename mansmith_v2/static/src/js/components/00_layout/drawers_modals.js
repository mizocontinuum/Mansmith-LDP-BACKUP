import { Component, onMounted, onWillUnmount, useEffect, useRef, useState } from "../../core/ui_runtime.js";
import {
    AWARD_PROGRAMS,
    BOOKS_ECOMMERCE_CATALOG,
    CONFERENCES_CATALOG,
    formatPhp,
    SEMINAR_PROGRAMS,
    TRAINING_GROUP_DIVISIONS,
} from "../../data/mansmith_catalog.js";
import { mansmithStore } from "../../services/mansmith_store_service.js";
import { setScrollLock, smoothScrollToY } from "../../services/motion_utils.js";

export class DrawersAndModals extends Component {
    static template = "mansmith_v2.DrawersAndModals";
    static props = {};

    setup() {
        this.store = useState(mansmithStore);
        this.searchInputRef = useRef("searchInput");
        this.state = useState({
            showTop: false,
            delegateEmail: "",
            checkoutSubmitting: false,
            orderPlaced: false,
            orderReference: "",
            checkoutError: "",
            checkoutInvalid: false,
            nameInput: this.store.memberName || "",
            emailInput: this.store.memberEmail || "",
            passwordInput: "",
            showPassword: false,
            authMode: "signin", // "signin" | "signup" | "reset" | "passkey"
            resetSent: false,
            accountError: "",
            accountInvalidField: "",
            searchQuery: "",
        });

        useEffect(
            () => {
                setScrollLock("drawers-modals", this.hasOpenOverlay);
            },
            () => [this.hasOpenOverlay]
        );

        useEffect(
            () => {
                if (this.store.searchOpen) {
                    window.requestAnimationFrame(() => {
                        this.searchInputRef.el?.focus();
                    });
                }
            },
            () => [this.store.searchOpen]
        );

        this._onScroll = () => {
            this.state.showTop = window.scrollY > 520;
        };

        this._onKeyDown = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                this.store.searchOpen = !this.store.searchOpen;
            } else if (e.key === "Escape") {
                this.state.orderPlaced = false;
                this.state.checkoutInvalid = false;
                this.state.checkoutError = "";
                this.state.accountError = "";
                this.state.accountInvalidField = "";
                this.state.resetSent = false;
                this.state.showPassword = false;
                this.state.authMode = "signin";
                this.store.closeAllModals();
            }
        };

        onMounted(() => {
            window.addEventListener("scroll", this._onScroll, { passive: true });
            window.addEventListener("keydown", this._onKeyDown);
            this._onScroll();
        });

        onWillUnmount(() => {
            window.removeEventListener("scroll", this._onScroll);
            window.removeEventListener("keydown", this._onKeyDown);
            setScrollLock("drawers-modals", false);
        });
    }

    get hasOpenOverlay() {
        return Boolean(
            this.store.outlineProgram ||
                this.store.cartOpen ||
                this.store.accountOpen ||
                this.store.privacyOpen ||
                this.store.activeConference ||
                this.store.activeAward ||
                this.store.scholarOpen ||
                this.store.activeDivision ||
                this.store.searchOpen
        );
    }

    get hasLargeGroup() {
        return this.store.cartItems.some(
            (i) => i.kind === "seminar" && i.quantity >= 5
        );
    }

    get matchingPrograms() {
        const q = this.state.searchQuery.trim().toLowerCase();
        const catalog =
            Array.isArray(this.store.programsCatalog) && this.store.programsCatalog.length > 0
                ? this.store.programsCatalog
                : SEMINAR_PROGRAMS;
        return catalog.filter(
            (p) =>
                !q ||
                p.title.toLowerCase().includes(q) ||
                p.subtitle.toLowerCase().includes(q) ||
                p.faculty.toLowerCase().includes(q)
        ).slice(0, 3);
    }

    get matchingConferences() {
        const q = this.state.searchQuery.trim().toLowerCase();
        return CONFERENCES_CATALOG.filter(
            (c) =>
                !q ||
                c.title.toLowerCase().includes(q) ||
                c.tagline.toLowerCase().includes(q) ||
                c.categoryLabel.toLowerCase().includes(q)
        ).slice(0, 3);
    }

    get matchingAwards() {
        const q = this.state.searchQuery.trim().toLowerCase();
        const catalog =
            Array.isArray(this.store.awardsCatalog) && this.store.awardsCatalog.length > 0
                ? this.store.awardsCatalog
                : AWARD_PROGRAMS;
        return catalog.filter(
            (aw) =>
                !q ||
                aw.name.toLowerCase().includes(q) ||
                aw.acronym.toLowerCase().includes(q) ||
                aw.tagline.toLowerCase().includes(q)
        ).slice(0, 3);
    }

    get matchingDivisions() {
        const q = this.state.searchQuery.trim().toLowerCase();
        return TRAINING_GROUP_DIVISIONS.filter(
            (d) =>
                !q ||
                d.name.toLowerCase().includes(q) ||
                d.tagline.toLowerCase().includes(q) ||
                d.shortLabel.toLowerCase().includes(q)
        ).slice(0, 3);
    }

    get matchingBooks() {
        const q = this.state.searchQuery.trim().toLowerCase();
        return BOOKS_ECOMMERCE_CATALOG.filter(
            (b) =>
                !q ||
                b.title.toLowerCase().includes(q) ||
                b.subtitle.toLowerCase().includes(q) ||
                b.author.toLowerCase().includes(q) ||
                b.category.toLowerCase().includes(q)
        ).slice(0, 3);
    }

    get totalSearchMatches() {
        return (
            this.matchingPrograms.length +
            this.matchingBooks.length +
            this.matchingConferences.length +
            this.matchingAwards.length +
            this.matchingDivisions.length
        );
    }

    formatPrice(amount) {
        return formatPhp(amount);
    }

    getDivisionBorderStyle(division) {
        return `background: linear-gradient(90deg, ${division.accentFrom}, ${division.accentTo});`;
    }

    onScrollTop() {
        smoothScrollToY(0, 620);
    }

    onOpenBagFromToast() {
        this.store.dismissToast();
        this.store.cartOpen = true;
    }

    onCloseOutline() {
        this.store.outlineProgramId = null;
    }

    onReserveFromOutline(program) {
        if (program) {
            this.store.addProgram(program);
        }
        this.store.outlineProgramId = null;
    }

    onCloseCart() {
        this.state.orderPlaced = false;
        this.store.cartOpen = false;
    }

    onBrowseSeminarsFromBag() {
        this.onCloseCart();
        this.store.openPage("home", "featured-events");
    }

    onBrowseBooksFromBag() {
        this.onCloseCart();
        this.store.openBookStore();
    }

    onCheckoutEmailInput() {
        if (this.state.checkoutInvalid) {
            this.state.checkoutInvalid = false;
            this.state.checkoutError = "";
        }
    }

    async onCheckoutSubmit() {
        const trimmed = this.state.delegateEmail.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
            this.state.checkoutInvalid = true;
            this.state.checkoutError =
                "Enter a valid email address for booking confirmation.";
            return;
        }
        this.state.checkoutInvalid = false;
        this.state.checkoutError = "";
        this.state.checkoutSubmitting = true;
        const res = await this.store.submitReservation(trimmed);
        this.state.checkoutSubmitting = false;
        if (res && res.ok) {
            this.state.orderReference = res.reference || "";
            this.state.orderPlaced = true;
        } else {
            this.state.checkoutInvalid = true;
            this.state.checkoutError =
                (res && res.error) || "Unable to complete reservation.";
        }
    }

    get accountModalEyebrow() {
        if (this.store.isSignedIn) return "Executive Member";
        if (this.state.authMode === "signup") return "Mansmith Delegate Portal";
        if (this.state.authMode === "reset") return "Account Recovery";
        if (this.state.authMode === "passkey") return "Passwordless Sign In";
        return "Mansmith Delegate Portal";
    }

    get accountModalTitle() {
        if (this.store.isSignedIn) return "Executive Member Profile";
        if (this.state.authMode === "signup") return "Create your account";
        if (this.state.authMode === "reset") return "Reset your password";
        if (this.state.authMode === "passkey") return "Sign in with a Passkey";
        return "Sign in to Mansmith";
    }

    get memberInitials() {
        const raw = (this.store.memberName || this.store.memberEmail || "M").trim();
        const parts = raw.split(/\s+/).filter(Boolean);
        if (parts.length >= 2) {
            return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
        }
        return raw.slice(0, 2).toUpperCase();
    }

    _deriveDisplayName(email) {
        const local = (email || "").split("@")[0] || "Member";
        return local
            .split(/[._-]+/)
            .filter(Boolean)
            .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
            .join(" ") || "Executive Member";
    }

    onCloseAccount() {
        this.state.accountError = "";
        this.state.accountInvalidField = "";
        this.state.resetSent = false;
        this.state.showPassword = false;
        this.state.authMode = "signin";
        this.store.accountOpen = false;
    }

    onAccountFieldInput(field) {
        if (this.state.accountInvalidField === field) {
            this.state.accountInvalidField = "";
            this.state.accountError = "";
        } else if (this.state.accountError) {
            this.state.accountError = "";
        }
    }

    onTogglePasswordVisibility() {
        this.state.showPassword = !this.state.showPassword;
    }

    onSetAuthMode(mode) {
        this.state.authMode = mode;
        this.state.accountError = "";
        this.state.accountInvalidField = "";
        this.state.resetSent = false;
        this.state.showPassword = false;
    }

    onSubmitAccount() {
        const email = this.state.emailInput.trim();
        const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

        if (this.state.authMode === "reset") {
            if (!emailValid) {
                this.state.accountInvalidField = "email";
                this.state.accountError = "Please enter a valid email address.";
                return;
            }
            this.state.accountInvalidField = "";
            this.state.accountError = "";
            this.state.resetSent = true;
            return;
        }

        if (this.state.authMode === "passkey") {
            if (!emailValid) {
                this.state.accountInvalidField = "email";
                this.state.accountError = "Enter your account email to continue with a passkey.";
                return;
            }
            this.state.accountInvalidField = "";
            this.state.accountError = "";
            const displayName = this.state.nameInput.trim() || this._deriveDisplayName(email);
            this.store.signIn(displayName, email);
            this.state.passwordInput = "";
            this.state.authMode = "signin";
            this.store.accountOpen = false;
            return;
        }

        if (this.state.authMode === "signup") {
            if (!this.state.nameInput.trim()) {
                this.state.accountInvalidField = "name";
                this.state.accountError = "Please enter your full name.";
                return;
            }
            if (!emailValid) {
                this.state.accountInvalidField = "email";
                this.state.accountError = "Please enter a valid email address.";
                return;
            }
            if (this.state.passwordInput.length < 6) {
                this.state.accountInvalidField = "password";
                this.state.accountError = "Password must be at least 6 characters.";
                return;
            }
            this.state.accountInvalidField = "";
            this.state.accountError = "";
            this.store.signIn(this.state.nameInput.trim(), email);
            this.state.passwordInput = "";
            this.state.showPassword = false;
            this.state.authMode = "signin";
            this.store.accountOpen = false;
            return;
        }

        if (!emailValid) {
            this.state.accountInvalidField = "email";
            this.state.accountError = "Please enter a valid email address.";
            return;
        }
        if (!this.state.passwordInput) {
            this.state.accountInvalidField = "password";
            this.state.accountError = "Please enter your password.";
            return;
        }

        this.state.accountInvalidField = "";
        this.state.accountError = "";
        const displayName = this.state.nameInput.trim() || this._deriveDisplayName(email);
        this.store.signIn(displayName, email);
        this.state.passwordInput = "";
        this.state.showPassword = false;
        this.store.accountOpen = false;
    }

    onSignOut() {
        this.store.signOut();
        this.state.passwordInput = "";
        this.state.showPassword = false;
        this.state.authMode = "signin";
        this.state.accountError = "";
        this.store.accountOpen = false;
    }

    onOpenBagFromAccount() {
        this.store.accountOpen = false;
        this.store.cartOpen = true;
    }

    onClosePrivacy() {
        this.store.privacyOpen = false;
    }

    onCloseConference() {
        this.store.activeConference = null;
    }

    onInquireConference(title) {
        this.store.activeConference = null;
        this.store.jumpToInquiry(`Conference Inquiry: ${title}`);
    }

    onViewForumsFromConference() {
        this.store.activeConference = null;
        this.store.scrollToSection("featured-events");
    }

    onCloseAward() {
        this.store.activeAward = null;
    }

    onInquireAward(name) {
        this.store.activeAward = null;
        this.store.jumpToInquiry(`Award Nomination Inquiry: ${name}`);
    }

    onViewConferencesFromAward() {
        this.store.activeAward = null;
        this.store.scrollToSection("conferences");
    }

    onCloseScholar() {
        this.store.scholarOpen = false;
    }

    onApplyScholar() {
        this.store.scholarOpen = false;
        this.store.jumpToInquiry("Mansmith Executive Scholar Program");
    }

    onViewScheduleFromScholar() {
        this.store.scholarOpen = false;
        this.store.scrollToSection("practice-events");
    }

    onCloseDivision() {
        this.store.activeDivision = null;
    }

    onInquireDivision(name) {
        this.store.activeDivision = null;
        this.store.jumpToInquiry(name);
    }

    onViewScheduleFromDivision() {
        this.store.activeDivision = null;
        this.store.scrollToSection("practice-events");
    }

    onCloseSearch() {
        this.store.searchOpen = false;
    }

    onClearSearch() {
        this.state.searchQuery = "";
        this.searchInputRef.el?.focus();
    }

    onSearchPickProgram(program) {
        this.store.searchOpen = false;
        this.store.openOutline(program.id);
    }

    onSearchPickConference(conf) {
        this.store.searchOpen = false;
        this.store.openConference(conf);
    }

    onSearchPickAward(award) {
        this.store.searchOpen = false;
        this.store.openAward(award);
    }

    onSearchPickDivision(division) {
        this.store.searchOpen = false;
        this.store.openDivision(division);
    }

    onSearchPickBook(book) {
        this.store.searchOpen = false;
        this.store.openBookStore(book.id);
    }
}

