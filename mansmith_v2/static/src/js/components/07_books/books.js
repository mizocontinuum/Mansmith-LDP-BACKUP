import { Component, onMounted, onWillUnmount, useEffect, useRef, useState } from "../../core/ui_runtime.js";
import {
    BOOK_CATEGORIES,
    BOOKS_ECOMMERCE_CATALOG,
    BOOKS_EXECUTIVE_BUNDLE,
    formatPhp,
} from "../../data/mansmith_catalog.js";
import { mansmithStore } from "../../services/mansmith_store_service.js";
import { smoothScrollToElement } from "../../services/motion_utils.js";
import { mountBooksShowcaseStage } from "../../stage3d/books_showcase_stage.js";

const VIEW_MODES = [
    { id: "hero", label: "3/4 View" },
    { id: "front", label: "Front" },
    { id: "spine", label: "Spine" },
    { id: "back", label: "Back" },
    { id: "edge", label: "Pages" },
];

export class BooksPage extends Component {
    static template = "mansmith_v2.BooksPage";
    static props = {};

    setup() {
        this.store = useState(mansmithStore);
        this.stageContainerRef = useRef("stageContainer");
        this.stageAnchorRef = useRef("stageAnchor");
        this.categories = BOOK_CATEGORIES;
        this.allBooks = BOOKS_ECOMMERCE_CATALOG;
        this.bundleOffer = BOOKS_EXECUTIVE_BUNDLE;
        this.viewModes = VIEW_MODES;

        this.reducedMotion =
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        const initialBookId =
            this.store.selectedBookId &&
            this.allBooks.some((b) => b.id === this.store.selectedBookId)
                ? this.store.selectedBookId
                : this.allBooks[0].id;

        this.state = useState({
            activeBookId: initialBookId,
            activeCategory: "all",
            sortBy: "featured",
            searchQuery: "",
            quantity: 1,
            activeView: "hero",
            autoRotate: false,
            controlsExpanded: true,
            webglUnavailable: false,
            justAddedId: null,
        });

        this._stageController = null;
        this._addedFeedbackTimer = null;

        useEffect(
            () => {
                if (this._stageController) {
                    this._stageController.setTheme(this.store.theme);
                }
            },
            () => [this.store.theme]
        );

        useEffect(
            () => {
                if (this.store.selectedBookId && this.store.selectedBookId !== this.state.activeBookId) {
                    const match = this.allBooks.find((b) => b.id === this.store.selectedBookId);
                    if (match) {
                        this.selectBook(match.id, false);
                    }
                }
            },
            () => [this.store.selectedBookId]
        );

        onMounted(() => {
            const el = this.stageContainerRef.el;
            if (!el) return;
            this._stageController = mountBooksShowcaseStage(el, {
                initialBook: this.activeBook,
                preloadUrls: this.allBooks.map((b) => b.coverUrl),
                theme: this.store.theme,
                autoRotate: false,
                reducedMotion: this.reducedMotion,
                onUnavailable: () => {
                    this.state.webglUnavailable = true;
                },
                onInteractionStart: () => {
                    this.state.autoRotate = false;
                },
                onPresetReset: () => {
                    this.state.activeView = "hero";
                    this.state.autoRotate = false;
                },
            });
        });

        onWillUnmount(() => {
            if (this._addedFeedbackTimer) {
                window.clearTimeout(this._addedFeedbackTimer);
            }
            if (this._stageController) {
                this._stageController.destroy();
                this._stageController = null;
            }
        });
    }

    get activeBook() {
        return (
            this.allBooks.find((b) => b.id === this.state.activeBookId) ||
            this.allBooks[0]
        );
    }

    get activeBookIndex() {
        const idx = this.allBooks.findIndex((b) => b.id === this.state.activeBookId);
        return idx >= 0 ? idx : 0;
    }

    get counterLabel() {
        return `${String(this.activeBookIndex + 1).padStart(2, "0")} / ${String(
            this.allBooks.length
        ).padStart(2, "0")}`;
    }

    get filteredBooks() {
        const q = this.state.searchQuery.trim().toLowerCase();
        const list = this.allBooks.filter((b) => {
            const catMatch =
                this.state.activeCategory === "all" ||
                b.category === this.state.activeCategory;
            if (!catMatch) return false;
            if (!q) return true;
            return (
                b.title.toLowerCase().includes(q) ||
                b.subtitle.toLowerCase().includes(q) ||
                b.author.toLowerCase().includes(q) ||
                b.category.toLowerCase().includes(q)
            );
        });

        if (this.state.sortBy === "price-asc") {
            return [...list].sort((a, b) => a.pricePhp - b.pricePhp);
        }
        if (this.state.sortBy === "price-desc") {
            return [...list].sort((a, b) => b.pricePhp - a.pricePhp);
        }
        if (this.state.sortBy === "title") {
            return [...list].sort((a, b) => a.title.localeCompare(b.title));
        }
        return list;
    }

    get resultsSummary() {
        const count = this.filteredBooks.length;
        return count === 1 ? "1 Volume" : `${count} Volumes`;
    }

    get hasActiveFilters() {
        return (
            this.state.activeCategory !== "all" ||
            Boolean(this.state.searchQuery.trim()) ||
            this.state.sortBy !== "featured"
        );
    }

    formatPrice(amount) {
        return formatPhp(amount);
    }

    get activeLineTotalFormatted() {
        return formatPhp(this.activeBook.pricePhp * this.state.quantity);
    }

    getBookQtyInCart(bookId) {
        return this.store.cartQuantities[bookId] || 0;
    }

    onBackHome() {
        this.store.openPage("home", "top");
    }

    selectBook(bookId, scrollToStage = false) {
        const book = this.allBooks.find((b) => b.id === bookId);
        if (!book) return;
        this.state.activeBookId = book.id;
        this.store.selectedBookId = book.id;
        this.state.quantity = 1;

        if (this._stageController) {
            this._stageController.setBook(book);
        }
        if (scrollToStage && this.stageAnchorRef.el) {
            smoothScrollToElement(this.stageAnchorRef.el, 84, 580);
        }
    }

    onPrevBook() {
        const prevIdx =
            (this.activeBookIndex - 1 + this.allBooks.length) % this.allBooks.length;
        this.selectBook(this.allBooks[prevIdx].id, false);
    }

    onNextBook() {
        const nextIdx = (this.activeBookIndex + 1) % this.allBooks.length;
        this.selectBook(this.allBooks[nextIdx].id, false);
    }

    onSetViewPreset(presetId) {
        this.state.activeView = presetId;
        this.state.autoRotate = false;
        this._stageController?.setViewPreset(presetId);
    }

    onToggleAutoRotate() {
        if (this.reducedMotion) return;
        this.state.autoRotate = !this.state.autoRotate;
        this._stageController?.setAutoRotate(this.state.autoRotate);
    }

    onZoomIn() {
        this._stageController?.setZoomDelta(0.08);
    }

    onZoomOut() {
        this._stageController?.setZoomDelta(-0.08);
    }

    onToggleControlsBar() {
        this.state.controlsExpanded = !this.state.controlsExpanded;
    }

    onStepQuantity(delta) {
        this.state.quantity = Math.max(1, Math.min(50, this.state.quantity + delta));
    }

    onAddActiveBookToBag() {
        const book = this.activeBook;
        this.store.addBook(book, this.state.quantity, false);
        this._flashAddedFeedback(book.id);
    }

    onAddCardBookToBag(book) {
        this.store.addBook(book, 1, false);
        this._flashAddedFeedback(book.id);
    }

    onAddBundleToBag() {
        this.store.addCartItem(
            {
                id: this.bundleOffer.id,
                kind: "book",
                title: this.bundleOffer.title,
                subtitle: "7 Printed Volumes · Executive Box Bundle",
                pricePhp: this.bundleOffer.pricePhp,
            },
            true
        );
    }

    onOpenBag() {
        this.store.cartOpen = true;
    }

    onSetCategory(categoryId) {
        this.state.activeCategory = categoryId;
    }

    onClearSearch() {
        this.state.searchQuery = "";
    }

    onResetFilters() {
        this.state.activeCategory = "all";
        this.state.sortBy = "featured";
        this.state.searchQuery = "";
    }

    onBulkQuoteClick() {
        this.store.jumpToInquiry("Mansmith Books Corporate Bulk Order");
    }

    _flashAddedFeedback(id) {
        this.state.justAddedId = id;
        if (this._addedFeedbackTimer) {
            window.clearTimeout(this._addedFeedbackTimer);
        }
        this._addedFeedbackTimer = window.setTimeout(() => {
            this.state.justAddedId = null;
        }, 1600);
    }
}

