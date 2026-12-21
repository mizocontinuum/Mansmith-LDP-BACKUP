import { Component, useState } from "../../core/ui_runtime.js";
import { mansmithStore } from "../../services/mansmith_store_service.js";
import { smoothScrollToElement } from "../../services/motion_utils.js";

const POLICY_SECTIONS = [
    { id: "pp-scope", index: "01", label: "Scope & Permission" },
    { id: "pp-handling", index: "02", label: "Handling Rules" },
    { id: "pp-obligations", index: "03", label: "Direct Obligations" },
    { id: "pp-actions", index: "04", label: "Security Actions" },
];

const DATA_WILL_BE = [
    "Accurate and kept up-to-date",
    "Collected fairly and for lawful purposes only",
    "Processed by Mansmith within its legal and moral boundaries",
    "Protected against any unauthorized or illegal access by internal or external parties",
];

const DATA_WILL_NOT_BE = [
    "Communicated informally",
    "Stored for more than a specified amount of time",
    "Transferred to organizations, states or countries that do not have adequate data protection policies",
    "Distributed to any party other than the ones agreed upon by the data’s owner (exempting legitimate requests from law enforcement authorities)",
];

const DIRECT_OBLIGATIONS = [
    {
        index: "01",
        text: "Let people know which of their data is collected",
    },
    {
        index: "02",
        text: "Inform people about how we’ll process their data",
    },
    {
        index: "03",
        text: "Inform people about who has access to their information",
    },
    {
        index: "04",
        text: "Have provisions in cases of lost, corrupted or compromised data",
    },
    {
        index: "05",
        text: "Allow people to request that we modify, erase, reduce or correct data contained in our databases",
    },
];

const COMMITTED_ACTIONS = [
    {
        index: "01",
        text: "Restrict and monitor access to sensitive data",
    },
    {
        index: "02",
        text: "Develop transparent data collection procedures",
    },
    {
        index: "03",
        text: "Train employees in online privacy and security measures",
    },
    {
        index: "04",
        text: "Build secure networks to protect online data from cyberattacks",
    },
    {
        index: "05",
        text: "Establish clear procedures for reporting privacy breaches or data misuse",
    },
    {
        index: "06",
        text: "Include contract clauses or communicate statements on how we handle data",
    },
    {
        index: "07",
        text: "Establish data protection practices (document shredding, secure locks, data encryption, frequent backups, access authorization etc.)",
    },
];

export class PrivacyPolicyPage extends Component {
    static template = "mansmith_v2.PrivacyPolicyPage";
    static props = {};

    setup() {
        this.store = useState(mansmithStore);
        this.sections = POLICY_SECTIONS;
        this.dataWillBe = DATA_WILL_BE;
        this.dataWillNotBe = DATA_WILL_NOT_BE;
        this.directObligations = DIRECT_OBLIGATIONS;
        this.committedActions = COMMITTED_ACTIONS;

        this.state = useState({
            activeSection: "pp-scope",
        });
    }

    onBackHome() {
        this.store.openPage("home", "top");
    }

    onScrollToSection(sectionId) {
        this.state.activeSection = sectionId;
        const el = document.getElementById(sectionId);
        if (el) {
            smoothScrollToElement(el, 84, 580);
        }
    }

    onContactDataDesk() {
        this.store.jumpToInquiry("Data Privacy & Protection Request");
    }
}

