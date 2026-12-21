import { Component, onMounted, onWillUnmount, useState } from "../../core/ui_runtime.js";
import { mansmithStore } from "../../services/mansmith_store_service.js";
import { smoothScrollToElement } from "../../services/motion_utils.js";
import { MansmithNavbar } from "./navbar.js";
import { FooterCinema } from "./footer.js";
import { DrawersAndModals } from "./drawers_modals.js";
import { FeaturedEvents } from "../01_home/01_featured_events.js";
import { Testimonials3D } from "../01_home/02_testimonials.js";
import { ConferencesAwards } from "../01_home/03_conferences_awards.js";
import { Courses3D } from "../01_home/04_public_schedule_courses.js";
import { PracticeEvents } from "../01_home/05_practice_events.js";
import { TrainingGroup } from "../01_home/06_training_group.js";
import { PublicationsShowcase } from "../01_home/07_books_publications.js";
import { PartnersShowcase } from "../01_home/08_partners.js";
import { InquiriesFooter } from "../01_home/09_inquiries_footer.js";
import { AboutPage } from "../02_about_us/about_us.js";
import { WhoWeArePage } from "../02_about_us/who_we_are.js";
import { ConferencesPage } from "../03_conferences/conferences.js";
import { AwardsPage } from "../04_awards/awards.js";
import { EventsPage } from "../05_public_schedule/public_schedule.js";
import { InHousePage } from "../06_in_house/in_house.js";
import { BooksPage } from "../07_books/books.js";
import { PrivacyPolicyPage } from "../08_privacy_policy/privacy_policy.js";
import { ExecutiveScholarPage } from "../09_executive_scholar/executive_scholar.js";
import { EventDetailPage } from "../10_event_detail/event_detail.js";

export class MansmithShowcaseApp extends Component {
    static template = "mansmith_v2.ShowcaseApp";
    static props = {};
    static components = {
        MansmithNavbar,
        AboutPage,
        AwardsPage,
        BooksPage,
        ConferencesPage,
        EventsPage,
        EventDetailPage,
        ExecutiveScholarPage,
        InHousePage,
        PrivacyPolicyPage,
        WhoWeArePage,
        FeaturedEvents,
        Testimonials3D,
        ConferencesAwards,
        Courses3D,
        PracticeEvents,
        TrainingGroup,
        PublicationsShowcase,
        PartnersShowcase,
        InquiriesFooter,
        FooterCinema,
        DrawersAndModals,
    };

    setup() {
        this.store = useState(mansmithStore);
        this._onRouteSync = () => {
            this.store.syncFromLocationHash();
        };

        onMounted(() => {
            window.addEventListener("popstate", this._onRouteSync);
            window.addEventListener("hashchange", this._onRouteSync);
            const initialSectionId = this.store.initialSectionId;
            if (this.store.activePage === "home" && initialSectionId && initialSectionId !== "top") {
                this.store.initialSectionId = null;
                window.setTimeout(() => {
                    const el = document.getElementById(initialSectionId);
                    if (el) {
                        smoothScrollToElement(el, 74, 620);
                    }
                }, 60);
            }
        });

        onWillUnmount(() => {
            window.removeEventListener("popstate", this._onRouteSync);
            window.removeEventListener("hashchange", this._onRouteSync);
        });
    }

    get shellClass() {
        return this.store.theme === "light"
            ? "o_mansmith_showcase_root ms-app-shell is-light-mode"
            : "o_mansmith_showcase_root ms-app-shell is-dark-mode";
    }
}

