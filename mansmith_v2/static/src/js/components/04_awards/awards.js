import { Component, useRef, useState } from "../../core/ui_runtime.js";
import { AWARD_PROGRAMS } from "../../data/mansmith_catalog.js";
import { mansmithStore } from "../../services/mansmith_store_service.js";

const AWARD_CATEGORIES = [
    { id: "all", label: "All Awards (5)" },
    { id: "innovation-sales", label: "Innovation & Sales" },
    { id: "marketing-mentorship", label: "Marketing & Mentorship" },
    { id: "entrepreneurship", label: "Entrepreneurship" },
];

const CORE_AWARDS = [
    {
        id: "award-innovation",
        index: "01",
        logoKey: "innovation",
        trackId: "innovation-sales",
        kicker: "Trailblazers · Domestic & Global Impact",
        title: "Mansmith Innovation Awards",
        audience: "Filipino Inventors & Breakthrough Innovators",
        detail:
            "Created to honor Filipino inventors and innovators whose breakthrough concepts transform industries both domestically and internationally. This award champions a culture where trailblazers are celebrated and inspired to push boundaries further.",
    },
    {
        id: "award-ymma",
        index: "02",
        logoKey: "ymma",
        trackId: "marketing-mentorship",
        kicker: "Emerging Leaders · Aged 35 & Under",
        title: "Mansmith Young Market Masters Awards (YMMA)",
        audience: "Digital Strategy, Marketing, Sales, Innovation & Entrepreneurship",
        detail:
            "Focused on rising leaders aged 35 and under, YMMA recognizes remarkable excellence across digital strategy, marketing, sales, innovation, and entrepreneurship. It serves as a beacon for emerging talent shaping the future direction of business.",
    },
    {
        id: "award-mmma",
        index: "03",
        logoKey: "mmma",
        trackId: "marketing-mentorship",
        kicker: "Senior Mentorship · Leadership Legacy",
        title: "Mansmith Market Masters Awards",
        audience: "Senior Marketers & Executive Mentors",
        detail:
            "Distinct from conventional corporate performance awards, the Market Masters Awards honor senior marketers for their noteworthy mentoring contributions—highlighting how seasoned guidance develops the next generation of marketing leaders.",
    },
    {
        id: "award-we",
        index: "04",
        logoKey: "we-awards",
        trackId: "entrepreneurship",
        kicker: "Purposeful Enterprise · Holistic Success",
        title: "The WE Awards",
        audience: "Accomplished Business Owners & Community Builders",
        detail:
            "The WE Awards honor accomplished business owners who harmoniously manage thriving enterprises alongside family stewardship and active community development, proving that commercial achievement and civic commitment coexist.",
    },
    {
        id: "award-sales-masters",
        index: "05",
        logoKey: "sales-masters",
        trackId: "innovation-sales",
        kicker: "Integrity & Excellence · Philippine Sales",
        title: "Mansmith Sales Masters Awards",
        audience: "Outstanding & Ethical Sales Professionals",
        detail:
            "Established to celebrate exemplary sales professionals who drive the industry forward, this platform amplifies inspiring commercial leaders who create positive economic impact while upholding the highest standards of integrity and ethics in the Philippines.",
    },
];

const AWARDS_SHEET_IMAGE_URL = "/mansmith_v2/static/src/img/awards_plaques_sheet.png";

const AWARD_SHOWCASE_DEFS = [
    {
        id: "cf-award-ymma",
        indexLabel: "01",
        catalogId: "award-ymma",
        logoKey: "ymma",
        cropClass: "is-ymma",
        caption:
            "Open for 35 years old and below who excel in marketing, sales and entrepreneurship.",
    },
    {
        id: "cf-award-innovation",
        indexLabel: "02",
        catalogId: "award-innovation",
        logoKey: "innovation",
        cropClass: "is-innovation",
        caption:
            "This award seeks to recognize Filipino innovators and inspire future innovators, and for both to be celebrated not just in the Philippines but also globally.",
    },
    {
        id: "cf-award-mmma",
        indexLabel: "03",
        catalogId: "award-mmma",
        logoKey: "mmma",
        cropClass: "is-mmma",
        caption:
            "First and only mentoring recognition for senior marketers, based not on corporate performance, but on mentoring of Mansmith YMMA Winners.",
    },
    {
        id: "cf-award-we",
        indexLabel: "04",
        catalogId: "award-we",
        logoKey: "we-awards",
        cropClass: "is-we-awards",
        caption:
            "For successful entrepreneurs who are able to balance business and family while leading or helping communities to thrive.",
    },
    {
        id: "cf-award-sales-masters",
        indexLabel: "05",
        catalogId: "award-sales-masters",
        logoKey: "sales-masters",
        cropClass: "is-sales-masters",
        caption:
            "The first-of-its-kind industry recognition honors sales professionals who aspire to drive the industry forward with integrity in the Philippines, inspiring networks along the way.",
    },
];

export class AwardsPage extends Component {
    static template = "mansmith_v2.AwardsPage";
    static props = {};

    setup() {
        this.store = useState(mansmithStore);
        this.tracks = AWARD_CATEGORIES;
        this.coreAwards = CORE_AWARDS;
        this.awardsSheetUrl = AWARDS_SHEET_IMAGE_URL;

        this.cfStageRef = useRef("cfStage");

        this.state = useState({
            activeTrack: "all",
            activeAwardIndex: 0,
            moveDir: 1,
            isDragging: false,
            swapTick: 0,
            failedImages: {},
        });

        this._drag = {
            active: false,
            dragging: false,
            pointerId: null,
            startX: 0,
            startY: 0,
            lastDx: 0,
        };
        this._dragJustFinished = false;
        this._wheelLockUntil = 0;

        this._cardMotion = this._computeInitialMotion(0);
    }

    _computeSignedOffset(index, active, total) {
        const half = Math.floor(total / 2);
        const raw = (((index - active) % total) + total) % total;
        return raw > half ? raw - total : raw;
    }

    _computeInitialMotion(active) {
        const total = this.awardCards.length;
        return this.awardCards.map((_, index) => ({
            offset: this._computeSignedOffset(index, active, total),
            enterDir: 0,
            enterTick: 0,
        }));
    }

    _advanceCoverflow(nextIndex, dir) {
        const total = this.awardCards.length;
        const half = Math.floor(total / 2);
        const prevMotion = this._cardMotion;
        this._cardMotion = this.awardCards.map((_, index) => {
            const prevOffset = prevMotion[index].offset;
            const offset = this._computeSignedOffset(index, nextIndex, total);
            const dist = Math.abs(offset);
            let enterDir = 0;
            if (dist <= 2 && Math.abs(offset - prevOffset) > half) {
                enterDir = offset > 0 ? 1 : offset < 0 ? -1 : dir >= 0 ? 1 : -1;
            }
            return {
                offset,
                enterDir,
                enterTick: enterDir !== 0 ? this.state.swapTick + 1 : prevMotion[index].enterTick,
            };
        });

        this.state.moveDir = dir >= 0 ? 1 : -1;
        this.state.activeAwardIndex = nextIndex;
        this.state.swapTick += 1;
    }

    get filteredAwards() {
        const list =
            this.state.activeTrack === "all"
                ? this.coreAwards
                : this.coreAwards.filter((a) => a.trackId === this.state.activeTrack);
        const oddCount = list.length % 2 === 1;
        return list.map((item, idx) => ({
            ...item,
            cardClass:
                oddCount && idx === list.length - 1
                    ? "ms-conf-card is-span-wide"
                    : "ms-conf-card",
        }));
    }

    get awardCards() {
        const catalog =
            Array.isArray(this.store.awardsCatalog) && this.store.awardsCatalog.length > 0
                ? this.store.awardsCatalog
                : AWARD_PROGRAMS;
        return AWARD_SHOWCASE_DEFS.map((def) => {
            const program = catalog.find((item) => item.id === def.catalogId) || {};
            return {
                ...def,
                title: program.name || "",
                acronym: program.acronym || "",
                caption: program.tagline || def.caption,
                logoAlt: `${program.name || "Mansmith Award"} official logo`,
            };
        });
    }

    get activeAwardCard() {
        return this.awardCards[this.state.activeAwardIndex] || this.awardCards[0];
    }

    get activeAwardStepLabel() {
        const cur = String(this.state.activeAwardIndex + 1).padStart(2, "0");
        const total = String(this.awardCards.length).padStart(2, "0");
        return `${cur} / ${total}`;
    }

    get activeDetailsClass() {
        const dirClass = this.state.moveDir < 0 ? "is-dir-prev" : "is-dir-next";
        return `ms-cf-details-swap ${dirClass}`;
    }

    get coverflowCards() {
        return this.awardCards.map((card, index) => {
            const motion = this._cardMotion[index];
            const { offset, enterDir } = motion;
            const dist = Math.abs(offset);
            let enterClass = "";
            if (enterDir > 0) {
                enterClass = " is-enter-right";
            } else if (enterDir < 0) {
                enterClass = " is-enter-left";
            }
            return {
                offset,
                dist,
                index,
                card,
                isCenter: offset === 0,
                isHidden: false,
                imageFailed: Boolean(this.state.failedImages[card.id]),
                cardClass: `ms-cf-card is-offset-${offset} is-dist-${dist}${
                    offset === 0 ? " is-center" : ""
                }${enterClass}`,
                imgClass: `ms-aw-logo-img ${card.cropClass}`,
            };
        });
    }

    onBackHome() {
        this.store.openPage("home", "top");
    }

    onSetTrack(trackId) {
        this.state.activeTrack = trackId;
    }

    _setStageDragX(px) {
        const el = this.cfStageRef.el;
        if (el) {
            el.style.setProperty("--cf-drag-x", `${px}px`);
        }
    }

    onCarouselPointerDown(ev) {
        if (ev.pointerType === "mouse" && ev.button !== 0) return;
        this._drag = {
            active: true,
            dragging: false,
            pointerId: ev.pointerId,
            startX: ev.clientX,
            startY: ev.clientY,
            lastDx: 0,
        };
    }

    onCarouselPointerMove(ev) {
        if (!this._drag.active || ev.pointerId !== this._drag.pointerId) return;
        const dx = ev.clientX - this._drag.startX;
        const dy = ev.clientY - this._drag.startY;
        this._drag.lastDx = dx;

        if (!this._drag.dragging) {
            if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.1) {
                this._drag.dragging = true;
                this.state.isDragging = true;
                try {
                    ev.currentTarget?.setPointerCapture?.(ev.pointerId);
                } catch (_err) {
                    /* ignore capture errors */
                }
            } else if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx) * 1.3) {
                this._drag.active = false;
                return;
            }
        }

        if (this._drag.dragging) {
            const clamped = Math.max(-108, Math.min(108, dx * 0.48));
            this._setStageDragX(Math.round(clamped));
        }
    }

    onCarouselPointerUp(ev) {
        if (!this._drag.active || ev.pointerId !== this._drag.pointerId) return;
        const dx = ev.clientX - this._drag.startX;
        const dy = ev.clientY - this._drag.startY;
        const wasDragging = this._drag.dragging;

        try {
            if (ev.currentTarget?.hasPointerCapture?.(ev.pointerId)) {
                ev.currentTarget.releasePointerCapture(ev.pointerId);
            }
        } catch (_err) {
            /* ignore release errors */
        }

        this._drag.active = false;
        this._drag.dragging = false;
        this.state.isDragging = false;
        this._setStageDragX(0);

        if (wasDragging || (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.15)) {
            this._dragJustFinished = true;
            setTimeout(() => {
                this._dragJustFinished = false;
            }, 80);

            if (dx < 0) {
                this.onNextAward();
            } else {
                this.onPrevAward();
            }
        }
    }

    onCarouselPointerCancel(ev) {
        if (!this._drag.active && !this.state.isDragging) return;
        if (this._drag.dragging && ev?.type === "mouseleave") return;
        try {
            if (ev?.pointerId != null && ev.currentTarget?.hasPointerCapture?.(ev.pointerId)) {
                ev.currentTarget.releasePointerCapture(ev.pointerId);
            }
        } catch (_err) {
            /* ignore release errors */
        }
        this._drag.active = false;
        this._drag.dragging = false;
        this.state.isDragging = false;
        this._setStageDragX(0);
    }

    onCarouselWheel(ev) {
        const horiz = Math.abs(ev.deltaX) > Math.abs(ev.deltaY)
            ? ev.deltaX
            : ev.shiftKey
              ? ev.deltaY
              : 0;
        if (Math.abs(horiz) < 12) return;
        ev.preventDefault();

        const now = Date.now();
        if (now < this._wheelLockUntil) return;
        this._wheelLockUntil = now + 320;

        if (horiz > 0) {
            this.onNextAward();
        } else {
            this.onPrevAward();
        }
    }

    onPrevAward() {
        const total = this.awardCards.length;
        const nextIndex = (this.state.activeAwardIndex - 1 + total) % total;
        this._advanceCoverflow(nextIndex, -1);
    }

    onNextAward() {
        const total = this.awardCards.length;
        const nextIndex = (this.state.activeAwardIndex + 1) % total;
        this._advanceCoverflow(nextIndex, 1);
    }

    onSelectAwardSlot(slot) {
        if (this._dragJustFinished) {
            this._dragJustFinished = false;
            return;
        }
        if (slot.isCenter) {
            this.onLearnMore(slot.card.catalogId);
            return;
        }
        const dir = slot.offset >= 0 ? 1 : -1;
        this._advanceCoverflow(slot.index, dir);
    }

    onJumpAward(index) {
        if (index === this.state.activeAwardIndex) return;
        const total = this.awardCards.length;
        const raw = (((index - this.state.activeAwardIndex) % total) + total) % total;
        const signed = raw > total / 2 ? raw - total : raw;
        const dir = signed >= 0 ? 1 : -1;
        this._advanceCoverflow(index, dir);
    }

    onCarouselKeyDown(ev) {
        if (ev.key === "ArrowLeft") {
            ev.preventDefault();
            this.onPrevAward();
        } else if (ev.key === "ArrowRight") {
            ev.preventDefault();
            this.onNextAward();
        }
    }

    onAwardLogoError(cardId) {
        this.state.failedImages[cardId] = true;
    }

    onLearnMore(catalogId) {
        const catalog =
            Array.isArray(this.store.awardsCatalog) && this.store.awardsCatalog.length > 0
                ? this.store.awardsCatalog
                : AWARD_PROGRAMS;
        const entry = catalog.find((a) => a.id === catalogId);
        if (entry) {
            this.store.openAward(entry);
        }
    }
}

