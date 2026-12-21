import { Component, onMounted, onWillUnmount, useRef, useState } from "../../core/ui_runtime.js";
import { AWARD_PROGRAMS, CONFERENCES_CATALOG } from "../../data/mansmith_catalog.js";
import { mansmithStore } from "../../services/mansmith_store_service.js";
import { createHorizontalMomentumController } from "../../services/motion_utils.js";

const CONF_TRACKS = [
    "All",
    "Executive & Innovation",
    "Commercial & Brand",
    "MSME & Youth",
];

const AWARD_TRACKS = [
    "All",
    "Innovation & Sales",
    "Marketing & Mentorship",
    "Entrepreneurship",
];

export class ConferencesAwards extends Component {
    static template = "mansmith_v2.ConferencesAwards";
    static props = {};

    setup() {
        this.store = useState(mansmithStore);
        this.confTrackRef = useRef("confTrack");
        this.awardTrackRef = useRef("awardTrack");

        this.confTracks = CONF_TRACKS;
        this.awardTracks = AWARD_TRACKS;
        this.allConferences = CONFERENCES_CATALOG;
        this.allAwards = AWARD_PROGRAMS;

        this.state = useState({
            confTrack: "All",
            confScrollProgress: 0,
            confCanLeft: false,
            confCanRight: true,
            confDragging: false,
            confVisibleIndex: 1,

            awardTrack: "All",
            awardScrollProgress: 0,
            awardCanLeft: false,
            awardCanRight: true,
            awardDragging: false,
            awardVisibleIndex: 1,
        });

        this._confScrubbing = false;
        this._awardScrubbing = false;

        this._confMomentum = createHorizontalMomentumController(
            () => this.confTrackRef.el,
            {
                onDragStateChange: (dragging) => {
                    this.state.confDragging = dragging;
                },
                onMetricsSync: () => this.syncConfMetrics(),
            }
        );

        this._awardMomentum = createHorizontalMomentumController(
            () => this.awardTrackRef.el,
            {
                onDragStateChange: (dragging) => {
                    this.state.awardDragging = dragging;
                },
                onMetricsSync: () => this.syncAwardMetrics(),
            }
        );

        this._onResizeBound = () => {
            this.syncConfMetrics();
            this.syncAwardMetrics();
        };

        onMounted(() => {
            window.addEventListener("resize", this._onResizeBound, { passive: true });
            window.requestAnimationFrame(() => {
                this.syncConfMetrics();
                this.syncAwardMetrics();
            });
        });

        onWillUnmount(() => {
            window.removeEventListener("resize", this._onResizeBound);
            this._confMomentum.destroy();
            this._awardMomentum.destroy();
        });
    }

    get filteredConferences() {
        if (this.state.confTrack === "All") return this.allConferences;
        return this.allConferences.filter((c) => c.track === this.state.confTrack);
    }

    get filteredAwards() {
        if (this.state.awardTrack === "All") return this.allAwards;
        return this.allAwards.filter((a) => a.track === this.state.awardTrack);
    }

    get confFocusLabel() {
        return `Focus ${String(this.state.confVisibleIndex).padStart(2, "0")} / ${String(
            this.filteredConferences.length
        ).padStart(2, "0")}`;
    }

    get awardFocusLabel() {
        return `Focus ${String(this.state.awardVisibleIndex).padStart(2, "0")} / ${String(
            this.filteredAwards.length
        ).padStart(2, "0")}`;
    }

    get confThumbStyle() {
        const len = Math.max(1, this.filteredConferences.length);
        const w = Math.max(22, Math.min(100, Math.round((4 / len) * 100)));
        const left = this.state.confScrollProgress * (100 - w);
        return `width:${w}%;left:${left}%;`;
    }

    get awardThumbStyle() {
        const len = Math.max(1, this.filteredAwards.length);
        const w = Math.max(28, Math.min(100, Math.round((4 / len) * 100)));
        const left = this.state.awardScrollProgress * (100 - w);
        return `width:${w}%;left:${left}%;`;
    }

    syncConfMetrics() {
        const el = this.confTrackRef.el;
        if (!el) return;
        const maxScroll = el.scrollWidth - el.clientWidth;
        if (maxScroll <= 2) {
            this.state.confScrollProgress = 1;
            this.state.confCanLeft = false;
            this.state.confCanRight = false;
            this.state.confVisibleIndex = 1;
            return;
        }
        const current = el.scrollLeft;
        const ratio = Math.min(1, Math.max(0, current / maxScroll));
        this.state.confScrollProgress = ratio;
        this.state.confCanLeft = current > 8;
        this.state.confCanRight = current < maxScroll - 8;
        const count = this.filteredConferences.length;
        this.state.confVisibleIndex = Math.min(
            count,
            Math.max(1, Math.round(ratio * Math.max(0, count - 1)) + 1)
        );
    }

    syncAwardMetrics() {
        const el = this.awardTrackRef.el;
        if (!el) return;
        const maxScroll = el.scrollWidth - el.clientWidth;
        if (maxScroll <= 2) {
            this.state.awardScrollProgress = 1;
            this.state.awardCanLeft = false;
            this.state.awardCanRight = false;
            this.state.awardVisibleIndex = 1;
            return;
        }
        const current = el.scrollLeft;
        const ratio = Math.min(1, Math.max(0, current / maxScroll));
        this.state.awardScrollProgress = ratio;
        this.state.awardCanLeft = current > 8;
        this.state.awardCanRight = current < maxScroll - 8;
        const count = this.filteredAwards.length;
        this.state.awardVisibleIndex = Math.min(
            count,
            Math.max(1, Math.round(ratio * Math.max(0, count - 1)) + 1)
        );
    }

    setConfTrack(track) {
        this._confMomentum.stopAnimations();
        this.state.confTrack = track;
        const el = this.confTrackRef.el;
        if (el) el.scrollTo({ left: 0, behavior: "auto" });
        window.requestAnimationFrame(() => this.syncConfMetrics());
    }

    setAwardTrack(track) {
        this._awardMomentum.stopAnimations();
        this.state.awardTrack = track;
        const el = this.awardTrackRef.el;
        if (el) el.scrollTo({ left: 0, behavior: "auto" });
        window.requestAnimationFrame(() => this.syncAwardMetrics());
    }

    scrollConf(dir) {
        const el = this.confTrackRef.el;
        if (!el) return;
        const step = Math.max(300, Math.round(el.clientWidth * 0.72));
        this._confMomentum.scrollByDelta(dir * step, 460);
    }

    scrollAward(dir) {
        const el = this.awardTrackRef.el;
        if (!el) return;
        const step = Math.max(300, Math.round(el.clientWidth * 0.72));
        this._awardMomentum.scrollByDelta(dir * step, 460);
    }

    onConfScrubClick(ev) {
        const el = this.confTrackRef.el;
        if (!el) return;
        const rect = ev.currentTarget.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, (ev.clientX - rect.left) / Math.max(rect.width, 1)));
        this._confMomentum.scrollToLeft(ratio * (el.scrollWidth - el.clientWidth), 420);
    }

    onAwardScrubClick(ev) {
        const el = this.awardTrackRef.el;
        if (!el) return;
        const rect = ev.currentTarget.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, (ev.clientX - rect.left) / Math.max(rect.width, 1)));
        this._awardMomentum.scrollToLeft(ratio * (el.scrollWidth - el.clientWidth), 420);
    }

    onConfScrubPointerDown(ev) {
        if (ev.pointerType === "mouse" && ev.button !== 0) return;
        this._confScrubbing = true;
        ev.currentTarget.setPointerCapture?.(ev.pointerId);
        this.onConfScrubPointerMove(ev);
    }

    onConfScrubPointerMove(ev) {
        if (!this._confScrubbing || !this.confTrackRef.el) return;
        const rect = ev.currentTarget.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, (ev.clientX - rect.left) / Math.max(rect.width, 1)));
        const el = this.confTrackRef.el;
        el.scrollLeft = ratio * Math.max(0, el.scrollWidth - el.clientWidth);
        this.syncConfMetrics();
    }

    onConfScrubPointerUp(ev) {
        if (!this._confScrubbing) return;
        this._confScrubbing = false;
        ev.currentTarget.releasePointerCapture?.(ev.pointerId);
    }

    onAwardScrubPointerDown(ev) {
        if (ev.pointerType === "mouse" && ev.button !== 0) return;
        this._awardScrubbing = true;
        ev.currentTarget.setPointerCapture?.(ev.pointerId);
        this.onAwardScrubPointerMove(ev);
    }

    onAwardScrubPointerMove(ev) {
        if (!this._awardScrubbing || !this.awardTrackRef.el) return;
        const rect = ev.currentTarget.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, (ev.clientX - rect.left) / Math.max(rect.width, 1)));
        const el = this.awardTrackRef.el;
        el.scrollLeft = ratio * Math.max(0, el.scrollWidth - el.clientWidth);
        this.syncAwardMetrics();
    }

    onAwardScrubPointerUp(ev) {
        if (!this._awardScrubbing) return;
        this._awardScrubbing = false;
        ev.currentTarget.releasePointerCapture?.(ev.pointerId);
    }

    onConfPointerDown(ev) {
        this._confMomentum.onPointerDown(ev);
    }

    onConfPointerMove(ev) {
        this._confMomentum.onPointerMove(ev);
    }

    onConfPointerUp(ev) {
        this._confMomentum.onPointerUp(ev);
    }

    onConfPointerCancel(ev) {
        this._confMomentum.onPointerCancel(ev);
    }

    onAwardPointerDown(ev) {
        this._awardMomentum.onPointerDown(ev);
    }

    onAwardPointerMove(ev) {
        this._awardMomentum.onPointerMove(ev);
    }

    onAwardPointerUp(ev) {
        this._awardMomentum.onPointerUp(ev);
    }

    onAwardPointerCancel(ev) {
        this._awardMomentum.onPointerCancel(ev);
    }

    onSelectConference(conf) {
        if (this._confMomentum.wasRecentlyDragged()) return;
        this.store.openConference(conf);
    }

    onSelectAward(award) {
        if (this._awardMomentum.wasRecentlyDragged()) return;
        this.store.openAward(award);
    }
}

