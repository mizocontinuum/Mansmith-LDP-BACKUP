import { Component, onMounted, onWillUnmount, useRef, useState } from "../../core/ui_runtime.js";
import { COURSE_DISCIPLINES } from "../../data/mansmith_catalog.js";
import { mansmithStore } from "../../services/mansmith_store_service.js";
import { mountCoursesPrismStage } from "../../stage3d/courses_prism_stage.js";

export class Courses3D extends Component {
    static template = "mansmith_v2.Courses3D";
    static props = {};

    setup() {
        this.store = useState(mansmithStore);
        this.stageMountRef = useRef("prismStage");

        this.reducedMotion =
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        this.state = useState({
            webglAvailable: true,
            auraX: 0,
            auraY: 0,
        });

        this._stageController = null;
        this._mountRafId = null;
        this.totalCatalogCourses = COURSE_DISCIPLINES.reduce(
            (sum, d) => sum + d.courseCount,
            0
        );

        onMounted(() => {
            const el = this.stageMountRef.el;
            if (el) {
                this._mountRafId = window.requestAnimationFrame(() => {
                    this._mountRafId = null;
                    if (!this.stageMountRef.el) {
                        return;
                    }
                    this._stageController = mountCoursesPrismStage(this.stageMountRef.el, {
                        reducedMotion: this.reducedMotion,
                        onUnavailable: () => {
                            this.state.webglAvailable = false;
                        },
                    });
                });
            }
        });

        onWillUnmount(() => {
            if (this._mountRafId !== null) {
                window.cancelAnimationFrame(this._mountRafId);
                this._mountRafId = null;
            }
            this._stageController?.destroy();
            this._stageController = null;
        });
    }

    get auraStyle() {
        return `transform: translate3d(${this.state.auraX}px, ${this.state.auraY}px, 0);`;
    }

    onMouseMove(ev) {
        const rect = ev.currentTarget.getBoundingClientRect();
        const nx = ((ev.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
        const ny = ((ev.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
        this._stageController?.setPointer(nx, ny);
        if (!this.reducedMotion) {
            this.state.auraX = Math.round(nx * 18);
            this.state.auraY = Math.round(ny * 10);
        }
    }

    onMouseLeave() {
        this._stageController?.setPointer(0, 0);
        this.state.auraX = 0;
        this.state.auraY = 0;
    }

    onOpenScholarModal() {
        this.store.openPage("executive-scholar");
    }

    onViewEvents() {
        this.store.openPage("events", null, "#public-schedule");
    }
}

