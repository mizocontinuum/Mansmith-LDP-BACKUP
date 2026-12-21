import { Component, onWillUnmount, useState } from "../../core/ui_runtime.js";
import { SEMINAR_PROGRAMS, formatPhp } from "../../data/mansmith_catalog.js";
import { mansmithStore } from "../../services/mansmith_store_service.js";
import { smoothScrollToElement } from "../../services/motion_utils.js";

function toIndexedItems(list, prefix) {
    if (!Array.isArray(list)) return [];
    return list.map((text, idx) => ({
        key: `${prefix}-${idx}`,
        text,
        isLead: idx === 0,
    }));
}

function getInitials(name) {
    const parts = String(name || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean);
    if (parts.length === 0) return "MF";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function escapeIcsText(value) {
    return String(value || "")
        .replace(/\\/g, "\\\\")
        .replace(/;/g, "\\;")
        .replace(/,/g, "\\,")
        .replace(/\r?\n/g, "\\n");
}

export class EventDetailPage extends Component {
    static template = "mansmith_v2.EventDetailPage";
    static props = {};

    setup() {
        this.store = useState(mansmithStore);
        this.copyTimerId = null;
        this.state = useState({
            activeSection: "evd-overview",
            copied: false,
            failedPosters: {},
            failedSpeakers: {},
            failedRelated: {},
        });

        onWillUnmount(() => {
            if (this.copyTimerId) {
                window.clearTimeout(this.copyTimerId);
                this.copyTimerId = null;
            }
        });
    }

    get allPrograms() {
        const list = this.store.programsCatalog;
        return Array.isArray(list) && list.length > 0 ? list : SEMINAR_PROGRAMS;
    }

    get activeEvent() {
        const requestedId = this.store.activeEventId;
        const found = requestedId
            ? this.allPrograms.find((ev) => ev.id === requestedId)
            : null;
        return found || this.allPrograms[0] || SEMINAR_PROGRAMS[0];
    }

    get posterFailed() {
        return Boolean(this.state.failedPosters[this.activeEvent.id]);
    }

    get posterAlt() {
        const ev = this.activeEvent;
        return `${ev.title} presented by ${ev.faculty || "Mansmith Faculty"}`;
    }

    get formattedPrice() {
        return formatPhp(this.activeEvent.pricePhp);
    }

    get deadlineLabel() {
        return this.activeEvent.registrationDeadline || "Open until filled";
    }

    get sectionLinks() {
        const links = [
            { id: "evd-overview", label: "Overview" },
            { id: "evd-benefits", label: "Key Benefits" },
            { id: "evd-modules", label: "Modules" },
        ];
        if (this.industryItems.length > 0) {
            links.push({ id: "evd-industries", label: "Industries" });
        }
        if (this.speakerItems.length > 0) {
            links.push({
                id: "evd-speakers",
                label: this.speakerItems.length > 1 ? "Speakers" : "Speaker",
            });
        }
        return links;
    }

    get overviewItems() {
        return toIndexedItems(this.activeEvent.overviewParagraphs, `${this.activeEvent.id}-ov`);
    }

    get participantBenefitItems() {
        return toIndexedItems(this.activeEvent.participantBenefits, `${this.activeEvent.id}-pb`);
    }

    get companyBenefitItems() {
        return toIndexedItems(this.activeEvent.companyBenefits, `${this.activeEvent.id}-cb`);
    }

    get moduleItems() {
        const modules = this.activeEvent.modules;
        return Array.isArray(modules) ? modules : [];
    }

    get industryItems() {
        return toIndexedItems(this.activeEvent.industries, `${this.activeEvent.id}-ind`);
    }

    get speakerItems() {
        const list = Array.isArray(this.activeEvent.speakers) ? this.activeEvent.speakers : [];
        return list.map((sp) => ({
            ...sp,
            initials: getInitials(sp.name),
            photoFailed: Boolean(this.state.failedSpeakers[sp.id]),
            credentialItems: toIndexedItems(sp.credentials, `${sp.id}-cred`),
        }));
    }

    get speakersSectionTitle() {
        return this.speakerItems.length > 1 ? "About the Speakers" : "About the Speaker";
    }

    get hasCalendarData() {
        const ev = this.activeEvent;
        return Boolean(ev.icsStartUTC && ev.icsEndUTC);
    }

    get sharePageUrl() {
        const ev = this.activeEvent;
        try {
            const base = window.location.href.split("#")[0];
            return `${base}#event/${encodeURIComponent(ev.id)}`;
        } catch {
            return `#event/${encodeURIComponent(ev.id)}`;
        }
    }

    get googleCalendarUrl() {
        const ev = this.activeEvent;
        if (!ev.icsStartUTC || !ev.icsEndUTC) return "#";
        const params = new URLSearchParams({
            action: "TEMPLATE",
            text: ev.title,
            dates: `${ev.icsStartUTC}/${ev.icsEndUTC}`,
            details: `${ev.subtitle || ""}\n\nPresented by ${ev.faculty || "Mansmith and Fielders, Inc."}\n${this.sharePageUrl}`,
            location: ev.venueLabel || ev.formatLabel || "Live via Zoom",
        });
        return `https://calendar.google.com/calendar/render?${params.toString()}`;
    }

    get shareUrls() {
        const ev = this.activeEvent;
        const url = encodeURIComponent(this.sharePageUrl);
        const text = encodeURIComponent(`${ev.title} — ${ev.dateLabel}`);
        const body = encodeURIComponent(
            `Check out this Mansmith program:\n${ev.title}\n${ev.dateLabel} · ${ev.timeLabel}\n${ev.venueLabel || ev.formatLabel}\n\n${this.sharePageUrl}`
        );
        return {
            facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
            x: `https://twitter.com/intent/tweet?text=${text}&url=${url}`,
            linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
            email: `mailto:?subject=${text}&body=${body}`,
        };
    }

    get relatedEvents() {
        const currentId = this.activeEvent.id;
        return this.allPrograms
            .filter((ev) => ev.id !== currentId)
            .slice(0, 3)
            .map((ev) => ({
                ...ev,
                metaLine: [ev.discipline, ev.formatLabel].filter(Boolean).join(" · "),
                imageFailed: Boolean(this.state.failedRelated[ev.id]),
            }));
    }

    onBackHome() {
        this.store.openPage("home", "top");
    }

    onBackEvents() {
        this.store.openPage("events");
    }

    onJumpToSection(sectionId) {
        this.state.activeSection = sectionId;
        const el = document.getElementById(sectionId);
        if (el) {
            smoothScrollToElement(el, 92, 520);
        }
    }

    onRegisterSeat() {
        const ev = this.activeEvent;
        this.store.addCartItem(
            {
                id: ev.id,
                kind: "seminar",
                title: ev.title,
                subtitle: `${ev.dateLabel} · ${ev.formatLabel}`,
                pricePhp: ev.pricePhp,
            },
            true
        );
    }

    onInquireTeam() {
        this.store.jumpToInquiry(`${this.activeEvent.title} (Group / In-House Inquiry)`);
    }

    onDownloadIcs() {
        const ev = this.activeEvent;
        if (!ev.icsStartUTC || !ev.icsEndUTC) return;
        const lines = [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//Mansmith and Fielders Inc.//Events//EN",
            "CALSCALE:GREGORIAN",
            "METHOD:PUBLISH",
            "BEGIN:VEVENT",
            `UID:${ev.id}@mansmith.net`,
            `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z`,
            `DTSTART:${ev.icsStartUTC}`,
            `DTEND:${ev.icsEndUTC}`,
            `SUMMARY:${escapeIcsText(ev.title)}`,
            `DESCRIPTION:${escapeIcsText(`${ev.subtitle || ""}\nPresented by ${ev.faculty || "Mansmith and Fielders, Inc."}\n${this.sharePageUrl}`)}`,
            `LOCATION:${escapeIcsText(ev.venueLabel || ev.formatLabel || "Live via Zoom")}`,
            "END:VEVENT",
            "END:VCALENDAR",
        ];
        const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
        const downloadUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = downloadUrl;
        link.download = `${ev.id}.ics`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
        this.store.showToast("Calendar invite downloaded");
    }

    async onCopyLink() {
        const url = this.sharePageUrl;
        try {
            if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
                await navigator.clipboard.writeText(url);
            } else {
                const ta = document.createElement("textarea");
                ta.value = url;
                ta.setAttribute("readonly", "");
                ta.style.position = "fixed";
                ta.style.opacity = "0";
                document.body.appendChild(ta);
                ta.select();
                document.execCommand("copy");
                document.body.removeChild(ta);
            }
            this.state.copied = true;
            if (this.copyTimerId) {
                window.clearTimeout(this.copyTimerId);
            }
            this.copyTimerId = window.setTimeout(() => {
                this.state.copied = false;
            }, 2200);
        } catch {
            this.store.showToast("Unable to copy link");
        }
    }

    onOpenRelatedEvent(programId) {
        if (programId) {
            this.state.copied = false;
            this.state.activeSection = "evd-overview";
            this.store.openEventDetail(programId);
        }
    }

    onPosterError() {
        this.state.failedPosters[this.activeEvent.id] = true;
    }

    onSpeakerImageError(speakerId) {
        this.state.failedSpeakers[speakerId] = true;
    }

    onRelatedImageError(eventId) {
        this.state.failedRelated[eventId] = true;
    }
}
