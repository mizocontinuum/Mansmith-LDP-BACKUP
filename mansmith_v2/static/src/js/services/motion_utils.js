function prefersReducedMotion() {
    return (
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
}

let activeScrollRafId = 0;
let activeScrollCleanup = null;

function cancelActivePageScroll() {
    if (activeScrollRafId) {
        window.cancelAnimationFrame(activeScrollRafId);
        activeScrollRafId = 0;
    }
    if (activeScrollCleanup) {
        activeScrollCleanup();
        activeScrollCleanup = null;
    }
}

function easeOutQuart(t) {
    return 1 - Math.pow(1 - t, 4);
}

function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Smoothly scrolls the window to `targetY` with user-input interruption support.
 */
export function smoothScrollToY(targetY, duration = 620) {
    if (typeof window === "undefined") return;
    const clampedTarget = Math.max(
        0,
        Math.min(
            targetY,
            Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
        )
    );
    const startY = window.scrollY || window.pageYOffset || 0;
    const distance = clampedTarget - startY;

    cancelActivePageScroll();

    if (Math.abs(distance) < 2 || prefersReducedMotion()) {
        window.scrollTo({ top: clampedTarget, behavior: "auto" });
        return;
    }

    const adaptiveDuration = Math.min(
        780,
        Math.max(360, Math.round(duration * (0.55 + Math.min(1, Math.abs(distance) / 1800) * 0.45)))
    );
    const startTime = performance.now();

    const interrupt = () => {
        cancelActivePageScroll();
    };
    window.addEventListener("wheel", interrupt, { passive: true, once: true });
    window.addEventListener("touchstart", interrupt, { passive: true, once: true });
    window.addEventListener("keydown", interrupt, { passive: true, once: true });

    activeScrollCleanup = () => {
        window.removeEventListener("wheel", interrupt);
        window.removeEventListener("touchstart", interrupt);
        window.removeEventListener("keydown", interrupt);
    };

    const tick = (now) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / adaptiveDuration);
        const eased = easeInOutCubic(progress);
        window.scrollTo({ top: startY + distance * eased, behavior: "auto" });

        if (progress < 1) {
            activeScrollRafId = window.requestAnimationFrame(tick);
        } else {
            cancelActivePageScroll();
        }
    };

    activeScrollRafId = window.requestAnimationFrame(tick);
}

/**
 * Smoothly scrolls to a DOM element accounting for sticky header offset.
 */
export function smoothScrollToElement(el, topOffset = 78, duration = 640) {
    if (!el || typeof window === "undefined") return;
    const rect = el.getBoundingClientRect();
    const currentY = window.scrollY || window.pageYOffset || 0;
    const targetY = Math.max(0, currentY + rect.top - topOffset);
    smoothScrollToY(targetY, duration);
}

/**
 * Attaches smooth pointer-drag + throw-velocity inertia scrolling + eased step scrolling
 * to a horizontal overflow track element.
 */
export function createHorizontalMomentumController(getTrackEl, options = {}) {
    const dragThreshold = options.dragThreshold ?? 6;
    const frictionLambda = options.frictionLambda ?? 5.4;
    const dragClass = options.dragClass || "is-dragging";

    const drag = {
        active: false,
        dragging: false,
        pointerId: null,
        startX: 0,
        startY: 0,
        startScrollLeft: 0,
        samples: [],
    };

    let glideRafId = 0;
    let stepRafId = 0;
    let velocityPxPerSec = 0;
    let lastTime = 0;
    let justDragged = false;
    let justDraggedTimer = 0;

    function stopGlide() {
        if (glideRafId) {
            window.cancelAnimationFrame(glideRafId);
            glideRafId = 0;
        }
        velocityPxPerSec = 0;
    }

    function stopStep() {
        if (stepRafId) {
            window.cancelAnimationFrame(stepRafId);
            stepRafId = 0;
        }
    }

    function setDraggingVisual(active) {
        const track = getTrackEl();
        if (track) {
            track.classList.toggle(dragClass, Boolean(active));
        }
        options.onDragStateChange?.(Boolean(active));
    }

    function startGlide(initialVelocity) {
        stopGlide();
        const track = getTrackEl();
        if (!track || prefersReducedMotion() || Math.abs(initialVelocity) < 85) {
            setDraggingVisual(false);
            options.onMetricsSync?.();
            return;
        }

        velocityPxPerSec = Math.max(-2400, Math.min(2400, initialVelocity));
        lastTime = performance.now();
        setDraggingVisual(true);

        const step = (now) => {
            const el = getTrackEl();
            if (!el) {
                stopGlide();
                setDraggingVisual(false);
                return;
            }
            const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
            lastTime = now;

            const prevLeft = el.scrollLeft;
            const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
            const nextLeft = Math.max(0, Math.min(maxScroll, prevLeft + velocityPxPerSec * dt));
            el.scrollLeft = nextLeft;
            options.onMetricsSync?.();

            velocityPxPerSec *= Math.exp(-frictionLambda * dt);

            const hitBoundary =
                (nextLeft <= 0 && velocityPxPerSec < 0) ||
                (nextLeft >= maxScroll && velocityPxPerSec > 0);

            if (Math.abs(velocityPxPerSec) < 22 || hitBoundary) {
                stopGlide();
                setDraggingVisual(false);
                options.onMetricsSync?.();
                return;
            }
            glideRafId = window.requestAnimationFrame(step);
        };

        glideRafId = window.requestAnimationFrame(step);
    }

    function scrollToLeft(targetLeft, duration = 480) {
        const track = getTrackEl();
        if (!track) return;
        stopGlide();
        stopStep();

        const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
        const clamped = Math.max(0, Math.min(maxScroll, targetLeft));
        const startLeft = track.scrollLeft;
        const distance = clamped - startLeft;

        if (Math.abs(distance) < 1 || prefersReducedMotion()) {
            track.scrollLeft = clamped;
            options.onMetricsSync?.();
            return;
        }

        const startTime = performance.now();
        track.classList.add(dragClass);

        const step = (now) => {
            const el = getTrackEl();
            if (!el) {
                stopStep();
                return;
            }
            const progress = Math.min(1, (now - startTime) / duration);
            el.scrollLeft = startLeft + distance * easeOutQuart(progress);
            options.onMetricsSync?.();

            if (progress < 1) {
                stepRafId = window.requestAnimationFrame(step);
            } else {
                stepRafId = 0;
                el.classList.remove(dragClass);
                options.onMetricsSync?.();
            }
        };

        stepRafId = window.requestAnimationFrame(step);
    }

    function scrollByDelta(deltaPx, duration = 480) {
        const track = getTrackEl();
        if (!track) return;
        scrollToLeft(track.scrollLeft + deltaPx, duration);
    }

    function onPointerDown(ev) {
        if (ev.pointerType === "mouse" && ev.button !== 0) return;
        if (ev.target && ev.target.closest("button, a, input, select, textarea")) return;
        const track = getTrackEl();
        if (!track) return;

        stopGlide();
        stopStep();

        drag.active = true;
        drag.dragging = false;
        drag.pointerId = ev.pointerId;
        drag.startX = ev.clientX;
        drag.startY = ev.clientY;
        drag.startScrollLeft = track.scrollLeft;
        drag.samples = [{ x: ev.clientX, t: performance.now() }];
    }

    function onPointerMove(ev) {
        if (!drag.active || ev.pointerId !== drag.pointerId) return;
        const track = getTrackEl();
        if (!track) return;

        const dx = ev.clientX - drag.startX;
        const dy = ev.clientY - drag.startY;

        if (!drag.dragging) {
            if (Math.abs(dx) > dragThreshold && Math.abs(dx) > Math.abs(dy)) {
                drag.dragging = true;
                setDraggingVisual(true);
                try {
                    track.setPointerCapture?.(ev.pointerId);
                } catch {
                    /* ignore */
                }
            } else if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx) * 1.2) {
                drag.active = false;
                return;
            }
        }

        if (drag.dragging) {
            track.scrollLeft = drag.startScrollLeft - dx;
            const now = performance.now();
            drag.samples.push({ x: ev.clientX, t: now });
            while (drag.samples.length > 2 && now - drag.samples[0].t > 95) {
                drag.samples.shift();
            }
            options.onMetricsSync?.();
        }
    }

    function finishDrag(ev, allowGlide) {
        if (!drag.active || (ev?.pointerId != null && ev.pointerId !== drag.pointerId)) {
            return;
        }
        const track = getTrackEl();
        const wasDragging = drag.dragging;
        try {
            if (track && ev?.pointerId != null && track.hasPointerCapture?.(ev.pointerId)) {
                track.releasePointerCapture(ev.pointerId);
            }
        } catch {
            /* ignore */
        }

        let releaseVelocity = 0;
        if (wasDragging && allowGlide && drag.samples.length >= 2) {
            const first = drag.samples[0];
            const last = drag.samples[drag.samples.length - 1];
            const dt = (last.t - first.t) / 1000;
            if (dt > 0.008 && dt < 0.16) {
                releaseVelocity = -(last.x - first.x) / dt;
            }
        }

        drag.active = false;
        drag.dragging = false;
        drag.samples = [];

        if (wasDragging) {
            justDragged = true;
            if (justDraggedTimer) window.clearTimeout(justDraggedTimer);
            justDraggedTimer = window.setTimeout(() => {
                justDragged = false;
            }, 95);
            startGlide(releaseVelocity);
        } else {
            setDraggingVisual(false);
        }
    }

    function onPointerUp(ev) {
        finishDrag(ev, true);
    }

    function onPointerCancel(ev) {
        if (drag.dragging && ev?.type === "mouseleave") return;
        finishDrag(ev, false);
    }

    function wasRecentlyDragged() {
        return justDragged;
    }

    function destroy() {
        stopGlide();
        stopStep();
        if (justDraggedTimer) {
            window.clearTimeout(justDraggedTimer);
            justDraggedTimer = 0;
        }
    }

    return {
        onPointerDown,
        onPointerMove,
        onPointerUp,
        onPointerCancel,
        scrollToLeft,
        scrollByDelta,
        wasRecentlyDragged,
        stopAnimations: () => {
            stopGlide();
            stopStep();
        },
        destroy,
    };
}

export function getInitials(name) {
    return String(name || "")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => (part[0] ? part[0].toUpperCase() : ""))
        .join("");
}

const activeScrollLocks = new Set();
let savedHtmlOverflow = "";
let savedBodyOverflow = "";
let savedBodyPaddingRight = "";

export function setScrollLock(lockKey, locked) {
    if (typeof document === "undefined" || typeof window === "undefined") return;
    const wasLocked = activeScrollLocks.size > 0;
    if (locked) {
        activeScrollLocks.add(lockKey);
    } else {
        activeScrollLocks.delete(lockKey);
    }
    const isLocked = activeScrollLocks.size > 0;
    if (!wasLocked && isLocked) {
        const docEl = document.documentElement;
        const scrollbarWidth = Math.max(0, window.innerWidth - docEl.clientWidth);
        savedHtmlOverflow = docEl.style.overflow;
        savedBodyOverflow = document.body.style.overflow;
        savedBodyPaddingRight = document.body.style.paddingRight;
        if (scrollbarWidth > 0) {
            const currentPad = parseFloat(window.getComputedStyle(document.body).paddingRight) || 0;
            document.body.style.paddingRight = `${currentPad + scrollbarWidth}px`;
        }
        docEl.classList.add("ms-modal-lock-active");
        docEl.style.overflow = "hidden";
        document.body.style.overflow = "hidden";
    } else if (wasLocked && !isLocked) {
        document.documentElement.classList.remove("ms-modal-lock-active");
        document.documentElement.style.overflow = savedHtmlOverflow;
        document.body.style.overflow = savedBodyOverflow;
        document.body.style.paddingRight = savedBodyPaddingRight;
    }
}

