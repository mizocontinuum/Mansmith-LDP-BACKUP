import { Component, useState } from "../../core/ui_runtime.js";
import { TRAINING_GROUP_DIVISIONS } from "../../data/mansmith_catalog.js";
import { mansmithStore } from "../../services/mansmith_store_service.js";

const DIVISION_TRACKS = ["All", "Corporate & Executive", "SME & Youth"];

export class TrainingGroup extends Component {
    static template = "mansmith_v2.TrainingGroup";
    static props = {};

    setup() {
        this.store = useState(mansmithStore);
        this.tracks = DIVISION_TRACKS;
        this.allDivisions = TRAINING_GROUP_DIVISIONS;
        this.state = useState({
            activeTrack: "All",
        });
    }

    get filteredDivisions() {
        if (this.state.activeTrack === "All") {
            return this.allDivisions;
        }
        return this.allDivisions.filter((d) => d.track === this.state.activeTrack);
    }

    get gridClass() {
        const len = this.filteredDivisions.length;
        if (len === 2) return "ms-tg-grid is-cols-2";
        if (len === 3) return "ms-tg-grid is-cols-3";
        return "ms-tg-grid is-cols-5";
    }

    getTrackLabel(track) {
        if (track === "All") {
            return `All Divisions (${this.allDivisions.length})`;
        }
        return track;
    }

    getAccentStyle(division) {
        return `background: linear-gradient(90deg, ${division.accentFrom}, ${division.accentTo});`;
    }

    getGlowStyle(division) {
        return `background: linear-gradient(135deg, ${division.accentFrom}, ${division.accentTo});`;
    }

    onSelectTrack(track) {
        this.state.activeTrack = track;
    }

    onSelectDivision(division) {
        this.store.openDivision(division);
    }
}

