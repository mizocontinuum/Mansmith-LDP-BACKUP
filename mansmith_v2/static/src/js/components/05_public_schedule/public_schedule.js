import { Component, useState } from "../../core/ui_runtime.js";
import { EVENT_DISCIPLINES, SEMINAR_PROGRAMS } from "../../data/mansmith_catalog.js";
import { mansmithStore } from "../../services/mansmith_store_service.js";

export class EventsPage extends Component {
    static template = "mansmith_v2.EventsPage";
    static props = {};

    setup() {
        this.store = useState(mansmithStore);
        this.disciplines = EVENT_DISCIPLINES;

        this.state = useState({
            activeDiscipline: "all",
            scheduleStatus: "scheduled",
            searchQuery: "",
            failedImages: {},
        });
    }

    get allPrograms() {
        const list = this.store.programsCatalog;
        return Array.isArray(list) && list.length > 0 ? list : SEMINAR_PROGRAMS;
    }

    get filteredEvents() {
        const query = (this.state.searchQuery || "").trim().toLowerCase();
        const discipline = this.state.activeDiscipline;
        const status = this.state.scheduleStatus;

        return this.allPrograms
            .filter((ev) => {
                if (discipline !== "all" && ev.discipline !== discipline) {
                    return false;
                }
                if (status === "scheduled" && ev.scheduleStatus !== "scheduled") {
                    return false;
                }
                if (status === "custom" && ev.scheduleStatus !== "custom") {
                    return false;
                }
                if (query) {
                    const haystack = [
                        ev.title,
                        ev.subtitle,
                        ev.faculty,
                        ev.discipline,
                        ev.formatLabel,
                        ev.venueLabel,
                        ev.dateLabel,
                    ]
                        .filter(Boolean)
                        .join(" ")
                        .toLowerCase();
                    if (!haystack.includes(query)) {
                        return false;
                    }
                }
                return true;
            })
            .map((ev, idx) => ({
                ...ev,
                indexLabel: String(idx + 1).padStart(2, "0"),
                posterAlt: `${ev.title} presented by ${ev.faculty || "Mansmith Faculty"}`,
                imageFailed: Boolean(this.state.failedImages[ev.id]),
                metaLine: [ev.discipline, ev.formatLabel].filter(Boolean).join(" · "),
                scheduleLine: [ev.dateLabel, ev.timeLabel].filter(Boolean).join(" · "),
            }));
    }

    get resultsSummary() {
        const count = this.filteredEvents.length;
        return count === 1 ? "1 event" : `${count} events`;
    }

    get hasActiveFilters() {
        return (
            this.state.activeDiscipline !== "all" ||
            this.state.scheduleStatus !== "scheduled" ||
            Boolean((this.state.searchQuery || "").trim())
        );
    }

    onBackHome() {
        this.store.openPage("home", "top");
    }

    onSetDiscipline(disciplineId) {
        this.state.activeDiscipline = disciplineId;
    }

    onClearSearch() {
        this.state.searchQuery = "";
    }

    onResetFilters() {
        this.state.activeDiscipline = "all";
        this.state.scheduleStatus = "all";
        this.state.searchQuery = "";
    }

    onOpenEvent(programId) {
        if (programId) {
            this.store.openEventDetail(programId);
        }
    }

    onEventImageError(key) {
        this.state.failedImages[key] = true;
    }
}

