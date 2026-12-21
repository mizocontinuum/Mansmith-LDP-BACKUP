import { Component, useState } from "../../core/ui_runtime.js";
import { PRACTICE_TRACKS } from "../../data/mansmith_catalog.js";
import { mansmithStore } from "../../services/mansmith_store_service.js";

export class PracticeEvents extends Component {
    static template = "mansmith_v2.PracticeEvents";
    static props = {};

    setup() {
        this.store = useState(mansmithStore);
        this.tracks = PRACTICE_TRACKS;

        this.state = useState({
            selectedTrackId: null,
            failedImages: {},
        });
    }

    get selectedTrack() {
        if (!this.state.selectedTrackId) return null;
        return this.tracks.find((t) => t.id === this.state.selectedTrackId) || null;
    }

    onToggleTrack(trackId) {
        this.state.selectedTrackId =
            this.state.selectedTrackId === trackId ? null : trackId;
    }

    onCloseTrack() {
        this.state.selectedTrackId = null;
    }

    onImageError(key) {
        this.state.failedImages[key] = true;
    }

    onViewOutline(programId) {
        this.store.openOutline(programId);
    }

    onInquireTrack(trackTitle) {
        this.store.jumpToInquiry(`Practice Track Inquiry: ${trackTitle}`);
    }
}

