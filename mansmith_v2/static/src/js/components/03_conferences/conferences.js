import { Component, useRef, useState } from "../../core/ui_runtime.js";
import { CONFERENCES_CATALOG } from "../../data/mansmith_catalog.js";
import { mansmithStore } from "../../services/mansmith_store_service.js";

const SUMMIT_TRACKS = [
    { id: "all", label: "All Summits (6)" },
    { id: "executive", label: "C-Suite & Innovation" },
    { id: "commercial", label: "Brand & Sales" },
    { id: "emerging", label: "Youth & MSMEs" },
];

const CORE_SUMMITS = [
    {
        id: "conf-market-masters",
        index: "01",
        logoKey: "market-masters",
        trackId: "executive",
        kicker: "C-Suite · Premier Marketing Assembly",
        title: "Mansmith Market Masters Conference",
        detail:
            "The Mansmith Market Masters Conference is the premier event for powerful C-Suite executives, acting as the year's greatest marketing assembly. It explores the newest tactics and trends with an unmatched speaker lineup, providing a thorough understanding of the changing market environment.",
        audience: "CEOs, Presidents, CMOs & Senior Leaders",
    },
    {
        id: "conf-innovation-summit",
        index: "02",
        logoKey: "innovation",
        trackId: "executive",
        kicker: "Innovation Awardees · Breakthrough Ideas",
        title: "Mansmith Innovation Awards and Summit",
        detail:
            "Furthermore, the Mansmith Innovation Awards and Summit are a focal point since they highlight innovative perspectives from the distinguished Innovation Awardees. This conference feature honors and shares innovative concepts that upend conventional wisdom in the field.",
        audience: "Founders, Product Innovators & Strategy Leads",
    },
    {
        id: "conf-brand-summit",
        index: "03",
        logoKey: "brand-summit",
        trackId: "commercial",
        kicker: "Brand Builders · Creative Forum",
        title: "Mansmith Brand Summit",
        detail:
            "Mansmith Brand Summit offers a special forum for rockstar brand builders to exchange views and experiences, resulting in a mingling of ideas that promotes creativity in brand development.",
        audience: "Brand Directors, Marketers & Category Stewards",
    },
    {
        id: "conf-sales-summit",
        index: "04",
        logoKey: "sales-summit",
        trackId: "commercial",
        kicker: "Business Executives · Sales Tactics",
        title: "Mansmith Sales Summit",
        detail:
            "With a wide spectrum of business executives in attendance, the Mansmith Sales Summit provides attendees with a comprehensive grasp of sales views and priceless insights to improve their sales tactics.",
        audience: "VP Sales, National Sales & Trade Leads",
    },
    {
        id: "conf-ymma-summit",
        index: "05",
        logoKey: "ymma-summit",
        trackId: "emerging",
        kicker: "Up-and-Coming Talent · New Viewpoints",
        title: "Young Market Masters Summit",
        detail:
            "The Young Market Masters Summit infuses the conference with a dose of youthful energy and innovative ideas by showcasing up-and-coming talent and new viewpoints.",
        audience: "Rising Brand Leaders & Next-Gen Marketers",
    },
    {
        id: "conf-day8-msme",
        index: "06",
        logoKey: "day8-msme",
        trackId: "emerging",
        kicker: "MSMEs & Entrepreneurs · Powered by Mansmith",
        title: "Day8 Entrep Summit",
        detail:
            "The Day8 Entrep Summit, powered by Mansmith, offers MSMEs and entrepreneurs a dedicated area and the knowledge and resources they need to successfully navigate the complex world of entrepreneurship.",
        audience: "MSME Founders & Growing Entrepreneurs",
    },
];

const SUMMIT_CARDS = [
    {
        id: "card-market-masters",
        indexLabel: "01",
        catalogId: "conf-market-masters",
        logoKey: "market-masters",
        title: "Mansmith Market Masters Conference",
        caption: "High-powered C-Suite executive in 1 Marketing Conference of the year",
    },
    {
        id: "card-innovation",
        indexLabel: "02",
        catalogId: "conf-innovation-summit",
        logoKey: "innovation",
        title: "Mansmith Innovation Summit",
        caption: "Innovative insights from the Mansmith Innovation Awardees",
    },
    {
        id: "card-brand-summit",
        indexLabel: "03",
        catalogId: "conf-brand-summit",
        logoKey: "brand-summit",
        title: "Brand Summit",
        caption: "Insights from world-class brand builders",
    },
    {
        id: "card-sales-summit",
        indexLabel: "04",
        catalogId: "conf-sales-summit",
        logoKey: "sales-summit",
        title: "Sales Summit",
        caption: "Different Sales Perspectives from industry leaders",
    },
    {
        id: "card-b2b-summit",
        indexLabel: "05",
        catalogId: "conf-b2b-summit",
        logoKey: "b2b-summit",
        title: "Mansmith B2B Summit",
        caption: "Strategies and secrets to developing successful B2B marketing and engagements",
    },
    {
        id: "card-ymma-summit",
        indexLabel: "06",
        catalogId: "conf-ymma-summit",
        logoKey: "ymma-summit",
        title: "Young Market Masters Summit",
        caption: "New Insights from the Young Market Masters Awardees",
    },
    {
        id: "card-day8-msme",
        indexLabel: "07",
        catalogId: "conf-day8-msme",
        logoKey: "day8-msme",
        title: "Day 8 MSME Summit",
        caption: "Powered by Mansmith for MSMEs & Entrepreneurs",
    },
    {
        id: "card-senseitional",
        indexLabel: "08",
        catalogId: "conf-senseitional",
        logoKey: "senseitional",
        title: "Senseitional Student Summit",
        caption: "Powered by Mansmith for HS, College Students, Faculty & Parents",
    },
];

export class ConferencesPage extends Component {
    static template = "mansmith_v2.ConferencesPage";
    static props = {};

    setup() {
        this.store = useState(mansmithStore);
        this.tracks = SUMMIT_TRACKS;
        this.coreSummits = CORE_SUMMITS;
        this.summitCards = SUMMIT_CARDS;

        this.cfStageRef = useRef("cfStage");

        this.state = useState({
            activeTrack: "all",
            activeSummitIndex: 0,
            moveDir: 1,
            isDragging: false,
            swapTick: 0,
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

    _computeInitialMotion(active) {
        const total = this.summitCards.length;
        return this.summitCards.map((_, index) => {
            const raw = (((index - active) % total) + total) % total;
            const offset = raw > 4 ? raw - total : raw;
            return {
                offset,
                enterDir: 0,
                enterTick: 0,
            };
        });
    }

    _advanceCoverflow(nextIndex, dir) {
        const total = this.summitCards.length;
        const prevMotion = this._cardMotion;
        this._cardMotion = this.summitCards.map((_, index) => {
            const prevOffset = prevMotion[index].offset;
            const prevDist = Math.abs(prevOffset);
            const raw = (((index - nextIndex) % total) + total) % total;
            let offset = raw > 4 ? raw - total : raw;

            if (offset === 4) {
                if (prevOffset < 0) {
                    offset = -4;
                } else if (prevOffset > 0) {
                    offset = 4;
                } else {
                    offset = dir >= 0 ? -4 : 4;
                }
            }

            const dist = Math.abs(offset);
            let enterDir = 0;
            if (dist <= 3) {
                const wrappedFromHidden = prevDist === 4;
                const wrappedAcrossStage = Math.abs(offset - prevOffset) > 3;
                if (wrappedFromHidden || wrappedAcrossStage) {
                    if (offset > 0) {
                        enterDir = 1;
                    } else if (offset < 0) {
                        enterDir = -1;
                    } else {
                        enterDir = dir >= 0 ? 1 : -1;
                    }
                }
            }

            return {
                offset,
                enterDir,
                enterTick: enterDir !== 0 ? this.state.swapTick + 1 : prevMotion[index].enterTick,
            };
        });

        this.state.moveDir = dir >= 0 ? 1 : -1;
        this.state.activeSummitIndex = nextIndex;
        this.state.swapTick += 1;
    }

    get filteredSummits() {
        if (this.state.activeTrack === "all") {
            return this.coreSummits;
        }
        return this.coreSummits.filter((s) => s.trackId === this.state.activeTrack);
    }

    get activeSummitCard() {
        return this.summitCards[this.state.activeSummitIndex] || this.summitCards[0];
    }

    get activeSummitStepLabel() {
        const cur = String(this.state.activeSummitIndex + 1).padStart(2, "0");
        const total = String(this.summitCards.length).padStart(2, "0");
        return `${cur} / ${total}`;
    }

    get activeDetailsClass() {
        const dirClass = this.state.moveDir < 0 ? "is-dir-prev" : "is-dir-next";
        return `ms-cf-details-swap ${dirClass}`;
    }

    get coverflowCards() {
        return this.summitCards.map((card, index) => {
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
                isHidden: dist === 4,
                cardClass: `ms-cf-card is-offset-${offset} is-dist-${dist}${
                    offset === 0 ? " is-center" : ""
                }${enterClass}`,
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
                this.onNextSummit();
            } else {
                this.onPrevSummit();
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
            this.onNextSummit();
        } else {
            this.onPrevSummit();
        }
    }

    onPrevSummit() {
        const total = this.summitCards.length;
        const nextIndex = (this.state.activeSummitIndex - 1 + total) % total;
        this._advanceCoverflow(nextIndex, -1);
    }

    onNextSummit() {
        const total = this.summitCards.length;
        const nextIndex = (this.state.activeSummitIndex + 1) % total;
        this._advanceCoverflow(nextIndex, 1);
    }

    onSelectSummitSlot(slot) {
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

    onJumpSummit(index) {
        if (index === this.state.activeSummitIndex) return;
        const total = this.summitCards.length;
        const raw = (((index - this.state.activeSummitIndex) % total) + total) % total;
        const signed = raw > total / 2 ? raw - total : raw;
        const dir = signed >= 0 ? 1 : -1;
        this._advanceCoverflow(index, dir);
    }

    onCarouselKeyDown(ev) {
        if (ev.key === "ArrowLeft") {
            ev.preventDefault();
            this.onPrevSummit();
        } else if (ev.key === "ArrowRight") {
            ev.preventDefault();
            this.onNextSummit();
        }
    }

    onLearnMore(catalogId) {
        const entry = CONFERENCES_CATALOG.find((c) => c.id === catalogId);
        if (entry) {
            this.store.openConference(entry);
        }
    }
}

