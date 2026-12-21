const SVG_NS = "http://www.w3.org/2000/svg";
const ITERATE_KEY = Symbol("iterate");
const RAW_TARGET = Symbol("rawTarget");

const BOOLEAN_ATTRS = new Set([
    "disabled",
    "checked",
    "readonly",
    "required",
    "multiple",
    "hidden",
    "selected",
]);

const VOID_TAGS = new Set([
    "area",
    "base",
    "br",
    "col",
    "embed",
    "hr",
    "img",
    "input",
    "link",
    "meta",
    "param",
    "source",
    "track",
    "wbr",
]);

// ---------- Reactivity ----------

const proxyCache = new WeakMap();
const depsMap = new WeakMap();
let activeObserver = null;
const observerStack = [];

let scheduledObservers = new Set();
let flushQueued = false;

function queueObserver(observer) {
    scheduledObservers.add(observer);
    if (!flushQueued) {
        flushQueued = true;
        queueMicrotask(() => {
            flushQueued = false;
            const batch = Array.from(scheduledObservers);
            scheduledObservers.clear();
            for (const obs of batch) {
                obs();
            }
        });
    }
}

function isTrackableObject(val) {
    if (!val || typeof val !== "object") return false;
    if (Array.isArray(val)) return true;
    const proto = Object.getPrototypeOf(val);
    return proto === Object.prototype || proto === null;
}

export function toRaw(val) {
    if (!val || typeof val !== "object") return val;
    return val[RAW_TARGET] || val;
}

function track(target, key) {
    if (!activeObserver) return;
    let targetDeps = depsMap.get(target);
    if (!targetDeps) {
        targetDeps = new Map();
        depsMap.set(target, targetDeps);
    }
    let keyDeps = targetDeps.get(key);
    if (!keyDeps) {
        keyDeps = new Set();
        targetDeps.set(key, keyDeps);
    }
    keyDeps.add(activeObserver);
    activeObserver._deps?.add(keyDeps);
}

function trigger(target, key) {
    const targetDeps = depsMap.get(target);
    if (!targetDeps) return;
    const toRun = new Set();
    const keyDeps = targetDeps.get(key);
    if (keyDeps) {
        for (const obs of keyDeps) toRun.add(obs);
    }
    if (Array.isArray(target) && (key === "length" || /^\d+$/.test(String(key)))) {
        const iterDeps = targetDeps.get(ITERATE_KEY);
        if (iterDeps) {
            for (const obs of iterDeps) toRun.add(obs);
        }
    }
    for (const obs of toRun) {
        queueObserver(obs);
    }
}

export function reactive(target) {
    if (!isTrackableObject(target)) return target;
    const raw = toRaw(target);
    if (proxyCache.has(raw)) return proxyCache.get(raw);

    const proxy = new Proxy(raw, {
        get(obj, prop, receiver) {
            if (prop === RAW_TARGET) return obj;
            if (typeof prop === "symbol") {
                if (prop === Symbol.iterator) {
                    track(obj, ITERATE_KEY);
                }
                return Reflect.get(obj, prop, receiver);
            }
            const desc = Object.getOwnPropertyDescriptor(obj, prop);
            if (desc && desc.get) {
                return Reflect.get(obj, prop, receiver);
            }
            track(obj, prop);
            const value = Reflect.get(obj, prop, receiver);
            return isTrackableObject(value) ? reactive(value) : value;
        },
        ownKeys(obj) {
            track(obj, ITERATE_KEY);
            return Reflect.keys ? Reflect.keys(obj) : Reflect.ownKeys(obj);
        },
        has(obj, prop) {
            track(obj, prop);
            return Reflect.has(obj, prop);
        },
        set(obj, prop, value, receiver) {
            const hadKey = Object.prototype.hasOwnProperty.call(obj, prop);
            const oldVal = obj[prop];
            const rawVal = toRaw(value);
            const ok = Reflect.set(obj, prop, rawVal, obj);
            if (!hadKey || !Object.is(oldVal, rawVal)) {
                trigger(obj, prop);
                if (!hadKey || Array.isArray(obj)) {
                    trigger(obj, ITERATE_KEY);
                }
            }
            return ok;
        },
        deleteProperty(obj, prop) {
            const hadKey = Object.prototype.hasOwnProperty.call(obj, prop);
            const ok = Reflect.deleteProperty(obj, prop);
            if (hadKey && ok) {
                trigger(obj, prop);
                trigger(obj, ITERATE_KEY);
            }
            return ok;
        },
    });

    proxyCache.set(raw, proxy);
    return proxy;
}

// ---------- Component Lifecycle & Hooks ----------

let currentSetupInstance = null;

export function useState(initial) {
    return reactive(initial);
}

export function useRef(name) {
    if (!currentSetupInstance) {
        return { el: null };
    }
    const inst = currentSetupInstance;
    if (!inst.__refs[name]) {
        inst.__refs[name] = { el: null };
    }
    return inst.__refs[name];
}

export function onMounted(fn) {
    if (currentSetupInstance && typeof fn === "function") {
        currentSetupInstance.__mounted.push(fn);
    }
}

export function onWillUnmount(fn) {
    if (currentSetupInstance && typeof fn === "function") {
        currentSetupInstance.__unmounted.push(fn);
    }
}

export function useEffect(fn, depsGetter) {
    if (currentSetupInstance && typeof fn === "function") {
        currentSetupInstance.__effects.push({
            fn,
            depsGetter: typeof depsGetter === "function" ? depsGetter : null,
            prevDeps: undefined,
            cleanup: undefined,
        });
    }
}

export class Component {
    constructor(props = {}) {
        this.props = props;
        this.__refs = Object.create(null);
        this.__mounted = [];
        this.__unmounted = [];
        this.__effects = [];
        this.__isMounted = false;
        this.__destroyed = false;
        this.__vnode = null;
        this.__anchorStart = null;
        this.__anchorEnd = null;
        this.__invalidate = null;
    }

    setup() {}
}

// ---------- Template Registry & Scope Evaluation ----------

const parsedTemplateCache = new Map();
const rawTemplateMap = new Map();
const compiledExprCache = new Map();

export function registerTemplates(templates) {
    for (const [name, html] of Object.entries(templates)) {
        rawTemplateMap.set(name, html);
    }
}

function getTemplateElement(templateName) {
    if (parsedTemplateCache.has(templateName)) {
        return parsedTemplateCache.get(templateName);
    }
    const html = rawTemplateMap.get(templateName);
    if (!html) {
        throw new Error(`Missing HTML template: ${templateName}`);
    }
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const tpl =
        doc.querySelector(`template[data-template="${templateName}"]`) ||
        doc.querySelector("template[data-template]");
    const rootNodes = tpl
        ? Array.from(tpl.content.childNodes)
        : Array.from(doc.body.childNodes);
    const cleaned = rootNodes.filter(
        (n) => !(n.nodeType === Node.TEXT_NODE && !n.textContent.trim())
    );
    parsedTemplateCache.set(templateName, cleaned);
    return cleaned;
}

const instanceKeysCache = new WeakMap();

function getInstanceBindings(component) {
    const proto = Object.getPrototypeOf(component);
    let protoKeys = instanceKeysCache.get(proto);
    if (!protoKeys) {
        protoKeys = [];
        let cur = proto;
        while (cur && cur !== Component.prototype && cur !== Object.prototype) {
            for (const name of Object.getOwnPropertyNames(cur)) {
                if (name !== "constructor" && name !== "setup" && !name.startsWith("__")) {
                    protoKeys.push(name);
                }
            }
            cur = Object.getPrototypeOf(cur);
        }
        instanceKeysCache.set(proto, Array.from(new Set(protoKeys)));
        protoKeys = instanceKeysCache.get(proto);
    }
    const ownKeys = Object.keys(component).filter((k) => !k.startsWith("__"));
    return Array.from(new Set([...ownKeys, ...protoKeys]));
}

function evalExpr(expr, component, locals) {
    const trimmed = String(expr || "").trim();
    if (!trimmed) return undefined;

    const instKeys = getInstanceBindings(component);
    const localKeys = locals ? Object.keys(locals) : [];
    const allKeys = Array.from(new Set([...instKeys, ...localKeys]));
    const cacheKey = `${trimmed}::${allKeys.join(",")}`;

    let fn = compiledExprCache.get(cacheKey);
    if (!fn) {
        try {
            fn = new Function(...allKeys, `return (${trimmed});`);
        } catch (err) {
            console.error(`Template expression compile error: "${trimmed}"`, err);
            return undefined;
        }
        compiledExprCache.set(cacheKey, fn);
    }

    const args = allKeys.map((k) => {
        if (locals && Object.prototype.hasOwnProperty.call(locals, k)) {
            return locals[k];
        }
        const val = component[k];
        if (typeof val === "function") {
            return val.bind(component);
        }
        return val;
    });

    try {
        return fn.apply(component, args);
    } catch (err) {
        console.error(`Template expression runtime error: "${trimmed}"`, err);
        return undefined;
    }
}

function getPathValue(component, locals, path) {
    const parts = path.split(".").map((p) => p.trim()).filter(Boolean);
    if (parts.length === 0) return undefined;
    let cur =
        locals && Object.prototype.hasOwnProperty.call(locals, parts[0])
            ? locals[parts[0]]
            : component[parts[0]];
    for (let i = 1; i < parts.length; i++) {
        if (cur == null) return undefined;
        cur = cur[parts[i]];
    }
    return cur;
}

function setPathValue(component, locals, path, value) {
    const parts = path.split(".").map((p) => p.trim()).filter(Boolean);
    if (parts.length === 0) return;
    let cur =
        locals && Object.prototype.hasOwnProperty.call(locals, parts[0])
            ? locals[parts[0]]
            : component[parts[0]];
    if (parts.length === 1) {
        if (locals && Object.prototype.hasOwnProperty.call(locals, parts[0])) {
            locals[parts[0]] = value;
        } else {
            component[parts[0]] = value;
        }
        return;
    }
    for (let i = 1; i < parts.length - 1; i++) {
        if (cur == null) return;
        cur = cur[parts[i]];
    }
    if (cur != null) {
        cur[parts[parts.length - 1]] = value;
    }
}

function kebabToCamel(str) {
    return str.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
}

// ---------- VNode Builders ----------

function createTextVNode(text, key = null) {
    return { type: "text", key, text: text == null ? "" : String(text), _el: null };
}

function createFragmentVNode(children, key = null) {
    return {
        type: "fragment",
        key,
        children,
        _anchorStart: null,
        _anchorEnd: null,
    };
}

function createComponentVNode(ctor, props, key = null) {
    return {
        type: "component",
        key,
        ctor,
        props,
        _instance: null,
        _anchorStart: null,
        _anchorEnd: null,
    };
}

function createElementVNode(tag, isSvg, propsData) {
    return {
        type: "element",
        tag,
        isSvg,
        key: propsData.key ?? null,
        attrs: propsData.attrs,
        events: propsData.events,
        model: propsData.model,
        refName: propsData.refName,
        textContent: propsData.textContent,
        children: propsData.children,
        _el: null,
    };
}

function isWhitespaceText(node) {
    return node.nodeType === Node.TEXT_NODE && !node.textContent.trim();
}

function buildVNodesFromList(nodeList, component, locals, inSvg = false, keyPrefix = "") {
    const result = [];
    const nodes = Array.from(nodeList);
    let i = 0;

    while (i < nodes.length) {
        const node = nodes[i];

        if (node.nodeType === Node.COMMENT_NODE) {
            i++;
            continue;
        }

        if (node.nodeType === Node.TEXT_NODE) {
            if (node.textContent) {
                result.push(createTextVNode(node.textContent));
            }
            i++;
            continue;
        }

        if (node.nodeType !== Node.ELEMENT_NODE) {
            i++;
            continue;
        }

        const el = node;
        const tagName = el.tagName.toLowerCase();

        // Check conditional branch directive: data-if
        if (el.hasAttribute("data-if")) {
            const ifStartIdx = i;
            const branches = [{ condExpr: el.getAttribute("data-if"), node: el }];
            let j = i + 1;
            while (j < nodes.length) {
                const next = nodes[j];
                if (isWhitespaceText(next) || next.nodeType === Node.COMMENT_NODE) {
                    j++;
                    continue;
                }
                if (
                    next.nodeType === Node.ELEMENT_NODE &&
                    (next.hasAttribute("data-elif") || next.hasAttribute("data-else"))
                ) {
                    branches.push({
                        condExpr: next.hasAttribute("data-elif")
                            ? next.getAttribute("data-elif")
                            : null,
                        node: next,
                        isElse: next.hasAttribute("data-else"),
                    });
                    j++;
                    if (next.hasAttribute("data-else")) break;
                    continue;
                }
                break;
            }
            i = j;

            let matchedIdx = -1;
            for (let b = 0; b < branches.length; b++) {
                const br = branches[b];
                if (br.isElse || Boolean(evalExpr(br.condExpr, component, locals))) {
                    matchedIdx = b;
                    break;
                }
            }

            if (matchedIdx >= 0) {
                const chosen = branches[matchedIdx].node;
                const branchKey = `${keyPrefix}if:${ifStartIdx}:${matchedIdx}`;
                const rendered = buildSingleElementVNode(
                    chosen,
                    component,
                    locals,
                    inSvg,
                    branchKey
                );
                result.push(createFragmentVNode(rendered, branchKey));
            }
            continue;
        }

        // Skip stray data-elif / data-else if encountered without preceding data-if
        if (el.hasAttribute("data-elif") || el.hasAttribute("data-else")) {
            i++;
            continue;
        }

        // Handle data-set (local scoped variable) on <template data-set="name" data-value="expr">
        if (tagName === "template" && el.hasAttribute("data-set")) {
            const varName = el.getAttribute("data-set");
            const valExpr = el.getAttribute("data-value") || "undefined";
            locals = {
                ...locals,
                [varName]: evalExpr(valExpr, component, locals),
            };
            if (el.content && el.content.childNodes.length > 0) {
                result.push(
                    ...buildVNodesFromList(
                        el.content.childNodes,
                        component,
                        locals,
                        inSvg,
                        keyPrefix
                    )
                );
            }
            i++;
            continue;
        }

        // Handle <template data-each="...">
        if (tagName === "template" && el.hasAttribute("data-each")) {
            const listExpr = el.getAttribute("data-each");
            const itemName = el.getAttribute("data-as") || "item";
            const keyExpr = el.getAttribute("data-key");
            const rawList = evalExpr(listExpr, component, locals);
            const items = Array.isArray(rawList) ? rawList : [];
            const fragChildren = [];

            for (let idx = 0; idx < items.length; idx++) {
                const iterLocals = {
                    ...locals,
                    [itemName]: items[idx],
                    [`${itemName}_index`]: idx,
                };
                const itemKey = keyExpr
                    ? evalExpr(keyExpr, component, iterLocals)
                    : idx;
                const itemNodes = buildVNodesFromList(
                    el.content.childNodes,
                    component,
                    iterLocals,
                    inSvg,
                    `${keyPrefix}each:${String(itemKey)}:`
                );
                fragChildren.push(createFragmentVNode(itemNodes, String(itemKey)));
            }
            result.push(createFragmentVNode(fragChildren, `${keyPrefix}each-list:${i}`));
            i++;
            continue;
        }

        const single = buildSingleElementVNode(el, component, locals, inSvg, keyPrefix);
        result.push(...single);
        i++;
    }

    return result;
}

function buildSingleElementVNode(el, component, locals, inSvg, keyPrefix) {
    const tagName = el.tagName.toLowerCase();

    // <template data-text="expr"> -> pure text node
    if (tagName === "template" && el.hasAttribute("data-text")) {
        const val = evalExpr(el.getAttribute("data-text"), component, locals);
        return [createTextVNode(val == null ? "" : String(val))];
    }

    // <template data-component="CompName" ...>
    if (el.hasAttribute("data-component")) {
        const compName = el.getAttribute("data-component");
        const compMap = component.constructor.components || {};
        const Ctor = compMap[compName];
        if (!Ctor) {
            console.error(`Unknown child component "${compName}" in`, component.constructor.name);
            return [];
        }
        const compProps = {};
        let explicitKey = null;
        for (const attr of Array.from(el.attributes)) {
            if (attr.name === "data-component" || attr.name === "data-if" || attr.name === "data-elif" || attr.name === "data-else") {
                continue;
            }
            if (attr.name === "data-key") {
                explicitKey = evalExpr(attr.value, component, locals);
                continue;
            }
            if (attr.name.startsWith("data-prop-")) {
                const propKey = kebabToCamel(attr.name.slice("data-prop-".length));
                compProps[propKey] = evalExpr(attr.value, component, locals);
                continue;
            }
            if (attr.name.startsWith("data-attr-")) {
                const propKey = kebabToCamel(attr.name.slice("data-attr-".length));
                compProps[propKey] = evalExpr(attr.value, component, locals);
                continue;
            }
            const propKey = kebabToCamel(attr.name);
            if (attr.value === "true") compProps[propKey] = true;
            else if (attr.value === "false") compProps[propKey] = false;
            else compProps[propKey] = attr.value;
        }
        const compKey = explicitKey != null ? String(explicitKey) : `${keyPrefix}comp:${compName}`;
        return [createComponentVNode(Ctor, compProps, compKey)];
    }

    // <template> container without component/each/text (e.g. from <template data-if="...">)
    if (tagName === "template") {
        // Inside <template>, data-let may also appear on <template data-if>
        let nextLocals = locals;
        if (el.hasAttribute("data-let")) {
            const varName = el.getAttribute("data-let");
            const valExpr = el.getAttribute("data-value") || "undefined";
            nextLocals = {
                ...locals,
                [varName]: evalExpr(valExpr, component, locals),
            };
        }
        return buildVNodesFromList(el.content.childNodes, component, nextLocals, inSvg, keyPrefix);
    }

    // Standard HTML or SVG element
    const nextIsSvg = inSvg || tagName === "svg";
    const attrs = {};
    const events = {};
    let model = null;
    let refName = null;
    let explicitKey = null;
    let textContent = null;

    for (const attr of Array.from(el.attributes)) {
        const name = attr.name;
        const val = attr.value;
        if (name === "data-if" || name === "data-elif" || name === "data-else") {
            continue;
        }
        if (name === "data-key") {
            const k = evalExpr(val, component, locals);
            explicitKey = k == null ? null : String(k);
            continue;
        }
        if (name === "data-ref") {
            refName = val.trim();
            continue;
        }
        if (name === "data-model") {
            model = val.trim();
            continue;
        }
        if (name === "data-text") {
            const txt = evalExpr(val, component, locals);
            textContent = txt == null ? "" : String(txt);
            continue;
        }
        if (name.startsWith("data-attr-")) {
            const targetAttr = name.slice("data-attr-".length);
            attrs[targetAttr] = evalExpr(val, component, locals);
            continue;
        }
        if (name.startsWith("data-on-")) {
            const spec = name.slice("data-on-".length);
            const parts = spec.split(".");
            const eventName = parts[0];
            const modifiers = parts.slice(1);
            const handlerOrResult = evalExpr(val, component, locals);
            events[spec] = {
                eventName,
                modifiers,
                fn: typeof handlerOrResult === "function" ? handlerOrResult : null,
            };
            continue;
        }
        attrs[name] = val;
    }

    const children =
        textContent !== null
            ? [createTextVNode(textContent)]
            : buildVNodesFromList(el.childNodes, component, locals, nextIsSvg, "");

    return [
        createElementVNode(tagName, nextIsSvg, {
            key: explicitKey,
            attrs,
            events,
            model,
            refName,
            textContent,
            children,
        }),
    ];
}

// ---------- DOM Mounting, Patching & Unmounting ----------

function applyAttribute(el, name, value, isSvg) {
    if (BOOLEAN_ATTRS.has(name)) {
        const isBoolOn =
            value !== false &&
            value !== null &&
            value !== undefined &&
            value !== "false";
        if (isBoolOn) {
            el.setAttribute(name, value === true ? "" : String(value));
            if (name in el) el[name] = true;
        } else {
            el.removeAttribute(name);
            if (name in el) el[name] = false;
        }
        return;
    }

    if (value === false || value === null || value === undefined) {
        el.removeAttribute(name);
        if (name === "value" && "value" in el && document.activeElement !== el) {
            el.value = "";
        }
        return;
    }

    const strVal = value === true ? "" : String(value);
    if (name === "class" && !isSvg) {
        if (el.className !== strVal) el.className = strVal;
        return;
    }
    if (name === "value" && "value" in el && !isSvg) {
        if (document.activeElement !== el && el.value !== strVal) {
            el.value = strVal;
        }
        el.setAttribute("value", strVal);
        return;
    }
    if (el.getAttribute(name) !== strVal) {
        el.setAttribute(name, strVal);
    }
}

function syncEvents(el, oldEvents, newEvents) {
    if (!el.__msEventMap) {
        el.__msEventMap = Object.create(null);
    }
    const map = el.__msEventMap;

    // Remove old handlers not in newEvents
    for (const spec of Object.keys(oldEvents || {})) {
        if (!newEvents || !newEvents[spec]) {
            const entry = map[spec];
            if (entry) {
                el.removeEventListener(entry.eventName, entry.listener);
                delete map[spec];
            }
        }
    }

    // Add or update handlers
    for (const [spec, cfg] of Object.entries(newEvents || {})) {
        if (!map[spec]) {
            const entry = {
                eventName: cfg.eventName,
                modifiers: cfg.modifiers,
                fn: cfg.fn,
                listener(ev) {
                    if (entry.modifiers.includes("self") && ev.target !== el) {
                        return;
                    }
                    if (entry.modifiers.includes("prevent")) {
                        ev.preventDefault();
                    }
                    if (entry.modifiers.includes("stop")) {
                        ev.stopPropagation();
                    }
                    if (typeof entry.fn === "function") {
                        entry.fn(ev);
                    }
                },
            };
            map[spec] = entry;
            el.addEventListener(cfg.eventName, entry.listener);
        } else {
            map[spec].fn = cfg.fn;
            map[spec].modifiers = cfg.modifiers;
        }
    }
}

function syncModel(el, component, newModelPath) {
    if (el.__msModelInfo) {
        el.__msModelInfo.path = newModelPath;
        el.__msModelInfo.component = component;
    }
    if (newModelPath && !el.__msModelBound) {
        const info = { path: newModelPath, component };
        el.__msModelInfo = info;
        el.__msModelBound = true;
        const isCheckbox = el.tagName === "INPUT" && el.type === "checkbox";
        const evtName =
            el.tagName === "SELECT" || isCheckbox ? "change" : "input";
        el.addEventListener(evtName, () => {
            const nextVal = isCheckbox ? Boolean(el.checked) : el.value;
            setPathValue(info.component, null, info.path, nextVal);
        });
    }
    if (newModelPath) {
        const val = getPathValue(component, null, newModelPath);
        if (el.tagName === "INPUT" && el.type === "checkbox") {
            el.checked = Boolean(val);
        } else {
            const strVal = val == null ? "" : String(val);
            if (el.value !== strVal && (document.activeElement !== el || el.tagName === "SELECT")) {
                el.value = strVal;
            }
        }
    }
}

function getVNodeFirstNode(vnode) {
    if (!vnode) return null;
    if (vnode.type === "text" || vnode.type === "element") return vnode._el;
    return vnode._anchorStart;
}

function removeVNodeNodes(vnode, parent) {
    if (!vnode) return;
    if (vnode.type === "text" || vnode.type === "element") {
        if (vnode._el && vnode._el.parentNode === parent) {
            parent.removeChild(vnode._el);
        }
        return;
    }
    const start = vnode._anchorStart;
    const end = vnode._anchorEnd;
    if (!start || !end || start.parentNode !== parent) return;
    let cur = start;
    while (cur) {
        const next = cur.nextSibling;
        parent.removeChild(cur);
        if (cur === end) break;
        cur = next;
    }
}

function moveVNodeBefore(vnode, parent, refNode) {
    if (!vnode) return;
    if (vnode.type === "text" || vnode.type === "element") {
        if (vnode._el) {
            parent.insertBefore(vnode._el, refNode);
        }
        return;
    }
    const start = vnode._anchorStart;
    const end = vnode._anchorEnd;
    if (!start || !end) return;
    let cur = start;
    while (cur) {
        const next = cur.nextSibling;
        parent.insertBefore(cur, refNode);
        if (cur === end) break;
        cur = next;
    }
}

function unmountVNode(vnode, component, parent, removeDom = true) {
    if (!vnode) return;
    if (vnode.type === "element") {
        if (vnode.refName && component.__refs[vnode.refName]?.el === vnode._el) {
            component.__refs[vnode.refName].el = null;
        }
        for (const child of vnode.children) {
            unmountVNode(child, component, vnode._el, false);
        }
        if (removeDom) removeVNodeNodes(vnode, parent);
        return;
    }
    if (vnode.type === "fragment") {
        for (const child of vnode.children) {
            unmountVNode(child, component, parent, false);
        }
        if (removeDom) removeVNodeNodes(vnode, parent);
        return;
    }
    if (vnode.type === "component") {
        const inst = vnode._instance;
        if (inst) {
            destroyComponentInstance(inst);
        }
        if (removeDom) removeVNodeNodes(vnode, parent);
        return;
    }
    if (vnode.type === "text" && removeDom) {
        removeVNodeNodes(vnode, parent);
    }
}

function mountVNode(vnode, parent, refNode, component) {
    if (vnode.type === "text") {
        const txt = document.createTextNode(vnode.text);
        vnode._el = txt;
        parent.insertBefore(txt, refNode);
        return;
    }

    if (vnode.type === "fragment") {
        const start = document.createComment("");
        const end = document.createComment("");
        vnode._anchorStart = start;
        vnode._anchorEnd = end;
        parent.insertBefore(start, refNode);
        parent.insertBefore(end, refNode);
        for (const child of vnode.children) {
            mountVNode(child, parent, end, component);
        }
        return;
    }

    if (vnode.type === "component") {
        const start = document.createComment("");
        const end = document.createComment("");
        vnode._anchorStart = start;
        vnode._anchorEnd = end;
        parent.insertBefore(start, refNode);
        parent.insertBefore(end, refNode);
        const inst = createAndMountComponentInstance(
            vnode.ctor,
            vnode.props,
            parent,
            start,
            end
        );
        vnode._instance = inst;
        return;
    }

    const el = vnode.isSvg
        ? document.createElementNS(SVG_NS, vnode.tag)
        : document.createElement(vnode.tag);
    vnode._el = el;

    for (const [k, v] of Object.entries(vnode.attrs)) {
        applyAttribute(el, k, v, vnode.isSvg);
    }
    syncEvents(el, null, vnode.events);
    if (vnode.model) {
        syncModel(el, component, vnode.model);
    }
    if (vnode.refName && component.__refs[vnode.refName]) {
        component.__refs[vnode.refName].el = el;
    }

    for (const child of vnode.children) {
        mountVNode(child, el, null, component);
    }
    parent.insertBefore(el, refNode);
}

function patchVNode(oldVNode, newVNode, parent, component) {
    if (oldVNode === newVNode) return;

    if (
        oldVNode.type !== newVNode.type ||
        oldVNode.key !== newVNode.key ||
        (oldVNode.type === "element" && oldVNode.tag !== newVNode.tag) ||
        (oldVNode.type === "component" && oldVNode.ctor !== newVNode.ctor)
    ) {
        const anchor = getVNodeFirstNode(oldVNode);
        mountVNode(newVNode, parent, anchor, component);
        unmountVNode(oldVNode, component, parent, true);
        return;
    }

    if (newVNode.type === "text") {
        const el = oldVNode._el;
        newVNode._el = el;
        if (oldVNode.text !== newVNode.text) {
            el.textContent = newVNode.text;
        }
        return;
    }

    if (newVNode.type === "fragment") {
        newVNode._anchorStart = oldVNode._anchorStart;
        newVNode._anchorEnd = oldVNode._anchorEnd;
        patchChildren(
            oldVNode.children,
            newVNode.children,
            parent,
            newVNode._anchorEnd,
            component
        );
        return;
    }

    if (newVNode.type === "component") {
        newVNode._anchorStart = oldVNode._anchorStart;
        newVNode._anchorEnd = oldVNode._anchorEnd;
        const inst = oldVNode._instance;
        newVNode._instance = inst;
        if (inst && !inst.__destroyed) {
            let propsChanged = false;
            const prevProps = inst.props || {};
            const nextProps = newVNode.props || {};
            const allPKeys = new Set([...Object.keys(prevProps), ...Object.keys(nextProps)]);
            for (const pk of allPKeys) {
                if (!Object.is(prevProps[pk], nextProps[pk])) {
                    propsChanged = true;
                    break;
                }
            }
            if (propsChanged) {
                inst.props = nextProps;
                inst.__invalidate?.();
            }
        }
        return;
    }

    // Element node
    const el = oldVNode._el;
    newVNode._el = el;

    // Diff attrs
    for (const oldKey of Object.keys(oldVNode.attrs)) {
        if (!Object.prototype.hasOwnProperty.call(newVNode.attrs, oldKey)) {
            applyAttribute(el, oldKey, undefined, newVNode.isSvg);
        }
    }
    for (const [newKey, newVal] of Object.entries(newVNode.attrs)) {
        applyAttribute(el, newKey, newVal, newVNode.isSvg);
    }

    syncEvents(el, oldVNode.events, newVNode.events);
    if (newVNode.model) {
        syncModel(el, component, newVNode.model);
    }
    if (newVNode.refName && component.__refs[newVNode.refName]) {
        component.__refs[newVNode.refName].el = el;
    }

    patchChildren(oldVNode.children, newVNode.children, el, null, component);
}

function patchChildren(oldChildren, newChildren, parent, endRefNode, component) {
    const oldLen = oldChildren.length;
    const newLen = newChildren.length;

    if (oldLen === 0 && newLen === 0) return;

    // Fast path: empty -> mount all
    if (oldLen === 0) {
        for (const c of newChildren) {
            mountVNode(c, parent, endRefNode, component);
        }
        return;
    }

    // Fast path: all removed -> unmount all
    if (newLen === 0) {
        for (const c of oldChildren) {
            unmountVNode(c, component, parent, true);
        }
        return;
    }

    // Keyed diff when children carry explicit keys (e.g. data-each or branches)
    const hasKeys = newChildren.some((c) => c.key !== null) || oldChildren.some((c) => c.key !== null);
    if (!hasKeys) {
        const minLen = Math.min(oldLen, newLen);
        for (let i = 0; i < minLen; i++) {
            patchVNode(oldChildren[i], newChildren[i], parent, component);
        }
        if (newLen > oldLen) {
            for (let i = oldLen; i < newLen; i++) {
                mountVNode(newChildren[i], parent, endRefNode, component);
            }
        } else if (oldLen > newLen) {
            for (let i = newLen; i < oldLen; i++) {
                unmountVNode(oldChildren[i], component, parent, true);
            }
        }
        return;
    }

    // Keyed matching preserving DOM order
    const keyedOld = new Map();
    const unkeyedOld = [];
    for (let i = 0; i < oldLen; i++) {
        const oc = oldChildren[i];
        if (oc.key !== null) {
            keyedOld.set(oc.key, oc);
        } else {
            unkeyedOld.push(oc);
        }
    }

    let unkeyedIdx = 0;
    const usedOld = new Set();
    const matchedPairs = new Array(newLen);

    for (let i = 0; i < newLen; i++) {
        const nc = newChildren[i];
        let match = null;
        if (nc.key !== null && keyedOld.has(nc.key)) {
            match = keyedOld.get(nc.key);
            keyedOld.delete(nc.key);
        } else if (nc.key === null && unkeyedIdx < unkeyedOld.length) {
            match = unkeyedOld[unkeyedIdx++];
        }
        if (match) {
            usedOld.add(match);
        }
        matchedPairs[i] = match;
    }

    // Unmount unused old children first
    for (const oc of oldChildren) {
        if (!usedOld.has(oc)) {
            unmountVNode(oc, component, parent, true);
        }
    }

    // Patch & reorder from right to left so getVNodeFirstNode(nextSibling) is exact
    let nextAnchor = endRefNode;
    for (let i = newLen - 1; i >= 0; i--) {
        const nc = newChildren[i];
        const match = matchedPairs[i];
        if (!match) {
            mountVNode(nc, parent, nextAnchor, component);
        } else {
            patchVNode(match, nc, parent, component);
            const curFirst = getVNodeFirstNode(nc);
            if (curFirst && curFirst.nextSibling !== nextAnchor) {
                // Only move if not already directly before nextAnchor
                const endNode =
                    nc.type === "fragment" || nc.type === "component"
                        ? nc._anchorEnd
                        : nc._el;
                if (!endNode || endNode.nextSibling !== nextAnchor) {
                    moveVNodeBefore(nc, parent, nextAnchor);
                }
            }
        }
        nextAnchor = getVNodeFirstNode(nc) || nextAnchor;
    }
}

// ---------- Component Lifecycle Orchestration ----------

function runEffects(instance) {
    for (const eff of instance.__effects) {
        const nextDeps = eff.depsGetter ? eff.depsGetter() : undefined;
        let shouldRun = false;
        if (eff.prevDeps === undefined) {
            shouldRun = true;
        } else if (!eff.depsGetter) {
            shouldRun = true;
        } else if (
            !Array.isArray(nextDeps) ||
            !Array.isArray(eff.prevDeps) ||
            nextDeps.length !== eff.prevDeps.length ||
            nextDeps.some((v, idx) => !Object.is(v, eff.prevDeps[idx]))
        ) {
            shouldRun = true;
        }
        if (shouldRun) {
            if (typeof eff.cleanup === "function") {
                try {
                    eff.cleanup();
                } catch (err) {
                    console.error(err);
                }
            }
            eff.prevDeps = Array.isArray(nextDeps) ? [...nextDeps] : nextDeps;
            const res = eff.fn();
            eff.cleanup = typeof res === "function" ? res : undefined;
        }
    }
}

function clearObserverDeps(observer) {
    if (!observer._deps) return;
    for (const set of observer._deps) {
        set.delete(observer);
    }
    observer._deps.clear();
}

function renderComponentInstance(instance, parent) {
    if (instance.__destroyed) return;
    const observer = instance.__invalidate;
    clearObserverDeps(observer);

    observerStack.push(activeObserver);
    activeObserver = observer;

    let newVNode;
    try {
        const tplName = instance.constructor.template;
        const tplNodes = getTemplateElement(tplName);
        const vnodes = buildVNodesFromList(tplNodes, instance, {}, false, "");
        newVNode = createFragmentVNode(vnodes, tplName);
    } finally {
        activeObserver = observerStack.pop() || null;
    }

    if (!instance.__vnode) {
        newVNode._anchorStart = instance.__anchorStart;
        newVNode._anchorEnd = instance.__anchorEnd;
        for (const child of newVNode.children) {
            mountVNode(child, parent, instance.__anchorEnd, instance);
        }
        instance.__vnode = newVNode;
    } else {
        patchVNode(instance.__vnode, newVNode, parent, instance);
        instance.__vnode = newVNode;
    }
}

function createAndMountComponentInstance(Ctor, props, parent, anchorStart, anchorEnd) {
    const instance = new Ctor(props);
    instance.__anchorStart = anchorStart;
    instance.__anchorEnd = anchorEnd;

    const prevSetup = currentSetupInstance;
    currentSetupInstance = instance;
    try {
        instance.setup();
    } finally {
        currentSetupInstance = prevSetup;
    }

    const invalidate = () => {
        if (instance.__destroyed) return;
        renderComponentInstance(instance, parent);
        runEffects(instance);
    };
    invalidate._deps = new Set();
    instance.__invalidate = invalidate;

    renderComponentInstance(instance, parent);
    instance.__isMounted = true;

    for (const fn of instance.__mounted) {
        try {
            fn();
        } catch (err) {
            console.error(err);
        }
    }
    runEffects(instance);

    return instance;
}

function destroyComponentInstance(instance) {
    if (!instance || instance.__destroyed) return;
    instance.__destroyed = true;
    clearObserverDeps(instance.__invalidate);

    if (instance.__vnode) {
        for (const child of instance.__vnode.children) {
            unmountVNode(child, instance, null, false);
        }
    }

    for (const eff of instance.__effects) {
        if (typeof eff.cleanup === "function") {
            try {
                eff.cleanup();
            } catch (err) {
                console.error(err);
            }
        }
    }

    for (const fn of instance.__unmounted) {
        try {
            fn();
        } catch (err) {
            console.error(err);
        }
    }
}

export function mountApp(RootComponent, rootEl, props = {}) {
    if (!rootEl) {
        throw new Error("Mount target element not found.");
    }
    rootEl.textContent = "";
    const start = document.createComment("ms-app-start");
    const end = document.createComment("ms-app-end");
    rootEl.appendChild(start);
    rootEl.appendChild(end);

    const instance = createAndMountComponentInstance(
        RootComponent,
        props,
        rootEl,
        start,
        end
    );
    return {
        instance,
        destroy() {
            destroyComponentInstance(instance);
            rootEl.textContent = "";
        },
    };
}
