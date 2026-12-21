import { Component, onMounted, onWillUnmount, useRef, useState } from "../../core/ui_runtime.js";
import { TESTIMONIALS_DATA } from "../../data/mansmith_catalog.js";
import { mansmithStore } from "../../services/mansmith_store_service.js";
import { getInitials } from "../../services/motion_utils.js";

const QUICK_PATHWAYS = [
    { label: "Conferences", page: "conferences", path: "#conferences" },
    { label: "Awards", page: "awards", path: "#awards" },
    { label: "Public Seminars", page: "events", path: "#public-seminars" },
    { label: "In-House", page: "in-house", path: "#in-house" },
    { label: "Books", page: "books", path: "#books" },
];

const CRUISE_SPEED_PX_PER_SEC = 54;

function damp(current, target, lambda, dt) {
    return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export class Testimonials3D extends Component {
    static template = "mansmith_v2.Testimonials3D";
    static props = {
        showQuickDock: { type: Boolean, optional: true },
    };

    setup() {
        this.reducedMotion =
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        this.state = useState({
            activeIndex: 0,
        });

        this.testimonials = TESTIMONIALS_DATA;
        this.quickPathways = QUICK_PATHWAYS;
        this.viewportRef = useRef("viewport");
        this.trackRef = useRef("track");

        this.trackItems = [];
        for (let copy = 0; copy < 3; copy++) {
            for (let i = 0; i < this.testimonials.length; i++) {
                const item = this.testimonials[i];
                this.trackItems.push({
                    ...item,
                    sourceIndex: i,
                    trackKey: `${copy}-${item.id}`,
                    isClone: copy !== 1,
                });
            }
        }

        this._viewportWidth = 0;
        this._cardWidth = 600;
        this._stride = 624;
        this._setWidth = this._stride * this.testimonials.length;
        this._centerOffset0 = 0;

        this._scrollPos = 0;
        this._targetScrollPos = null;
        this._currentSpeed = 0;
        this._pauseUntil = 0;

        this._isHovered = false;
        this._isFocused = false;
        this._isVisible = true;
        this._isDragging = false;
        this._dragPointerId = null;
        this._dragStartX = 0;
        this._dragStartY = 0;
        this._dragStartScroll = 0;
        this._dragSamples = [];
        this._glideVelocity = 0;
        this._suppressCardClick = false;

        this._rafId = 0;
        this._lastFrameTime = 0;
        this._resizeObserver = null;
        this._intersectionObserver = null;

        onMounted(() => {
            this._measureTrack(true);
            this._applyTrackTransform();

            const viewport = this.viewportRef.el;
            if (viewport && typeof ResizeObserver !== "undefined") {
                this._resizeObserver = new ResizeObserver(() => {
                    const prevIdx = this.state.activeIndex;
                    const wasTargeting = this._targetScrollPos !== null;
                    this._measureTrack(false);
                    if (this.reducedMotion || wasTargeting) {
                        this._scrollPos = prevIdx * this._stride;
                        this._targetScrollPos = null;
                    }
                    this._applyTrackTransform();
                });
                this._resizeObserver.observe(viewport);
            }

            if (viewport && typeof IntersectionObserver !== "undefined") {
                this._intersectionObserver = new IntersectionObserver(
                    (entries) => {
                        const entry = entries[0];
                        if (!entry) return;
                        this._isVisible = entry.isIntersecting;
                        if (this._isVisible) {
                            this._ensureLoopRunning();
                        } else {
                            this._stopLoop();
                        }
                    },
                    { threshold: 0.02 }
                );
                this._intersectionObserver.observe(viewport);
            }

            this._ensureLoopRunning();
        });

        onWillUnmount(() => {
            this._stopLoop();
            if (this._resizeObserver) {
                this._resizeObserver.disconnect();
                this._resizeObserver = null;
            }
            if (this._intersectionObserver) {
                this._intersectionObserver.disconnect();
                this._intersectionObserver = null;
            }
        });
    }

    get showQuickDock() {
        return this.props.showQuickDock !== false;
    }

    get counterLabel() {
        return `${String(this.state.activeIndex + 1).padStart(2, "0")} / ${String(
            this.testimonials.length
        ).padStart(2, "0")}`;
    }

    getInitials(name) {
        return getInitials(name);
    }

    _measureTrack(resetScroll) {
        const viewport = this.viewportRef.el;
        const track = this.trackRef.el;
        if (!viewport || !track) return;

        const cards = track.children;
        const count = this.testimonials.length;
        const firstCard = cards[0];
        const secondCard = cards[1];
        if (!firstCard) return;

        this._viewportWidth = viewport.clientWidth;
        this._cardWidth = firstCard.offsetWidth || 600;
        this._stride = secondCard
            ? Math.max(1, secondCard.offsetLeft - firstCard.offsetLeft)
            : this._cardWidth + 24;
        this._setWidth = this._stride * count;
        this._centerOffset0 =
            this._viewportWidth * 0.5 - (count * this._stride + this._cardWidth * 0.5);

        if (resetScroll) {
            this._scrollPos = 0;
        } else if (this._setWidth > 0) {
            this._scrollPos = ((this._scrollPos % this._setWidth) + this._setWidth) % this._setWidth;
        }
    }

    _normalizeScroll() {
        if (this._setWidth <= 0) return;
        while (this._scrollPos >= this._setWidth) {
            this._scrollPos -= this._setWidth;
            if (this._targetScrollPos !== null) {
                this._targetScrollPos -= this._setWidth;
            }
        }
        while (this._scrollPos < 0) {
            this._scrollPos += this._setWidth;
            if (this._targetScrollPos !== null) {
                this._targetScrollPos += this._setWidth;
            }
        }
    }

    _syncActiveIndex() {
        if (this._stride <= 0) return;
        const count = this.testimonials.length;
        const nearest = ((Math.round(this._scrollPos / this._stride) % count) + count) % count;
        if (nearest !== this.state.activeIndex) {
            this.state.activeIndex = nearest;
        }
    }

    _applyTrackTransform() {
        const track = this.trackRef.el;
        if (!track) return;
        const tx = this._centerOffset0 - this._scrollPos;
        track.style.transform = `translate3d(${tx.toFixed(2)}px, 0, 0)`;
    }

    _ensureLoopRunning() {
        if (this._rafId || this.reducedMotion || !this._isVisible) return;
        this._lastFrameTime = performance.now();
        const step = (now) => {
            if (!this._isVisible || this.reducedMotion) {
                this._rafId = 0;
                return;
            }
            const dt = Math.min(0.05, Math.max(0.001, (now - this._lastFrameTime) / 1000));
            this._lastFrameTime = now;

            if (!this._isDragging) {
                if (this._targetScrollPos !== null) {
                    this._scrollPos = damp(this._scrollPos, this._targetScrollPos, 9.5, dt);
                    this._currentSpeed = 0;
                    this._glideVelocity = 0;
                    if (Math.abs(this._targetScrollPos - this._scrollPos) < 0.6) {
                        this._scrollPos = this._targetScrollPos;
                        this._targetScrollPos = null;
                        this._pauseUntil = now + 2600;
                    }
                } else if (Math.abs(this._glideVelocity) > 8) {
                    this._scrollPos += this._glideVelocity * dt;
                    this._glideVelocity *= Math.exp(-4.8 * dt);
                    this._currentSpeed = 0;
                    if (Math.abs(this._glideVelocity) <= 8) {
                        this._glideVelocity = 0;
                        this._pauseUntil = now + 1800;
                    }
                } else {
                    this._glideVelocity = 0;
                    const shouldPause =
                        this._isHovered || this._isFocused || now < this._pauseUntil;
                    const targetSpeed = shouldPause ? 0 : CRUISE_SPEED_PX_PER_SEC;
                    this._currentSpeed = damp(this._currentSpeed, targetSpeed, 5.2, dt);
                    if (Math.abs(this._currentSpeed) > 0.1) {
                        this._scrollPos += this._currentSpeed * dt;
                    }
                }
            }

            this._normalizeScroll();
            this._syncActiveIndex();
            this._applyTrackTransform();

            this._rafId = window.requestAnimationFrame(step);
        };
        this._rafId = window.requestAnimationFrame(step);
    }

    _stopLoop() {
        if (this._rafId) {
            window.cancelAnimationFrame(this._rafId);
            this._rafId = 0;
        }
    }

    _glideToTarget(targetPos, pauseMs = 2600) {
        this._glideVelocity = 0;
        if (this.reducedMotion) {
            this._scrollPos = targetPos;
            this._targetScrollPos = null;
            this._normalizeScroll();
            this._syncActiveIndex();
            this._applyTrackTransform();
            return;
        }
        this._targetScrollPos = targetPos;
        this._currentSpeed = 0;
        this._pauseUntil = performance.now() + pauseMs;
        this._ensureLoopRunning();
    }

    onPrev() {
        const count = this.testimonials.length;
        if (this._setWidth <= 0) return;
        const base = this._targetScrollPos !== null ? this._targetScrollPos : this._scrollPos;
        const prevIdx = (this.state.activeIndex - 1 + count) % count;
        const desired = prevIdx * this._stride;
        let delta = (((base - desired) % this._setWidth) + this._setWidth) % this._setWidth;
        if (delta < 8) delta += this._stride;
        this._glideToTarget(base - delta);
    }

    onNext() {
        const count = this.testimonials.length;
        if (this._setWidth <= 0) return;
        const base = this._targetScrollPos !== null ? this._targetScrollPos : this._scrollPos;
        const nextIdx = (this.state.activeIndex + 1) % count;
        const desired = nextIdx * this._stride;
        let delta = (((desired - base) % this._setWidth) + this._setWidth) % this._setWidth;
        if (delta < 8) delta += this._stride;
        this._glideToTarget(base + delta);
    }

    onSelectCard(idx) {
        if (this._suppressCardClick) {
            this._suppressCardClick = false;
            return;
        }
        if (this._setWidth <= 0) return;
        const desired = idx * this._stride;
        let diff = (((desired - this._scrollPos) % this._setWidth) + this._setWidth) % this._setWidth;
        if (diff > this._setWidth * 0.5) diff -= this._setWidth;
        this._glideToTarget(this._scrollPos + diff);
    }

    onCarouselMouseEnter() {
        this._isHovered = true;
    }

    onCarouselMouseLeave() {
        this._isHovered = false;
    }

    onCarouselFocusIn() {
        this._isFocused = true;
    }

    onCarouselFocusOut(ev) {
        const viewport = this.viewportRef.el;
        if (viewport && ev.relatedTarget && viewport.contains(ev.relatedTarget)) {
            return;
        }
        this._isFocused = false;
    }

    onStageKeyDown(ev) {
        if (ev.key === "ArrowLeft") {
            ev.preventDefault();
            this.onPrev();
        } else if (ev.key === "ArrowRight") {
            ev.preventDefault();
            this.onNext();
        }
    }

    onPointerDown(ev) {
        if (ev.pointerType === "mouse" && ev.button !== 0) return;
        if (ev.target && ev.target.closest("a, button")) return;
        this._isDragging = true;
        this._dragPointerId = ev.pointerId;
        this._targetScrollPos = null;
        this._currentSpeed = 0;
        this._glideVelocity = 0;
        this._dragStartX = ev.clientX;
        this._dragStartY = ev.clientY;
        this._dragStartScroll = this._scrollPos;
        this._dragSamples = [{ x: ev.clientX, t: performance.now() }];
        this._suppressCardClick = false;
        this.viewportRef.el?.classList.add("is-dragging");
        try {
            this.viewportRef.el?.setPointerCapture?.(ev.pointerId);
        } catch {
            /* ignore */
        }
    }

    onPointerMove(ev) {
        if (!this._isDragging || ev.pointerId !== this._dragPointerId) return;
        const dx = ev.clientX - this._dragStartX;
        const dy = ev.clientY - this._dragStartY;
        if (!this._suppressCardClick && Math.abs(dx) > 6 && Math.abs(dx) >= Math.abs(dy)) {
            this._suppressCardClick = true;
        }
        this._scrollPos = this._dragStartScroll - dx;
        const now = performance.now();
        this._dragSamples.push({ x: ev.clientX, t: now });
        while (this._dragSamples.length > 2 && now - this._dragSamples[0].t > 95) {
            this._dragSamples.shift();
        }
        this._normalizeScroll();
        this._syncActiveIndex();
        this._applyTrackTransform();
    }

    onPointerUp(ev) {
        if (!this._isDragging || ev.pointerId !== this._dragPointerId) return;
        this._isDragging = false;
        this.viewportRef.el?.classList.remove("is-dragging");
        try {
            if (this.viewportRef.el?.hasPointerCapture?.(ev.pointerId)) {
                this.viewportRef.el.releasePointerCapture(ev.pointerId);
            }
        } catch {
            /* ignore */
        }

        const dx = ev.clientX - this._dragStartX;
        if (Math.abs(dx) > 24) {
            this._suppressCardClick = true;
        }

        let releaseVelocity = 0;
        if (!this.reducedMotion && this._dragSamples.length >= 2) {
            const first = this._dragSamples[0];
            const last = this._dragSamples[this._dragSamples.length - 1];
            const dt = (last.t - first.t) / 1000;
            if (dt > 0.008 && dt < 0.16) {
                releaseVelocity = Math.max(-2200, Math.min(2200, -(last.x - first.x) / dt));
            }
        }

        this._dragPointerId = null;
        this._dragSamples = [];

        if (Math.abs(releaseVelocity) > 85) {
            this._glideVelocity = releaseVelocity;
            this._pauseUntil = performance.now() + 2600;
        } else {
            this._pauseUntil = performance.now() + 2200;
        }
        this._ensureLoopRunning();
    }

    onPointerCancel(ev) {
        if (!this._isDragging) return;
        this._isDragging = false;
        this.viewportRef.el?.classList.remove("is-dragging");
        try {
            if (ev?.pointerId != null && this.viewportRef.el?.hasPointerCapture?.(ev.pointerId)) {
                this.viewportRef.el.releasePointerCapture(ev.pointerId);
            }
        } catch {
            /* ignore */
        }
        this._dragPointerId = null;
        this._dragSamples = [];
        this._pauseUntil = performance.now() + 1500;
    }

    onCarouselWheel(ev) {
        const delta = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.shiftKey ? ev.deltaY : 0;
        if (!delta) return;
        ev.preventDefault();
        this._targetScrollPos = null;
        this._currentSpeed = 0;
        if (this.reducedMotion) {
            this._scrollPos += delta;
            this._normalizeScroll();
            this._syncActiveIndex();
            this._applyTrackTransform();
        } else {
            this._glideVelocity = Math.max(-2200, Math.min(2200, this._glideVelocity + delta * 5.2));
            this._ensureLoopRunning();
        }
        this._pauseUntil = performance.now() + 2200;
    }

    jumpTo(link) {
        if (link && typeof link === "object" && link.page) {
            mansmithStore.openPage(link.page, null, link.path || null);
            return;
        }
        const targetId = typeof link === "string" ? link : link?.targetId;
        mansmithStore.scrollToSection(targetId);
    }
}

