import { Component, useState } from "../../core/ui_runtime.js";
import { IN_HOUSE_INTRO, IN_HOUSE_MODULES } from "../../data/mansmith_catalog.js";
import { mansmithStore } from "../../services/mansmith_store_service.js";

const ENGAGEMENT_STEPS = [
    {
        index: "01",
        title: "Needs & Market Diagnostic",
        detail: "Pre-session alignment around your team's territory gaps, commercial KPIs, and industry cycle.",
    },
    {
        index: "02",
        title: "Custom Framework Design",
        detail: "Calibrating case exercises, call procedures, and coaching rubrics specifically for your sales force.",
    },
    {
        index: "03",
        title: "Local & Overseas Delivery",
        detail: "Facilitated on-site or live virtual for private corporations and public-sector organizations.",
    },
];

const ENGAGEMENT_OPTIONS = [
    "In-House Training Program",
    "Executive Coaching",
    "Customized Corporate Workshop",
    "Sales & Channel Enablement",
    "Keynote / Leadership Forum",
];

export class InHousePage extends Component {
    static template = "mansmith_v2.InHousePage";
    static props = {};

    setup() {
        this.store = useState(mansmithStore);
        this.intro = IN_HOUSE_INTRO;
        this.engagementSteps = ENGAGEMENT_STEPS;
        this.engagementOptions = ENGAGEMENT_OPTIONS;

        this.form = useState({
            name: "",
            position: "",
            company: "",
            mobile: "+63 ",
            email: "",
            engagementType: "",
            message: "",
            errors: {},
            formError: "",
            submitting: false,
            submitted: false,
        });
    }

    get modules() {
        const list = this.store.inHouseCatalog;
        const source = Array.isArray(list) && list.length > 0 ? list : IN_HOUSE_MODULES;
        return source.map((mod, idx) => ({
            ...mod,
            index: mod.index || String(idx + 1).padStart(2, "0"),
            iconKey:
                mod.iconKey ||
                (idx === 0
                    ? "market-intelligence"
                    : idx === 1
                      ? "selling-process"
                      : "time-management"),
        }));
    }

    get mailtoHref() {
        return `mailto:${this.intro.email}?subject=${encodeURIComponent(
            "In-House Training Program Inquiry"
        )}`;
    }

    onBackHome() {
        this.store.openPage("home", "top");
    }

    clearFieldError(field) {
        if (this.form.errors[field]) {
            const next = { ...this.form.errors };
            delete next[field];
            this.form.errors = next;
        }
        if (this.form.formError) {
            this.form.formError = "";
        }
    }

    async onSubmitConsultation() {
        const errors = {};
        const name = this.form.name.trim();
        const position = this.form.position.trim();
        const company = this.form.company.trim();
        const email = this.form.email.trim();
        const mobile = this.form.mobile.trim();
        const engagementType = this.form.engagementType.trim();
        const message = this.form.message.trim();

        if (!name) errors.name = "Please enter your full name.";
        if (!position) errors.position = "Please enter your position or title.";
        if (!company) errors.company = "Please enter your company name.";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            errors.email = "Please enter a valid corporate email address.";
        }
        if (!engagementType) {
            errors.engagementType = "Please select a type of engagement.";
        }
        if (!message) {
            errors.message = "Please share your inquiry or training objectives.";
        }

        this.form.errors = errors;
        if (Object.keys(errors).length > 0) {
            const firstKey = Object.keys(errors)[0];
            const idMap = {
                name: "ih-consult-name",
                position: "ih-consult-position",
                company: "ih-consult-company",
                email: "ih-consult-email",
                engagementType: "ih-consult-engagement",
                message: "ih-consult-message",
            };
            const el = document.getElementById(idMap[firstKey]);
            el?.focus();
            return;
        }

        this.form.formError = "";
        this.form.submitting = true;

        const res = await this.store.submitInquiry({
            name,
            position,
            organization: company,
            email,
            phone: mobile === "+63" ? "" : mobile,
            topic: `In-House (${engagementType})`,
            message: `Position: ${position}\nEngagement: ${engagementType}\n\n${message}`,
        });

        this.form.submitting = false;
        if (res && res.ok) {
            this.form.submitted = true;
        } else {
            this.form.formError = (res && res.error) || "Unable to submit your request right now. Please try again.";
        }
    }

    onResetConsultation() {
        this.form.submitted = false;
        this.form.errors = {};
        this.form.formError = "";
        this.form.message = "";
    }
}

