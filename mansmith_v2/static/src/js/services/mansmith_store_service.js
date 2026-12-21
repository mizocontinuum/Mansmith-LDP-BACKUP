import { reactive } from "../core/ui_runtime.js";
import {
    AWARD_PROGRAMS,
    DEFAULT_EVENT_BANNER,
    IN_HOUSE_MODULES,
    SEMINAR_PROGRAMS,
} from "../data/mansmith_catalog.js";
import { smoothScrollToElement, smoothScrollToY } from "./motion_utils.js";

let toastTimerId = null;

const THEME_STORAGE_KEY = "mansmith_theme";
const INQUIRIES_STORAGE_KEY = "mansmith_inquiries_v1";
const RESERVATIONS_STORAGE_KEY = "mansmith_reservations_v1";
const SCHOLAR_APPLICATIONS_STORAGE_KEY = "mansmith_scholar_applications_v1";

const SECTION_TO_NAV = {
    top: "home",
    "featured-events": "home",
    testimonials: "articles",
    articles: "articles",
    conferences: "conferences",
    awards: "awards",
    courses: "home",
    "practice-events": "events",
    "training-group": "in-house",
    publications: "books",
    partners: "home",
    inquiries: "home",
};

const HOME_SECTION_HASHES = new Set([
    "featured-events",
    "testimonials",
    "courses",
    "practice-events",
    "training-group",
    "publications",
    "partners",
    "inquiries",
]);

function parseHashRoute(rawHash) {
    const hash = String(rawHash || "").toLowerCase().trim();
    if (!hash || hash === "#" || hash === "#home" || hash === "#top") {
        return { page: "home", sectionId: null };
    }
    if (hash === "#articles") {
        return { page: "home", sectionId: "testimonials" };
    }
    if (hash === "#about-us" || hash === "#about") {
        return { page: "about", sectionId: null };
    }
    if (hash === "#who-we-are" || hash === "#who-we-are-page") {
        return { page: "who-we-are", sectionId: null };
    }
    if (hash === "#conferences-page" || hash === "#conferences") {
        return { page: "conferences", sectionId: null };
    }
    if (hash === "#awards-page" || hash === "#awards") {
        return { page: "awards", sectionId: null };
    }
    if (
        hash === "#events-page" ||
        hash === "#events" ||
        hash === "#public-schedule" ||
        hash === "#public-seminars"
    ) {
        return { page: "events", sectionId: null };
    }
    if (hash === "#in-house-page" || hash === "#in-house" || hash === "#inhouse") {
        return { page: "in-house", sectionId: null };
    }
    if (hash === "#privacy-policy" || hash === "#privacy" || hash === "#privacy-page") {
        return { page: "privacy", sectionId: null };
    }
    if (hash === "#books" || hash === "#books-page" || hash === "#bookstore") {
        return { page: "books", sectionId: null };
    }
    if (
        hash === "#executive-scholar" ||
        hash === "#executive-scholar-page" ||
        hash === "#scholar"
    ) {
        return { page: "executive-scholar", sectionId: null, eventId: null };
    }
    const rawTrimmed = String(rawHash || "").trim();
    const eventMatch = rawTrimmed.match(/^#event\/([^/?#]+)/i);
    if (eventMatch && eventMatch[1]) {
        return {
            page: "event-detail",
            sectionId: null,
            eventId: decodeURIComponent(eventMatch[1]),
        };
    }
    const bare = hash.startsWith("#") ? hash.slice(1) : hash;
    if (HOME_SECTION_HASHES.has(bare)) {
        return { page: "home", sectionId: bare, eventId: null };
    }
    return { page: "home", sectionId: null, eventId: null };
}

function loadInitialRoute() {
    try {
        return parseHashRoute(window.location.hash);
    } catch {
        // Ignore location access restrictions
    }
    return { page: "home", sectionId: null };
}

function loadInitialTheme() {
    try {
        const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (saved === "dark" || saved === "light") {
            return saved;
        }
    } catch {
        // Ignore storage restrictions
    }
    return "dark";
}

function applyDocumentTheme(theme) {
    if (typeof document !== "undefined" && document.documentElement) {
        document.documentElement.dataset.msTheme = theme;
    }
}

function appendLocalRecord(storageKey, record) {
    try {
        const raw = window.localStorage.getItem(storageKey);
        const list = raw ? JSON.parse(raw) : [];
        const next = Array.isArray(list) ? list : [];
        next.push(record);
        window.localStorage.setItem(storageKey, JSON.stringify(next));
        return next.length;
    } catch {
        return 1;
    }
}

function buildReservationReference(seqNumber) {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `MS-${y}${m}${d}-${seqNumber}`;
}

function createMansmithStore() {
    const initialTheme = loadInitialTheme();
    const initialRoute = loadInitialRoute();
    const initialPage = initialRoute.page;
    applyDocumentTheme(initialTheme);

    const store = reactive({
        theme: initialTheme,
        cartItems: [],
        toastLabel: null,
        outlineProgramId: null,
        activeConference: null,
        activeAward: null,
        activeDivision: null,
        privacyOpen: false,
        scholarOpen: false,
        accountOpen: false,
        cartOpen: false,
        searchOpen: false,
        isSignedIn: false,
        memberName: "",
        memberEmail: "",
        inquiryTopic: "2026 Mansmith Prosperity Forum",
        inquiryRequestSeq: 0,
        activePage: initialPage,
        activeEventId: initialRoute.eventId || null,
        initialSectionId: initialRoute.sectionId,
        selectedBookId: null,
        activeNav:
            initialPage === "who-we-are"
                ? "about"
                : initialPage === "event-detail"
                  ? "events"
                  : initialPage === "executive-scholar"
                    ? "home"
                    : initialPage === "about" ||
                        initialPage === "conferences" ||
                        initialPage === "awards" ||
                        initialPage === "events" ||
                        initialPage === "in-house" ||
                        initialPage === "books" ||
                        initialPage === "privacy"
                      ? initialPage
                      : SECTION_TO_NAV[initialRoute.sectionId] || "home",
        programsCatalog: SEMINAR_PROGRAMS.map((p) => ({ ...p })),
        awardsCatalog: AWARD_PROGRAMS.map((a) => ({ ...a })),
        inHouseCatalog: IN_HOUSE_MODULES.map((m) => ({
            ...m,
            bullets: Array.isArray(m.bullets) ? [...m.bullets] : [],
        })),
        eventBanner: { ...DEFAULT_EVENT_BANNER },

        setTheme(mode) {
            const next = mode === "dark" ? "dark" : "light";
            store.theme = next;
            applyDocumentTheme(next);
            try {
                window.localStorage.setItem(THEME_STORAGE_KEY, next);
            } catch {
                // Ignore storage restrictions
            }
        },

        toggleTheme() {
            store.setTheme(store.theme === "light" ? "dark" : "light");
        },

        get bagCount() {
            return this.cartItems.reduce((total, item) => total + item.quantity, 0);
        },

        get cartQuantities() {
            const map = {};
            for (const item of this.cartItems) {
                map[item.id] = item.quantity;
            }
            return map;
        },

        get outlineProgram() {
            return (
                this.programsCatalog.find((p) => p.id === this.outlineProgramId) || null
            );
        },

        get cartSubtotal() {
            return this.cartItems.reduce(
                (sum, item) => sum + item.pricePhp * item.quantity,
                0
            );
        },

        showToast(label) {
            store.toastLabel = label;
            if (toastTimerId) {
                window.clearTimeout(toastTimerId);
            }
            toastTimerId = window.setTimeout(() => {
                store.toastLabel = null;
            }, 4000);
        },

        dismissToast() {
            if (toastTimerId) {
                window.clearTimeout(toastTimerId);
                toastTimerId = null;
            }
            store.toastLabel = null;
        },

        addCartItem(newItem, openDrawerImmediately = false, qtyToAdd = 1) {
            const count = Math.max(1, Number(qtyToAdd) || 1);
            const existing = store.cartItems.find((i) => i.id === newItem.id);
            if (existing) {
                existing.quantity += count;
            } else {
                store.cartItems.push({ ...newItem, quantity: count });
            }
            if (openDrawerImmediately) {
                store.cartOpen = true;
            } else {
                store.showToast(
                    count > 1 ? `${count}× ${newItem.title}` : newItem.title
                );
            }
        },

        addBook(book, quantity = 1, openDrawerImmediately = false) {
            store.addCartItem(
                {
                    id: book.id,
                    kind: "book",
                    title: book.title,
                    subtitle: `${book.author} · ${book.edition}`,
                    pricePhp: book.pricePhp,
                },
                openDrawerImmediately,
                quantity
            );
        },

        openBookStore(bookId = null) {
            if (bookId) {
                store.selectedBookId = bookId;
            }
            store.openPage("books");
        },

        reserveFeaturedEvent(ev) {
            store.addCartItem(
                {
                    id: ev.programId,
                    kind: "seminar",
                    title: ev.title,
                    subtitle: `${ev.dateLabel} · ${ev.formatLabel}`,
                    pricePhp: ev.pricePhp,
                },
                true
            );
        },

        addProgram(program) {
            if (!program || !program.id) {
                return;
            }
            store.addCartItem(
                {
                    id: program.id,
                    kind: "seminar",
                    title: program.title,
                    subtitle: `${program.dateLabel} · ${program.formatLabel}`,
                    pricePhp: program.pricePhp,
                },
                false
            );
        },

        updateQty(id, delta) {
            const item = store.cartItems.find((i) => i.id === id);
            if (!item) return;
            item.quantity += delta;
            if (item.quantity <= 0) {
                store.cartItems = store.cartItems.filter((i) => i.id !== id);
            }
        },

        removeCartItem(id) {
            store.cartItems = store.cartItems.filter((i) => i.id !== id);
        },

        clearCart() {
            store.cartItems = [];
        },

        openOutline(programId) {
            store.outlineProgramId = programId;
        },

        openConference(conf) {
            store.activeConference = conf;
        },

        openAward(award) {
            store.activeAward = award;
        },

        openDivision(division) {
            store.activeDivision = division;
        },

        openEventDetail(programId) {
            if (!programId) return;
            store.activeEventId = programId;
            store.openPage("event-detail", null, `#event/${encodeURIComponent(programId)}`);
        },

        openPage(page, sectionId = null, hashOverride = null, historyMode = "push") {
            const nextPage =
                page === "about"
                    ? "about"
                    : page === "who-we-are"
                      ? "who-we-are"
                      : page === "conferences"
                        ? "conferences"
                        : page === "awards"
                          ? "awards"
                          : page === "events"
                            ? "events"
                            : page === "event-detail"
                              ? "event-detail"
                              : page === "in-house"
                                ? "in-house"
                                : page === "books"
                                  ? "books"
                                  : page === "privacy"
                                    ? "privacy"
                                    : page === "executive-scholar"
                                      ? "executive-scholar"
                                      : "home";
            store.activePage = nextPage;
            store.initialSectionId = null;

            const updateHistoryHash = (nextHash) => {
                if (historyMode === "none" || !nextHash) return;
                try {
                    const curHash = window.location.hash || "";
                    if (historyMode === "push" && curHash !== nextHash) {
                        window.history?.pushState?.(null, "", nextHash);
                    } else {
                        window.history?.replaceState?.(null, "", nextHash);
                    }
                } catch {
                    // Ignore history restrictions
                }
            };

            if (
                nextPage === "about" ||
                nextPage === "who-we-are" ||
                nextPage === "conferences" ||
                nextPage === "awards" ||
                nextPage === "events" ||
                nextPage === "event-detail" ||
                nextPage === "in-house" ||
                nextPage === "books" ||
                nextPage === "privacy" ||
                nextPage === "executive-scholar"
            ) {
                store.activeNav =
                    nextPage === "who-we-are"
                        ? "about"
                        : nextPage === "event-detail"
                          ? "events"
                          : nextPage === "executive-scholar"
                            ? "home"
                            : nextPage;
                const defaultHash =
                    nextPage === "about"
                        ? "#about-us"
                        : nextPage === "who-we-are"
                          ? "#who-we-are"
                          : nextPage === "conferences"
                            ? "#conferences"
                            : nextPage === "awards"
                              ? "#awards"
                              : nextPage === "events"
                                ? "#public-schedule"
                                : nextPage === "event-detail"
                                  ? `#event/${encodeURIComponent(store.activeEventId || (store.programsCatalog[0] && store.programsCatalog[0].id) || "prog-consumer-behavior")}`
                                  : nextPage === "in-house"
                                    ? "#in-house"
                                    : nextPage === "books"
                                      ? "#books"
                                      : nextPage === "executive-scholar"
                                        ? "#executive-scholar"
                                        : "#privacy-policy";
                updateHistoryHash(hashOverride || defaultHash);
                smoothScrollToY(0, 560);
                return;
            }

            store.activeNav = SECTION_TO_NAV[sectionId] || "home";
            const nextHash =
                hashOverride ||
                (sectionId && sectionId !== "top" ? `#${sectionId}` : "#home");
            updateHistoryHash(nextHash);

            window.setTimeout(() => {
                if (!sectionId || sectionId === "top") {
                    smoothScrollToY(0, 560);
                    return;
                }
                const el = document.getElementById(sectionId);
                if (el) {
                    smoothScrollToElement(el, 74, 620);
                }
            }, 45);
        },

        syncFromLocationHash() {
            if (typeof window === "undefined") return;
            store.closeAllModals();
            const route = parseHashRoute(window.location.hash);
            if (route.page === "event-detail" && route.eventId) {
                store.activeEventId = route.eventId;
            }
            store.openPage(route.page, route.sectionId, null, "none");
        },

        jumpToInquiry(topic) {
            if (topic) {
                store.inquiryTopic = topic;
            }
            store.inquiryRequestSeq += 1;
            store.scrollToSection("inquiries");
        },

        scrollToSection(sectionId) {
            if (store.activePage !== "home") {
                store.openPage("home", sectionId);
                return;
            }
            store.activeNav = SECTION_TO_NAV[sectionId] || "home";
            try {
                const nextHash =
                    sectionId && sectionId !== "top" ? `#${sectionId}` : "#home";
                if (window.location.hash !== nextHash) {
                    window.history?.pushState?.(null, "", nextHash);
                }
            } catch {
                // Ignore history restrictions
            }
            if (!sectionId || sectionId === "top") {
                smoothScrollToY(0, 560);
                return;
            }
            const el = document.getElementById(sectionId);
            if (el) {
                smoothScrollToElement(el, 74, 620);
            }
        },

        closeAllModals() {
            store.outlineProgramId = null;
            store.activeConference = null;
            store.activeAward = null;
            store.activeDivision = null;
            store.privacyOpen = false;
            store.scholarOpen = false;
            store.accountOpen = false;
            store.cartOpen = false;
            store.searchOpen = false;
            store.dismissToast();
        },

        signIn(name, email) {
            store.memberName = name;
            store.memberEmail = email;
            store.isSignedIn = true;
        },

        signOut() {
            store.isSignedIn = false;
            store.memberName = "";
            store.memberEmail = "";
        },

        async submitInquiry(payload) {
            const name = String(payload?.name || "").trim();
            const email = String(payload?.email || "").trim();
            const message = String(payload?.message || "").trim();
            if (!name || !email || !message) {
                return { ok: false, error: "Name, email, and message are required." };
            }
            const record = {
                id: Date.now(),
                name,
                organization: String(payload?.organization || "").trim(),
                email,
                phone: String(payload?.phone || "").trim(),
                topic: String(payload?.topic || "General Inquiry").trim(),
                message,
                createdAt: new Date().toISOString(),
            };
            appendLocalRecord(INQUIRIES_STORAGE_KEY, record);
            return { ok: true, id: record.id };
        },

        async submitReservation(delegateEmail) {
            const email = String(delegateEmail || "").trim();
            if (!email) {
                return { ok: false, error: "A valid delegate email is required." };
            }
            const itemsSnapshot = store.cartItems.map((i) => ({ ...i }));
            if (itemsSnapshot.length === 0) {
                return { ok: false, error: "Your order bag is currently empty." };
            }
            const totalPhp = itemsSnapshot.reduce(
                (sum, item) => sum + Number(item.pricePhp || 0) * Number(item.quantity || 1),
                0
            );
            const seqNumber = appendLocalRecord(RESERVATIONS_STORAGE_KEY, {
                delegateEmail: email,
                items: itemsSnapshot,
                totalPhp,
                createdAt: new Date().toISOString(),
            });
            const reference = buildReservationReference(seqNumber);
            store.clearCart();
            return { ok: true, reference, totalPhp };
        },

        async submitScholarApplication(payload) {
            const firstName = String(payload?.firstName || "").trim();
            const lastName = String(payload?.lastName || "").trim();
            const position = String(payload?.position || "").trim();
            const company = String(payload?.company || "").trim();
            const mobile = String(payload?.mobile || "").trim();
            const companyEmail = String(payload?.companyEmail || "").trim();
            const specialization = String(payload?.specialization || "").trim();
            if (
                !firstName ||
                !lastName ||
                !position ||
                !company ||
                !mobile ||
                !companyEmail ||
                !specialization
            ) {
                return { ok: false, error: "Please complete all required fields." };
            }
            const record = {
                id: Date.now(),
                lastSeminar: String(payload?.lastSeminar || "").trim(),
                firstName,
                lastName,
                position,
                company,
                mobile,
                companyEmail,
                altEmail: String(payload?.altEmail || "").trim(),
                specialization,
                createdAt: new Date().toISOString(),
            };
            const seqNumber = appendLocalRecord(SCHOLAR_APPLICATIONS_STORAGE_KEY, record);
            const now = new Date();
            const y = now.getFullYear();
            const m = String(now.getMonth() + 1).padStart(2, "0");
            const d = String(now.getDate()).padStart(2, "0");
            const reference = `MES-${y}${m}${d}-${seqNumber}`;
            return { ok: true, reference, record };
        },
    });

    return store;
}

export const mansmithStore = createMansmithStore();
