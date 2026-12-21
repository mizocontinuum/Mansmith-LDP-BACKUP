import { Component, useState } from "../../core/ui_runtime.js";
import { mansmithStore } from "../../services/mansmith_store_service.js";

const SCHOLAR_STEPS = [
    { num: 1, label: "Profile", heading: "Your Profile & History" },
    { num: 2, label: "Contact", heading: "Contact Details" },
    { num: 3, label: "Track", heading: "Specialization & Consent" },
];

const SCHOLAR_PERKS = [
    { id: "p1", title: "10% discount", detail: "on 2nd course" },
    { id: "p2", title: "15% discount", detail: "on 3rd and 4th course" },
    { id: "p3", title: "Lifetime 20% discount", detail: "after the 4th course" },
    { id: "p4", title: "Executive Scholar certificate", detail: "official credential" },
    { id: "p5", title: "Executive Scholar jacket", detail: "exclusive member edition" },
    { id: "p6", title: "Invite to exclusive events", detail: "private scholar gatherings" },
];

const SCHOLAR_SPECIALIZATIONS = [
    { id: "mkt", label: "Marketing Strategy", tag: "Brand & Growth" },
    { id: "str", label: "Strategy and Innovation", tag: "Business Model" },
    { id: "sln", label: "Sales and Negotiation", tag: "Closing & Value" },
    { id: "slm", label: "Sales Management", tag: "Team Leadership" },
    { id: "sme", label: "Service & Marketing Execution", tag: "CX & Ops" },
    {
        id: "kam",
        label: "Distribution and Key Account Management",
        tag: "Trade & Channels",
    },
];

function createEmptyForm() {
    return {
        lastSeminar: "",
        firstName: "",
        lastName: "",
        position: "",
        company: "",
        mobile: "",
        companyEmail: "",
        altEmail: "",
        specialization: "",
    };
}

export class ExecutiveScholarPage extends Component {
    static template = "mansmith_v2.ExecutiveScholarPage";
    static props = {};

    setup() {
        this.store = useState(mansmithStore);
        this.steps = SCHOLAR_STEPS;
        this.perks = SCHOLAR_PERKS;
        this.specializations = SCHOLAR_SPECIALIZATIONS;

        this.state = useState({
            step: 1,
            maxStep: 1,
            submitting: false,
            submitted: false,
            reference: "",
            error: "",
            invalidFields: [],
            form: createEmptyForm(),
        });
    }

    get activeStepMeta() {
        return this.steps.find((s) => s.num === this.state.step) || this.steps[0];
    }

    get progressStyle() {
        const pct = this.state.submitted
            ? 100
            : Math.round((this.state.step / this.steps.length) * 100);
        return `width: ${pct}%;`;
    }

    get fullName() {
        return `${this.state.form.firstName.trim()} ${this.state.form.lastName.trim()}`.trim();
    }

    isFieldInvalid(field) {
        return this.state.invalidFields.includes(field);
    }

    getInputClass(field) {
        return this.isFieldInvalid(field)
            ? "ms-schp-input is-invalid"
            : "ms-schp-input";
    }

    getStepBtnClass(stepNum) {
        if (this.state.step === stepNum && !this.state.submitted) {
            return "ms-schp-step is-active";
        }
        if (this.state.submitted || stepNum < this.state.step) {
            return "ms-schp-step is-done";
        }
        return "ms-schp-step";
    }

    getTrackClass(label) {
        return this.state.form.specialization === label
            ? "ms-schp-track-card is-selected"
            : "ms-schp-track-card";
    }

    onBackHome() {
        this.store.openPage("home", "top");
    }

    onViewSeminars() {
        this.store.openPage("events", null, "#public-schedule");
    }

    onFieldInput(field) {
        if (this.state.invalidFields.includes(field)) {
            this.state.invalidFields = this.state.invalidFields.filter((f) => f !== field);
            if (this.state.invalidFields.length === 0) {
                this.state.error = "";
            }
        } else if (this.state.error) {
            this.state.error = "";
        }
    }

    onSelectTrack(label) {
        this.state.form.specialization = label;
        this.onFieldInput("specialization");
    }

    _validateStep(stepNum) {
        const form = this.state.form;
        const invalid = [];
        const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (stepNum === 1) {
            if (!form.firstName.trim()) invalid.push("firstName");
            if (!form.lastName.trim()) invalid.push("lastName");
            if (!form.position.trim()) invalid.push("position");
            if (!form.company.trim()) invalid.push("company");
            if (invalid.length > 0) {
                this.state.invalidFields = invalid;
                this.state.error = "Please fill in all required profile fields.";
                return false;
            }
        }

        if (stepNum === 2) {
            const digits = form.mobile.replace(/[^\d]/g, "");
            if (!form.mobile.trim() || digits.length < 7) {
                invalid.push("mobile");
            }
            if (!emailRe.test(form.companyEmail.trim())) {
                invalid.push("companyEmail");
            }
            if (form.altEmail.trim() && !emailRe.test(form.altEmail.trim())) {
                invalid.push("altEmail");
            }
            if (invalid.length > 0) {
                this.state.invalidFields = invalid;
                if (invalid.includes("mobile") && invalid.length === 1) {
                    this.state.error = "Enter a valid mobile number.";
                } else if (invalid.includes("companyEmail") && !invalid.includes("mobile")) {
                    this.state.error = "Enter a valid company email address.";
                } else if (invalid.includes("altEmail") && invalid.length === 1) {
                    this.state.error = "Enter a valid alternative email address or leave it blank.";
                } else {
                    this.state.error = "Enter your mobile number and a valid company email address.";
                }
                return false;
            }
        }

        if (stepNum === 3) {
            if (!form.specialization.trim()) {
                this.state.invalidFields = ["specialization"];
                this.state.error = "Select your preferred field of specialization.";
                return false;
            }
        }

        this.state.invalidFields = [];
        this.state.error = "";
        return true;
    }

    onGoToStep(targetStep) {
        if (this.state.submitted) return;
        const stepNum = Number(targetStep);
        if (stepNum <= this.state.step) {
            this.state.step = stepNum;
            this.state.error = "";
            this.state.invalidFields = [];
            return;
        }
        if (stepNum <= this.state.maxStep && this._validateStep(this.state.step)) {
            this.state.step = stepNum;
        }
    }

    onNextStep() {
        if (!this._validateStep(this.state.step)) return;
        const next = Math.min(this.steps.length, this.state.step + 1);
        this.state.step = next;
        if (next > this.state.maxStep) {
            this.state.maxStep = next;
        }
    }

    onPrevStep() {
        this.state.error = "";
        this.state.invalidFields = [];
        this.state.step = Math.max(1, this.state.step - 1);
    }

    onClearForm() {
        this.state.form = createEmptyForm();
        this.state.step = 1;
        this.state.maxStep = 1;
        this.state.submitted = false;
        this.state.reference = "";
        this.state.error = "";
        this.state.invalidFields = [];
    }

    async onSubmit() {
        if (!this._validateStep(1)) {
            this.state.step = 1;
            return;
        }
        if (!this._validateStep(2)) {
            this.state.step = 2;
            return;
        }
        if (!this._validateStep(3)) {
            this.state.step = 3;
            return;
        }
        this.state.submitting = true;
        const res = await this.store.submitScholarApplication(this.state.form);
        this.state.submitting = false;
        if (res && res.ok) {
            this.state.reference = res.reference || "";
            this.state.submitted = true;
            this.state.error = "";
            this.state.invalidFields = [];
        } else {
            this.state.error =
                (res && res.error) || "Unable to submit your application right now.";
        }
    }
}
