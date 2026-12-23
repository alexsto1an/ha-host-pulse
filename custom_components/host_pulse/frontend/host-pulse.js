// node_modules/@lit/reactive-element/css-tag.js
/**
* @license
* Copyright 2019 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
var e = globalThis, t = e.ShadowRoot && (e.ShadyCSS === void 0 || e.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, n = Symbol(), r = /* @__PURE__ */ new WeakMap(), i = class {
	constructor(e, t, r) {
		if (this._$cssResult$ = !0, r !== n) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
		this.cssText = e, this.t = t;
	}
	get styleSheet() {
		let e = this.o, n = this.t;
		if (t && e === void 0) {
			let t = n !== void 0 && n.length === 1;
			t && (e = r.get(n)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), t && r.set(n, e));
		}
		return e;
	}
	toString() {
		return this.cssText;
	}
}, a = (e) => new i(typeof e == "string" ? e : e + "", void 0, n), o = (e, ...t) => new i(e.length === 1 ? e[0] : t.reduce((t, n, r) => t + ((e) => {
	if (!0 === e._$cssResult$) return e.cssText;
	if (typeof e == "number") return e;
	throw Error("Value passed to 'css' function must be a 'css' function result: " + e + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
})(n) + e[r + 1], e[0]), e, n), s = (n, r) => {
	if (t) n.adoptedStyleSheets = r.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
	else for (let t of r) {
		let r = document.createElement("style"), i = e.litNonce;
		i !== void 0 && r.setAttribute("nonce", i), r.textContent = t.cssText, n.appendChild(r);
	}
}, c = t ? (e) => e : (e) => e instanceof CSSStyleSheet ? ((e) => {
	let t = "";
	for (let n of e.cssRules) t += n.cssText;
	return a(t);
})(e) : e, { is: l, defineProperty: u, getOwnPropertyDescriptor: d, getOwnPropertyNames: f, getOwnPropertySymbols: p, getPrototypeOf: m } = Object, h = globalThis, g = h.trustedTypes, _ = g ? g.emptyScript : "", v = h.reactiveElementPolyfillSupport, y = (e, t) => e, b = {
	toAttribute(e, t) {
		/**
		* @license
		* Copyright 2017 Google LLC
		* SPDX-License-Identifier: BSD-3-Clause
		*/
		switch (t) {
			case Boolean:
				e = e ? _ : null;
				break;
			case Object:
			case Array: e = e == null ? e : JSON.stringify(e);
		}
		return e;
	},
	fromAttribute(e, t) {
		let n = e;
		switch (t) {
			case Boolean:
				n = e !== null;
				break;
			case Number:
				n = e === null ? null : Number(e);
				break;
			case Object:
			case Array: try {
				n = JSON.parse(e);
			} catch {
				n = null;
			}
		}
		return n;
	}
}, x = (e, t) => !l(e, t), S = {
	attribute: !0,
	type: String,
	converter: b,
	reflect: !1,
	useDefault: !1,
	hasChanged: x
};
Symbol.metadata ??= Symbol("metadata"), h.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var C = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ??= []).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = S) {
		if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
			let n = Symbol(), r = this.getPropertyDescriptor(e, n, t);
			r !== void 0 && u(this.prototype, e, r);
		}
	}
	static getPropertyDescriptor(e, t, n) {
		let { get: r, set: i } = d(this.prototype, e) ?? {
			get() {
				return this[t];
			},
			set(e) {
				this[t] = e;
			}
		};
		return {
			get: r,
			set(t) {
				let a = r?.call(this);
				i?.call(this, t), this.requestUpdate(e, a, n);
			},
			configurable: !0,
			enumerable: !0
		};
	}
	static getPropertyOptions(e) {
		return this.elementProperties.get(e) ?? S;
	}
	static _$Ei() {
		if (this.hasOwnProperty(y("elementProperties"))) return;
		let e = m(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(y("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(y("properties"))) {
			let e = this.properties, t = [...f(e), ...p(e)];
			for (let n of t) this.createProperty(n, e[n]);
		}
		let e = this[Symbol.metadata];
		if (e !== null) {
			let t = litPropertyMetadata.get(e);
			if (t !== void 0) for (let [e, n] of t) this.elementProperties.set(e, n);
		}
		this._$Eh = /* @__PURE__ */ new Map();
		for (let [e, t] of this.elementProperties) {
			let n = this._$Eu(e, t);
			n !== void 0 && this._$Eh.set(n, e);
		}
		this.elementStyles = this.finalizeStyles(this.styles);
	}
	static finalizeStyles(e) {
		let t = [];
		if (Array.isArray(e)) {
			let n = new Set(e.flat(1 / 0).reverse());
			for (let e of n) t.unshift(c(e));
		} else e !== void 0 && t.push(c(e));
		return t;
	}
	static _$Eu(e, t) {
		let n = t.attribute;
		return !1 === n ? void 0 : typeof n == "string" ? n : typeof e == "string" ? e.toLowerCase() : void 0;
	}
	constructor() {
		super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
	}
	_$Ev() {
		this._$ES = new Promise((e) => this.enableUpdating = e), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((e) => e(this));
	}
	addController(e) {
		(this._$EO ??= /* @__PURE__ */ new Set()).add(e), this.renderRoot !== void 0 && this.isConnected && e.hostConnected?.();
	}
	removeController(e) {
		this._$EO?.delete(e);
	}
	_$E_() {
		let e = /* @__PURE__ */ new Map(), t = this.constructor.elementProperties;
		for (let n of t.keys()) this.hasOwnProperty(n) && (e.set(n, this[n]), delete this[n]);
		e.size > 0 && (this._$Ep = e);
	}
	createRenderRoot() {
		let e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
		return s(e, this.constructor.elementStyles), e;
	}
	connectedCallback() {
		this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
	}
	enableUpdating(e) {}
	disconnectedCallback() {
		this._$EO?.forEach((e) => e.hostDisconnected?.());
	}
	attributeChangedCallback(e, t, n) {
		this._$AK(e, n);
	}
	_$ET(e, t) {
		let n = this.constructor.elementProperties.get(e), r = this.constructor._$Eu(e, n);
		if (r !== void 0 && !0 === n.reflect) {
			let i = (n.converter?.toAttribute === void 0 ? b : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? b : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ??= a.getPropertyOptions(e), !((n.hasChanged ?? x)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
			this.C(e, t, n);
		}
		!1 === this.isUpdatePending && (this._$ES = this._$EP());
	}
	C(e, t, { useDefault: n, reflect: r, wrapped: i }, a) {
		n && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, a ?? t ?? this[e]), !0 !== i || a !== void 0) || (this._$AL.has(e) || (this.hasUpdated || n || (t = void 0), this._$AL.set(e, t)), !0 === r && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
	}
	async _$EP() {
		this.isUpdatePending = !0;
		try {
			await this._$ES;
		} catch (e) {
			Promise.reject(e);
		}
		let e = this.scheduleUpdate();
		return e != null && await e, !this.isUpdatePending;
	}
	scheduleUpdate() {
		return this.performUpdate();
	}
	performUpdate() {
		if (!this.isUpdatePending) return;
		if (!this.hasUpdated) {
			if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
				for (let [e, t] of this._$Ep) this[e] = t;
				this._$Ep = void 0;
			}
			let e = this.constructor.elementProperties;
			if (e.size > 0) for (let [t, n] of e) {
				let { wrapped: e } = n, r = this[t];
				!0 !== e || this._$AL.has(t) || r === void 0 || this.C(t, void 0, n, r);
			}
		}
		let e = !1, t = this._$AL;
		try {
			e = this.shouldUpdate(t), e ? (this.willUpdate(t), this._$EO?.forEach((e) => e.hostUpdate?.()), this.update(t)) : this._$EM();
		} catch (t) {
			throw e = !1, this._$EM(), t;
		}
		e && this._$AE(t);
	}
	willUpdate(e) {}
	_$AE(e) {
		this._$EO?.forEach((e) => e.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
	}
	_$EM() {
		this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
	}
	get updateComplete() {
		return this.getUpdateComplete();
	}
	getUpdateComplete() {
		return this._$ES;
	}
	shouldUpdate(e) {
		return !0;
	}
	update(e) {
		this._$Eq &&= this._$Eq.forEach((e) => this._$ET(e, this[e])), this._$EM();
	}
	updated(e) {}
	firstUpdated(e) {}
};
C.elementStyles = [], C.shadowRootOptions = { mode: "open" }, C[y("elementProperties")] = /* @__PURE__ */ new Map(), C[y("finalized")] = /* @__PURE__ */ new Map(), v?.({ ReactiveElement: C }), (h.reactiveElementVersions ??= []).push("2.1.2");
// node_modules/lit-html/lit-html.js
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
var ee = globalThis, te = (e) => e, ne = ee.trustedTypes, re = ne ? ne.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, ie = "$lit$", w = `lit$${Math.random().toFixed(9).slice(2)}$`, ae = "?" + w, oe = `<${ae}>`, T = document, se = () => T.createComment(""), ce = (e) => e === null || typeof e != "object" && typeof e != "function", le = Array.isArray, ue = (e) => le(e) || typeof e?.[Symbol.iterator] == "function", de = "[ 	\n\f\r]", fe = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, pe = /-->/g, me = />/g, E = RegExp(`>|${de}(?:([^\\s"'>=/]+)(${de}*=${de}*(?:[^ 	
\r"'\`<>=]|("|')|))|$)`, "g"), he = /'/g, ge = /"/g, _e = /^(?:script|style|textarea|title)$/i, ve = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), D = ve(1), O = ve(2), k = Symbol.for("lit-noChange"), A = Symbol.for("lit-nothing"), ye = /* @__PURE__ */ new WeakMap(), j = T.createTreeWalker(T, 129);
function be(e, t) {
	if (!le(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return re === void 0 ? t : re.createHTML(t);
}
var xe = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = fe;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === fe ? c[1] === "!--" ? o = pe : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = E) : (_e.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = E) : o = me : o === E ? c[0] === ">" ? (o = i ?? fe, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? E : c[3] === "\"" ? ge : he) : o === ge || o === he ? o = E : o === pe || o === me ? o = fe : (o = E, i = void 0);
		let d = o === E && e[t + 1].startsWith("/>") ? " " : "";
		a += o === fe ? n + oe : l >= 0 ? (r.push(s), n.slice(0, l) + ie + n.slice(l) + w + d) : n + w + (l === -2 ? t : d);
	}
	return [be(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, Se = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = xe(t, n);
		if (this.el = e.createElement(l, r), j.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = j.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(ie)) {
					let t = u[o++], n = i.getAttribute(e).split(w), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? Ee : r[1] === "?" ? De : r[1] === "@" ? Oe : Te
					}), i.removeAttribute(e);
				} else e.startsWith(w) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (_e.test(i.tagName)) {
					let e = i.textContent.split(w), t = e.length - 1;
					if (t > 0) {
						i.textContent = ne ? ne.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], se()), j.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], se());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === ae) c.push({
					type: 2,
					index: a
				});
				else {
					let e = -1;
					for (; (e = i.data.indexOf(w, e + 1)) !== -1;) c.push({
						type: 7,
						index: a
					}), e += w.length - 1;
				}
			}
			a++;
		}
	}
	static createElement(e, t) {
		let n = T.createElement("template");
		return n.innerHTML = e, n;
	}
};
function M(e, t, n = e, r) {
	if (t === k) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = ce(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = M(e, i._$AS(e, t.values), i, r)), t;
}
var Ce = class {
	constructor(e, t) {
		this._$AV = [], this._$AN = void 0, this._$AD = e, this._$AM = t;
	}
	get parentNode() {
		return this._$AM.parentNode;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	u(e) {
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? T).importNode(t, !0);
		j.currentNode = r;
		let i = j.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new we(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new ke(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = j.nextNode(), a++);
		}
		return j.currentNode = T, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, we = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = A, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
	}
	get parentNode() {
		let e = this._$AA.parentNode, t = this._$AM;
		return t !== void 0 && e?.nodeType === 11 && (e = t.parentNode), e;
	}
	get startNode() {
		return this._$AA;
	}
	get endNode() {
		return this._$AB;
	}
	_$AI(e, t = this) {
		e = M(this, e, t), ce(e) ? e === A || e == null || e === "" ? (this._$AH !== A && this._$AR(), this._$AH = A) : e !== this._$AH && e !== k && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? ue(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== A && ce(this._$AH) ? this._$AA.nextSibling.data = e : this.T(T.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = Se.createElement(be(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new Ce(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = ye.get(e.strings);
		return t === void 0 && ye.set(e.strings, t = new Se(e)), t;
	}
	k(t) {
		le(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(se()), this.O(se()), this, this.options)) : r = n[i], r._$AI(a), i++;
		i < n.length && (this._$AR(r && r._$AB.nextSibling, i), n.length = i);
	}
	_$AR(e = this._$AA.nextSibling, t) {
		for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
			let t = te(e).nextSibling;
			te(e).remove(), e = t;
		}
	}
	setConnected(e) {
		this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
	}
}, Te = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = A, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = A;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = M(this, e, t, 0), a = !ce(e) || e !== this._$AH && e !== k, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = M(this, r[n + o], t, o), s === k && (s = this._$AH[o]), a ||= !ce(s) || s !== this._$AH[o], s === A ? e = A : e !== A && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === A ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, Ee = class extends Te {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === A ? void 0 : e;
	}
}, De = class extends Te {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== A);
	}
}, Oe = class extends Te {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = M(this, e, t, 0) ?? A) === k) return;
		let n = this._$AH, r = e === A && n !== A || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== A && (n === A || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, ke = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		M(this, e);
	}
}, Ae = {
	M: ie,
	P: w,
	A: ae,
	C: 1,
	L: xe,
	R: Ce,
	D: ue,
	V: M,
	I: we,
	H: Te,
	N: De,
	U: Oe,
	B: Ee,
	F: ke
};
(0, ee.litHtmlPolyfillSupport)?.(Se, we), (ee.litHtmlVersions ??= []).push("3.3.3");
var je = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new we(t.insertBefore(se(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, Me = globalThis, N = class extends C {
	constructor() {
		/**
		* @license
		* Copyright 2017 Google LLC
		* SPDX-License-Identifier: BSD-3-Clause
		*/
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = je(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return k;
	}
};
N._$litElement$ = !0, N.finalized = !0, Me.litElementHydrateSupport?.({ LitElement: N }), (0, Me.litElementPolyfillSupport)?.({ LitElement: N }), (Me.litElementVersions ??= []).push("4.2.2");
// node_modules/@lit/reactive-element/decorators/property.js
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/ var Ne = {
	attribute: !0,
	type: String,
	converter: b,
	reflect: !1,
	hasChanged: x
}, Pe = (e = Ne, t, n) => {
	let { kind: r, metadata: i } = n, a = globalThis.litPropertyMetadata.get(i);
	if (a === void 0 && globalThis.litPropertyMetadata.set(i, a = /* @__PURE__ */ new Map()), r === "setter" && ((e = Object.create(e)).wrapped = !0), a.set(n.name, e), r === "accessor") {
		let { name: r } = n;
		return {
			set(n) {
				let i = t.get.call(this);
				t.set.call(this, n), this.requestUpdate(r, i, e, !0, n);
			},
			init(t) {
				return t !== void 0 && this.C(r, void 0, e, t), t;
			}
		};
	}
	if (r === "setter") {
		let { name: r } = n;
		return function(n) {
			let i = this[r];
			t.call(this, n), this.requestUpdate(r, i, e, !0, n);
		};
	}
	throw Error("Unsupported decorator location: " + r);
};
function P(e) {
	return (t, n) => typeof n == "object" ? Pe(e, t, n) : ((e, t, n) => {
		let r = t.hasOwnProperty(n);
		return t.constructor.createProperty(n, e), r ? Object.getOwnPropertyDescriptor(t, n) : void 0;
	})(e, t, n);
}
// node_modules/@lit/reactive-element/decorators/state.js
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/ function F(e) {
	return P({
		...e,
		state: !0,
		attribute: !1
	});
}
// node_modules/lit-html/directive.js
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
var Fe = {
	ATTRIBUTE: 1,
	CHILD: 2,
	PROPERTY: 3,
	BOOLEAN_ATTRIBUTE: 4,
	EVENT: 5,
	ELEMENT: 6
}, Ie = (e) => (...t) => ({
	_$litDirective$: e,
	values: t
}), Le = class {
	constructor(e) {}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AT(e, t, n) {
		this._$Ct = e, this._$AM = t, this._$Ci = n;
	}
	_$AS(e, t) {
		return this.update(e, t);
	}
	update(e, t) {
		return this.render(...t);
	}
}, { I: Re } = Ae, ze = (e) => e, Be = () => document.createComment(""), Ve = (e, t, n) => {
	/**
	* @license
	* Copyright 2020 Google LLC
	* SPDX-License-Identifier: BSD-3-Clause
	*/
	let r = e._$AA.parentNode, i = t === void 0 ? e._$AB : t._$AA;
	if (n === void 0) n = new Re(r.insertBefore(Be(), i), r.insertBefore(Be(), i), e, e.options);
	else {
		let t = n._$AB.nextSibling, a = n._$AM, o = a !== e;
		if (o) {
			let t;
			n._$AQ?.(e), n._$AM = e, n._$AP !== void 0 && (t = e._$AU) !== a._$AU && n._$AP(t);
		}
		if (t !== i || o) {
			let e = n._$AA;
			for (; e !== t;) {
				let t = ze(e).nextSibling;
				ze(r).insertBefore(e, i), e = t;
			}
		}
	}
	return n;
}, I = (e, t, n = e) => (e._$AI(t, n), e), He = {}, Ue = (e, t = He) => e._$AH = t, We = (e) => e._$AH, Ge = (e) => {
	e._$AR(), e._$AA.remove();
}, Ke = Ie(class extends Le {
	constructor() {
		/**
		* @license
		* Copyright 2021 Google LLC
		* SPDX-License-Identifier: BSD-3-Clause
		*/
		super(...arguments), this.key = A;
	}
	render(e, t) {
		return this.key = e, t;
	}
	update(e, [t, n]) {
		return t !== this.key && (Ue(e), this.key = t), n;
	}
}), L = "host_pulse", qe = "host-pulse-card", Je = "host-pulse-card-editor", Ye = "host-pulse-fleet-card", Xe = "host-pulse-fleet-card-editor", Ze = "host-pulse-containers-card", Qe = "host-pulse-containers-card-editor", $e = "host-pulse-events-card", et = "host-pulse-events-card-editor", tt = "host-pulse-ups-card", nt = "host-pulse-ups-card-editor", rt = "Host Pulse", it = /* @__PURE__ */ new Map(), at = class {
	constructor(e) {
		let { language: t = "en", time_format: n, time_zone: r } = e?.locale ?? {};
		this.language = t, this.zone = r === "server" ? e?.config?.time_zone : void 0;
		let i = n === "system" ? void 0 : t;
		this.half = n === "12" || n !== "24" && !!new Intl.DateTimeFormat(i, { hour: "numeric" }).resolvedOptions().hour12;
	}
	say(e, t, n) {
		let r = JSON.stringify([
			t,
			this.zone,
			n
		]), i = it.get(r);
		return i || (i = new Intl.DateTimeFormat(t, {
			timeZone: this.zone,
			...n
		}), it.set(r, i)), i.format(e * 1e3);
	}
	time(e) {
		return this.say(e, this.language, {
			hour: this.half ? "numeric" : "2-digit",
			minute: "2-digit",
			hourCycle: this.half ? "h12" : "h23"
		});
	}
	day(e) {
		return this.say(e, "en-CA", {
			year: "numeric",
			month: "2-digit",
			day: "2-digit"
		});
	}
	dayName(e, t) {
		let n = this.day(e);
		return n === this.day(t) ? "Today" : n === this.day(t - 86400) ? "Yesterday" : t - e < 518400 ? this.say(e, this.language, { weekday: "long" }) : this.say(e, this.language, {
			weekday: "long",
			day: "numeric",
			month: "long"
		});
	}
	dayStart(e) {
		let t = (e) => {
			let [t, n, r] = this.say(e, "en-GB", {
				hour: "2-digit",
				minute: "2-digit",
				second: "2-digit",
				hourCycle: "h23"
			}).split(":").map(Number);
			return t * 3600 + n * 60 + r;
		}, n = Math.floor(e) - t(e), r = t(n);
		return r > 43200 ? n + 86400 - r : n - r;
	}
	weekday(e) {
		return this.say(e, this.language, { weekday: "short" });
	}
	date(e) {
		return this.say(e, this.language, {
			day: "numeric",
			month: "short"
		});
	}
	hour(e) {
		return this.half ? this.say(e, this.language, {
			hour: "numeric",
			hourCycle: "h12"
		}) : this.time(e);
	}
	brief(e, t) {
		return this.day(e) === this.day(t) ? this.time(e) : this.date(e);
	}
	full(e, t) {
		return `${this.dayName(e, t)}, ${this.time(e)}`;
	}
}, ot = /* @__PURE__ */ new Map();
function R(e, t, n) {
	let r = `${n}|${t}`, i = ot.get(r);
	return i || (i = new Intl.NumberFormat(n, {
		minimumFractionDigits: t,
		maximumFractionDigits: t
	}), ot.set(r, i)), i.format(e);
}
function st(e, t, n, r) {
	let i = 0;
	for (; e >= t - .5 && i < n.length - 1;) e /= t, i++;
	return [R(e, +(i > 0 && e < 9.95), r), n[i]];
}
var z = (e, t) => R(Math.min(100, Math.max(0, e)), 0, t), ct = (e, t, n = !1) => R(n ? e * 1.8 + 32 : e, 0, t), lt = (e, t) => R(e, e < 9.95 ? 2 : 1, t), ut = [
	"B",
	"KB",
	"MB",
	"GB",
	"TB"
], B = (e, t) => st(e, 1024, ut, t).join(" ");
function dt(e, t, n) {
	let [r, i] = B(e, n).split(" "), a = B(t, n);
	return a.endsWith(` ${i}`) ? `${r} of ${a}` : `${r} ${i} of ${a}`;
}
function ft(e, t, n) {
	let [r, i] = B(t, n).split(" "), a = e / 1024 ** ut.indexOf(i);
	return `${R(a, +(a < 9.95), n)}/${r} ${i}`;
}
var pt = (e, t) => R(e, +(e < 9.95), t), mt = (e, t) => st(e, 1024, [
	"B",
	"KB",
	"MB",
	"GB",
	"TB",
	"PB"
], t).join(" "), ht = (e, t) => e < 50 ? [R(0, 0, t), "KB/s"] : st(e / 1e3, 1e3, [
	"KB/s",
	"MB/s",
	"GB/s"
], t);
function V(e, t) {
	let [n, r] = e >= 86400 ? [e / 86400, "day"] : e >= 3600 ? [e / 3600, "hour"] : [Math.max(1, e / 60), "minute"];
	return new Intl.NumberFormat("en", {
		style: "unit",
		unit: r,
		unitDisplay: "long",
		maximumFractionDigits: 0
	}).format(Math.floor(n));
}
// src/data/listen.ts
var gt = 1e4;
function _t(e, t, n, r) {
	let i = !1, a = null, o, s = (e) => void Promise.resolve().then(e).catch(() => void 0), c = () => {
		e.subscribeMessage((e) => !i && n(e), t).then((e) => i ? s(e) : a = e, () => {
			i || (r?.(), o = setTimeout(c, gt));
		});
	};
	return c(), () => {
		i = !0, clearTimeout(o), a && s(a);
	};
}
// src/data/feed.ts
var vt = 1500, yt = class {
	constructor(e, t) {
		this.command = e, this.changed = t, this.connection = null, this.stop = null;
	}
	follow(e, t) {
		this.stop && e.connection === this.connection || (this.leave(), this.connection = e.connection, this.start(t));
	}
	start(e) {
		this.stop = _t(this.connection, {
			type: `${L}/${this.command}`,
			entry_id: e
		}, (t) => {
			if (t.type === "gone") {
				this.leave();
				let t = setTimeout(() => this.start(e), vt);
				this.stop = () => clearTimeout(t);
			} else this.receive(t), this.changed();
		}, () => {
			this.failed(), this.changed();
		});
	}
	leave() {
		this.stop?.(), this.stop = null;
	}
}, bt = class extends yt {
	constructor(e) {
		super("subscribe_containers", e), this.state = "connecting", this.containers = [], this.engine = null;
	}
	receive(e) {
		this.state = e.online ? "live" : "offline", this.engine = e.engine ?? this.engine, e.engine != null && (this.containers = e.containers);
	}
	failed() {
		this.state = "missing";
	}
};
function xt(e, t, n) {
	return e.started ? `Up ${V(Math.max(0, t - e.started), n)}` : e.up ? /now|sec/.test(e.up) ? "Just started" : e.up === "yesterday" ? "Up since yesterday" : `Up ${e.up.replace(/\bmin(s?)\b/, "minute$1")}` : "Running";
}
var St = (e) => e.limited && e.memory != null && !!e.memory_limit && e.memory / e.memory_limit >= .95;
function Ct(e, t, n, r) {
	if (e.status === "restarting") return {
		level: "critical",
		text: "Restarting"
	};
	if (e.status === "paused") return {
		level: t ? "off" : "warning",
		text: "Paused"
	};
	if (!e.running) {
		let i = e.stopped ? n - e.stopped : null, a = i == null ? "Stopped" : i < 60 ? "Stopped just now" : `Stopped ${V(i, r)} ago`;
		return {
			level: t || i == null ? "off" : "critical",
			text: a
		};
	}
	return e.status === "unhealthy" ? {
		level: "critical",
		text: "Unhealthy"
	} : e.status === "starting" ? {
		level: "ok",
		text: "Starting"
	} : St(e) ? {
		level: "warning",
		text: "Almost out of memory"
	} : {
		level: "ok",
		text: xt(e, n, r)
	};
}
function wt(e, t, n, r, i) {
	let a = n?.name || e.name;
	return (t?.containers ?? []).filter((e) => !n?.hide?.includes(e.name)).map((o) => ({
		id: `${e.id}/${o.name}`,
		host: e.id,
		machine: a,
		name: n?.names?.[o.name] || o.name,
		container: o,
		...t.state === "live" ? Ct(o, !!n?.may_stop?.includes(o.name), r, i) : {
			level: "waiting",
			text: `${a} is offline`
		}
	}));
}
var Tt = [
	"processor",
	"memory",
	"network",
	"disk"
], Et = {
	processor: "CPU",
	memory: "RAM",
	network: "Net/s",
	disk: "Disk/s"
}, Dt = {
	processor: "Processor",
	memory: "Memory",
	network: "Network, both ways",
	disk: "Disk activity, read and written"
}, Ot = (e, t) => e == null && t == null ? null : (e ?? 0) + (t ?? 0);
function kt(e, t) {
	return e === "processor" ? t.cpu : e === "memory" ? t.memory : e === "network" ? Ot(t.rx, t.tx) : Ot(t.read, t.write);
}
function At(e, t, n) {
	let r = kt(e, t);
	if (r == null) return null;
	if (e === "processor") return {
		value: r,
		text: pt(r, n),
		unit: "%",
		part: r / 100
	};
	let [i, a] = e === "memory" ? B(r, n).split(" ") : ht(r, n), o = e === "memory" && t.memory_limit ? r / t.memory_limit : null;
	return {
		value: r,
		text: i,
		unit: a.replace("/s", ""),
		part: o
	};
}
var jt = 30, Mt = class {
	constructor() {
		this.seen = /* @__PURE__ */ new Map(), this.last = [], this.by = "", this.at = 0;
	}
	sort(e, t, n, r) {
		let i = [...e].sort((e, t) => e.name.localeCompare(t.name, void 0, Nt));
		if (t === "name") return i;
		for (let { id: n, container: r } of e) {
			let e = r.running ? kt(t, r) ?? 0 : -1, i = this.by === t ? this.seen.get(n) : void 0;
			if (i?.container === r) continue;
			let a = i && e >= 0 ? i.mean + (e - i.mean) * .25 : e;
			this.seen.set(n, {
				container: r,
				mean: a
			});
		}
		if (this.by === t && e.length === this.last.length && e.every((e) => this.has(e.id)) && (r || n - this.at < jt)) return this.last.map((t) => e.find((e) => e.id === t));
		let a = (e) => this.seen.get(e.id).mean, o = i.sort((e, t) => a(t) - a(e));
		return this.last = o.map((e) => e.id), this.by = t, this.at = n, o;
	}
	has(e) {
		return this.last.includes(e);
	}
}, Nt = { numeric: !0 }, Pt = 150, Ft = 1500, It = 60, Lt = class {
	constructor(e, t = !1) {
		this.changed = e, this.calm = t, this.state = "connecting", this.info = null, this.snapshot = null, this.points = [], this.since = null, this.details = null, this.without = null, this.connection = null, this.stop = null, this.stopDetails = null;
	}
	startFrom(e) {
		this.leave();
		let { connection: t, host: n, state: r, info: i, snapshot: a, points: o, since: s } = e;
		Object.assign(this, {
			connection: t,
			host: n,
			state: r,
			info: i,
			snapshot: a,
			points: o,
			since: s
		});
	}
	follow(e, t) {
		if (this.stop && e.connection === this.connection && t === this.host) return;
		let n = e.connection === this.connection && t === this.host;
		this.leave(), this.connection = e.connection, this.host = t, n || (this.state = "connecting", this.info = this.snapshot = this.details = null, this.points = []), this.start();
	}
	start() {
		this.stop = this.listen("subscribe", (e) => this.receive(e), () => {
			this.state = "missing", this.changed();
		});
	}
	leave() {
		this.stop?.(), this.stop = null, this.closeDetails();
	}
	openDetails() {
		!this.stopDetails && this.connection && (this.stopDetails = this.listen("subscribe_details", (e) => {
			this.details = e, this.changed();
		}));
	}
	closeDetails() {
		this.stopDetails?.(), this.stopDetails = null;
	}
	receive(e) {
		e.type === "gone" ? this.again() : (e.type === "init" ? (this.info = e.host, this.points = e.history, this.snapshot = null, e.snapshot && this.add(e.snapshot), this.state = e.snapshot ? "live" : "connecting") : e.type === "snapshot" ? (this.add(e.snapshot), this.state = "live") : (this.state = "offline", this.since = e.since), this.changed());
	}
	again() {
		let e = !!this.stopDetails;
		this.leave();
		let t = setTimeout(() => {
			this.start(), e && this.openDetails();
		}, Ft);
		this.stop = () => clearTimeout(t);
	}
	add(e) {
		let t = this.snapshot?.cpu;
		this.without = e.cpu ? null : this.without ?? e.at, t && this.without != null && e.at - this.without < It && (e = {
			...e,
			cpu: t
		}), this.snapshot = e;
		let n = this.points.at(-1);
		if (n && n.t >= e.at) return;
		let r = this.points.findIndex((t) => t.t >= e.at - Pt), i = r < 0 ? this.points.slice(-1) : this.points.slice(Math.max(0, r - 1));
		this.points = [...i, e.point];
	}
	listen(e, t, n) {
		let r = {
			type: `${L}/${e}`,
			...this.host ? { entry_id: this.host } : {},
			...this.calm && e === "subscribe" ? { calm: !0 } : {}
		};
		return _t(this.connection, r, t, n);
	}
}, Rt = class {
	constructor(e) {
		this.changed = e, this.units = null, this.missing = !1, this.connection = null, this.stop = null;
	}
	follow(e) {
		this.stop && e.connection === this.connection || (this.leave(), this.connection = e.connection, this.stop = _t(e.connection, { type: `${L}/subscribe_power` }, ({ units: e }) => {
			this.missing = !1, this.units = e, this.changed();
		}, () => {
			this.missing = !0, this.changed();
		}));
	}
	leave() {
		this.stop?.(), this.stop = null;
	}
	feeding(e) {
		return e && this.units?.find((t) => t.feeds.includes(e)) || null;
	}
	unit(e) {
		let t = this.units ?? [];
		return (e ? t.find((t) => t.id === e) : t.length === 1 ? t[0] : null) ?? null;
	}
};
function H(e) {
	let { status: t } = e;
	if (!t) return {
		level: "off",
		text: "No reading",
		battery: !1
	};
	let n = (e) => t.includes(e), r = n("OB");
	return n("FSD") ? {
		level: "critical",
		text: "Shutting down",
		battery: r
	} : r && n("LB") ? {
		level: "critical",
		text: "Battery almost empty",
		battery: r
	} : r ? {
		level: "warning",
		text: "On battery",
		battery: r
	} : n("OFF") ? {
		level: "off",
		text: "Switched off",
		battery: r
	} : n("OVER") ? {
		level: "warning",
		text: "Overloaded",
		battery: r
	} : n("RB") ? {
		level: "warning",
		text: "Needs a new battery",
		battery: r
	} : n("LB") ? {
		level: "warning",
		text: "Battery almost empty",
		battery: r
	} : n("BYPASS") ? {
		level: "careful",
		text: "On bypass",
		battery: r
	} : n("CHRG") ? {
		level: "ok",
		text: "On mains, charging",
		battery: r
	} : {
		level: "ok",
		text: "On mains",
		battery: r
	};
}
var zt = (e, t) => e.runtime == null ? "" : `${e.runtime_estimated ? "about " : ""}${V(e.runtime, t)}`;
function Bt(e, t) {
	let { text: n, battery: r } = H(e);
	if (!r) return n;
	let i = zt(e, t);
	return i ? `${n}, ${i} left` : e.charge == null ? n : `${n}, ${e.estimated ? "about " : ""}${z(e.charge, t)}%`;
}
function Vt(e, t) {
	if (!e) return null;
	let { level: n, battery: r } = H(e);
	return n !== "warning" && n !== "critical" ? null : r ? {
		level: n,
		text: Bt(e, t)
	} : null;
}
// src/data/summary.ts
var Ht = [
	"ok",
	"careful",
	"warning",
	"critical"
], U = (e) => Ht.indexOf(e), W = (e) => U(e) >= U("warning"), G = (e) => e === "critical" ? e : "ok";
function Ut(e) {
	let t = [...e].sort((e, t) => U(t.level) - U(e.level) || t.percent - e.percent)[0];
	return t && W(G(t.level)) ? t : e.find((e) => e.path === "/" || /^C:/i.test(e.path)) ?? t;
}
function Wt(e) {
	let t = [...e].sort((e, t) => U(t.level) - U(e.level))[0];
	return t && W(t.level) ? t : e[0];
}
function Gt(e, t) {
	let n = t.filter((t) => t.name === e.name);
	return n.length > 1 ? `${e.name} (${n.indexOf(e) + 1})` : e.name;
}
var Kt = /package|tctl|tdie/i, qt = /package|tctl|tdie|cpu|core/i, Jt = (e) => qt.test(e) ? "Processor sensor" : e;
function Yt(e) {
	let t = [...e].sort((e, t) => U(t.level) - U(e.level) || t.value - e.value);
	return t[0] && W(t[0].level) ? t[0] : t.find((e) => Kt.test(e.label)) ?? t.find((e) => qt.test(e.label)) ?? t[0];
}
var Xt = (e) => e.split(/[\\/]/).filter(Boolean).pop() ?? "System";
function Zt(e, t, n) {
	if (e === "/" && !t) return n ? "System disk" : "Disk";
	let r = t || Xt(e);
	return r.length > 14 && !n ? "A disk" : r;
}
var Qt = (e) => e.filter((e) => W(e.level)).sort((e, t) => U(t.level) - U(e.level)), $t = (e) => Qt(e)[0] ?? null;
function en(e, t, n = !1, r = {}, i = !1) {
	let a = [], o = Yt(e.temperatures), s = [...e.disks].sort((e, t) => t.percent - e.percent);
	o && a.push({
		level: o.level,
		text: `Hot, ${ct(o.value, t, n)} ${n ? "°F" : "°C"}`
	}), e.memory && a.push({
		level: G(e.memory.level),
		text: `Memory is ${z(e.memory.percent, t)}% full`
	});
	for (let e of s) a.push({
		level: G(e.level),
		text: `${Zt(e.path, r[e.path], i)} is ${z(e.percent, t)}% full`
	});
	return Qt(a);
}
var tn = (...e) => en(...e)[0] ?? null, nn = class {
	constructor(e = 30, t = 15) {
		this.least = e, this.gap = t, this.from = 0, this.last = null;
	}
	see(e, t) {
		t && ((this.last == null || e - this.last > this.gap) && (this.from = e), this.last = e);
	}
	at(e) {
		return this.last != null && e - this.last <= this.gap && this.last - this.from >= this.least;
	}
};
function rn(e, t, n = !1, r = {}, i = !1) {
	let a = tn(e, t, n, r, i), o = a ? [a] : [];
	e.cpu && o.push({
		level: e.cpu.level,
		text: "Working hard"
	});
	for (let t of e.gpus) o.push({
		level: t.level,
		text: "GPU working hard"
	});
	return $t(o) ?? {
		level: "ok",
		text: "All good"
	};
}
function an(e, t) {
	if (e.length <= t) return e;
	let n = Math.ceil(e.length / t), r = [];
	for (let t = 0; t < e.length; t += n) r.push(Math.max(...e.slice(t, t + n)));
	return r;
}
// src/data/stats.ts
var on = [
	"processor",
	"memory",
	"swap",
	"load",
	"disk",
	"temperature",
	"graphics",
	"graphics_memory",
	"graphics_temperature"
], sn = (e) => {
	let t = e.indexOf(":");
	return t < 0 ? [e, null] : [e.slice(0, t), e.slice(t + 1)];
}, cn = (e) => typeof e == "string" && on.includes(sn(e)[0]), ln = (e) => sn(e)[0] === "disk", un = (e) => ["processor", "graphics"].includes(sn(e)[0]), dn = (e, t) => t[e.path] || (e.path === "/" ? "System" : Xt(e.path));
function fn(e, t, n) {
	let r = n.language, [i, a] = sn(e), o = {
		unit: "%",
		full: 100
	}, s = {
		unit: n.fahrenheit ? "°F" : "°C",
		full: 100
	};
	switch (i) {
		case "processor": {
			if (!t.cpu) return null;
			let { percent: n, level: a, limits: s, cores: c } = t.cpu, l = c.length === 1 ? "1 core" : `${c.length} cores`, u = z(n, r);
			return {
				id: e,
				label: "Processor",
				short: mn[i],
				value: n,
				text: u,
				note: l,
				level: a,
				limits: s,
				series: i,
				...o
			};
		}
		case "memory":
		case "swap": {
			let n = t[i];
			if (!n) return null;
			let { percent: a, used: s, total: c } = n, l = i === "swap" ? "ok" : G(n.level), u = i === "memory" ? "Memory" : "Swap", d = (e) => ({
				note: dt(e, c, r),
				shortNote: ft(e, c, r)
			}), f = z(a, r);
			return {
				id: e,
				label: u,
				short: mn[i],
				value: a,
				text: f,
				level: l,
				...d(s),
				series: i,
				...o,
				noteAt: (e) => d(a ? s * e / a : s)
			};
		}
		case "load": {
			if (!t.load) return null;
			let n = t.load[0], a = t.cpu?.cores.length || 1, o = `${a} ${a === 1 ? "core" : "cores"}`, s = `${lt(t.load[1], r)} over 5 min, ${o}`, c = lt(n, r);
			return {
				id: e,
				label: "Load",
				short: mn[i],
				value: n,
				text: c,
				unit: "",
				note: s,
				level: "ok",
				full: a,
				series: i,
				shortNote: o,
				noteAt: () => ({ note: o })
			};
		}
		case "disk": {
			let i = a ? t.disks.find((e) => e.path === a) : Ut(t.disks);
			if (!i) return null;
			let s = n.names[i.path], c = s || (i.path === "/" ? "Disk" : `Disk ${Xt(i.path)}`), l = s ? void 0 : i.path === "/" ? "Disk" : Xt(i.path), u = `${mt(i.free, r)} free`, d = i.percent, f = G(i.level);
			return {
				id: e,
				label: c,
				short: l,
				value: d,
				text: z(d, r),
				note: u,
				level: f,
				series: null,
				...o
			};
		}
		case "temperature": {
			let o = a ? t.temperatures.find((e) => e.label === a) : Yt(t.temperatures);
			if (!o) return null;
			let { value: c, level: l } = o;
			return {
				id: e,
				label: "Temperature",
				short: mn[i],
				value: c,
				...s,
				text: ct(c, r, n.fahrenheit),
				note: a ?? Jt(o.label),
				level: l,
				...!a && Jt(o.label) !== o.label ? { shortNote: "CPU sensor" } : {},
				series: `temperature:${o.label}`
			};
		}
		default: {
			let c = a ? t.gpus.find((e) => e.id === a) : Wt(t.gpus);
			if (!c) return null;
			let l = {
				id: e,
				note: Gt(c, t.gpus),
				level: c.level,
				short: mn[i],
				series: `${i}:${c.id}`
			};
			if (i === "graphics" && c.percent != null) {
				let e = c.percent;
				return {
					...l,
					label: "Graphics",
					value: e,
					text: z(e, r),
					...o
				};
			}
			if (i === "graphics_memory" && c.memory_percent != null) {
				let e = c.memory_percent;
				return {
					...l,
					level: "ok",
					label: "Graphics memory",
					value: e,
					text: z(e, r),
					...o
				};
			}
			if (i === "graphics_temperature" && c.temperature != null) {
				let e = c.temperature, t = ct(e, r, n.fahrenheit);
				return {
					...l,
					level: "ok",
					label: "Graphics temperature",
					value: e,
					text: t,
					...s
				};
			}
			return null;
		}
	}
}
function pn(e) {
	let t = (e, t) => t.length > 1 ? t.map((t) => `${e}:${t}`) : [], n = [
		...on,
		...t("disk", e.disks.map((e) => e.path)),
		...t("temperature", e.temperatures.map((e) => e.label)),
		...[
			"graphics",
			"graphics_memory",
			"graphics_temperature"
		].flatMap((n) => t(n, e.gpus.map((e) => e.id)))
	], r = {
		language: "en",
		fahrenheit: !1,
		names: {}
	};
	return n.filter((t) => fn(t, e, r));
}
var mn = {
	processor: "CPU",
	memory: "RAM",
	swap: "Swap",
	load: "Load",
	disk: "Disk",
	temperature: "Temp",
	graphics: "GPU",
	graphics_memory: "VRAM",
	graphics_temperature: "GPU °"
};
function hn(e, t) {
	let [n, r] = sn(e), i = {
		processor: "Processor",
		memory: "Memory",
		swap: "Swap",
		load: "Load",
		disk: "Disk",
		temperature: "Temperature",
		graphics: "Graphics",
		graphics_memory: "Graphics memory",
		graphics_temperature: "Graphics temperature"
	}[n] ?? e;
	if (r != null) {
		let e = n.startsWith("graphics") && t?.gpus.find((e) => e.id === r);
		return `${i}: ${e ? Gt(e, t.gpus) : r}`;
	}
	return n === "disk" && (t?.disks.length ?? 0) > 1 || n === "temperature" && (t?.temperatures.length ?? 0) > 1 ? `${i} (picked for you)` : i;
}
// src/ha/theme.ts
var gn, _n = !1, vn = /* @__PURE__ */ new Set();
function yn() {
	return !gn && typeof matchMedia == "function" && (gn = matchMedia("(prefers-reduced-motion: reduce)"), gn.addEventListener?.("change", xn)), gn;
}
var K = () => _n || !!yn()?.matches, bn = (e) => {
	let t = parseFloat(e);
	return isFinite(t) ? e.trim().endsWith("ms") ? t : t * 1e3 : 0;
};
function xn() {
	let e = getComputedStyle(document.documentElement).getPropertyValue("--ha-animation-duration-slow").trim();
	_n = e !== "" && bn(e) <= 1, vn.forEach((e) => e());
}
var Sn = vn, Cn = vn;
function wn(e) {
	(e.themes !== Sn || e.selectedTheme !== Cn) && (Sn = e.themes, Cn = e.selectedTheme, requestAnimationFrame(xn));
}
function Tn(e) {
	return vn.add(e), () => vn.delete(e);
}
// src/motion/springs.ts
var En = {
	state: [.3, 0],
	present: [.45, 0],
	roll: [.25, 0],
	level: [.7, 0]
}, Dn = {
	state: "cubic-bezier(.24,.23,.12,1)",
	present: "cubic-bezier(.24,.23,.12,1)",
	roll: "cubic-bezier(.24,.23,.12,1)",
	level: "cubic-bezier(.24,.23,.12,1)"
};
function On(e, t) {
	let n = 2 * Math.PI / e, r = 1 - t;
	if (r < 1) {
		let e = n * Math.sqrt(1 - r * r);
		return (t) => 1 - Math.exp(-r * n * t) * (Math.cos(e * t) + r * n / e * Math.sin(e * t));
	}
	return (e) => 1 - Math.exp(-n * e) * (1 + n * e);
}
function kn(e, t, n = 40) {
	let r = On(e, t), i = e * .5;
	for (let t = 0; t < e * 4; t += .004) Math.abs(1 - r(t)) > .0025 && (i = t);
	let a = [];
	for (let e = 0; e <= n; e++) a.push(+r(i * e / n).toFixed(4));
	return a[0] = 0, a[n] = 1, {
		linear: `linear(${a.join(", ")})`,
		ms: Math.round(i * 1e3)
	};
}
var An = Object.fromEntries(Object.keys(En).map((e) => [e, kn(...En[e])])), jn = () => typeof CSS < "u" && typeof CSS.supports == "function" && CSS.supports("transition-timing-function", "linear(0, 1)"), Mn = (e) => jn() ? An[e].linear : Dn[e];
function Nn() {
	let e = {};
	for (let t of Object.keys(En)) e[`--hp-ease-${t}`] = Mn(t), e[`--hp-dur-${t}`] = `${An[t].ms}ms`;
	return e;
}
// \0@oxc-project+runtime@0.162.0/helpers/esm/decorate.js
function q(e, t, n, r) {
	var i = arguments.length, a = i < 3 ? t : r === null ? r = Object.getOwnPropertyDescriptor(t, n) : r, o;
	if (typeof Reflect == "object" && typeof Reflect.decorate == "function") a = Reflect.decorate(e, t, n, r);
	else for (var s = e.length - 1; s >= 0; s--) (o = e[s]) && (a = (i < 3 ? o(a) : i > 3 ? o(t, n, a) : o(t, n)) || a);
	return i > 3 && a && Object.defineProperty(t, n, a), a;
}
// src/card/base.ts
var J = D`<svg viewBox="0 0 16 16" aria-hidden="true">
  <path d="m6 4 4 4-4 4" />
</svg>`, Pn = D`<svg viewBox="0 0 16 16" aria-hidden="true">
  <path d="m10 4-4 4 4 4" />
</svg>`, Fn = D`<svg viewBox="0 0 16 16" aria-hidden="true">
  <path d="m4 4 8 8M12 4l-8 8" />
</svg>`, In = (e) => /^[a-z-]+$/.test(e) ? `var(--${e}-color, ${e})` : e, Ln = class extends N {
	constructor(...e) {
		super(...e), this.stopTheme = null;
	}
	take(e) {
		this.config = e, e.color ? this.style.setProperty("--hp-accent", In(e.color)) : this.style.removeProperty("--hp-accent");
	}
	connectedCallback() {
		super.connectedCallback();
		for (let [e, t] of Object.entries(Nn())) this.style.setProperty(e, t);
		let e = () => void this.toggleAttribute("reduced", K());
		e(), this.stopTheme = Tn(e), this.requestUpdate();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.stopTheme?.();
	}
	shouldUpdate(e) {
		this.hass && this.config && (wn(this.hass), this.isConnected && this.follow(this.hass, this.config));
		let t = e.get("hass");
		return !(e.size === 1 && t && t.locale === this.hass?.locale);
	}
	get language() {
		return this.hass?.locale.language ?? "en";
	}
	get fahrenheit() {
		return !!this.hass?.config?.unit_system?.temperature?.includes("F");
	}
	get wording() {
		return {
			language: this.language,
			fahrenheit: this.fahrenheit,
			names: {}
		};
	}
};
q([P({ attribute: !1 })], Ln.prototype, "hass", void 0), q([F()], Ln.prototype, "config", void 0);
// src/card/config.ts
var Rn = {
	header: "Name and state",
	graph: "Main graph",
	stats: "Numbers",
	disks: "Disks",
	power: "UPS",
	network: "Network",
	disk_activity: "Disk activity",
	running: "What's running"
}, zn = Object.keys(Rn), Bn = [
	"processor",
	"memory",
	"disk",
	"temperature",
	"graphics"
], Vn = "processor", Hn = (e) => e?.length ? e : void 0;
function Un(e, t) {
	let n = Hn(e.disks);
	return n ? n.flatMap((e) => t.find((t) => t.path === e) ?? []) : t;
}
function Wn(e, t) {
	return Hn(e.sections) ?? zn.filter((e) => e !== "disks" || t.length > 1);
}
function Gn(e, t) {
	let n = Wn(e, t), r = t.length > 0 && n.includes("disks"), i = n.includes("graph") ? e.main ?? "processor" : null;
	return Hn(e.stats) ?? Bn.filter((e) => e !== i && !(r && ln(e)));
}
function Y(e, t) {
	let n = Un(e, t);
	return {
		disks: n,
		sections: Wn(e, n),
		stats: Gn(e, n)
	};
}
function Kn(e, t, n) {
	let r = e.map((e) => e === n ? t : e);
	return [...new Set(r)].filter((e) => e !== n);
}
function qn(e) {
	let t = (t) => {
		let n = e[t];
		if (n == null) return [];
		if (!Array.isArray(n) || n.some((e) => typeof e != "string")) throw Error(`${t} must be a list`);
		return n;
	};
	if (e.host != null && typeof e.host != "string") throw Error("host must be the id of a machine");
	t("disks");
	for (let e of t("sections")) if (!(e in Rn)) throw Error(`There is no section "${e}". There are: ${zn.join(", ")}`);
	for (let e of t("stats")) if (!cn(e)) throw Error(`There is no number "${e}"`);
	if (e.main != null && (!cn(e.main) || ln(e.main))) throw Error(`"${String(e.main)}" can't be the main graph`);
}
// src/card/meters.ts
var Jn = (e) => Math.min(1, Math.max(0, e)).toFixed(4), Yn = (e) => W(e) ? e : "ok", Xn = (e, t) => D`<span class="bar" data-fill=${Yn(t)}><i style="--v:${Jn(e)}"></i></span>`, Zn = (e, t) => D`<span class="column" data-fill=${Yn(t)}><i style="--v:${Jn(e)}"></i></span>`, Qn = (e, t) => D`<svg
    class="dial"
    viewBox="0 0 64 64"
    aria-hidden="true"
    data-fill=${Yn(t)}
    style="--v:${Jn(e)}"
  >
    <circle class="track" cx="32" cy="32" r="28.5" pathLength="360" />
    <circle class="arc" cx="32" cy="32" r="28.5" pathLength="360" />
    <linearGradient id="tip" gradientUnits="userSpaceOnUse" x1="50" y1="9.8" x2="60.5" y2="32">
      <stop offset="0" class="dim" />
      <stop offset="1" class="lit" />
    </linearGradient>
    <path class="tip" d="M50.32 10.17A28.5 28.5 0 0 1 60.5 32" stroke="url(#tip)" />
  </svg>`, $n = (e, t) => D`<span class="battery" aria-hidden="true" data-fill=${Yn(t)}
    ><span><i style="--v:${Jn(e)}"></i></span
  ></span>`, er = {
	duration: 130,
	easing: "cubic-bezier(0.4, 0, 1, 1)",
	fill: "forwards"
};
function tr(e, t) {
	if (e.open || (e.showModal(), !t)) return;
	let { offsetLeft: n, offsetTop: r } = e, i = t.left + t.width / 2 - n, a = t.top + t.height / 2 - r;
	e.style.transformOrigin = `${i}px ${a}px`;
}
async function nr(e) {
	if (e?.open && !e.dataset.closing) {
		if (!K() && typeof e.animate == "function") {
			e.dataset.closing = "true";
			let t = [e.animate({
				opacity: 0,
				transform: "scale(0.98)"
			}, er), e.animate({ opacity: 0 }, {
				...er,
				pseudoElement: "::backdrop"
			})];
			await Promise.race([Promise.allSettled(t.map((e) => e.finished)), new Promise((e) => setTimeout(e, er.duration + 60))]), delete e.dataset.closing, t.forEach((e) => e.cancel());
		}
		e.close();
	}
}
// src/card/styles.ts
var rr = o`
  :host {
    display: block;
    --hp-ink: var(--primary-text-color, #212121);
    --hp-ink-2: var(--secondary-text-color, #727272);
    --hp-accent: var(--primary-color, #009ac7);
    --hp-warning: var(--warning-color, #ffa600);
    --hp-critical: var(--error-color, #db4437);
    --hp-good: var(--success-color, #43a047);
    --hp-second: color-mix(in srgb, var(--hp-ink) 46%, transparent);
    --hp-rail: color-mix(in srgb, var(--hp-ink) 10%, transparent);
    --hp-hover: color-mix(in srgb, var(--hp-ink) 6%, transparent);
    --hp-press: color-mix(in srgb, var(--hp-ink) 11%, transparent);
    --hp-out: cubic-bezier(0.23, 1, 0.32, 1);
  }
  ha-card {
    container-type: inline-size;
    display: block;
    position: relative;
    isolation: isolate;
    overflow: hidden;
    color: var(--hp-ink);
    font-size: 14px;
    line-height: 20px;
  }
  ha-card > * {
    --pad: 20px;
  }
  dialog {
    --pad: 24px;
  }
  @container (max-width: 339px) {
    ha-card > * {
      --pad: 16px;
    }
  }

  header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    padding: 17px var(--pad) 0;
  }
  h2 {
    margin: 0;
    font-size: 17px;
    line-height: 24px;
    font-weight: 500;
    letter-spacing: -0.01em;
    overflow-wrap: anywhere;
  }
  .quiet {
    color: var(--hp-ink-2);
    font-size: 12px;
    line-height: 16px;
  }

  /* quiet while all is well; a lit label when it isn't */
  .state {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 9px;
    flex: none;
    min-height: 26px;
    padding: 3px 0;
    border-radius: 13px;
    color: var(--hp-ink-2);
    font-size: 13px;
    line-height: 20px;
    white-space: nowrap;
    transition:
      background-color var(--hp-dur-state) var(--hp-ease-state),
      opacity 200ms ease;
  }
  .state:is([data-level="warning"], [data-level="critical"]) {
    margin-inline-end: -4px;
    padding-inline: 12px;
    background: color-mix(in srgb, var(--tone) 15%, transparent);
    color: var(--hp-ink);
    font-weight: 500;
  }
  .state::before,
  .lamp {
    content: "";
    flex: none;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--tone, var(--hp-ink-2));
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--tone, transparent) 24%, transparent);
    transition:
      background-color var(--hp-dur-state) var(--hp-ease-state),
      box-shadow var(--hp-dur-state) var(--hp-ease-state);
  }
  [data-level="ok"],
  [data-level="careful"] {
    --tone: var(--hp-good);
  }
  [data-level="warning"] {
    --tone: var(--hp-warning);
  }
  [data-level="critical"] {
    --tone: var(--hp-critical);
  }
  [data-fill="warning"] {
    --fill: var(--hp-warning);
  }
  [data-fill="critical"] {
    --fill: var(--hp-critical);
  }

  .clip {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* what is measured: a track in its own colour, and a bright tip */
  .bar,
  .column {
    display: block;
    position: relative;
    overflow: hidden;
    background: color-mix(in srgb, var(--fill, var(--hp-accent)) 20%, transparent);
    transition: background-color var(--hp-dur-state) var(--hp-ease-state);
  }
  .bar i,
  .column i {
    display: block;
    position: relative;
    height: 100%;
    border-radius: inherit;
    background: var(--fill, var(--hp-accent));
    transition:
      transform var(--hp-dur-level) var(--hp-ease-level),
      background-color var(--hp-dur-state) var(--hp-ease-state);
  }
  /* the light at its end lies on top, so that the colour below can change by itself */
  .bar i::after,
  .column i::after,
  .battery i::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: linear-gradient(
      var(--to, to left),
      rgb(255 255 255 / var(--bright, 0.5)),
      transparent var(--light, 22px)
    );
  }
  .bar {
    height: 6px;
    border-radius: 3px;
  }
  .bar i {
    transform: translateX(calc(max(var(--v) * 100%, 6px) - 100%));
    animation: along 900ms var(--hp-out) backwards;
  }
  /* right to left, bars fill from the right too */
  :host(:dir(rtl)) .bar i {
    --to: to right;
    transform: translateX(calc(100% - max(var(--v) * 100%, 6px)));
    animation-name: along-rtl;
  }
  .column {
    flex: none;
    width: 5px;
    height: 28px;
    border-radius: 2.5px;
  }
  .column i {
    --to: to bottom;
    transform: translateY(calc(100% - max(var(--v) * 100%, 5px)));
    animation: up 900ms var(--hp-out) backwards;
  }
  @keyframes along {
    from {
      transform: translateX(-100%);
    }
  }
  @keyframes along-rtl {
    from {
      transform: translateX(100%);
    }
  }
  @keyframes up {
    from {
      transform: translateY(100%);
    }
  }

  .battery {
    --w: 30px;
    --h: 15px;
    --line: 1.25px;
    box-sizing: border-box;
    flex: none;
    display: block;
    position: relative;
    width: var(--w);
    height: var(--h);
    padding: 1.75px;
    border: var(--line) solid color-mix(in srgb, var(--hp-ink) 38%, transparent);
    border-radius: calc(var(--h) * 0.3);
    direction: ltr;
  }
  .battery::after {
    content: "";
    position: absolute;
    left: calc(100% + var(--line) + 1px);
    top: 50%;
    width: calc(var(--h) * 0.12);
    height: 36%;
    border-radius: 0 9px 9px 0;
    background: color-mix(in srgb, var(--hp-ink) 38%, transparent);
    transform: translateY(-50%);
  }
  .battery > span {
    display: block;
    height: 100%;
    overflow: hidden;
    border-radius: calc(var(--h) * 0.3 - 2.5px);
  }
  .battery i {
    display: block;
    position: relative;
    height: 100%;
    border-radius: inherit;
    background: var(--fill, var(--hp-accent));
    transform: translateX(calc(max(var(--v) * 100%, 3px) - 100%));
    animation: along 900ms var(--hp-out) backwards;
    transition:
      transform var(--hp-dur-level) var(--hp-ease-level),
      background-color var(--hp-dur-state) var(--hp-ease-state);
  }

  /* the level's colour with a mark cut out of it, so it isn't told by colour alone */
  .alert {
    flex: none;
    width: 14px;
    height: 14px;
    fill: var(--fill);
    stroke: var(--fill);
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .alert .bang {
    fill: none;
    stroke: var(--ha-card-background, var(--card-background-color, #fff));
    stroke-width: 2;
  }
  .chevron,
  .chevron svg {
    display: block;
    flex: none;
    width: 14px;
    height: 14px;
  }
  .chevron {
    color: var(--hp-ink-2);
    transition: transform 200ms var(--hp-out);
  }
  .chevron svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.75;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  :host(:dir(rtl)) .chevron svg {
    transform: scaleX(-1);
  }

  dialog {
    box-sizing: border-box;
    width: min(560px, calc(100vw - 32px));
    max-width: none;
    max-height: min(720px, calc(100dvh - 64px));
    margin: auto;
    padding: 0;
    border: 0;
    border-radius: var(--ha-dialog-border-radius, 24px);
    overflow: hidden;
    background: var(
      --ha-dialog-surface-background,
      var(--ha-card-background, var(--card-background-color, #fff))
    );
    color: var(--hp-ink);
    font-size: 14px;
    line-height: 20px;
    box-shadow:
      0 2px 6px rgb(0 0 0 / 0.12),
      0 24px 64px rgb(0 0 0 / 0.32);
    transform-origin: center;
  }
  dialog[open] {
    display: flex;
    animation: arrive 280ms var(--hp-out);
  }
  dialog::backdrop {
    background: var(--mdc-dialog-scrim-color, rgb(0 0 0 / 0.5));
    animation: dim 220ms ease-out;
  }
  @keyframes arrive {
    from {
      opacity: 0;
      transform: var(--from, scale(0.93));
    }
  }
  @keyframes dim {
    from {
      opacity: 0;
    }
  }
  .sheet {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }
  .title {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    padding-block: 20px 0;
    padding-inline: var(--pad) 14px;
  }
  .title h2 {
    font-size: 20px;
    line-height: 26px;
    letter-spacing: -0.015em;
  }
  .title .quiet {
    font-size: 13px;
    line-height: 18px;
  }
  .close {
    flex: none;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    margin-block: -6px 0;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    color: var(--hp-ink-2);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .close svg {
    box-sizing: border-box;
    width: 30px;
    height: 30px;
    padding: 8px;
    border-radius: 50%;
    background: var(--hp-rail);
    fill: none;
    stroke: currentColor;
    stroke-width: 1.9;
    stroke-linecap: round;
    transition:
      transform 160ms var(--hp-out),
      background-color 160ms ease;
  }
  .close:focus-visible {
    outline: 2px solid var(--hp-accent);
    outline-offset: -4px;
  }
  .close:active svg {
    transform: scale(0.92);
  }
  /* what scrolls fades out below the title */
  .lists {
    --fade: 16px;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding-block: 14px 12px;
    -webkit-mask-image: linear-gradient(transparent, #000 var(--fade));
    mask-image: linear-gradient(transparent, #000 var(--fade));
  }
  .lists.whole-card {
    --fade: 44px;
  }
  /* on a phone it comes up from the bottom, as Home Assistant's own do */
  @media (max-width: 450px) {
    dialog {
      --from: translateY(48px);
      width: 100vw;
      max-height: calc(100dvh - 48px);
      margin: auto 0 0;
      border-radius: var(--ha-dialog-border-radius, 24px) var(--ha-dialog-border-radius, 24px) 0 0;
    }
  }
  button:focus-visible {
    outline: 2px solid var(--hp-accent);
    outline-offset: -2px;
  }
  @media (hover: hover) and (pointer: fine) {
    .close:hover svg {
      background: var(--hp-press);
      color: var(--hp-ink);
    }
    button:hover > .chevron,
    button:hover > .head > .chevron,
    a:hover > .chevron {
      transform: translateX(2px);
    }
    :host(:dir(rtl)) button:hover > .chevron,
    :host(:dir(rtl)) button:hover > .head > .chevron,
    :host(:dir(rtl)) a:hover > .chevron {
      transform: translateX(-2px);
    }
  }
  /* the system's own colours, where it asks for them: a background would not show */
  @media (forced-colors: active) {
    .bar,
    .column {
      outline: 1px solid CanvasText;
    }
    .bar i,
    .column i,
    .battery i {
      background: Highlight;
    }
    .bar i::after,
    .column i::after,
    .battery i::after {
      content: none;
    }
    .state::before,
    .lamp {
      background: CanvasText;
    }
  }
  :host([reduced]) *,
  :host([reduced]) *::before,
  :host([reduced]) *::after,
  :host([reduced]) dialog::backdrop {
    transition: none !important;
    animation: none !important;
  }
`, ir = o`
  /* inside another card's popup */
  :host([plain]) ha-card {
    border: 0;
    border-radius: 0;
    box-shadow: none;
    background: none;
    backdrop-filter: none;
    overflow: visible;
  }
  :host([plain]) .body {
    --pad: 24px;
    padding-top: 0;
  }

  .body {
    padding-bottom: 6px;
  }
  /* above the light the graph throws */
  header,
  .part > :not(.load) {
    position: relative;
    z-index: 1;
  }
  .part {
    margin-top: 22px;
  }
  .side:first-child > .part:first-child {
    margin-top: 0;
    padding-top: 18px;
  }
  header + .side > .part.graph:first-child {
    margin-top: 16px;
  }
  .side:last-child > .part:last-child:not(.more) {
    padding-bottom: 14px;
  }
  .part + header {
    margin-top: 14px;
  }
  header:last-child {
    padding-bottom: 12px;
  }

  /* English words keep their order, also right to left */
  header .quiet,
  .fit > span,
  .disk > .quiet,
  .whole .quiet > span,
  .axis {
    unicode-bidi: plaintext;
  }
  :host(:dir(rtl)) header .quiet {
    text-align: right;
  }
  /* a disk's full name can be long: then the state takes a line of its own below the name */
  header {
    flex-wrap: wrap;
    row-gap: 8px;
  }
  header > :first-child {
    flex: 1 1 0;
    min-width: 40%;
  }
  header .state {
    flex: 0 1 auto;
    align-items: flex-start;
    min-width: 0;
    max-width: 100%;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  header .state::before {
    margin-top: 7px;
  }
  .said {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  button.part,
  button.stat {
    box-sizing: border-box;
    width: 100%;
    border: 0 solid;
    border-radius: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  button.part {
    margin-bottom: 0;
    margin-inline: 0;
  }
  button.part[aria-disabled="true"] {
    background: none;
    cursor: default;
  }
  .head {
    display: flex;
    align-items: center;
    gap: 3px;
    min-width: 0;
    font-size: 13px;
    line-height: 18px;
    font-weight: 500;
  }

  /* the number the card leads with, and its last two minutes */
  .lead {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 24px;
    padding: 0 var(--pad);
  }
  .lead .name {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 13px;
    line-height: 18px;
  }
  .aside {
    padding-bottom: 9px;
    min-width: 0;
  }
  /* the big number travels instead: it is left out */
  .lead .quiet,
  .lead .cores,
  .graph .load {
    animation: settle 320ms var(--hp-out);
  }
  @keyframes settle {
    from {
      opacity: 0;
    }
  }
  /* a number and its unit stay in this order, also right to left */
  .big,
  .stat .value {
    direction: ltr;
    width: fit-content;
  }
  .big {
    margin-inline-start: -2px;
    font-size: 60px;
    line-height: 64px;
    font-weight: 500;
    letter-spacing: -0.045em;
    white-space: nowrap;
  }
  .big hp-number[one] {
    margin-inline-start: -0.06em;
  }
  .big small {
    margin-left: 5px;
    color: var(--hp-ink-2);
    font-size: 24px;
    font-weight: 400;
    letter-spacing: 0;
  }
  .cores {
    display: flex;
    align-items: flex-end;
    justify-content: flex-end;
    gap: 4px;
    flex: 0 1 auto;
    min-width: 0;
    margin-bottom: 11px;
  }
  .cores .column {
    width: 6px;
    height: 44px;
    border-radius: 3px;
  }
  .cores .column:nth-child(2n) i {
    animation-delay: 40ms;
  }
  .cores .column:nth-child(3n) i {
    animation-delay: 80ms;
  }
  .cores[data-many] {
    gap: 3px;
  }
  .cores[data-many] .column {
    width: 4px;
    border-radius: 2px;
  }
  .count {
    display: none;
  }
  .load {
    position: relative;
    z-index: 0;
    height: 126px;
  }
  /* the line stops above the words under it */
  .load hp-flow {
    position: absolute;
    inset: 0 0 18px;
  }
  .axis {
    position: absolute;
    left: var(--pad);
    color: var(--hp-ink-2);
    font-size: 11px;
    line-height: 14px;
    pointer-events: none;
    transition: opacity 160ms ease;
  }
  .when {
    bottom: 2px;
  }
  .now {
    bottom: 2px;
    left: auto;
    right: var(--pad);
  }
  .high {
    top: 6px;
  }
  .low {
    bottom: 21px;
  }
  .collecting {
    top: 50%;
    transform: translateY(-50%);
  }

  /* the other numbers, each in its dial */
  .stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px 0;
    padding: 0 calc(var(--pad) - 8px);
  }
  .stats[data-count="1"] {
    grid-template-columns: 1fr;
  }
  .stats[data-count="2"] {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .stats[data-count="4"] {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .stat {
    position: relative;
    display: grid;
    align-content: start;
    gap: 9px;
    min-width: 0;
    margin: 0;
    padding: 8px;
  }
  button.stat {
    border-radius: 14px;
    transition:
      transform 180ms var(--hp-out),
      background-color 160ms ease,
      opacity 200ms ease;
  }
  button.stat:active {
    transform: scale(0.97);
  }
  /* few of them: the words stand beside the dial */
  .stats:is([data-count="1"], [data-count="2"]) .stat {
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    align-content: center;
    gap: 12px;
  }
  .gauge {
    --d: 64px;
    position: relative;
    display: grid;
    place-items: center;
    width: var(--d);
    height: var(--d);
    direction: ltr;
  }
  .dial {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    fill: none;
    stroke-width: 5;
    stroke-linecap: round;
    overflow: visible;
  }
  /* from lower left to lower right, with an opening of 80 degrees below */
  .dial > :is(circle, path) {
    transform-origin: 32px 32px;
    transform: rotate(130deg);
  }
  .dial .track {
    stroke: color-mix(in srgb, var(--fill, var(--hp-accent)) 20%, transparent);
    stroke-dasharray: 280 360;
    transition: stroke var(--hp-dur-state) var(--hp-ease-state);
  }
  .dial .arc {
    stroke: var(--fill, var(--hp-accent));
    stroke-dasharray: 280 360;
    stroke-dashoffset: calc((1 - max(var(--v), 0.004)) * 280);
    animation: sweep 1000ms var(--hp-out) backwards;
    transition:
      stroke-dashoffset var(--hp-dur-level) var(--hp-ease-level),
      stroke var(--hp-dur-state) var(--hp-ease-state);
  }
  .dial .tip {
    /* shorter than itself, it would reach out of the dial */
    opacity: clamp(0, var(--v) * 9 - 1, 1);
    transform: rotate(calc(130deg + max(var(--v), 0.004) * 280deg));
    animation: turn 1000ms var(--hp-out) backwards;
    transition: transform var(--hp-dur-level) var(--hp-ease-level);
  }
  .dial .dim {
    stop-color: #fff;
    stop-opacity: 0;
  }
  .dial .lit {
    stop-color: #fff;
    stop-opacity: 0.55;
  }
  @keyframes sweep {
    from {
      stroke-dashoffset: 279;
    }
  }
  @keyframes turn {
    from {
      opacity: 0;
      transform: rotate(130deg);
    }
  }
  .stat:nth-child(2) :is(.arc, .tip) {
    animation-delay: 50ms;
  }
  .stat:nth-child(3) :is(.arc, .tip) {
    animation-delay: 100ms;
  }
  .stat:nth-child(4) :is(.arc, .tip) {
    animation-delay: 150ms;
  }
  .value {
    position: relative;
    font-size: 21px;
    line-height: 26px;
    font-weight: 500;
    letter-spacing: -0.03em;
    white-space: nowrap;
  }
  .value[data-long] {
    font-size: 17px;
  }
  .gauge .unit {
    position: absolute;
    inset: auto 0 -1px;
    color: var(--hp-ink-2);
    font-size: 11px;
    line-height: 14px;
    text-align: center;
  }
  .words {
    display: block;
    min-width: 0;
  }
  .words > span {
    display: block;
  }
  .words > .name {
    color: var(--hp-ink);
    font-size: 13px;
    line-height: 18px;
  }
  .fit,
  .words > .fit {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }
  .fit > span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .fit .short,
  .fit[short] .long {
    display: none;
  }
  .fit[short] .short {
    display: block;
  }
  .glyph {
    position: absolute;
    top: 9px;
    inset-inline-end: 7px;
    display: flex;
    color: var(--hp-ink-2);
    opacity: 0.5;
    transition:
      color 160ms ease,
      opacity 160ms ease;
  }
  .glyph svg {
    width: 13px;
    height: 13px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  :host(:dir(rtl)) .glyph svg:not(.chart) {
    transform: scaleX(-1);
  }
  button.stat:focus-visible .glyph {
    color: var(--hp-accent);
    opacity: 1;
  }
  button.disks,
  button.more {
    transition:
      background-color 160ms ease,
      opacity 200ms ease;
  }
  button.part:not([aria-disabled="true"]):active,
  button.stat:active {
    background: var(--hp-press);
  }
  @media (hover: hover) and (pointer: fine) {
    button.stat:hover,
    button.part:not([aria-disabled="true"]):hover {
      background: var(--hp-hover);
    }
    .glyph {
      opacity: 0;
    }
    button.stat:hover .glyph {
      color: var(--hp-accent);
      opacity: 1;
    }
  }

  .disks {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px 24px;
    margin-top: 12px;
    padding: 10px var(--pad);
  }
  .disks + .part {
    margin-top: 12px;
  }
  .disks[data-count="1"] {
    grid-template-columns: 1fr;
  }
  .disks .head,
  .disks .extra {
    grid-column: 1 / -1;
  }
  .disks .extra {
    display: flex;
    align-items: center;
    gap: 2px;
  }
  .disk {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0 8px;
    font-variant-numeric: tabular-nums;
  }
  .disk .bar {
    grid-column: 1 / -1;
    margin: 5px 0 6px;
  }
  .disk > .quiet {
    grid-column: 1 / -1;
  }
  .percent small {
    margin-inline-start: 1px;
    color: var(--hp-ink-2);
    font-size: 11px;
  }

  /* what goes in and out */
  .pair {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24px;
    padding: 0 var(--pad);
  }
  .flow {
    display: grid;
    gap: 6px;
    min-width: 0;
  }
  .flow.part {
    grid-template-columns: 148px minmax(0, 1fr);
    gap: 6px 24px;
    align-items: center;
    padding: 0 var(--pad);
  }
  .flow.part .head {
    grid-column: 1 / -1;
  }
  /* where there is no room for both, the peak drops out of sight */
  .flow .head {
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 8px;
    height: 18px;
    overflow: hidden;
  }
  .peak {
    color: var(--hp-ink-2);
    font-size: 11px;
    font-weight: 400;
    white-space: nowrap;
  }
  .rates {
    display: grid;
    font-size: 13px;
    line-height: 20px;
  }
  .rates > span {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    white-space: nowrap;
  }
  .word {
    margin-inline-end: auto;
    color: var(--hp-ink-2);
  }
  .rates .amount {
    flex: none;
    direction: ltr;
  }
  .rates hp-number {
    font-weight: 500;
  }
  .rates small {
    margin-left: 4px;
    color: var(--hp-ink-2);
    font-size: 12px;
  }
  .first {
    --key: var(--hp-accent);
  }
  .second {
    --key: var(--hp-second);
  }
  .key {
    flex: none;
    width: 4px;
    height: 11px;
    border-radius: 2px;
    background: var(--key);
  }
  .traffic {
    height: 48px;
  }

  .supply {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 0 var(--pad);
  }
  .supply .battery {
    --w: 34px;
    --h: 17px;
    margin-inline-end: 3px;
  }
  .supply .names {
    flex: 1;
    min-width: 0;
  }
  .supply .names > * {
    display: block;
  }
  .supply .told {
    display: flex;
    align-items: center;
    gap: 9px;
  }
  .supply .names > .alarm {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 3px;
    font-size: 12px;
    line-height: 16px;
  }
  .supply .alarm .clip {
    min-width: 0;
  }
  .supply .amount {
    flex: none;
    font-size: 17px;
    font-weight: 500;
    letter-spacing: -0.02em;
  }
  .supply small {
    margin-inline-start: 1px;
    color: var(--hp-ink-2);
    font-size: 12px;
    font-weight: 400;
    letter-spacing: 0;
  }

  button.more {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 44px;
    margin-top: 12px;
    padding: 0 var(--pad);
    font-size: 13px;
    font-weight: 500;
  }
  button.more[aria-disabled="true"] {
    color: var(--hp-ink-2);
    font-weight: 400;
  }
  .later {
    font-size: 12px;
  }

  /* looking back: what is known of that moment follows, the rest steps back */
  .body[data-back] {
    --hp-dur-level: 120ms;
    --hp-ease-level: ease-out;
  }
  .cores,
  .supply,
  div.stat {
    transition: opacity 200ms ease;
  }
  .body[data-back] :is(.state, .cores, .disks, .supply, .more, .now-only) {
    opacity: 0.35;
  }
  /* and the scale, where the line to that moment would cross it */
  .load[data-far] :is(.high, .low),
  .body[data-back] :is(.when, .now, .peak) {
    opacity: 0;
  }

  section {
    padding: 6px var(--pad) 18px;
  }
  h3 {
    margin: 0 0 4px;
    font-size: 13px;
    line-height: 20px;
    font-weight: 500;
  }
  .row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 64px 72px;
    gap: 12px;
    align-items: baseline;
    min-height: 30px;
    font-size: 14px;
    line-height: 30px;
    font-variant-numeric: tabular-nums;
  }
  /* how much of the busiest one's work it does */
  .row.busy {
    position: relative;
    isolation: isolate;
  }
  .row.busy::before {
    content: "";
    position: absolute;
    inset: 1px -10px;
    z-index: -1;
    background: color-mix(in srgb, var(--hp-accent) 15%, transparent);
    clip-path: inset(0 calc(100% - var(--v) * 100%) 0 0 round 8px);
    animation: grow 600ms var(--hp-out) backwards;
    transition: clip-path var(--hp-dur-level) var(--hp-ease-level);
  }
  :host(:dir(rtl)) .row.busy::before {
    transform: scaleX(-1);
  }
  @keyframes grow {
    from {
      clip-path: inset(0 100% 0 0 round 8px);
    }
  }
  .marked {
    display: flex;
    align-items: baseline;
    gap: 5px;
    min-width: 0;
  }
  .marked .alert {
    align-self: center;
  }
  .long {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .row > .long,
  .row .marked {
    padding-block: 5px;
    line-height: 20px;
  }
  .row > .quiet {
    font-size: 13px;
  }
  .page {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 44px;
    padding: 0 var(--pad);
    color: inherit;
    font-size: 13px;
    font-weight: 500;
    text-decoration: none;
  }
  .page:hover {
    background: var(--hp-hover);
  }
  .page:focus-visible {
    outline: 2px solid var(--hp-accent);
    outline-offset: -2px;
  }
  .row > :not(:first-child) {
    text-align: end;
    white-space: nowrap;
  }
  .row.off {
    color: var(--hp-ink-2);
  }
  .row.drive {
    grid-template-columns: minmax(0, 1fr) 76px 76px;
  }
  /* words in place of the numbers */
  .row.state-only {
    grid-template-columns: minmax(40%, 1fr) auto;
  }
  .row h3 {
    margin: 0;
    line-height: inherit;
  }
  .row.head {
    display: grid;
    line-height: 20px;
    padding-bottom: 2px;
    min-height: 0;
  }
  .row.head > .quiet {
    font-size: 12px;
    font-weight: 400;
  }
  .then {
    margin: 0;
    padding: 0 var(--pad) 12px;
    color: var(--hp-ink-2);
    font-size: 13px;
  }
  .whole {
    padding: 8px 0 12px;
    font-variant-numeric: tabular-nums;
  }
  .whole .bar {
    height: 8px;
    margin: 7px 0;
    border-radius: 4px;
  }
  .whole > div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    white-space: nowrap;
  }
  .whole > div > :last-child {
    flex: none;
  }
  .row > .wide {
    padding-block: 5px;
    line-height: 20px;
    white-space: normal;
    grid-column: 2;
  }

  /* offline: the last readings stay readable, what measures is dimmed */
  .offline :is(.stats, .disks, .rates, .big) {
    color: var(--hp-ink-2);
  }
  .offline :is(hp-flow, .dial, .disk .bar, .cores, .key),
  dialog.offline .bar {
    opacity: 0.4;
  }
  hp-flow,
  .dial {
    transition: opacity 400ms ease;
  }
  .message {
    padding: 8px var(--pad) 20px;
    color: var(--hp-ink-2);
    max-width: 46ch;
  }

  @container (max-width: 359px) {
    .stats[data-count="4"] {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .stats[data-count="4"] .stat {
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      gap: 10px;
    }
    .gauge {
      --d: 56px;
    }
    .value {
      font-size: 19px;
    }
    .pair,
    .disks {
      column-gap: 18px;
    }
    .pair .peak {
      display: none;
    }
    .big {
      font-size: 52px;
      line-height: 56px;
    }
  }
  @container (max-width: 329px) {
    .cores {
      display: none;
    }
    .count {
      display: block;
    }
    .load {
      height: 106px;
    }
    .pair {
      grid-template-columns: 1fr;
    }
    .flow.part {
      grid-template-columns: 128px minmax(0, 1fr);
      column-gap: 14px;
    }
    .stats:is([data-count="1"], [data-count="2"], [data-count="4"]) .stat {
      grid-template-columns: 1fr;
      align-content: start;
      gap: 8px;
    }
    .glyph {
      display: none;
    }
  }
  @container (min-width: 540px) {
    .stats[data-count="3"] .stat {
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      gap: 12px;
    }
    .load {
      height: 150px;
    }
    .disks:not([data-count="1"], [data-count="2"], [data-count="4"]) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
  /* wide enough for two cards side by side: the parts stand in two columns */
  @container (min-width: 720px) {
    .body[data-two] {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .body[data-two] > header {
      grid-column: 1 / -1;
      padding-bottom: 6px;
    }
    header + .side + .side > .part:first-child {
      margin-top: 16px;
    }
    header + .side + .side > .disks:first-child {
      margin-top: 6px;
    }
    .side:first-child + .side > .part:first-child {
      margin-top: 0;
      padding-top: 18px;
    }
    .body[data-two] .stats[data-count="3"] .stat {
      grid-template-columns: 1fr;
      gap: 9px;
    }
    .body[data-two] .disks:not([data-count="1"]) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  @media (max-width: 280px) {
    section {
      padding-inline: 14px;
    }
    .row,
    .row.drive {
      grid-template-columns: minmax(0, 1fr) 42px 56px;
      gap: 6px;
      font-size: 12px;
    }
    .row.drive {
      grid-template-columns: minmax(0, 1fr) 58px 58px;
    }
    .row.state-only {
      grid-template-columns: minmax(40%, 1fr) auto;
    }
  }
  @media (forced-colors: active) {
    .dial .track {
      stroke: GrayText;
    }
    .dial .arc {
      stroke: Highlight;
    }
    .dial .tip {
      display: none;
    }
    .key {
      background: Highlight;
    }
    .second .key {
      background: CanvasText;
    }
  }
`, ar = 36e5;
function or(e) {
	let t = 5381;
	for (let n of JSON.stringify(e)) t = (Math.imul(t, 33) ^ n.codePointAt(0)) >>> 0;
	return `host-pulse:graph:${e.host ?? ""}:${t.toString(36)}`;
}
var sr = (e, t) => !!e && t - e.at >= 0 && t - e.at < 36e5;
function cr(e, t = Date.now()) {
	try {
		let n = JSON.parse(globalThis.localStorage?.getItem(e) ?? "null");
		return n && typeof n.id == "string" && sr(n, t) ? n : (n && lr(e, null), null);
	} catch {
		return null;
	}
}
function lr(e, t) {
	try {
		t ? globalThis.localStorage?.setItem(e, JSON.stringify(t)) : globalThis.localStorage?.removeItem(e);
	} catch {}
}
function ur(e, t) {
	let n = e.at(-1)?.t ?? 0, r = t ? e.filter((e) => e.t >= n - 120 && e.v[t] != null) : [];
	return {
		values: r.map((e) => e.v[t]),
		seconds: r.length ? n - r[0].t : 0
	};
}
function dr(e, t, n) {
	let r = null;
	for (let i of e) i.v[t] != null && (!r || Math.abs(i.t - n) < Math.abs(r.t - n)) && (r = i);
	return r && Math.abs(r.t - n) <= 60 ? r.v[t] : null;
}
var fr = (e) => e < 1 ? "now" : `${Math.round(e)} s ago`;
function pr(e, t, n = 1e400) {
	if (!e.length) return null;
	let r = Math.min(...e), i = Math.max(...e), a = Math.max(t, i - r), o = (r + i) / 2, s = t / 2, c = Math.floor((o - a * .75) / s) * s, l = Math.ceil((o + a * .75) / s) * s;
	return c < 0 && ([c, l] = [0, l - c]), l > n && ([c, l] = [Math.max(0, c - (l - n)), n]), {
		floor: c,
		top: l
	};
}
// src/card/card.ts
var mr, hr = 24, gr = 6, _r = 8, vr = [
	"memory",
	"temperature",
	"graphics_memory",
	"graphics_temperature"
], yr = 2, br = D`<svg class="chart" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M2.5 2.5v11h11 M5.5 9.5 7.5 6l2.5 4 1.5-2.5h2" />
</svg>`, xr = {
	warning: D`<svg class="alert" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M8 1.75 14.75 13.75h-13.5z" />
    <path class="bang" d="M8 6.25v3.5 M8 11.6v.01" />
  </svg>`,
	critical: D`<svg class="alert" viewBox="0 0 16 16" aria-hidden="true">
    <circle cx="8" cy="8" r="6.5" />
    <path class="bang" d="M8 4.75v4 M8 11.25v.01" />
  </svg>`
}, Sr = {
	warning: "high",
	critical: "very high"
}, Cr = (e) => W(e.level) && !un(e.id) ? e.level : null;
function wr(e, t) {
	let n = e.findIndex((e) => e === "network" || e === "disk_activity"), [r, i] = [e[n], e[n + 1]];
	return i && i !== r && (i === "network" || i === "disk_activity") && t?.network && t.activity ? [r, i] : null;
}
var Tr = (e) => e.path === "/" || /^C:/i.test(e.path);
function Er(e, t, n) {
	if (!e || !t || !n) return;
	let r = e.getBoundingClientRect(), i = n / parseFloat(getComputedStyle(e).fontSize), a = `translate(${t.left - r.left}px, ${t.top - r.top}px) scale(${i})`;
	e.animate([{
		transformOrigin: "0 0",
		transform: a
	}, {
		transformOrigin: "0 0",
		transform: "none"
	}], {
		duration: 380,
		easing: "cubic-bezier(0.23, 1, 0.32, 1)"
	});
}
var Dr = (e) => e ? parseFloat(getComputedStyle(e).fontSize) : 0, Or = class extends Ln {
	constructor(...e) {
		super(...e), this.open = null, this.picked = null, this.moment = null, this.said = "", this.link = new Lt(() => this.requestUpdate()), this.power = new Rt(() => this.requestUpdate()), this.leading = null, this.sized = new ResizeObserver(() => this.fitLabels()), this.pickEnds = null, this.busy = {
			processor: new nn(),
			graphics: new nn()
		}, this.looked = null, this.ticking = null;
	}
	static getConfigElement() {
		return document.createElement(Je);
	}
	static async getStubConfig(e) {
		try {
			let t = await e.callWS({
				type: "config_entries/get",
				domain: L
			});
			return t[0] ? { host: t[0].entry_id } : {};
		} catch {
			return {};
		}
	}
	setConfig(e) {
		qn(e);
		let t = this.config;
		t ? or(e) !== or(t) && (lr(or(t), null), (e.main !== t.main || e.host !== t.host) && (this.picked = null), this.picked && lr(or(e), this.picked)) : this.picked = cr(or(e)), this.take(e), this.endPick();
	}
	startFrom(e) {
		this.link.startFrom(e);
	}
	endPick() {
		this.pickEnds && clearTimeout(this.pickEnds), this.pickEnds = null, this.picked && (sr(this.picked, Date.now()) ? this.isConnected && (this.pickEnds = setTimeout(() => this.endPick(), this.picked.at + ar - Date.now())) : this.picked = null);
	}
	getCardSize() {
		if (!this.config) return 6;
		let { sections: e } = Y(this.config, this.link.snapshot?.disks ?? []), t = this.heights();
		return Math.max(1, Math.round(e.reduce((e, n) => e + t[n], 0) / 50));
	}
	heights() {
		let { snapshot: e } = this.link, { disks: t, sections: n, stats: r } = Y(this.config, e?.disks ?? []), i = e ? r.filter((t) => fn(t, e, this.wording)).length : 3, a = i <= 2, o = wr(n, e);
		return {
			header: 58,
			graph: 224,
			stats: i && 22 + (a ? 80 : 124 * Math.ceil(i / (i === 4 ? 4 : 3))),
			disks: 50 + 65 * Math.ceil(Math.min(gr, t.length) / 2),
			power: this.unit ? this.unit.alarm ? 77 : 58 : 0,
			network: e && !e.network ? 0 : o ? 140 : 94,
			disk_activity: o || e && !e.activity ? 0 : 94,
			running: 56
		};
	}
	halfway(e) {
		let t = this.heights(), n = (e) => e.reduce((e, n) => e + t[n], 0), r = e.length, i = 1e400;
		for (let t = 1; t < e.length; t++) {
			let a = Math.abs(n(e.slice(0, t)) - n(e.slice(t)));
			a < i && ([r, i] = [t, a]);
		}
		return r;
	}
	getGridOptions() {
		return {
			columns: 12,
			min_columns: 9,
			rows: "auto"
		};
	}
	connectedCallback() {
		super.connectedCallback(), this.sized.observe(this), this.endPick();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.sized.disconnect(), this.tick(!1), this.pickEnds && clearTimeout(this.pickEnds), this.open = null, this.moment = null, this.link.leave(), this.power.leave();
	}
	get unit() {
		return this.power.feeding(this.config?.host ?? this.link.info?.id);
	}
	willUpdate() {
		let { snapshot: e, points: t } = this.link;
		if (!e) return;
		let n = this.config?.host;
		if (!this.looked || this.looked.host !== n) {
			this.busy = {
				processor: new nn(),
				graphics: new nn()
			};
			let n = e.cpu?.limits.warning ?? 1e400;
			for (let e of t) this.busy.processor.see(e.t, (e.v.processor ?? 0) >= n);
		} else if (this.looked.at === e.at) return;
		this.looked = {
			host: n,
			at: e.at
		}, this.busy.processor.see(e.at, !!e.cpu && W(e.cpu.level)), this.busy.graphics.see(e.at, e.gpus.some((e) => W(e.level)));
	}
	updated() {
		this.fitLabels(), this.tick(this.isConnected && this.link.state === "offline");
	}
	tick(e) {
		e !== !!this.ticking && (this.ticking && clearInterval(this.ticking), this.ticking = e ? setInterval(() => this.requestUpdate(), 3e4) : null);
	}
	fitLabels() {
		for (let e of this.renderRoot.querySelectorAll(".stat .fit")) {
			let t = e.querySelector(".long");
			t && (e.removeAttribute("short"), e.toggleAttribute("short", !!e.querySelector(".short") && t.scrollWidth > t.clientWidth));
		}
	}
	async pick(e, t) {
		let n = this.config, r = n.main ?? "processor", i = this.leading, a = t.querySelector(".value"), o = this.renderRoot.querySelector(".big"), s = {
			tile: a?.getBoundingClientRect(),
			tileSize: Dr(a),
			big: o?.getBoundingClientRect(),
			bigSize: Dr(o)
		}, c = [...this.renderRoot.querySelectorAll(".stat hp-number")];
		for (let e of c) e.jump = !0;
		this.moment = null, this.picked = e.id === r ? null : {
			id: e.id,
			at: Date.now()
		}, lr(or(n), this.picked), this.endPick(), i && (this.said = `${e.label} is now in the graph. ${i.label} moved to the numbers.`), await this.updateComplete;
		for (let e of c) e.jump = !1;
		if (!i || K()) return;
		let l = this.renderRoot;
		Er(l.querySelector(".big"), s.tile, s.tileSize), Er(l.querySelector(`.stat[data-id="${CSS.escape(i.id)}"] .value`), s.big, s.bigSize);
	}
	follow(e, t) {
		this.link.follow(e, t.host), this.power.follow(e);
	}
	get wording() {
		return {
			...super.wording,
			names: this.config?.names ?? {}
		};
	}
	async show(e, t) {
		let n = t.currentTarget.getBoundingClientRect();
		this.open = e, e === "running" && this.link.openDetails(), await this.updateComplete;
		let r = this.renderRoot.querySelector("dialog");
		r && tr(r, n);
	}
	hide() {
		nr(this.renderRoot.querySelector("dialog"));
	}
	cancelled(e) {
		e.preventDefault(), this.hide();
	}
	look(e) {
		this.moment = this.link.state === "live" || e.detail == null ? e.detail : null;
	}
	then(e) {
		if (this.moment == null || !e.series) return e;
		let t = dr(this.link.points, e.series, this.moment);
		if (t == null) return e;
		let { limits: n } = e, r = n ? t >= n.critical ? "critical" : t >= n.warning ? "warning" : "ok" : e.level;
		return {
			...e,
			value: t,
			level: r,
			text: this.reading(e, t)[0],
			...e.noteAt?.(t)
		};
	}
	closed() {
		this.open = null, this.link.closeDetails();
	}
	render() {
		let { config: e } = this;
		if (!e) return A;
		let { state: t, info: n, snapshot: r } = this.link, i = e.name || n?.name || "Host Pulse";
		if (!r) return this.waiting(i);
		let a = t === "offline", { disks: o, sections: s, stats: c } = Y(e, r.disks), l = {
			...r,
			disks: o
		}, { wording: u } = this, d = (e) => fn(e, e.startsWith("disk:") ? r : l, u), f = e.main ?? "processor", p = s.includes("graph"), m = this.picked && c.includes(this.picked.id) ? this.picked.id : null, h = p && m && d(m) || d(f) || d("processor");
		this.leading = p ? h : null;
		let g = h && this.then(h), _ = (p ? Kn(c, f, g?.id ?? f) : c).map(d), v = {
			header: () => this.header(i, l, a),
			graph: () => g ? this.graph(g, l, a) : A,
			stats: () => this.numbers(_.flatMap((e) => e ? this.then(e) : []), p && !!g),
			disks: () => this.disks(o),
			power: () => this.supply(),
			network: () => this.network(l, a),
			disk_activity: () => this.activity(l, a),
			running: () => this.more(a)
		}, y = wr(s, l), b = s.map((e) => !y || !y.includes(e) ? v[e]() : e === y[0] ? D`<div class="part pair">${y.map((e) => v[e]())}</div>` : A), x = +(s[0] === "header"), S = x + this.halfway(s.slice(x));
		return D`<ha-card class=${a ? "offline" : ""}
        ><div
          class="body"
          ?data-two=${S < b.length}
          ?data-back=${this.moment != null}
          @hp-look=${this.look}
        >
          ${x ? b[0] : A}
          ${S > x ? D`<div class="side">${b.slice(x, S)}</div>` : A}
          ${S < b.length ? D`<div class="side">${b.slice(S)}</div>` : A}
        </div></ha-card
      >
      <div class="said" role="status">${this.said}</div>
      ${this.popup(i, r, o, a)}`;
	}
	lastReading(e) {
		return new at(this.hass).brief(this.link.since ?? e.at, Date.now() / 1e3);
	}
	reading(e, t) {
		let n = this.language;
		return e.unit === "%" ? [z(t, n), "%"] : e.unit.startsWith("°") ? [ct(t, n, this.fahrenheit), ` ${e.unit}`] : [lt(t, n), e.unit ? ` ${e.unit}` : ""];
	}
	header(e, t, n) {
		let { language: r, fahrenheit: i, names: a } = this.wording, o = en(t, r, i, a, !0), s = o[0] ?? {
			level: "ok",
			text: this.effort(t)
		}, c = Vt(this.unit, r), l = c && (c.level === "critical" || s.level !== "critical") ? c : s, u = o.length + +!!c - 1, d = l.text + (u > 0 ? `, and ${u} more` : "");
		return D`<header>
      <div>
        <h2>${e}</h2>
        <div class="quiet">${[
			this.link.info?.os,
			t.uptime != null && !n && `up ${V(t.uptime, r)}`,
			n && `last reading ${this.lastReading(t)}`
		].filter(Boolean).join(", ")}</div>
      </div>
      ${n ? D`<div class="state" data-level=${this.config?.often_off ? "off" : "critical"}>
              <bdi>${this.lastSeen()}</bdi>
            </div>` : D`<div class="state" data-level=${l.level}><bdi>${d}</bdi></div>`}
    </header>`;
	}
	effort(e) {
		return this.busy.processor.at(e.at) ? "Working hard" : this.busy.graphics.at(e.at) ? "GPU working hard" : "All good";
	}
	waiting(e) {
		let { state: t, since: n } = this.link, r = Y(this.config, []).sections.includes("header"), i = t === "missing" ? this.config?.host ? "This machine isn't set up. Add it under Settings, Devices & services, or pick another one in this card's settings." : "Pick a machine in this card's settings. Machines are added under Settings, Devices & services." : t === "offline" ? n ? this.lastSeen() : "Offline. Check that Glances is running there." : "Waiting for the first reading";
		return D`<ha-card>
      ${r ? D`<header><h2>${e}</h2></header>` : A}
      <div class="message" role="status">${i}</div>
    </ha-card>`;
	}
	lastSeen() {
		let { since: e } = this.link, t = this.config?.often_off ? "Off" : "Offline";
		if (!e) return t;
		let n = Date.now() / 1e3 - e;
		return n < 60 ? t : `${t} for ${V(n, this.language)}`;
	}
	graph(e, t, n) {
		let r = e.id === "processor" && this.config?.cores !== !1 ? t.cpu.cores : [], i = r.length > 1 ? this.cores(r, t.cpu.limits) : A, { values: a, seconds: o } = ur(this.link.points, e.series), s = vr.includes(e.id.split(":")[0]) ? this.scale(a, e) : null, c = Cr(e), l = c ? `${e.label}, ${Sr[c]}` : e.label, u = (t) => this.reading(e, t).join(""), d = Math.min(...a), f = Math.max(...a), p = a.length ? `${l}, the last ${yr} minutes: ${d === f ? `steady at ${u(d)}` : `between ${u(d)} and ${u(f)}`}` : `${l}: no readings in the graph yet`, m = this.moment, h = `${u(e.value)}, ${m == null ? "now" : fr((t.at ?? m) - m)}`, g = D`<hp-flow
      rewinds
      role="slider"
      tabindex="0"
      aria-label=${p}
      aria-orientation="horizontal"
      aria-valuemin=${-120}
      aria-valuemax="0"
      aria-valuenow=${m == null ? 0 : Math.round(m - t.at)}
      aria-valuetext=${h}
      .series=${e.series ? [e.series] : []}
      .max=${e.full}
      .range=${s}
      .points=${this.link.points}
      .limits=${e.limits ?? null}
      .level=${e.level}
      .interval=${t.interval}
      .tint=${this.config?.color ?? ""}
      .live=${!n}
      .held=${m}
    ></hp-flow>`;
		return D`<div class="part graph">
      ${Ke(e.id, D`<div class="lead">
            <div>
              <div class="quiet name" data-fill=${c ?? "ok"}>
                ${c ? xr[c] : A}${e.label}
              </div>
              <div class="big">
                <hp-number
                  .text=${e.text}
                  .value=${e.value}
                  .quick=${m != null}
                ></hp-number
                ><small>${e.unit}</small>
              </div>
            </div>
            ${i === A ? D`<div class="quiet clip aside">${e.note}</div>` : D`${i}
                    <div class="quiet clip aside count">${e.note}</div>`}
          </div>
          <div class="load" ?data-far=${m != null && t.at - m > 96}>
            ${g}
            <span class="axis when" aria-hidden="true"
              >${yr} min ${n ? `until ${this.lastReading(t)}` : "ago"}</span
            >
            ${n ? A : D`<span class="axis now" aria-hidden="true">Now</span>`}
            ${s ? D`<span class="axis high" aria-hidden="true">${u(s.top)}</span>
                    <span class="axis low" aria-hidden="true">${u(s.floor)}</span>` : A}
            ${!n && o < 30 ? D`<span class="axis collecting" aria-hidden="true">Collecting readings</span>` : A}
          </div>`)}
    </div>`;
	}
	scale(e, t) {
		if (!t.unit.startsWith("°") || !this.fahrenheit) return pr(e, 10, t.unit === "%" ? 100 : 1e400);
		let n = pr(e.map((e) => e * 1.8 + 32), 20);
		return n && {
			floor: (n.floor - 32) / 1.8,
			top: (n.top - 32) / 1.8
		};
	}
	cores(e, t) {
		let n = an(e, hr), r = (e) => e >= t.critical ? "critical" : e >= t.warning ? "warning" : "ok";
		return D`<div
      class="cores"
      ?data-many=${n.length > 12}
      role="img"
      aria-label="${e.length} cores, the busiest at ${z(Math.max(...e), this.language)}%"
    >
      ${n.map((e) => Zn(e / 100, r(e)))}
    </div>`;
	}
	numbers(e, t) {
		return e.length ? D`<div class="part stats" data-count=${e.length}>${e.map((e) => {
			let n = ln(e.id) ? "disks" : t && e.series ? "graph" : null, r = Cr(e), i = D`<span class="gauge">
          ${Qn(e.value / e.full, e.level)}
          <span class="value" ?data-long=${e.text.length > 3}
            ><hp-number .text=${e.text} .value=${e.value} .quick=${this.moment != null}></hp-number
          ></span>
          <span class="unit">${e.unit}</span>
        </span>
        <span class="words">
          <span class="name fit" data-fill=${r ?? "ok"}
            >${r ? xr[r] : A}<span class="long">${e.label}</span>${e.short && e.short !== e.label ? D`<span class="short">${e.short}</span>` : A}</span
          >
          <span class="quiet note fit" title=${e.note}
            ><span class="long">${e.note}</span>${e.shortNote ? D`<span class="short">${e.shortNote}</span>` : A}</span
          >
        </span>
        ${n ? D`<span class="glyph">${n === "disks" ? J : br}</span>` : A}`, a = `${e.label}${r ? `, ${Sr[r]}` : ""}: ${e.text} ${e.unit}, ${e.note}`;
			return n === "disks" ? D`<button
          class="stat now-only"
          data-id=${e.id}
          aria-haspopup="dialog"
          aria-label="${a}. Show all disks"
          @click=${(e) => this.show("disks", e)}
        >
          ${i}
        </button>` : n ? D`<button
        class="stat"
        data-id=${e.id}
        aria-label="${a}. Show it in the graph"
        @click=${(t) => void this.pick(e, t.currentTarget)}
      >
        ${i}
      </button>` : D`<div class="stat" data-id=${e.id}>${i}</div>`;
		})}</div>` : A;
	}
	fullWord(e) {
		return W(G(e.level)) ? ", very full" : "";
	}
	disks(e) {
		if (!e.length) return A;
		let { language: t, names: n } = this.wording, r = [...e].sort((e, t) => +Tr(t) - Tr(e) || t.percent - e.percent).slice(0, gr), i = e.filter((e) => r.includes(e)), a = e.length - i.length, o = i.map((e) => `${dn(e, n)} ${z(e.percent, t)}% full${this.fullWord(e)}`);
		return D`<button
      class="part disks"
      data-count=${i.length}
      aria-haspopup="dialog"
      aria-label="Disks: ${o.join(", ")}${a ? `, and ${a} more` : ""}. Show all disks"
      @click=${(e) => this.show("disks", e)}
    >
      <span class="head">Disks <span class="chevron">${J}</span></span>
      ${i.map((e) => D`<span class="disk">
            <span class="marked" data-fill=${G(e.level)}
              >${xr[G(e.level)]}<span class="clip" dir="auto" title=${e.path}
                >${dn(e, n)}</span
              ></span
            >
            <span class="percent">${z(e.percent, t)}<small>%</small></span>
            ${Xn(e.percent / 100, G(e.level))}
            <span class="quiet">${mt(e.free, t)} free</span>
          </span>`)}
      ${a ? D`<span class="quiet extra"
              >${a} more <span class="chevron">${J}</span></span
            >` : A}
    </button>`;
	}
	rates(e, t, { title: n, both: r, pair: i }) {
		let a = this.language, [o, s] = i, { points: c } = this.link, l = (e) => this.moment == null ? e.value : dr(c, e.series, this.moment), u = (e) => e == null ? ["–", ""] : ht(e, a), d = (e, t) => {
			let n = l(e), [r, i] = u(n);
			return D`<span class=${t} role="img" aria-label=${`${e.label}: ${n == null ? "not known yet" : `${r} ${i}`}`}>
        <i class="key"></i><span class="word">${e.word}</span
        ><span class="amount"
          ><hp-number .text=${r} .value=${n ?? 0} .quick=${this.moment != null}></hp-number
          ><small>${i}</small></span
        >
      </span>`;
		}, f = Math.max(0, ...i.flatMap((e) => ur(c, e.series).values));
		return D`<div class="flow ${r ? "" : "part"}">
      <span class="head"
        >${n}${f >= 50 ? D`<span class="peak" aria-hidden="true">peak ${ht(f, a).join(" ")}</span>` : A}</span
      >
      <span class="rates">${d(o, "first")} ${d(s, "second")}</span>
      <hp-flow
        class="traffic"
        ?rewinds=${!t}
        aria-hidden="true"
        .series=${[o.series, s.series]}
        .points=${c}
        .interval=${e.interval}
        .tint=${this.config?.color ?? ""}
        .live=${!t}
        .held=${this.moment}
      ></hp-flow>
    </div>`;
	}
	supply() {
		let { unit: e } = this;
		if (!e) return A;
		let t = this.language, { level: n, battery: r } = H(e), i = zt(e, t), a = r ? Bt(e, t) : H(e).text, o = e.charge == null ? e.load == null ? null : {
			value: e.load,
			word: " load",
			name: "load"
		} : {
			value: e.charge,
			word: "",
			name: e.estimated ? "battery about" : "battery"
		}, s = r || !i && e.voltage == null ? "" : i ? `, ${i} on battery` : `, ${Math.round(e.voltage)} V`, c = [
			`${e.name}${s}: ${a}`,
			o && `${o.name} ${z(o.value, t)}%`,
			e.alarm && `alarm: ${e.alarm}`
		].filter(Boolean), l = r && n !== "off" ? n : "ok", u = o?.word !== "" || !r && W(n === "off" ? "ok" : n);
		return D`<div class="part supply" role="group" aria-label=${c.join(", ")}>
      ${o && !o.word ? $n(o.value / 100, l) : A}
      <span class="names">
        <span class="told" data-level=${n}
          >${u ? D`<i class="lamp"></i>` : A}${a}</span
        >
        <span class="quiet clip" title=${e.name}>${e.name}${s}</span>
        ${e.alarm ? D`<span class="alarm" data-fill="warning"
                >${xr.warning}<span class="clip" title=${e.alarm}>${e.alarm}</span></span
              >` : A}
      </span>
      ${o ? D`<span class="amount"
              >${e.estimated && !o.word ? "~" : A}<hp-number
                .text=${z(o.value, t)}
                .value=${o.value}
              ></hp-number
              ><small>%${o.word}</small></span
            >` : A}
    </div>`;
	}
	get together() {
		let { snapshot: e } = this.link;
		return !!e && !!wr(Y(this.config, e.disks).sections, e);
	}
	network(e, t) {
		if (!e.network) return A;
		let { rx: n, tx: r } = e.network;
		return this.rates(e, t, {
			title: "Network",
			both: this.together,
			pair: [{
				label: "Download",
				word: "Down",
				value: n,
				series: "rx"
			}, {
				label: "Upload",
				word: "Up",
				value: r,
				series: "tx"
			}]
		});
	}
	activity(e, t) {
		if (!e.activity) return A;
		let { read: n, write: r } = e.activity;
		return this.rates(e, t, {
			title: "Disk activity",
			both: this.together,
			pair: [{
				label: "Read from disks",
				word: "Read",
				value: n,
				series: "read"
			}, {
				label: "Written to disks",
				word: "Write",
				value: r,
				series: "write"
			}]
		});
	}
	more(e) {
		return D`<button
      class="part more"
      aria-haspopup="dialog"
      aria-disabled=${e ? "true" : "false"}
      @click=${(t) => !e && this.show("running", t)}
    >
      <span>What's running</span>
      ${e ? D`<span class="later">When online</span>` : D`<span class="chevron">${J}</span>`}
    </button>`;
	}
	popup(e, t, n, r) {
		return this.open ? D`<dialog
      class=${r ? "offline" : ""}
      aria-labelledby="title about"
      @close=${this.closed}
      @cancel=${this.cancelled}
      @click=${(e) => e.target === e.currentTarget && this.hide()}
    >
      <div class="sheet">
        <div class="title">
          <div>
            <h2 id="title">${e}</h2>
            <div class="quiet" id="about">
              ${this.open === "disks" ? "Disks" : "What's running"}
            </div>
          </div>
          <button class="close" aria-label="Close" autofocus @click=${this.hide}>${Fn}</button>
        </div>
        <div class="lists">
          ${r ? D`<p class="then">
                  ${this.lastSeen()}. These are the last readings, from ${this.lastReading(t)}.
                </p>` : A}
          ${this.open === "disks" ? this.allDisks(t, n) : this.running(t)} ${this.device()}
        </div>
      </div>
    </dialog>` : A;
	}
	device() {
		let e = this.config?.host ?? this.link.info?.id, t = Object.values(this.hass?.devices ?? {}).find((t) => t.identifiers?.some(([t, n]) => t === "host_pulse" && n === e));
		return !t || !this.hass?.user?.is_admin ? A : D`<a class="page" href="/config/devices/device/${t.id}"
      >Sensors and history <span class="chevron">${J}</span></a
    >`;
	}
	running(e) {
		let { details: t } = this.link;
		if (!t) return D`<section class="quiet">Reading what's running</section>`;
		let n = this.language, { containers: r, processes: i } = t, a = r?.filter((e) => e.running).length ?? 0, o = Date.now() / 1e3, s = (e) => e === "critical" ? 0 : e === "warning" ? 1 : e === "off" ? 3 : 2, c = r?.map((e) => ({
			...e,
			...Ct(e, !1, o, n)
		})).sort((e, t) => s(e.level) - s(t.level) || (t.cpu ?? 0) - (e.cpu ?? 0) || e.name.localeCompare(t.name)), l = e.memory?.total, u = (e, t) => ((e ?? 0) / Math.max(3, ...t.map((e) => e ?? 0))).toFixed(3), d = i?.slice(0, _r), f = D`<span class="quiet">CPU</span><span class="quiet">Memory</span>`;
		return D`<section>
        <div class="row head">
          <h3>Busiest processes</h3>
          ${f}
        </div>
        ${d?.map((e) => D`<div
                class="row busy"
                style="--v:${u(e.cpu, d.map((e) => e.cpu))}"
              >
                <span class="long"
                  >${e.name}${e.count > 1 ? D` <span class="quiet">×${e.count}</span>` : A}</span
                >
                <span>${pt(e.cpu, n)}%</span>
                <span class="quiet"
                  >${l ? B(e.memory_percent / 100 * l, n) : `${pt(e.memory_percent, n)}%`}</span
                >
              </div>`) ?? D`<div class="quiet">Still reading. On Windows this can take half a minute.</div>`}
      </section>
      ${c?.length ? D`<section>
              <div class="row head">
                <h3>
                  Containers <span class="quiet">${a} of ${r.length} running</span>
                </h3>
                ${f}
              </div>
              ${c.map((e) => D`<div
                    class="row ${e.level === "ok" ? "busy" : "state-only"} ${e.level === "off" ? "off" : ""}"
                    style="--v:${u(e.cpu, c.map((e) => e.cpu))}"
                  >
                    <span class="marked" data-fill=${e.level}
                      >${e.level === "off" || e.level === "waiting" ? A : xr[e.level]}<span
                        class="long"
                        >${e.name}</span
                      ></span
                    >
                    ${e.level === "ok" ? D`<span>${e.cpu == null ? "–" : `${pt(e.cpu, n)}%`}</span>
                            <span class="quiet"
                              >${e.memory == null ? "–" : B(e.memory, n)}</span
                            >` : D`<span class="wide">${e.text}</span>`}
                  </div>`)}
            </section>` : A}`;
	}
	allDisks(e, t) {
		let { language: n, names: r } = this.wording, i = (e) => e == null ? "–" : ht(e, n).join(" "), a = this.config?.disks?.length ? e.disks.filter((e) => !t.includes(e)) : [];
		return D`<section>
        ${[...e.disks].sort((e, t) => t.percent - e.percent).map((e) => {
			let t = dn(e, r);
			return D`<div class="whole">
              <div>
                <span class="marked" data-fill=${G(e.level)}
                  >${xr[G(e.level)]}<span class="clip">${t}</span>${a.includes(e) ? D` <span class="quiet">· not on the card</span>` : A}</span
                >
                <span>${z(e.percent, n)}%</span>
              </div>
              ${Xn(e.percent / 100, G(e.level))}
              <div class="quiet">
                <span class="clip">${t === e.path ? "" : e.path}</span>
                <span
                  >${mt(e.used, n)} used, ${mt(e.free, n)} free of
                  ${mt(e.size, n)}</span
                >
              </div>
            </div>`;
		})}
      </section>
      ${e.drives.length ? D`<section>
              <div class="row drive">
                <h3>Activity by drive</h3>
                <span class="quiet">Read</span><span class="quiet">Write</span>
              </div>
              ${e.drives.map((e) => D`<div class="row drive">
                    <span class="clip">${e.name}</span>
                    <span>${i(e.read)}</span><span>${i(e.write)}</span>
                  </div>`)}
            </section>` : A}`;
	}
};
mr = Or, mr.styles = [rr, ir], q([F()], Or.prototype, "open", void 0), q([F()], Or.prototype, "picked", void 0), q([F()], Or.prototype, "moment", void 0), q([F()], Or.prototype, "said", void 0);
// node_modules/lit-html/directives/repeat.js
/**
* @license
* Copyright 2017 Google LLC
* SPDX-License-Identifier: BSD-3-Clause
*/
var kr = (e, t, n) => {
	let r = /* @__PURE__ */ new Map();
	for (let i = t; i <= n; i++) r.set(e[i], i);
	return r;
}, Ar = Ie(class extends Le {
	constructor(e) {
		if (super(e), e.type !== Fe.CHILD) throw Error("repeat() can only be used in text expressions");
	}
	dt(e, t, n) {
		let r;
		n === void 0 ? n = t : t !== void 0 && (r = t);
		let i = [], a = [], o = 0;
		for (let t of e) i[o] = r ? r(t, o) : o, a[o] = n(t, o), o++;
		return {
			values: a,
			keys: i
		};
	}
	render(e, t, n) {
		return this.dt(e, t, n).values;
	}
	update(e, [t, n, r]) {
		let i = We(e), { values: a, keys: o } = this.dt(t, n, r);
		if (!Array.isArray(i)) return this.ut = o, a;
		let s = this.ut ??= [], c = [], l, u, d = 0, f = i.length - 1, p = 0, m = a.length - 1;
		for (; d <= f && p <= m;) if (i[d] === null) d++;
		else if (i[f] === null) f--;
		else if (s[d] === o[p]) c[p] = I(i[d], a[p]), d++, p++;
		else if (s[f] === o[m]) c[m] = I(i[f], a[m]), f--, m--;
		else if (s[d] === o[m]) c[m] = I(i[d], a[m]), Ve(e, c[m + 1], i[d]), d++, m--;
		else if (s[f] === o[p]) c[p] = I(i[f], a[p]), Ve(e, i[d], i[f]), f--, p++;
		else if (l === void 0 && (l = kr(o, p, m), u = kr(s, d, f)), l.has(s[d])) {
			if (l.has(s[f])) {
				let t = u.get(o[p]), n = t === void 0 ? null : i[t];
				if (n === null) {
					let t = Ve(e, i[d]);
					I(t, a[p]), c[p] = t;
				} else c[p] = I(n, a[p]), Ve(e, i[d], n), i[t] = null;
				p++;
			} else Ge(i[f]), f--;
		} else Ge(i[d]), d++;
		for (; p <= m;) {
			let t = Ve(e, c[m + 1]);
			I(t, a[p]), c[p++] = t;
		}
		for (; d <= f;) {
			let e = i[d++];
			e !== null && Ge(e);
		}
		return this.ut = o, Ue(e, c), k;
	}
}), jr = class {
	constructor(e, t) {
		this.changed = e, this.link = t, this.hosts = null, this.missing = !1, this.links = /* @__PURE__ */ new Map(), this.connection = null, this.stop = null;
	}
	follow(e, t) {
		this.stop && e.connection === this.connection || (this.stop?.(), this.connection = e.connection, this.stop = _t(e.connection, { type: `${L}/subscribe_hosts` }, ({ hosts: e }) => {
			this.missing = !1, this.hosts = [...e].sort((e, t) => e.name.localeCompare(t.name, void 0, { numeric: !0 })), this.changed();
		}, () => {
			this.missing = !0, this.changed();
		}));
		let n = this.chosen(t).map((e) => e.id);
		for (let [e, t] of this.links) n.includes(e) || (t.leave(), this.links.delete(e));
		for (let t of n) {
			let n = this.links.get(t);
			n || this.links.set(t, n = this.link()), n.follow(e, t);
		}
	}
	chosen(e) {
		let t = this.hosts ?? [];
		return e?.length ? e.flatMap((e) => t.find((t) => t.id === e) ?? []) : t;
	}
	leave() {
		this.stop?.(), this.stop = null;
		for (let e of this.links.values()) e.leave();
	}
}, Mr = (e, t) => t?.disks?.length ? e.filter((e) => t.disks.includes(e.path)) : e;
function Nr(e, t, n, r, i, a = null) {
	let o = {
		id: e.id,
		name: n?.name || e.name,
		snapshot: null
	};
	if (!t || t.state === "connecting") return {
		...o,
		level: "waiting",
		text: "Waiting"
	};
	if (t.state === "missing") return {
		...o,
		level: "waiting",
		text: "Not available"
	};
	if (t.state === "offline") {
		if (n?.often_off) return {
			...o,
			level: "off",
			text: "Off"
		};
		let e = t.since ? i - t.since : 0, a = e < 60 ? "Offline" : `Offline for ${V(e, r.language)}`;
		return {
			...o,
			level: "critical",
			text: a
		};
	}
	let s = t.snapshot, c = {
		...s,
		disks: Mr(s.disks, n)
	}, l = tn(c, r.language, r.fahrenheit, r.names), u = Vt(a, r.language);
	if (u && (u.level === "critical" || l?.level !== "critical")) return {
		...o,
		...u,
		snapshot: c
	};
	if (l) return {
		...o,
		...l,
		snapshot: c
	};
	let d = rn(c, r.language, r.fahrenheit, r.names), f = s.uptime == null ? d.text : `Up ${V(s.uptime, r.language)}`;
	return {
		...o,
		level: "ok",
		text: W(d.level) ? d.text : f,
		snapshot: c
	};
}
var Pr = {
	critical: 2,
	warning: 1,
	careful: 0,
	ok: 0,
	waiting: 0,
	off: -1
}, Fr = (e) => Pr[e.level] > 0;
function Ir(e) {
	let t = e.filter(Fr);
	return t.length ? {
		level: t.some((e) => e.level === "critical") ? "critical" : "warning",
		text: t.length === 1 ? "1 needs attention" : `${t.length} need attention`
	} : {
		level: "ok",
		text: "All good"
	};
}
var Lr = 30, Rr = class {
	constructor() {
		this.last = [], this.held = /* @__PURE__ */ new Map();
	}
	arrange(e, t, n) {
		for (let n of e) {
			let e = Pr[n.level], r = this.held.get(n.id);
			(!r || e >= r.rank || r.rank <= 0 || t - r.at >= Lr) && this.held.set(n.id, {
				rank: e,
				at: t
			});
		}
		let r = (e) => this.held.get(e.id).rank, i = e.length === this.last.length && e.every((e) => this.last.includes(e.id)), a = n && i ? this.last.map((t) => e.find((e) => e.id === t)) : [...e].sort((e, t) => r(t) - r(e));
		return this.last = a.map((e) => e.id), a;
	}
}, zr = "Containers", Br = ["processor", "memory"], Vr = "processor", Hr = (e) => (e.stats?.length ? e.stats : Br).slice(0, 3), Ur = [
	"list",
	"tiles",
	"line"
];
function Wr(e) {
	let t = (e, t) => {
		if (e != null && (!Array.isArray(e) || e.some((e) => typeof e != "string"))) throw Error(`${t} must be a list`);
	}, n = (e) => typeof e == "object" && !Array.isArray(e), { view: r, sort: i, limit: a, machines: o } = e;
	if (t(e.hosts, "hosts"), t(e.stats, "stats"), r != null && !Ur.includes(r)) throw Error(`view must be list, tiles or line, not "${String(r)}"`);
	let s = Tt;
	for (let t of e.stats ?? []) if (!s.includes(t)) throw Error(`There is no number "${t}"`);
	if (i != null && i !== "name" && !s.includes(i)) throw Error(`sort must be name or a number, not "${String(i)}"`);
	if (a != null && !(Number.isInteger(a) && a >= 0)) throw Error("limit must be a whole number; 0 shows all");
	if (o != null && !n(o)) throw Error("machines must have the settings of each machine under its id");
	for (let e of Object.values(o ?? {})) if (t(e?.hide, "hide"), t(e?.may_stop, "may_stop"), e?.names != null && !n(e.names)) throw Error("names must have the new name of each container under its own");
}
// src/card/containers-styles.ts
var Gr = o`
  /* every container, machine by machine */
  .skyline {
    display: flex;
    align-items: flex-end;
    gap: calc(var(--gap) + 8px);
    height: 40px;
    margin: 8px 0 6px;
    padding: 0 var(--pad);
    direction: ltr;
    /* thinner together with the gaps where there is less room */
    --room: calc((100cqw - 2 * var(--pad) - var(--taken, 0px) - var(--m) * 8px) / var(--n));
    --gap: clamp(1px, var(--room) * 0.42, 14px);
    --wide: clamp(1.5px, var(--room) * 0.58, 6px);
  }
  :host(:dir(rtl)) .skyline {
    direction: rtl;
  }
  /* on the line of the columns' headings, up to where those begin */
  .labels {
    align-items: flex-end;
    margin-bottom: 4px;
  }
  .labels .skyline {
    --taken: 150px;
    --gap: clamp(1px, var(--room) * 0.42, 5px);
    margin: 8px 0 0;
    padding: 0;
  }
  [data-many] .labels .skyline {
    --taken: 226px;
  }
  .skyline > span {
    display: flex;
    align-items: flex-end;
    gap: var(--gap);
    height: 100%;
  }
  .one {
    display: flex;
    align-items: flex-end;
    width: var(--wide);
    height: 100%;
    transition: opacity 160ms ease;
  }
  .one .column {
    width: 100%;
    height: 100%;
    border-radius: 3px;
  }
  .one .column i {
    transform: translateY(calc(100% - max(var(--v) * 100%, var(--wide))));
  }
  /* no pillar where nothing runs: only its place */
  .one:is([data-level="off"], [data-level="waiting"])::before {
    content: "";
    width: 100%;
    height: var(--wide);
    border-radius: 50%;
    background: var(--hp-second);
    opacity: 0.6;
  }
  .skyline[data-picked] .one:not([data-at]) {
    opacity: 0.3;
  }

  .item {
    height: 52px;
  }
  .cell {
    width: 64px;
  }
  .cell:first-of-type {
    width: 52px;
  }
  .group + .items {
    padding-bottom: 4px;
  }
  .tiled .items {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(156px, 100%), 1fr));
    padding: 0 calc(var(--pad) - 10px);
  }
  .tile {
    border-radius: 12px;
    padding: 0 10px;
  }
  .tile::before {
    --pad: 10px;
    border-radius: inherit;
  }
  .tiled .group {
    padding-top: 8px;
  }

  .two {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 28px;
    padding-bottom: 24px;
  }
  .two .bar {
    margin: 6px 0 8px;
  }
  .big {
    margin-top: 2px;
    font-size: 34px;
    line-height: 40px;
    font-weight: 500;
    letter-spacing: -0.035em;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    direction: ltr;
  }
  :host(:dir(rtl)) .big {
    text-align: right;
  }
  .big small {
    margin-left: 4px;
    font-size: 16px;
    font-weight: 400;
    letter-spacing: 0;
    color: var(--hp-ink-2);
  }
  dd .second {
    margin-inline-start: 14px;
  }
  .forget {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 14px;
    margin-top: 20px;
  }
  .forget button {
    min-height: 40px;
    padding: 0 18px;
    border: 0;
    border-radius: 20px;
    background: var(--hp-rail);
    color: var(--hp-ink);
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition:
      transform 160ms var(--hp-out),
      background-color 160ms ease;
  }
  .forget button:active {
    transform: scale(0.97);
  }
  @media (hover: hover) and (pointer: fine) {
    .forget button:hover {
      background: var(--hp-press);
    }
  }
  @container (max-width: 319px) {
    .cell {
      width: 58px;
    }
    .labels .skyline,
    [data-many] .labels .skyline {
      --taken: 134px;
    }
  }
`, Kr = o`
  .top {
    box-sizing: border-box;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    width: 100%;
    padding: 17px var(--pad) 8px;
  }
  button.top {
    align-items: center;
    min-height: 68px;
    padding-block: 12px;
    transition: background-color 160ms ease;
  }
  button.top,
  .item,
  .all {
    margin: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .names {
    flex: 1;
    display: block;
    min-width: 0;
  }
  .names > * {
    display: block;
  }
  /* English words keep their order, also right to left */
  .names > * {
    unicode-bidi: plaintext;
  }
  dd {
    direction: ltr;
  }
  :host(:dir(rtl)) .names > * {
    text-align: right;
  }
  :host(:dir(rtl)) dd {
    text-align: left;
  }
  .heading {
    font-size: 17px;
    line-height: 24px;
    font-weight: 500;
    letter-spacing: -0.01em;
  }
  /* one for each, in the one-line view */
  .lights {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 10px;
    max-width: 130px;
  }

  .list {
    container-type: inline-size;
    padding-bottom: 8px;
  }
  .labels,
  .item {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 0 var(--pad);
  }
  .item .lamp {
    margin-inline-end: 2px;
  }
  .labels {
    font-size: 11px;
    line-height: 16px;
  }
  .item {
    position: relative;
    isolation: isolate;
    height: 56px;
    transition: background-color 160ms ease;
  }
  /* trouble lights up its end of the row */
  .item::before {
    content: "";
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    width: min(60%, 240px);
    z-index: -1;
    background: radial-gradient(
      ellipse 90% 50% at calc(var(--pad) + 4px) 50%,
      color-mix(in srgb, var(--tone, transparent) 22%, transparent),
      color-mix(in srgb, var(--tone, transparent) 13%, transparent) 25%,
      color-mix(in srgb, var(--tone, transparent) 6%, transparent) 50%,
      color-mix(in srgb, var(--tone, transparent) 2%, transparent) 75%,
      transparent
    );
    opacity: 0;
    transition: opacity 600ms ease;
    pointer-events: none;
  }
  .item:is([data-level="warning"], [data-level="critical"])::before {
    opacity: 1;
  }
  :host(:dir(rtl)) .item::before {
    transform: scaleX(-1);
  }
  .item:active,
  .all:active,
  button.top:active {
    background: var(--hp-press);
  }
  @media (hover: hover) and (pointer: fine) {
    .item:hover:not(:active),
    .all:hover:not(:active),
    button.top:hover:not(:active) {
      background: var(--hp-hover);
    }
  }
  .item .name {
    font-weight: 500;
  }
  .lamp[data-level="waiting"],
  .item[data-level="waiting"] .lamp {
    background: var(--hp-second);
    box-shadow: none;
    opacity: 0.6;
  }
  /* a ring: it is off, and that is fine */
  .lamp[data-level="off"],
  .item[data-level="off"] .lamp {
    background: none;
    box-shadow: inset 0 0 0 1.5px var(--hp-ink-2);
  }
  .item:is([data-level="off"], [data-level="waiting"]) .name {
    color: var(--hp-ink-2);
  }
  .line {
    flex: none;
    width: 64px;
  }
  .item hp-flow {
    height: 28px;
  }
  /* a number, and beside it how full that is */
  .cell {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 6px;
    width: 42px;
  }
  .cell .column {
    width: 4px;
    height: 26px;
    border-radius: 2px;
  }
  .amount {
    display: block;
    direction: ltr;
    white-space: nowrap;
  }
  .amount small {
    margin-left: 1px;
    color: var(--hp-ink-2);
    font-size: 11px;
  }
  .amount small.word {
    margin-left: 3px;
  }
  .amount.none {
    color: var(--hp-ink-2);
  }
  .message {
    padding: 2px var(--pad) 20px;
    color: var(--hp-ink-2);
    max-width: 46ch;
  }

  .group {
    margin: 0;
    padding: 12px var(--pad) 4px;
    font-size: 13px;
    line-height: 18px;
    font-weight: 500;
  }
  .all {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    min-height: 44px;
    margin: -2px 0 6px;
    padding: 0 var(--pad);
    font-size: 13px;
    font-weight: 500;
    transition: background-color 160ms ease;
  }

  section {
    padding: 4px var(--pad) 16px;
  }
  dl {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: baseline;
    gap: 10px 24px;
    margin: 0;
    font-variant-numeric: tabular-nums;
  }
  dt {
    font-size: 13px;
    line-height: 20px;
  }
  dd {
    margin: 0;
    overflow-wrap: anywhere;
    text-align: end;
  }

  .title .told {
    display: flex;
    align-items: center;
    gap: 9px;
    padding-inline-start: 3px;
  }
  .title .told::before {
    content: "";
    flex: none;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--tone, var(--hp-ink-2));
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--tone, transparent) 24%, transparent);
  }
  .title.back {
    gap: 2px;
    padding-inline-start: 10px;
  }
  :host(:dir(rtl)) .title.back > :first-child svg {
    transform: scaleX(-1);
  }

  @container (max-width: 379px) {
    .line {
      display: none;
    }
  }
  @container (max-width: 439px) {
    [data-many] .line {
      display: none;
    }
  }
  @container (max-width: 319px) {
    .top {
      gap: 10px;
    }
    /* a long state takes a line of its own below the name */
    div.top {
      flex-wrap: wrap;
      row-gap: 6px;
    }
    div.top .names {
      flex: 1 1 auto;
    }
    .labels,
    .item {
      gap: 10px;
    }
    .cell {
      width: 38px;
      gap: 4px;
    }
    .extra {
      display: none;
    }
  }
  @container (min-width: 520px) {
    .labels,
    .item {
      gap: 20px;
    }
    .line {
      width: 148px;
    }
    .cell {
      width: 50px;
    }
  }
  @media (forced-colors: active) {
    .lamp[data-level="off"],
    .item[data-level="off"] .lamp {
      border: 1px solid CanvasText;
    }
    /* the glow and the halo don't show: trouble is square, the rest is round */
    .lamp:is([data-level="warning"], [data-level="critical"]),
    .item:is([data-level="warning"], [data-level="critical"]) .lamp {
      border-radius: 0;
    }
  }
`, qr = 1e4, Jr = {
	duration: 420,
	easing: "cubic-bezier(0.77, 0, 0.175, 1)"
}, Yr = {
	duration: 260,
	easing: "cubic-bezier(0.23, 1, 0.32, 1)"
}, Xr = 12, Zr = class extends Ln {
	constructor(...e) {
		super(...e), this.open = null, this.at = null, this.pointed = 0, this.places = null, this.focused = null;
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.closed(), this.at = null;
	}
	get still() {
		return Date.now() - this.pointed < qr;
	}
	rowsMove() {
		let e = [...this.renderRoot.querySelectorAll(".item, .group")], t = this.renderRoot.activeElement;
		this.focused = e.find((e) => e === t) ?? null, K() || (this.places = new Map(e.map((e) => [e, e.getBoundingClientRect()])));
	}
	updated(e) {
		this.focused?.focus({ preventScroll: !0 }), this.focused = null;
		for (let [e, t] of this.places ?? []) {
			if (!e.isConnected) continue;
			let n = e.getBoundingClientRect(), [r, i] = [t.left - n.left, t.top - n.top];
			(r || i) && e.animate([{ transform: `translate(${r}px, ${i}px)` }, { transform: "none" }], Jr);
		}
		this.places = null;
	}
	items(e) {
		return D`<div
      class="items"
      @pointermove=${() => this.pointed = Date.now()}
      @pointerover=${(e) => {
			e.pointerType === "mouse" && (this.at = e.target.closest(".item")?.dataset.id ?? null);
		}}
      @pointerleave=${() => {
			this.pointed = 0, this.at = null;
		}}
      @keydown=${() => this.pointed = Date.now()}
    >
      ${e}
    </div>`;
	}
	top(e, t, n, r) {
		let i = D`<span class="names">
        <span class="heading" role="heading" aria-level="2">${e}</span>
        <span class="quiet clip" title=${t}>${t}</span>
      </span>
      ${n}`;
		return r ? D`<button
          class="top"
          aria-haspopup="dialog"
          @click=${(e) => void this.show("list", e)}
        >
          ${i}<span class="chevron">${J}</span>
        </button>` : D`<div class="top">${i}</div>`;
	}
	lights(e, t) {
		return e.length > Xr ? null : D`<span class="lights" role="img" aria-label=${t}
      >${e.map((e) => D`<i class="lamp" data-level=${e.level}></i>`)}</span
    >`;
	}
	all(e) {
		return D`<button
      class="all"
      aria-haspopup="dialog"
      @click=${(e) => void this.show("list", e)}
    >
      ${e}<span class="chevron">${J}</span>
    </button>`;
	}
	async show(e, t, n = !1) {
		let r = (t?.currentTarget)?.getBoundingClientRect() ?? null, i = this.renderRoot.querySelector("dialog"), a = i?.open ? i.offsetHeight : 0;
		this.open = e, await this.updateComplete;
		let o = this.renderRoot.querySelector("dialog");
		if (o) {
			if (!o.open) tr(o, r);
			else if (a && !K()) {
				let e = (n ? -1 : 1) * (getComputedStyle(this).direction === "rtl" ? -1 : 1) * 24;
				for (let t of o.querySelectorAll(".title .names, .lists")) t.animate([{
					opacity: 0,
					transform: `translateX(${e}px)`
				}, { transform: "none" }], Yr);
				o.animate([{ height: `${a}px` }, { height: `${o.offsetHeight}px` }], Yr);
			}
		}
	}
	hide() {
		nr(this.renderRoot.querySelector("dialog"));
	}
	closed() {
		this.open = null;
	}
	sheet({ title: e, about: t, back: n, card: r, body: i }) {
		return D`<dialog
      aria-labelledby="title"
      @close=${this.closed}
      @cancel=${(e) => {
			e.preventDefault(), this.hide();
		}}
      @click=${(e) => e.target === e.currentTarget && this.hide()}
    >
      <div class="sheet">
        <div class="title ${n ? "back" : ""}">
          ${n ? D`<button class="close" aria-label=${n.label} @click=${n.go}>
                  ${Pn}
                </button>` : A}
          <div class="names">
            <h2 id="title" class="clip">${e}</h2>
            ${t}
          </div>
          <button class="close" aria-label="Close" autofocus @click=${this.hide}>${Fn}</button>
        </div>
        <div class="lists ${r ? "whole-card" : ""}">${i}</div>
      </div>
    </dialog>`;
	}
};
q([F()], Zr.prototype, "open", void 0), q([F()], Zr.prototype, "at", void 0);
// src/card/containers.ts
var Qr, [$r, ei] = [4, 120], ti = 40, ni = 5, ri = (e) => e === 1 ? "1 container" : `${e} containers`, ii = class extends Zr {
	constructor(...e) {
		super(...e), this.fleet = new jr(() => this.requestUpdate(), () => new bt(() => this.requestUpdate())), this.orders = /* @__PURE__ */ new Map(), this.groups = [], this.rows = [], this.standing = [], this.fromList = !1;
	}
	static getConfigElement() {
		return document.createElement(Qe);
	}
	static getStubConfig() {
		return {};
	}
	setConfig(e) {
		Wr(e), this.take(e);
	}
	getCardSize() {
		if (this.config?.view === "line") return 1;
		let e = this.config?.limit ?? 8, t = Math.min(e || 1e400, this.rows.length || 8), n = this.config?.view === "tiles" ? 28 : 52;
		return Math.round(((this.rows.length < $r ? 118 : 164) + n * t) / 50);
	}
	getGridOptions() {
		return {
			columns: 12,
			min_columns: 6,
			rows: "auto"
		};
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.fleet.leave();
	}
	follow(e, t) {
		this.fleet.follow(e, t.hosts);
	}
	willUpdate() {
		let { config: e } = this;
		if (!e) return;
		let t = Date.now() / 1e3, n = this.fleet.chosen(e.hosts).map((n) => ({
			name: e.machines?.[n.id]?.name || n.name,
			id: n.id,
			rows: wt(n, this.fleet.links.get(n.id), e.machines?.[n.id], t, this.language)
		}));
		this.standing = n.map((e) => [...e.rows].sort((e, t) => e.name.localeCompare(t.name, void 0, { numeric: !0 })));
		let r = this.rows.map((e) => e.id);
		this.groups = (e.group ? n.map((e) => ({
			name: e.name,
			rows: this.arrange(e.id, e.rows, t)
		})) : [{
			name: null,
			rows: this.arrange("", n.flatMap((e) => e.rows), t)
		}]).filter((e) => e.rows.length), this.rows = this.groups.flatMap((e) => e.rows);
		let i = this.rows.map((e) => e.id);
		r.length === i.length && r.every((e) => i.includes(e)) && r.join() !== i.join() && this.rowsMove();
	}
	arrange(e, t, n) {
		let r = this.orders.get(e);
		r || this.orders.set(e, r = {
			sorter: new Mt(),
			order: new Rr()
		});
		let i = r.sorter.sort(t, this.config.sort ?? "processor", n, this.still);
		return this.config.trouble_first === !1 ? i : r.order.arrange(i, n, this.still);
	}
	offline(e) {
		return this.fleet.chosen(this.config.hosts).flatMap((t) => {
			let n = this.fleet.links.get(t.id), r = this.config.machines?.[t.id]?.name || t.name;
			return n?.state === "offline" && e(n) ? [r] : [];
		});
	}
	render() {
		let { config: e, rows: t } = this;
		if (!e) return A;
		let n = e.title || "Containers";
		if (!t.length) return this.nothingYet(n);
		let r = t.filter((e) => e.level !== "waiting"), i = r.filter((e) => e.container.running).length, a = t.filter(Fr), o = this.offline((e) => e.containers.length > 0), s = i === r.length ? `${i} running` : `${i} of ${r.length} running`, c = e.view === "line" && a.length === 1 ? `${a[0].name}: ${a[0].text}` : e.view === "line" && a.length ? a.map((e) => e.name).join(", ") : [r.length ? s : "", o.length ? `${o.join(", ")} offline` : ""].filter(Boolean).join(", "), { level: l, text: u } = Ir(t), d = e.view === "line", f = d ? this.lights(t, u) : null, p = r.length ? f ?? D`<span class="state" data-level=${l}><bdi>${u}</bdi></span>` : A;
		return D`<ha-card>
        ${this.top(n, c, p, d)} ${d ? A : this.list(e, !1)}
      </ha-card>
      ${this.popup(e, n)}`;
	}
	nothingYet(e) {
		let { hosts: t, missing: n, links: r } = this.fleet, i = [...r.values()], a = this.offline((e) => e.engine !== !1), o = this.fleet.chosen(this.config.hosts);
		return D`<ha-card>
      <div class="top">
        <span class="heading" role="heading" aria-level="2">${e}</span>
      </div>
      <div class="message" role="status">${n ? "Host Pulse isn't set up. Add a machine under Settings, Devices & services." : t && !t.length ? "No machines yet. Add one under Settings, Devices & services." : t && !o.length ? "The machines chosen for this card are gone. Pick others in its settings." : i.some((e) => e.containers.length) ? "All containers are hidden in this card's settings." : a.length ? `${a.join(", ")} ${a.length > 1 ? "are" : "is"} offline.` : !i.length || i.some((e) => e.state === "connecting") ? "Looking for your containers" : i.some((e) => e.engine) ? "No containers are running." : "Glances doesn't see a container engine, such as Docker, on these machines."}</div>
    </ha-card>`;
	}
	skyline() {
		let e = this.standing.flat();
		if (e.length < $r || e.length > ei) return A;
		let t = (e) => e.level !== "waiting" && e.container.running, n = Math.max(ni, ...e.map((e) => t(e) ? e.container.cpu ?? 0 : 0)), r = (e) => D`<span class="one" data-level=${e.level} ?data-at=${e.id === this.at} title=${e.name}
        >${t(e) || Fr(e) ? Zn(t(e) ? (e.container.cpu ?? 0) / n : 0, Fr(e) ? e.level : "ok") : A}</span
      >`;
		return D`<div
      class="skyline"
      aria-hidden="true"
      ?data-picked=${e.some((e) => e.id === this.at)}
      style="--n:${e.length};--m:${this.standing.filter((e) => e.length).length - 1}"
    >
      ${this.standing.map((e) => e.length ? D`<span>${e.map(r)}</span>` : A)}
    </div>`;
	}
	list(e, t) {
		let n = Hr(e), r = e.view === "tiles" && !t, i = t ? 0 : e.limit ?? 8, a = new Set(this.rows.map((e) => e.host)).size > 1 && !e.group, o = i > 0 && this.groups.some((e) => e.rows.length > i), s = t ? A : this.skyline(), c = !r && this.rows.length <= ti;
		return D`<div class="list ${r ? "tiled" : ""}" ?data-many=${n.length > 2}>
        ${r ? s : D`${c ? A : s}
                <div class="labels quiet" aria-hidden="true">
                  <span class="names">${c ? s : A}</span>
                  ${n.map((e, t) => D`<span class="cell ${t > 1 ? "extra" : ""}">${Et[e]}</span>`)}
                </div>`}
        ${this.groups.map((e) => D`${e.name == null ? A : D`<h3 class="group">${e.name}</h3>`}
            ${this.items(Ar(i ? e.rows.slice(0, i) : e.rows, (e) => e.id, (e) => r ? this.tile(e, n) : this.row(e, n, a, t)))}`)}
      </div>
      ${o ? this.all(`All ${ri(this.rows.length)}`) : A}`;
	}
	numbers(e, t) {
		let { container: n, level: r } = e;
		return !n.running || r === "waiting" ? [] : t.map((e) => At(e, n, this.language));
	}
	details(e, t, n) {
		this.fromList = t, this.show({ id: e }, n);
	}
	row(e, t, n, r) {
		let i = n && e.level !== "waiting" ? `${e.machine}, ${e.text[0].toLowerCase()}${e.text.slice(1)}` : e.text, a = this.numbers(e, t), o = a.flatMap((e, n) => e ? `${t[n]} ${e.text} ${e.unit}` : []).join(", ");
		return D`<button
      class="item"
      data-id=${e.id}
      data-level=${e.level}
      aria-haspopup=${r ? A : "dialog"}
      aria-label="${e.name}: ${i}. ${o}"
      @click=${(t) => this.details(e.id, r, t)}
    >
      <i class="lamp"></i>
      <span class="names">
        <span class="name clip">${e.name}</span>
        <span class="quiet clip" title=${i}>${i}</span>
      </span>
      ${a.map((n, r) => D`<span class="cell ${r > 1 ? "extra" : ""}">
            ${n ? D`<span class="amount"
                      ><hp-number .text=${n.text} .value=${n.value}></hp-number
                      ><small class=${n.unit === "%" ? "" : "word"}>${n.unit}</small></span
                    >${n.part == null ? A : Zn(n.part, t[r] === "memory" && e.level === "warning" ? "warning" : "ok")}` : D`<span class="amount none">–</span>`}
          </span>`)}
    </button>`;
	}
	tile(e, t) {
		let n = this.numbers(e, t).filter((e) => e != null).map((e) => `${e.text}${e.unit === "%" ? "" : " "}${e.unit}`), r = e.level === "ok" && n.length ? n.join(", ") : e.text;
		return D`<button
      class="item tile"
      data-id=${e.id}
      data-level=${e.level}
      aria-haspopup="dialog"
      aria-label="${e.name}: ${e.text}. ${r}"
      @click=${(t) => this.details(e.id, !1, t)}
    >
      <i class="lamp"></i>
      <span class="names">
        <span class="name clip">${e.name}</span>
        <span class="quiet clip" title=${r}>${r}</span>
      </span>
    </button>`;
	}
	popup(e, t) {
		let { open: n } = this;
		if (!n) return A;
		if (n === "list") {
			let { level: n, text: r } = Ir(this.rows), i = D`<div class="quiet told" data-level=${n}><bdi>${r}</bdi></div>`;
			return this.sheet({
				title: t,
				about: i,
				body: this.list(e, !0)
			});
		}
		let r = this.rows.find((e) => e.id === n.id);
		return this.sheet({
			title: r?.name ?? "Removed",
			about: D`<div class="quiet told" data-level=${r?.level ?? "waiting"}>
        <bdi>${r?.text}</bdi>
      </div>`,
			...this.fromList ? { back: {
				label: "All containers",
				go: () => void this.show("list", void 0, !0)
			} } : {},
			body: r ? this.about(r) : D`<div class="message">This container is no longer in the list.</div>`
		});
	}
	about(e) {
		let { container: t, machine: n } = e, r = this.language, i = (e) => e == null ? "–" : ht(e, r).join(" "), a = [["Machine", n]];
		t.running && a.unshift(["Network", t.rx == null && t.tx == null ? "Not measured" : o("Down", t.rx, "Up", t.tx)], ["Disk", t.read == null && t.write == null ? "Not measured" : o("Read", t.read, "Write", t.write)]), e.name !== t.name && a.push(["Container", t.name]), t.image && a.push(["Image", t.image]), t.ports && a.push(["Ports", t.ports.split(",").join(", ")]);
		function o(e, t, n, r) {
			return D`<span class="quiet">${e}</span> ${i(t)}
        <span class="quiet second">${n}</span> ${i(r)}`;
		}
		let s = t.memory_limit ? B(t.memory_limit, r) : null;
		return D`<section>
      ${t.running ? D`<div class="two">
              <div>
                <div class="quiet">Processor</div>
                <div class="big">${t.cpu == null ? "–" : pt(t.cpu, r)}<small>%</small></div>
                ${Xn((t.cpu ?? 0) / 100, "ok")}
                <div class="quiet">of the whole machine</div>
              </div>
              <div>
                <div class="quiet">Memory</div>
                <div class="big">
                  ${t.memory == null ? "–" : B(t.memory, r).split(" ")[0]}<small
                    >${t.memory == null ? "" : B(t.memory, r).split(" ")[1]}</small
                  >
                </div>
                ${Xn((t.memory ?? 0) / (t.memory_limit || 1e400), e.level === "warning" ? "warning" : "ok")}
                <div class="quiet">${s ? t.limited ? `limited to ${s}` : `of ${s}` : ""}</div>
              </div>
            </div>` : A}
      <dl>
        ${a.map(([e, t]) => D`<dt class="quiet">${e}</dt>
              <dd>${t}</dd>`)}
      </dl>
      ${t.status === "stopped" && this.hass?.user?.is_admin && e.level !== "waiting" ? D`<div class="forget">
              <button @click=${() => this.forget(e)}>Remove from the list</button>
              <span class="quiet">It returns by itself when it runs again.</span>
            </div>` : A}
    </section>`;
	}
	async forget(e) {
		await this.hass.callWS({
			type: `${L}/forget_container`,
			entry_id: e.host,
			name: e.container.name
		}), this.fromList ? await this.show("list", void 0, !0) : this.hide();
	}
};
Qr = ii, Qr.styles = [
	rr,
	Kr,
	Gr
];
// src/ha/form.ts
async function ai() {
	customElements.get("ha-form") || (await ((await window.loadCardHelpers?.())?.createCardElement({
		type: "entities",
		entities: []
	})?.constructor)?.getConfigElement?.(), await customElements.whenDefined("ha-form"));
}
var X = (e) => ({ select: {
	multiple: !0,
	reorder: !0,
	options: e
} }), oi = (e, t) => JSON.stringify(e) === JSON.stringify(t), si = (e) => e == null || e === "" || typeof e == "object" && !Object.keys(e).length, Z = (e, t = {}) => Object.fromEntries(Object.entries(e).filter(([e, n]) => !si(n) && !(e in t && oi(n, t[e])))), ci = (e, t) => void e.dispatchEvent(new CustomEvent("config-changed", {
	detail: { config: t },
	bubbles: !0,
	composed: !0
})), li = {
	title: "Title",
	view: "Show",
	hosts: "Machines",
	stats: "Numbers",
	sort: "Sort by",
	limit: "How many",
	trouble_first: "Trouble at the top",
	group: "A heading per machine",
	color: "Colour",
	name: "Name",
	hide: "Hidden containers",
	may_stop: "Fine when stopped"
}, ui = {
	hosts: "While all are here by name, new ones join by themselves.",
	stats: "Up to three.",
	limit: "The popup has the rest. 0 shows all.",
	may_stop: "Such as backups, which only run now and then."
}, di = class extends N {
	constructor(...e) {
		super(...e), this.ready = !1, this.fleet = new jr(() => this.requestUpdate(), () => new bt(() => this.requestUpdate()));
	}
	setConfig(e) {
		this.config = e;
	}
	connectedCallback() {
		super.connectedCallback(), ai().then(() => this.ready = !0), this.requestUpdate();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.fleet.leave();
	}
	willUpdate() {
		this.hass && this.config && this.isConnected && this.fleet.follow(this.hass, void 0);
	}
	defaults() {
		return {
			title: zr,
			view: "list",
			hosts: this.fleet.hosts?.map((e) => e.id),
			stats: Br,
			sort: Vr,
			limit: 8,
			trouble_first: !0,
			group: !1
		};
	}
	names(e, t) {
		let n = this.fleet.links.get(e)?.containers.map((e) => e.name) ?? [], r = [
			...t?.hide ?? [],
			...t?.may_stop ?? [],
			...Object.keys(t?.names ?? {})
		];
		return [.../* @__PURE__ */ new Set([...n, ...r])];
	}
	schema(e) {
		let t = Tt.map((e) => ({
			value: e,
			label: Dt[e]
		})), n = this.fleet.chosen(e.hosts).map((t) => ({
			...t,
			names: this.names(t.id, e.machines?.[t.id])
		})).filter((e) => e.names.length);
		return [
			{
				name: "title",
				selector: { text: {} }
			},
			{
				name: "view",
				selector: { select: {
					mode: "box",
					options: [
						{
							value: "list",
							label: "Rows"
						},
						{
							value: "tiles",
							label: "Tiles"
						},
						{
							value: "line",
							label: "One line"
						}
					]
				} }
			},
			...(this.fleet.hosts?.length ?? 0) > 1 || e.hosts ? [{
				name: "hosts",
				selector: X((this.fleet.hosts ?? []).map((e) => ({
					value: e.id,
					label: e.name
				})))
			}] : [],
			{
				name: "stats",
				selector: X(t)
			},
			{
				name: "",
				type: "grid",
				schema: [
					{
						name: "sort",
						selector: { select: {
							mode: "dropdown",
							options: [...t, {
								value: "name",
								label: "Name"
							}]
						} }
					},
					{
						name: "limit",
						selector: { number: {
							min: 0,
							max: 100,
							mode: "box"
						} }
					},
					{
						name: "trouble_first",
						selector: { boolean: {} }
					},
					{
						name: "group",
						selector: { boolean: {} }
					}
				]
			},
			{
				name: "color",
				selector: { ui_color: {} }
			},
			{
				name: "machines",
				type: "expandable",
				title: "Hide, rename and more",
				schema: n.map((e) => ({
					name: e.id,
					type: "expandable",
					title: e.name,
					schema: [
						{
							name: "name",
							selector: { text: {} }
						},
						{
							name: "hide",
							selector: X(e.names.map((e) => ({
								value: e,
								label: e
							})))
						},
						{
							name: "may_stop",
							selector: X(e.names.map((e) => ({
								value: e,
								label: e
							})))
						},
						{
							name: "names",
							type: "expandable",
							title: "Names",
							schema: e.names.map((e) => ({
								name: e,
								selector: { text: {} }
							}))
						}
					]
				}))
			}
		];
	}
	changed(e) {
		e.stopPropagation();
		let { machines: t = {}, ...n } = e.detail.value, r = Object.entries(t).map(([e, t]) => [e, Z({
			...t,
			names: Z({ ...t.names })
		})]), i = {
			...n,
			machines: Z(Object.fromEntries(r))
		};
		this.config = Z(i, this.defaults()), ci(this, this.config);
	}
	render() {
		if (!this.hass || !this.config || !this.ready) return A;
		let { config: e } = this;
		return D`<ha-form
      .hass=${this.hass}
      .data=${{
			...this.defaults(),
			...Z({ ...e })
		}}
      .schema=${this.schema(e)}
      .computeLabel=${(e) => li[e.name] ?? e.name}
      .computeHelper=${(e) => ui[e.name]}
      @value-changed=${this.changed}
    ></ha-form>`;
	}
};
q([P({ attribute: !1 })], di.prototype, "hass", void 0), q([F()], di.prototype, "config", void 0), q([F()], di.prototype, "ready", void 0);
// src/card/editor.ts
var fi = {
	host: "Machine",
	name: "Name",
	sections: "Parts of the card",
	main: "Main graph",
	stats: "Numbers",
	disks: "Disks",
	names: "Names for disks",
	cores: "Show each processor core",
	color: "Colour",
	often_off: "Often switched off"
}, pi = {
	name: "Left empty, the machine's own name.",
	sections: "Drag to change the order. With none left, the usual ones come back.",
	main: "Tapping another number on the card puts that one in the graph for an hour, in that browser only.",
	stats: "Drag to change the order. With none left, the usual ones come back.",
	often_off: "Being off is nothing to worry about.",
	disks: "The ones left out don't count for the state at the top either."
}, mi = class extends N {
	constructor(...e) {
		super(...e), this.ready = !1, this.link = new Lt(() => this.requestUpdate());
	}
	setConfig(e) {
		this.config = e;
	}
	connectedCallback() {
		super.connectedCallback(), ai().then(() => this.ready = !0), this.requestUpdate();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.link.leave();
	}
	willUpdate(e) {
		this.hass && this.config && this.isConnected && this.link.follow(this.hass, this.config.host);
	}
	defaults(e) {
		let t = this.link.snapshot?.disks, n = (n) => t && Y({
			...e,
			[n]: void 0
		}, t)[n];
		return {
			main: Vn,
			cores: !0,
			often_off: !1,
			sections: n("sections"),
			stats: t && this.present(n("stats")),
			disks: t?.map((e) => e.path)
		};
	}
	present(e) {
		let t = this.link.snapshot && pn(this.link.snapshot);
		return t ? e.filter((e) => t.includes(e)) : e;
	}
	schema(e) {
		let { snapshot: t } = this.link, n = t ? pn(t) : [.../* @__PURE__ */ new Set([Vn, ...Bn])], r = [.../* @__PURE__ */ new Set([...n, ...e.stats ?? []])], i = (e) => ({
			value: e,
			label: hn(e, t)
		}), a = [.../* @__PURE__ */ new Set([...t?.disks.map((e) => e.path) ?? [], ...e.disks ?? []])], o = Y(e, t?.disks ?? []).sections, s = [.../* @__PURE__ */ new Set([...n, e.main ?? "processor"])].filter((e) => !ln(e));
		return [
			{
				name: "host",
				selector: { config_entry: { integration: L } }
			},
			{
				name: "name",
				selector: { text: {} }
			},
			{
				name: "sections",
				selector: X(zn.map((e) => ({
					value: e,
					label: Rn[e]
				})))
			},
			...o.includes("graph") ? [{
				name: "main",
				selector: { select: {
					mode: "dropdown",
					options: s.map(i)
				} }
			}] : [],
			...o.includes("stats") ? [{
				name: "stats",
				selector: X(r.map(i))
			}] : [],
			...a.length > 1 ? [{
				name: "disks",
				selector: X(a.map((e) => ({
					value: e,
					label: e
				})))
			}] : [],
			...a.length ? [{
				name: "names",
				type: "expandable",
				title: fi.names,
				schema: a.map((e) => ({
					name: e,
					selector: { text: {} }
				}))
			}] : [],
			{
				name: "",
				type: "grid",
				schema: [
					{
						name: "color",
						selector: { ui_color: {} }
					},
					...o.includes("graph") && (t?.cpu?.cores.length ?? 2) > 1 ? [{
						name: "cores",
						selector: { boolean: {} }
					}] : [],
					{
						name: "often_off",
						selector: { boolean: {} }
					}
				]
			}
		];
	}
	changed(e) {
		e.stopPropagation();
		let t = this.defaults(this.config), { names: n, ...r } = e.detail.value, i = {
			...r,
			names: Z(n ?? {})
		};
		this.config = Z(i, t), ci(this, this.config);
	}
	render() {
		if (!this.hass || !this.config || !this.ready) return A;
		let { config: e } = this, t = {
			...this.defaults(e),
			...Z({ ...e })
		};
		return D`<ha-form
      .hass=${this.hass}
      .data=${t}
      .schema=${this.schema(e)}
      .computeLabel=${(e) => fi[e.name] ?? e.name}
      .computeHelper=${(e) => pi[e.name]}
      @value-changed=${this.changed}
    ></ha-form>`;
	}
};
q([P({ attribute: !1 })], mi.prototype, "hass", void 0), q([F()], mi.prototype, "config", void 0), q([F()], mi.prototype, "ready", void 0);
// src/data/events.ts
var hi = [
	"offline",
	"restart",
	"container",
	"disk",
	"memory",
	"processor",
	"temperature",
	"power"
], gi = {
	offline: "Offline",
	restart: "Restarts",
	container: "Containers",
	disk: "Full disks",
	memory: "Full memory",
	processor: "Busy processor",
	temperature: "High temperature",
	power: "Power cuts and the UPS"
}, _i = (e) => e.kind.startsWith("battery"), vi = (e) => e.kind === "stopped" || e.kind === "unhealthy" || e.kind === "restarting" ? "container" : _i(e) ? "power" : Ci(e) ? "restart" : e.kind, yi = class extends yt {
	constructor(e) {
		super("subscribe_events", e), this.state = "connecting", this.events = [], this.since = null;
	}
	receive(e) {
		this.state = "live", this.events = e.events, this.since = e.since;
	}
	failed() {
		this.state = "missing";
	}
}, bi = 900, xi = 60, Si = 3, Ci = (e) => e.kind === "offline" && !!e.booted && e.end != null && e.end - e.start < bi, wi = (e, t) => t?.names?.[e.name] || e.name;
function Ti(e, t) {
	return t || (e === "/" ? "The system disk" : /^[A-Z]:/i.test(e) ? `Drive ${e.slice(0, 2).toUpperCase()}` : `The ${Xt(e)} disk`);
}
function Ei(e, t, n) {
	let r = e.end == null ? "is" : "was";
	switch (e.kind) {
		case "offline": return Ci(e) ? `${t} restarted` : `${t} ${r} ${n?.often_off ? "off" : "offline"}`;
		case "restart": return `${t} restarted`;
		case "stopped": return `${wi(e, n)} stopped`;
		case "unhealthy": return `${wi(e, n)} ${r} unhealthy`;
		case "restarting": return `${wi(e, n)} ${e.end == null ? "keeps" : "kept"} restarting`;
		case "disk": return `${Ti(e.name, n?.names?.[e.name])} ${r} almost full`;
		case "memory": return `${t} ${r} almost out of memory`;
		case "processor": return `${t} ${r} working hard`;
		case "temperature": return `${t} ${r} hot`;
		case "battery": return `${e.name} ${r} on battery`;
		case "battery_low": return `${e.name} ${r} almost empty`;
		case "battery_old": return `${e.name} ${e.end == null ? "needs" : "needed"} a new battery`;
	}
}
function Di(e, t, n) {
	return `for ${e.before ? "at least " : ""}${V(Math.max(0, (e.end ?? t) - e.start), n)}${e.end == null ? " so far" : ""}`;
}
var Oi = (e, t, n) => e.value == null || _i(e) ? "" : e.kind === "temperature" ? `${ct(e.value, t, n)} ${n ? "°F" : "°C"}` : `${z(e.value, t)}%`, ki = (e, t) => e.value == null || !_i(e) ? "" : `${z(e.value, t)}%`;
function Ai(e, t, n, r) {
	if (e.kind === "restart") return "Away for a moment";
	if (Ci(e)) return `Away ${Di(e, t, n)}`;
	if (e.gone) return "Never came back";
	let i = Oi(e, n, r), a = Di(e, t, n), o = ki(e, n);
	return o ? `Down to ${o}, ${a}` : i ? `Up to ${i}, ${a}` : a[0].toUpperCase() + a.slice(1);
}
function ji(e, t) {
	return e.kind === "offline" && t?.often_off ? e.end == null ? "off" : "past" : e.end == null ? e.kind === "battery_old" ? "warning" : e.kind === "processor" ? "ok" : "critical" : "past";
}
function Mi(e, t, n, r, i, { language: a, fahrenheit: o }) {
	let s = n?.name || e.name, c = t.filter((e) => r.includes(vi(e)) && !(e.name && n?.hide?.includes(e.name))).sort((e, t) => e.start - t.start), l = [], u = /* @__PURE__ */ new Set();
	for (let t of c) {
		if (u.has(t)) continue;
		let r = t.kind === "stopped" ? c.filter((e) => e.kind === "stopped" && e.start >= t.start && e.start - t.start <= xi) : [], d = {
			host: e.id,
			machine: s,
			kind: vi(t),
			start: t.start
		};
		if (r.length < Si) {
			l.push({
				...d,
				id: `${e.id}/${t.kind}/${t.name ?? ""}/${t.start}`,
				end: t.end,
				level: ji(t, n),
				title: Ei(t, s, n),
				text: Ai(t, i, a, o),
				named: !t.name || _i(t),
				events: [t]
			});
			continue;
		}
		r.forEach((e) => u.add(e));
		let f = r.filter((e) => e.end == null).length, p = f ? null : Math.max(...r.map((e) => e.end)), m = Di({
			start: t.start,
			end: p,
			before: !1
		}, i, a);
		l.push({
			...d,
			id: `${e.id}/together/${t.start}`,
			end: p,
			level: f ? "critical" : "past",
			title: `${r.length} containers stopped`,
			text: f && f < r.length ? `${f} still stopped` : m[0].toUpperCase() + m.slice(1),
			named: !1,
			events: r
		});
	}
	return l.sort((e, t) => t.start - e.start || e.title.localeCompare(t.title));
}
var Ni = 90;
function Pi(e) {
	let t = [];
	for (let n of e) {
		let e = n.events[0], r = n.kind === "power" && t.find((t) => {
			let n = t.events[0];
			return n.kind === e.kind && n.name === e.name && Math.abs(n.start - e.start) <= Ni;
		});
		r ? r.machine = `${r.machine}, ${n.machine}` : t.push(n);
	}
	return t;
}
function Fi(e, t, n) {
	let r = [], i = (e, t) => {
		let n = r.at(-1);
		n?.id === e ? n.entries.push(t) : r.push({
			id: e,
			start: t.start,
			entries: [t]
		});
	}, a = [...e].sort((e, t) => t.start - e.start || e.title.localeCompare(t.title)), o = (e) => t && e.end == null, s = a.filter(o);
	for (let e of s) e.level === "critical" && i("now", e);
	for (let e of s) e.level !== "critical" && i("now", e);
	for (let e of a) o(e) || i(n(e.start), e);
	return r;
}
function Ii(e, t) {
	if (!t) return e;
	let n = t;
	return e.flatMap((e) => {
		let t = e.entries.slice(0, n);
		return n -= t.length, t.length ? [{
			...e,
			entries: t
		}] : [];
	});
}
function Li(e, t, n, r) {
	let i = e.filter((e) => e.start > n - 86400).length;
	if (i) return `${i} in the last 24 hours`;
	let a = Math.max(t ?? 0, ...e.map((e) => e.level === "past" ? e.end : e.start));
	return a ? `${e.some((e) => e.end == null) ? "Nothing new" : "Quiet"} for ${V(n - a, r)}` : "";
}
var Ri = 3;
function zi(e, t, n, r = .016) {
	let i = (e) => Math.min(1, Math.max(0, (e - t) / (n - t))), a = [];
	return [...e].sort((e, t) => e.start - t.start).map((e) => {
		let t = Math.max(r, i(e.end ?? n)), o = Math.min(i(e.start), t - r), s = a.findIndex((e) => e + r / 2 <= o), c = s >= 0 ? s : a.length < Ri ? a.length : a.indexOf(Math.min(...a));
		return a[c] = Math.max(a[c] ?? 0, t), {
			entry: e,
			from: o,
			to: t,
			lane: c
		};
	});
}
// src/card/events-config.ts
var Bi = "What happened", Vi = (e) => e.events?.length ? e.events : hi;
function Hi(e) {
	let t = (e, t) => {
		if (e != null && (!Array.isArray(e) || e.some((e) => typeof e != "string"))) throw Error(`${t} must be a list`);
	}, n = (e) => typeof e == "object" && !Array.isArray(e), { view: r, days: i, limit: a, machines: o } = e;
	if (t(e.hosts, "hosts"), t(e.events, "events"), r != null && r !== "list" && r !== "line") throw Error(`view must be list or line, not "${String(r)}"`);
	let s = hi;
	for (let t of e.events ?? []) if (!s.includes(t)) throw Error(`There is no event "${t}"`);
	if (i != null && !(Number.isInteger(i) && i >= 1 && i <= 30)) throw Error("days must be a whole number from 1 to 30");
	if (a != null && !(Number.isInteger(a) && a >= 0)) throw Error("limit must be a whole number; 0 shows all");
	if (o != null && !n(o)) throw Error("machines must have the settings of each machine under its id");
	for (let e of Object.values(o ?? {})) if (t(e?.hide, "hide"), e?.names != null && !n(e.names)) throw Error("names must have the new name of each container or disk under its own");
}
// src/card/events-icons.ts
var Ui = {
	offline: O`<path d="M8 2v5.5M4.8 4.2a5 5 0 1 0 6.4 0" />`,
	restart: O`<path d="M13 8a5 5 0 1 1-1.6-3.7M13 2v3h-3" />`,
	container: O`<path d="m8 2 5.2 2.8v6.4L8 14l-5.2-2.8V4.8zM2.8 4.8 8 7.6l5.2-2.8M8 7.6V14" />`,
	disk: O`<ellipse cx="8" cy="4" rx="5" ry="2" /><path d="M3 4v8c0 1.1 2.2 2 5 2s5-.9 5-2V4M3 8c0 1.1 2.2 2 5 2s5-.9 5-2" />`,
	memory: O`<path d="M2 4.5h12v6H2zM4.5 10.5v2M8 10.5v2M11.5 10.5v2M5 7h1.5M9.5 7H11" />`,
	processor: O`<path d="M4 4h8v8H4zM6.5 6.5h3v3h-3zM6 4V2M10 4V2M6 14v-2M10 14v-2M4 6H2M4 10H2M14 6h-2M14 10h-2" />`,
	power: O`<path d="M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z" />`,
	temperature: O`<path d="M9.8 9.2V3.8a1.8 1.8 0 0 0-3.6 0v5.4a3 3 0 1 0 3.6 0M8 6.5v5" />`
}, Wi = (e) => D`<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">${Ui[e]}</svg>`, Gi = o`
  .ribbon {
    --high: 6px;
    --apart: 4px;
    position: relative;
    height: calc(var(--lanes) * (var(--high) + var(--apart)) + 34px);
    margin: 6px var(--pad) 4px;
    direction: ltr;
  }
  .day {
    position: absolute;
    inset-block: 4px 18px;
    left: calc(var(--from) * 100%);
    border-left: 1px solid var(--hp-rail);
  }
  /* it says where the picture ends, too */
  .day[data-today] {
    right: 0;
  }
  .day > span {
    position: absolute;
    bottom: -18px;
    left: -1px;
    color: var(--hp-ink-2);
    font-size: 11px;
    line-height: 14px;
    white-space: nowrap;
  }
  /* early in the day, back from the edge */
  .day[data-today] > span {
    left: min(-1px, 100% - 31px);
  }
  .mark {
    position: absolute;
    top: calc(10px + var(--lane) * (var(--high) + var(--apart)));
    left: calc(var(--from) * 100%);
    width: max(var(--long) * 100%, var(--high));
    height: var(--high);
    border-radius: 3px;
    background: color-mix(in srgb, var(--tone, var(--hp-ink)) 42%, transparent);
    transform-origin: 0 50%;
    animation: last 700ms var(--hp-out) backwards;
    transition:
      opacity 160ms ease,
      background-color var(--hp-dur-state) var(--hp-ease-state);
  }
  @keyframes last {
    from {
      opacity: 0;
      transform: scaleX(0.4);
    }
  }
  /* it goes on: up to now, where it ends in a light */
  .mark[data-now] {
    background: linear-gradient(
      to right,
      color-mix(in srgb, var(--tone, var(--hp-ink)) 30%, transparent),
      var(--tone, var(--hp-ink-2)) 90%
    );
  }
  .mark[data-now]::after {
    content: "";
    position: absolute;
    right: -1px;
    top: 50%;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: radial-gradient(circle, #fff 1.2px, var(--tone, var(--hp-ink-2)) 2px);
    box-shadow:
      0 0 0 2.5px color-mix(in srgb, var(--tone, transparent) 26%, transparent),
      0 0 20px 7px color-mix(in srgb, var(--tone, transparent) 30%, transparent);
    transform: translateY(-50%);
  }
  .mark[data-level="off"] {
    --tone: var(--hp-second);
  }
  .ribbon[data-picked] .mark:not([data-at]) {
    opacity: 0.25;
  }
  .mark[data-at][data-level="past"] {
    background: var(--hp-ink);
  }

  .disc {
    flex: none;
    position: relative;
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--tone, var(--hp-ink)) 9%, transparent);
    transition: background-color var(--hp-dur-state) var(--hp-ease-state);
  }
  .item:is([data-level="warning"], [data-level="critical"]) .disc {
    background: color-mix(in srgb, var(--tone) 20%, transparent);
  }
  /* what happened on the same day hangs together */
  .item + .item .disc::before {
    content: "";
    position: absolute;
    bottom: calc(100% + 4px);
    left: calc(50% - 0.5px);
    width: 1px;
    height: 14px;
    background: var(--hp-rail);
  }
  .icon {
    width: 17px;
    height: 17px;
    fill: none;
    stroke: var(--hp-ink-2);
    stroke-width: 1.35;
    stroke-linecap: round;
    stroke-linejoin: round;
    transition: stroke var(--hp-dur-state) var(--hp-ease-state);
  }
  .item:is([data-level="warning"], [data-level="critical"], [data-level="ok"]) .icon {
    stroke: color-mix(in oklab, var(--tone) 78%, var(--hp-ink));
  }
  .when {
    unicode-bidi: plaintext;
  }
  .item[data-level="off"] .name {
    color: inherit;
  }
  .item::before {
    background: none;
  }
  .when {
    flex: none;
    color: var(--hp-ink-2);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  @container (max-width: 359px) {
    .since {
      display: none;
    }
  }
  /* no room for two names so close together */
  @container (max-width: 319px) {
    .day:has(+ .day[data-today]) > span {
      display: none;
    }
  }
  @media (forced-colors: active) {
    .mark {
      background: CanvasText;
    }
    .mark[data-now] {
      background: Highlight;
    }
    .icon {
      stroke: CanvasText;
    }
  }
`, Ki, qi = 3600, Ji = 86400, Yi = "Today", Xi = .13, Zi = .09, Qi = 3e4, $i = class extends Zr {
	constructor(...e) {
		super(...e), this.fleet = new jr(() => this.requestUpdate(), () => new yi(() => this.requestUpdate())), this.entries = [], this.sections = [], this.clock = new at(void 0), this.now = 0, this.settled = !1, this.fromList = !1;
	}
	static getConfigElement() {
		return document.createElement(et);
	}
	static getStubConfig() {
		return {};
	}
	setConfig(e) {
		Hi(e), this.take(e);
	}
	getCardSize() {
		if (this.config?.view === "line") return 1;
		let e = this.config?.limit ?? 8;
		return Math.round((186 + 56 * Math.min(e || 1e400, this.entries.length || 2)) / 50);
	}
	getGridOptions() {
		return {
			columns: 12,
			min_columns: 6,
			rows: "auto"
		};
	}
	connectedCallback() {
		super.connectedCallback(), this.timer = setInterval(() => this.requestUpdate(), Qi);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), clearInterval(this.timer), this.fleet.leave();
	}
	follow(e, t) {
		this.fleet.follow(e, t.hosts);
	}
	willUpdate() {
		let { config: e } = this;
		if (!e) return;
		this.now = Date.now() / 1e3, this.clock = new at(this.hass);
		let t = this.now - (e.days ?? 7) * 86400, n = Vi(e), r = this.entries.map((e) => e.id), i = this.settled;
		this.settled = [...this.fleet.links.values()].every((e) => e.state !== "connecting");
		let a = {
			language: this.language,
			fahrenheit: this.fahrenheit
		}, o = Pi(this.fleet.chosen(e.hosts).flatMap((t) => Mi(t, this.fleet.links.get(t.id)?.events ?? [], e.machines?.[t.id], n, this.now, a))).filter((e) => e.end == null || e.end >= t);
		this.sections = Fi(o, e.ongoing_first !== !1, (e) => this.clock.day(e)), this.entries = this.sections.flatMap((e) => e.entries);
		let s = this.entries.map((e) => e.id);
		i && r.join() !== s.join() && this.rowsMove();
	}
	render() {
		let { config: e, entries: t } = this;
		if (!e) return A;
		let n = e.title || "What happened";
		if (!t.length) return this.nothingYet(n);
		let { level: r, text: i } = this.state(), a = e.view === "line", o = t.flatMap((e) => e.level === "past" ? [] : { level: e.level }), s = a && o.length ? this.lights(o, i) : null, c = t[0], l = a ? `${this.clock.brief(c.start, this.now)} ${c.title}` : Li(t, this.since(), this.now, this.language), u = s ?? D`<span class="state" data-level=${r}><bdi>${i}</bdi></span>`;
		return D`<ha-card>
        ${this.top(n, l, u, a)}
        ${a ? A : D`${this.ribbon()} ${this.list(e, !1)}`}
      </ha-card>
      ${this.popup(e, n)}`;
	}
	ribbon() {
		let e = this.now - (this.config.days ?? 7) * Ji, t = zi(this.entries, e, this.now), n = Math.max(...t.map((e) => e.lane)) + 1;
		return D`<div
      class="ribbon"
      aria-hidden="true"
      ?data-picked=${t.some((e) => e.entry.id === this.at)}
      style="--lanes:${n}"
    >
      ${this.headings(e).map(({ at: e, text: t }) => D`<span class="day" ?data-today=${t === Yi} style="--from:${e.toFixed(4)}"
            ><span>${t}</span></span
          >`)}
      ${Ar(t, (e) => e.entry.id, ({ entry: e, from: t, to: n, lane: r }) => D`<i
            class="mark"
            data-level=${e.level}
            ?data-now=${e.end == null}
            ?data-at=${e.id === this.at}
            style="--from:${t.toFixed(4)};--long:${(n - t).toFixed(4)};--lane:${r}"
          ></i>`)}
    </div>`;
	}
	headings(e) {
		let { clock: t, now: n } = this, r = n - e, i = Math.round(r / Ji), a = t.dayStart(n), o = [];
		if (i <= 2) for (let t = a + 18 * qi; t > e; t -= 6 * i * qi) o.unshift(t);
		else {
			let e = Math.ceil(i / 7);
			for (let n = 0; n <= i; n += e) o.unshift(t.dayStart(a + Ji / 2 - n * Ji));
		}
		return o.filter((t) => t >= e && t < n).map((n) => ({
			at: (n - e) / r,
			text: i <= 2 ? t.hour(n) : i > 7 ? t.date(n) : n === a ? Yi : t.weekday(n)
		})).map((e) => 1 - e.at < (e.text === Yi ? Zi : Xi) ? {
			...e,
			text: ""
		} : e);
	}
	state() {
		return Ir(this.entries.flatMap(({ level: e }) => e === "past" ? [] : { level: e }));
	}
	since() {
		let e = [...this.fleet.links.values()].flatMap((e) => e.since ?? []);
		return e.length ? Math.max(...e) : null;
	}
	nothingYet(e) {
		let { hosts: t, missing: n, links: r } = this.fleet, i = [...r.values()], a = this.config.days ?? 7, o = this.since(), s = o != null && this.now - o < a * 86400;
		return D`<ha-card>
        <div class="top">
          <span class="heading" role="heading" aria-level="2">${e}</span>
        </div>
        <div class="message" role="status">${n ? "Host Pulse isn't set up. Add a machine under Settings, Devices & services." : t && !t.length ? "No machines yet. Add one under Settings, Devices & services." : t && !this.fleet.chosen(this.config.hosts).length ? "The machines chosen for this card are gone. Pick others in its settings." : !i.length || i.some((e) => e.state === "connecting") ? "Looking at what happened" : i.every((e) => e.state === "missing") ? "These machines aren't available right now." : s ? `Nothing yet. Host Pulse has been watching for ${V(this.now - o, this.language)}.` : a === 1 ? "Nothing happened in the last 24 hours." : `Nothing happened in the last ${a} days.`}</div>
      </ha-card>
      ${this.popup(this.config, e)}`;
	}
	list(e, t) {
		let n = t ? 0 : e.limit ?? 8, r = this.fleet.chosen(e.hosts).length > 1;
		return D`<div class="list">
        ${this.items(Ar(Ii(this.sections, n), (e) => e.id, (e) => D`<h3 class="group">
                  ${e.id === "now" ? "Still going on" : this.clock.dayName(e.start, this.now)}
                </h3>
                ${Ar(e.entries, (e) => e.id, (n) => this.row(n, r, t, e.id === "now"))}`))}
      </div>
      ${n && this.entries.length > n ? this.all(`All ${this.entries.length} events`) : A}`;
	}
	row(e, t, n, r) {
		let { title: i, machine: a } = e, o = t && !e.named ? `${a}, ${e.text[0].toLowerCase()}${e.text.slice(1)}` : e.text, s = r ? D`<span class="since">Since </span>${this.clock.brief(e.start, this.now)}` : this.clock.time(e.start);
		return D`<button
      class="item"
      data-id=${e.id}
      data-level=${e.level}
      aria-haspopup=${n ? A : "dialog"}
      aria-label="${this.clock.full(e.start, this.now)}: ${i}. ${o}"
      @click=${(t) => {
			this.fromList = n, this.show({ id: e.id }, t);
		}}
    >
      <span class="disc">${Wi(e.kind)}</span>
      <span class="names">
        <span class="name clip" title=${i}>${i}</span>
        <span class="quiet clip" title=${o}>${o}</span>
      </span>
      <span class="when">${s}</span>
    </button>`;
	}
	popup(e, t) {
		let { open: n } = this;
		if (!n) return A;
		if (n === "list") {
			let { level: n, text: r } = this.state();
			return this.sheet({
				title: t,
				about: D`<div class="quiet told" data-level=${n}><bdi>${r}</bdi></div>`,
				body: this.entries.length ? this.list(e, !0) : D`<div class="message">Nothing is left to show.</div>`
			});
		}
		let r = this.entries.find((e) => e.id === n.id);
		return this.sheet({
			title: r?.title ?? "No longer kept",
			about: D`<div class="quiet told" data-level=${r?.level ?? "past"}>
        <bdi>${r?.text}</bdi>
      </div>`,
			...this.fromList ? { back: {
				label: "All events",
				go: () => void this.show("list", void 0, !0)
			} } : {},
			body: r ? this.details(r) : D`<div class="message">This is no longer in the list.</div>`
		});
	}
	details(e) {
		let { clock: t, now: n } = this, r = e.events[0], i = this.config.machines?.[e.host]?.names, a = [];
		r.kind === "restart" ? a.push(["Started again", t.full(r.start, n)]) : (a.push([r.before ? "Began before" : "Began", t.full(e.start, n)]), r.booted && a.push(["Started again", t.full(r.booted, n)]), a.push([r.gone ? "Never came back" : "Ended", e.end == null ? "Still going on" : t.full(e.end, n)]));
		let o = Oi(r, this.language, this.fahrenheit);
		o && a.push(["Highest", o]);
		let s = ki(r, this.language);
		s && a.push(["Lowest charge", s]), a.push([e.machine.includes(", ") ? "Machines" : "Machine", e.machine]), r.kind === "disk" && a.push(["Disk", r.name]);
		let c = (e) => e.gone ? "Removed" : e.end == null ? "Still stopped" : t.day(e.end) === t.day(e.start) ? `Back at ${t.time(e.end)}` : `Back ${t.full(e.end, n)}`;
		return e.events.length > 1 ? a.push(...e.events.map((e) => [i?.[e.name] || e.name, c(e)])) : e.kind === "container" && i?.[r.name] && a.push(["Container", r.name]), D`<section>
      <dl>
        ${a.map(([e, t]) => D`<dt class="quiet">${e}</dt>
              <dd>${t}</dd>`)}
      </dl>
    </section>`;
	}
};
Ki = $i, Ki.styles = [
	rr,
	Kr,
	Gi
];
// src/card/events-editor.ts
var ea = {
	title: "Title",
	view: "Show",
	hosts: "Machines",
	events: "Events",
	days: "Days back",
	limit: "How many",
	ongoing_first: "What still goes on at the top",
	name: "Name",
	often_off: "Often off",
	hide: "Hidden containers and disks"
}, ta = {
	hosts: "While all are here by name, new ones join by themselves.",
	days: "Up to 30.",
	limit: "The popup has the rest. 0 shows all.",
	often_off: "Being off is nothing to worry about.",
	hide: "Those that something happened to are in the list. Others can be typed in."
}, na = class extends N {
	constructor(...e) {
		super(...e), this.ready = !1, this.fleet = new jr(() => this.requestUpdate(), () => new yi(() => this.requestUpdate()));
	}
	setConfig(e) {
		this.config = e;
	}
	connectedCallback() {
		super.connectedCallback(), ai().then(() => this.ready = !0), this.requestUpdate();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.fleet.leave();
	}
	willUpdate() {
		this.hass && this.config && this.isConnected && this.fleet.follow(this.hass, void 0);
	}
	defaults() {
		return {
			title: Bi,
			view: "list",
			hosts: this.fleet.hosts?.map((e) => e.id),
			events: hi,
			days: 7,
			limit: 8,
			ongoing_first: !0
		};
	}
	names(e, t) {
		let n = [
			...this.fleet.links.get(e)?.events.flatMap((e) => e.name ?? []) ?? [],
			...t?.hide ?? [],
			...Object.keys(t?.names ?? {})
		];
		return [...new Set(n)].sort((e, t) => e.localeCompare(t, void 0, { numeric: !0 }));
	}
	schema(e) {
		let t = this.fleet.chosen(e.hosts).map((t) => ({
			...t,
			names: this.names(t.id, e.machines?.[t.id])
		}));
		return [
			{
				name: "title",
				selector: { text: {} }
			},
			{
				name: "view",
				selector: { select: {
					mode: "box",
					options: [{
						value: "list",
						label: "List"
					}, {
						value: "line",
						label: "One line"
					}]
				} }
			},
			...(this.fleet.hosts?.length ?? 0) > 1 || e.hosts ? [{
				name: "hosts",
				selector: X((this.fleet.hosts ?? []).map((e) => ({
					value: e.id,
					label: e.name
				})))
			}] : [],
			{
				name: "events",
				selector: { select: {
					multiple: !0,
					options: hi.map((e) => ({
						value: e,
						label: gi[e]
					}))
				} }
			},
			{
				name: "",
				type: "grid",
				schema: [{
					name: "days",
					selector: { number: {
						min: 1,
						max: 30,
						mode: "box"
					} }
				}, {
					name: "limit",
					selector: { number: {
						min: 0,
						max: 100,
						mode: "box"
					} }
				}]
			},
			{
				name: "ongoing_first",
				selector: { boolean: {} }
			},
			{
				name: "machines",
				type: "expandable",
				title: "Settings for single machines",
				schema: t.map((e) => ({
					name: e.id,
					type: "expandable",
					title: e.name,
					schema: [
						{
							name: "name",
							selector: { text: {} }
						},
						{
							name: "often_off",
							selector: { boolean: {} }
						},
						{
							name: "hide",
							selector: { select: {
								multiple: !0,
								custom_value: !0,
								options: e.names.map((e) => ({
									value: e,
									label: e
								}))
							} }
						},
						...e.names.length ? [{
							name: "names",
							type: "expandable",
							title: "Names",
							schema: e.names.map((e) => ({
								name: e,
								selector: { text: {} }
							}))
						}] : []
					]
				}))
			}
		];
	}
	changed(e) {
		e.stopPropagation();
		let { machines: t = {}, events: n, ...r } = e.detail.value, i = Object.entries(t).map(([e, t]) => [e, Z({
			...t,
			names: Z({ ...t.names })
		}, { often_off: !1 })]), a = {
			...r,
			events: hi.filter((e) => n?.includes(e)),
			machines: Z(Object.fromEntries(i))
		};
		this.config = Z(a, this.defaults()), ci(this, this.config);
	}
	render() {
		if (!this.hass || !this.config || !this.ready) return A;
		let { config: e } = this;
		return D`<ha-form
      .hass=${this.hass}
      .data=${{
			...this.defaults(),
			...Z({ ...e })
		}}
      .schema=${this.schema(e)}
      .computeLabel=${(e) => ea[e.name] ?? e.name}
      .computeHelper=${(e) => ta[e.name]}
      @value-changed=${this.changed}
    ></ha-form>`;
	}
};
q([P({ attribute: !1 })], na.prototype, "hass", void 0), q([F()], na.prototype, "config", void 0), q([F()], na.prototype, "ready", void 0);
// src/card/fleet-config.ts
var ra = "Machines", ia = [
	"processor",
	"memory",
	"disk"
], aa = (e) => (e.stats?.length ? e.stats : ia).slice(0, 4);
function oa(e) {
	let { view: t, machines: n } = e;
	for (let t of ["hosts", "stats"]) {
		let n = e[t];
		if (n != null && (!Array.isArray(n) || n.some((e) => typeof e != "string"))) throw Error(`${t} must be a list`);
	}
	if (t != null && t !== "list" && t !== "line") throw Error(`view must be list or line, not "${String(t)}"`);
	for (let t of e.stats ?? []) if (!cn(t)) throw Error(`There is no number "${t}"`);
	if (n != null && (typeof n != "object" || Array.isArray(n))) throw Error("machines must have the settings of each machine under its id");
	for (let e of Object.values(n ?? {})) if (e?.disks != null && !Array.isArray(e.disks)) throw Error("disks must be a list");
}
// src/card/fleet.ts
var sa, ca = 8, la = class extends Zr {
	constructor(...e) {
		super(...e), this.fleet = new jr(() => this.requestUpdate(), () => new Lt(() => this.requestUpdate(), !0)), this.power = new Rt(() => this.requestUpdate()), this.order = new Rr(), this.rows = [], this.detail = null, this.detailConfig = "";
	}
	static getConfigElement() {
		return document.createElement(Xe);
	}
	static getStubConfig() {
		return {};
	}
	setConfig(e) {
		oa(e), this.take(e);
	}
	getCardSize() {
		return this.config?.view === "line" ? 1 : Math.round((84 + 56 * Math.max(1, this.rows.length)) / 50);
	}
	getGridOptions() {
		return {
			columns: 12,
			min_columns: 6,
			rows: "auto"
		};
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.fleet.leave(), this.power.leave();
	}
	follow(e, t) {
		this.fleet.follow(e, t.hosts), this.power.follow(e), this.detail && (this.detail.hass = e);
	}
	willUpdate() {
		let { config: e } = this;
		if (!e) return;
		let t = Date.now(), n = this.fleet.chosen(e.hosts).map((n) => Nr(n, this.fleet.links.get(n.id), e.machines?.[n.id], this.wording, t / 1e3, this.power.feeding(n.id))), r = this.rows.map((e) => e.id).join();
		this.rows = e.trouble_first === !1 ? n : this.order.arrange(n, t / 1e3, this.still), r && r !== this.rows.map((e) => e.id).join() && this.rowsMove(), this.prepareDetail(e);
	}
	prepareDetail(e) {
		let t = typeof this.open == "object" ? this.open?.host : void 0, n = t && this.fleet.links.get(t);
		if (!t || !n) {
			this.detail = null, this.detailConfig = "";
			return;
		}
		let r = e.machines?.[t], i = {
			type: `custom:${qe}`,
			host: t
		};
		r?.disks?.length && (i.disks = r.disks), r?.often_off && (i.often_off = !0), e.color && (i.color = e.color);
		let a = n.snapshot?.disks, o = a ? Y(i, a).sections : zn, s = {
			...i,
			sections: o.filter((e) => e !== "header")
		}, c = JSON.stringify(s);
		c !== this.detailConfig && (this.detailConfig = c, this.detail || (this.detail = document.createElement(qe), this.detail.toggleAttribute("plain", !0), this.detail.startFrom(n)), this.detail.setConfig(s), this.detail.hass = this.hass);
	}
	closed() {
		super.closed(), this.detail = null, this.detailConfig = "";
	}
	render() {
		let { config: e, rows: t } = this;
		if (!e) return A;
		let n = e.title || "Machines", r = e.view === "line";
		if (!t.length) return this.nobody(n);
		let { level: i, text: a } = Ir(t), o = t.every((e) => e.level === "waiting"), s = t.filter(Fr), c = r ? this.lights(t, a) : null, l = t.length === 1 ? "1 machine" : `${t.length} machines`, u = r && s.length === 1 ? `${s[0].name}: ${s[0].text}` : r && s.length ? s.map((e) => e.name).join(", ") : c && !o ? `${l}, all good` : l, d = o ? A : c ?? D`<span class="state" data-level=${i}><bdi>${a}</bdi></span>`;
		return D`<ha-card>
        ${this.top(n, u, d, r)} ${r ? A : this.list(e, !1)}
      </ha-card>
      ${this.popup(e, n)}`;
	}
	nobody(e) {
		let { hosts: t, missing: n } = this.fleet;
		return D`<ha-card>
      <div class="top">
        <span class="heading" role="heading" aria-level="2">${e}</span>
      </div>
      <div class="message" role="status">${n ? "Host Pulse isn't set up. Add a machine under Settings, Devices & services." : t ? t.length ? "None of the machines chosen for this card is there any more. Pick others in its settings." : "No machines yet. Add one under Settings, Devices & services." : "Looking for your machines"}</div>
    </ha-card>`;
	}
	list(e, t) {
		let n = aa(e), r = e.graph !== !1;
		return D`<div class="list" ?data-many=${n.length > 3}>
      <div class="labels quiet" aria-hidden="true">
        <span class="names"></span>
        ${r ? D`<span class="line"></span>` : A}
        ${n.map((e, t) => D`<span class="cell ${t > 2 ? "extra" : ""}">${mn[e.split(":")[0]]}</span>`)}
      </div>
      ${this.items(Ar(this.rows, (e) => e.id, (e) => this.machine(e, n, r, t)))}
    </div>`;
	}
	machine(e, t, n, r) {
		let { snapshot: i } = e, a = this.fleet.links.get(e.id), o = i ? t.map((t) => this.number(t, e)) : [], s = o.find((e) => e?.series), c = o.flatMap((e) => e ? `${e.label} ${e.text}${e.unit}` : []).join(", ");
		return D`<button
      class="item"
      data-id=${e.id}
      data-level=${e.level}
      aria-haspopup=${r ? A : "dialog"}
      aria-label="${e.name}: ${e.text}. ${c}"
      @click=${(t) => this.show({ host: e.id }, t)}
    >
      <i class="lamp"></i>
      <span class="names">
        <span class="name clip">${e.name}</span>
        <span class="quiet clip" title=${e.text}>${e.text}</span>
      </span>
      ${n && s?.series && a.points.length >= ca ? D`<span class="line">
              <hp-flow
                small
                .series=${[s.series]}
                .max=${s.full}
                .limits=${s.limits ?? null}
                .points=${a.points}
                .interval=${i.interval}
                .tint=${this.config?.color ?? ""}
                .live=${!0}
              ></hp-flow>
            </span>` : A}
      ${o.map((e, t) => D`<span class="cell ${t > 2 ? "extra" : ""}">
            ${e ? D`<span class="amount"
                      ><hp-number .text=${e.text} .value=${e.value}></hp-number
                      ><small>${e.unit.startsWith("°") ? "°" : e.unit}</small></span
                    >${Zn(e.value / e.full, e.level)}` : D`<span class="amount none">–</span>`}
          </span>`)}
    </button>`;
	}
	number(e, t) {
		let n = t.snapshot, r = ln(e) && !e.includes(":") && n.disks.length ? n.disks.reduce((e, t) => t.percent > e.percent ? t : e) : null;
		return fn(r ? `disk:${r.path}` : e, n, this.wording);
	}
	popup(e, t) {
		let { open: n } = this;
		if (!n) return A;
		if (n === "list") {
			let { level: n, text: r } = Ir(this.rows), i = D`<div class="quiet told" data-level=${n}><bdi>${r}</bdi></div>`;
			return this.sheet({
				title: t,
				about: i,
				body: this.list(e, !0)
			});
		}
		let r = this.rows.find((e) => e.id === n.host);
		return this.sheet({
			title: r?.name ?? "Removed",
			about: D`<div class="quiet told" data-level=${r?.level ?? "waiting"}>
        <bdi>${r?.text}</bdi>
      </div>`,
			card: !!r,
			...e.view === "line" ? { back: {
				label: "All machines",
				go: () => void this.show("list", void 0, !0)
			} } : {},
			body: r ? this.detail : D`<div class="message">This machine was removed.</div>`
		});
	}
};
sa = la, sa.styles = [rr, Kr];
// src/card/fleet-editor.ts
var ua = {
	title: "Title",
	view: "Show",
	hosts: "Machines",
	stats: "Numbers",
	graph: "Show a small graph",
	trouble_first: "Trouble at the top",
	color: "Colour",
	name: "Name",
	often_off: "Often switched off",
	disks: "Disks that count"
}, da = {
	hosts: "Drag to change the order. While all are here by name, new ones join by themselves.",
	stats: "Up to four. The graph shows the first one that changes quickly.",
	often_off: "It goes to the end of the list then, instead of needing attention.",
	disks: "The others are left out of the state and the numbers."
}, fa = class extends N {
	constructor(...e) {
		super(...e), this.ready = !1, this.fleet = new jr(() => this.requestUpdate(), () => new Lt(() => this.requestUpdate(), !0));
	}
	setConfig(e) {
		this.config = e;
	}
	connectedCallback() {
		super.connectedCallback(), ai().then(() => this.ready = !0), this.requestUpdate();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.fleet.leave();
	}
	willUpdate() {
		this.hass && this.config && this.isConnected && this.fleet.follow(this.hass, void 0);
	}
	defaults() {
		return {
			title: ra,
			view: "list",
			hosts: this.fleet.hosts?.map((e) => e.id),
			stats: ia,
			graph: !0,
			trouble_first: !0
		};
	}
	paths(e) {
		return this.fleet.links.get(e)?.snapshot?.disks.map((e) => e.path) ?? [];
	}
	machineDefaults(e) {
		return {
			often_off: !1,
			disks: this.paths(e)
		};
	}
	schema(e) {
		let t = [...this.fleet.links.values()].flatMap((e) => e.snapshot ? pn(e.snapshot) : []), n = [.../* @__PURE__ */ new Set([...on.filter((e) => !t.length || t.includes(e)), ...aa(e)])], r = this.fleet.chosen(e.hosts);
		return [
			{
				name: "title",
				selector: { text: {} }
			},
			{
				name: "view",
				selector: { select: {
					mode: "box",
					options: [{
						value: "list",
						label: "A row per machine"
					}, {
						value: "line",
						label: "One line that opens the list"
					}]
				} }
			},
			{
				name: "hosts",
				selector: X((this.fleet.hosts ?? []).map((e) => ({
					value: e.id,
					label: e.name
				})))
			},
			{
				name: "stats",
				selector: X(n.map((e) => ({
					value: e,
					label: hn(e, null)
				})))
			},
			{
				name: "",
				type: "grid",
				schema: [{
					name: "graph",
					selector: { boolean: {} }
				}, {
					name: "trouble_first",
					selector: { boolean: {} }
				}]
			},
			{
				name: "color",
				selector: { ui_color: {} }
			},
			{
				name: "machines",
				type: "expandable",
				title: "Settings for single machines",
				schema: r.map((e) => ({
					name: e.id,
					type: "expandable",
					title: e.name,
					schema: [
						{
							name: "name",
							selector: { text: {} }
						},
						{
							name: "often_off",
							selector: { boolean: {} }
						},
						...this.paths(e.id).length > 1 ? [{
							name: "disks",
							selector: X(this.paths(e.id).map((e) => ({
								value: e,
								label: e
							})))
						}] : []
					]
				}))
			}
		];
	}
	changed(e) {
		e.stopPropagation();
		let { machines: t = {}, ...n } = e.detail.value, r = Object.entries(t).map(([e, t]) => [e, Z({ ...t }, this.machineDefaults(e))]), i = {
			...n,
			machines: Z(Object.fromEntries(r))
		};
		this.config = Z(i, this.defaults()), ci(this, this.config);
	}
	render() {
		if (!this.hass || !this.config || !this.ready) return A;
		let { config: e } = this, t = Object.fromEntries(this.fleet.chosen(e.hosts).map((t) => [t.id, {
			...this.machineDefaults(t.id),
			...Z({ ...e.machines?.[t.id] })
		}])), n = {
			...this.defaults(),
			...Z({ ...e }),
			machines: {
				...e.machines,
				...t
			}
		};
		return D`<ha-form
      .hass=${this.hass}
      .data=${n}
      .schema=${this.schema(e)}
      .computeLabel=${(e) => ua[e.name] ?? e.name}
      .computeHelper=${(e) => da[e.name]}
      @value-changed=${this.changed}
    ></ha-form>`;
	}
};
q([P({ attribute: !1 })], fa.prototype, "hass", void 0), q([F()], fa.prototype, "config", void 0), q([F()], fa.prototype, "ready", void 0);
// src/motion/curve.ts
var pa = 90;
function ma(e) {
	let t = e.length;
	if (t < 2) return e.map(() => 0);
	let n = [];
	for (let r = 0; r < t - 1; r++) n.push((e[r + 1].v - e[r].v) / (e[r + 1].t - e[r].t));
	return e.map((e, r) => r === 0 || r === t - 1 || n[r - 1] * n[r] <= 0 ? 0 : 2 * n[r - 1] * n[r] / (n[r - 1] + n[r]));
}
function ha(e, t, n) {
	let r = e.length - 1;
	if (n <= e[0].t) return e[0].v;
	if (n >= e[r].t) return e[r].v;
	let i = r - 1;
	for (; e[i].t > n;) i--;
	let a = e[i], o = e[i + 1], s = o.t - a.t, c = (n - a.t) / s, l = c * c, u = l * c;
	return (2 * u - 3 * l + 1) * a.v + (u - 2 * l + c) * s * t[i] + (3 * l - 2 * u) * o.v + (u - l) * s * t[i + 1];
}
function ga(e) {
	let t = [], n = [], r = !1;
	for (let i of e) {
		if (r ||= !!i.gap, i.v == null) continue;
		let e = n.at(-1);
		e && (r || i.t - e.t > pa) && (t.push(n), n = []), r = !1, n.push({
			t: i.t,
			v: i.v
		});
	}
	return n.length && t.push(n), t;
}
function _a(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let { run: r, m: i } of e) {
		for (let { t: e, v: i } of r) {
			let r = Math.floor(e / t);
			n.set(r, Math.max(n.get(r) ?? 0, i));
		}
		let e = Math.floor(r.at(-1).t / t);
		for (let a = Math.floor(r[0].t / t) + 1; a < e; a++) n.has(a) || n.set(a, ha(r, i, (a + .5) * t));
	}
	return n;
}
// src/motion/scheduler.ts
var va = /* @__PURE__ */ new Set(), ya = 0, ba = 0;
function xa(e) {
	let t = ba ? (e - ba) / 1e3 : 1 / 60;
	ba = e;
	for (let e of [...va]) e(t) || va.delete(e);
	ya = va.size ? requestAnimationFrame(xa) : 0, ya || (ba = 0);
}
function Sa(e) {
	return va.add(e), !ya && typeof requestAnimationFrame == "function" && (ya = requestAnimationFrame(xa)), () => va.delete(e);
}
// src/card/flow.ts
var Ca, wa = 20, Ta = 4, Ea = 1 / 30, Da = 2e4, Oa = 4, ka = .9, Aa = 1.1, ja = 160, Ma = 6, Na = "";
function Pa() {
	if (Na) return Na;
	let e = document.createElement("canvas");
	e.width = e.height = 96;
	let t = e.getContext("2d");
	if (!t) return "none";
	let n = t.createImageData(96, 96);
	for (let e = 3; e < n.data.length; e += 4) n.data[e] = 205 + Math.random() * 50;
	return t.putImageData(n, 0, 0), Na = `url(${e.toDataURL()})`;
}
var Fa = (e) => e * e * e * (e * (6 * e - 15) + 10), Ia = (e) => Math.min(1, Math.max(0, e)), Q = class extends N {
	constructor() {
		super(), this.series = [], this.max = 100, this.tint = "", this.points = [], this.limits = null, this.level = "ok", this.interval = 2, this.live = !1, this.small = !1, this.range = null, this.rewinds = !1, this.held = null, this.ink = null, this.width = 0, this.height = 0, this.cursor = 0, this.lines = [], this.bars = [], this.peak = 0, this.shown = null, this.visible = !1, this.since = 0, this.arrived = 0, this.recalled = 0, this.returning = !1, this.beat = Aa, this.seen = 0, this.pressing = null, this.looking = !1, this.stopFrame = null, this.stopTheme = null, this.resize = new ResizeObserver(() => this.measure()), this.sight = new IntersectionObserver((e) => {
			this.visible = e.at(-1).isIntersecting, this.run();
		}, { rootMargin: "80px" }), this.addEventListener("pointerdown", (e) => this.press(e)), this.addEventListener("pointermove", (e) => this.point(e));
		for (let e of [
			"pointerup",
			"pointercancel",
			"pointerleave"
		]) this.addEventListener(e, (e) => this.lift(e));
		this.addEventListener("keydown", (e) => this.key(e)), this.addEventListener("blur", () => this.look(null));
	}
	connectedCallback() {
		super.connectedCallback(), this.resize.observe(this), this.sight.observe(this), this.stopTheme = Tn(() => {
			this.ink = null, this.draw(), this.run();
		});
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.resize.disconnect(), this.sight.disconnect(), this.stopTheme?.(), this.stopFrame?.(), this.stopFrame = null, this.lift();
	}
	get still() {
		return !this.live || K();
	}
	get edge() {
		return this.small ? Ta : this.series.length > 1 ? 1 : wa;
	}
	render() {
		let e = this.series.length < 2 && !this.small;
		return D`${e ? D`<div class="light"></div>` : A}<canvas
        aria-hidden="true"
      ></canvas
      ><i style="color:var(--line)"></i><i style="color:var(--warning)"></i
      ><i style="color:var(--critical)"></i><i style="color:var(--second)"></i
      ><i style="color:var(--rail)"></i><i style="color:var(--tip)"></i>${this.held != null && e ? D`<span class="when" aria-hidden="true"
              >${fr((this.points.at(-1)?.t ?? this.held) - this.held)}</span
            >` : A}`;
	}
	updated(e) {
		e.has("tint") && (this.ink = null), this.canvas = this.renderRoot.querySelector("canvas"), (e.has("points") || e.has("series")) && this.take(), e.has("held") && this.held == null && e.get("held") != null && (this.returning = !0);
		let t = this.points.at(-1)?.t ?? 0;
		t > this.seen && (this.seen && (this.beat = 0), this.seen = t), !(this.held != null || this.returning) && Math.abs(t - this.interval - this.cursor) > this.interval * 2 && (this.cursor = t - this.interval, this.peak = this.highest()), this.still && (this.arrived = 1, this.recalled = this.held == null ? 0 : 1, this.held ?? (this.returning = !1, this.cursor = t), this.peak = this.highest()), this.range ? (!this.shown || this.still) && (this.shown = { ...this.range }) : this.shown = null, this.draw(), this.run();
	}
	take() {
		this.lines = this.series.map((e) => ga(this.points.map((t) => ({
			t: t.t,
			v: t.v[e] ?? null,
			gap: t.gap
		}))).map((e) => ({
			run: e,
			m: ma(e)
		}))), this.gather();
	}
	get stretch() {
		return 120 / Math.max(8, Math.floor((this.width - this.edge) / Oa));
	}
	gather() {
		this.bars = this.series.length > 1 && this.width ? this.lines.map((e) => _a(e, this.stretch)) : [];
	}
	measure() {
		let e = Math.min(3, devicePixelRatio || 1);
		this.width = this.clientWidth, this.height = this.clientHeight, this.canvas && this.width && (this.canvas.width = Math.round(this.width * e), this.canvas.height = Math.round(this.height * e), this.canvas.getContext("2d").setTransform(e, 0, 0, e, 0, 0), this.gather(), this.draw());
	}
	nearest(e) {
		let { left: t, width: n } = this.getBoundingClientRect(), r = (e - t) / (n || 1) * this.width, i = this.width - this.edge, a = this.cursor - (i - r) / i * 120;
		return this.near(a);
	}
	get readings() {
		let e = this.cursor - 120;
		return this.points.flatMap((t) => t.t >= e && t.t <= this.cursor && this.series.some((e) => t.v[e] != null) ? t.t : []);
	}
	near(e) {
		return this.readings.reduce((t, n) => t == null || Math.abs(n - e) < Math.abs(t - e) ? n : t, null);
	}
	look(e) {
		this.rewinds && (e != null || this.looking) && (e != null && this.looking && e === this.held || (this.looking = e != null, this.dispatchEvent(new CustomEvent("hp-look", {
			detail: e,
			bubbles: !0
		}))));
	}
	press(e) {
		if (!this.rewinds || e.pointerType === "mouse") return;
		let { clientX: t, clientY: n } = e;
		this.lift(), this.pressing = {
			x: t,
			y: n,
			timer: setTimeout(() => this.look(this.nearest(t)), ja)
		};
	}
	point(e) {
		if (this.rewinds) {
			if (e.pointerType !== "mouse" && !this.looking) {
				let t = this.pressing;
				if (!t || Math.abs(e.clientX - t.x) < Ma) return;
			}
			this.look(this.nearest(e.clientX));
		}
	}
	lift(e) {
		this.pressing && clearTimeout(this.pressing.timer), this.pressing = null, (e?.type !== "pointerup" || e.pointerType !== "mouse") && this.look(null);
	}
	key(e) {
		if (!this.rewinds) return;
		let t = this.readings;
		if (!t.length) return;
		let n = this.held == null ? t.length : t.findIndex((e) => e >= this.held), r = {
			ArrowLeft: n - 1,
			ArrowDown: n - 1,
			PageDown: n - 10,
			ArrowRight: n + 1,
			ArrowUp: n + 1,
			PageUp: n + 10,
			Home: 0,
			End: t.length,
			Escape: t.length
		}[e.key];
		r == null || e.key === "Escape" && this.held == null || (e.preventDefault(), e.stopPropagation(), this.look(r >= t.length ? null : t[Math.max(0, r)]));
	}
	run() {
		let e = this.visible && !this.still && this.points.length > 1;
		e !== !!this.stopFrame && (this.stopFrame?.(), this.stopFrame = null, e && (this.stopFrame = Sa((e) => this.step(e))));
	}
	step(e) {
		this.since += e;
		let { held: t } = this;
		if (!(this.arrived < 1 || t != null || this.returning || this.recalled > 0 || this.beat < Aa) && this.since < Ea * .9) return !0;
		let n = Math.min(1, this.since);
		this.since = 0, this.arrived = Math.min(1, this.arrived + n / ka), this.beat = Math.min(Aa, this.beat + n), this.recalled += ((t == null ? 0 : 1) - this.recalled) * (1 - Math.exp(-n * 14)), t == null && this.recalled < .01 && (this.recalled = 0);
		let r = this.points.at(-1).t, i = r - this.cursor;
		if (this.returning && t == null) {
			let e = r - this.interval * .9;
			this.cursor += Math.max(n, (e - this.cursor) * (1 - Math.exp(-n * 9))), this.cursor >= e && (this.returning = !1), this.cursor = Math.min(r, this.cursor);
		} else if (t == null) {
			let e = 1 + Math.max(-.5, Math.min(.5, (i - this.interval * .9) / this.interval / 3));
			this.cursor = Math.min(r, this.cursor + n * e);
		}
		let a = 1 - Math.exp(-n * 4);
		return this.peak += (this.highest() - this.peak) * a, this.shown && this.range && (this.shown.floor += (this.range.floor - this.shown.floor) * a, this.shown.top += (this.range.top - this.shown.top) * a), this.draw(), !0;
	}
	highest() {
		let e = this.series.length > 1, t = e ? Da : this.max, n = this.cursor - 120;
		for (let [r, i] of this.points.entries()) if ((this.points[r + 1] ?? i).t >= n) for (let n of this.series) t = Math.max(t, (i.v[n] ?? 0) * (e ? 1.05 : 1));
		return t;
	}
	colours() {
		if (!this.ink) {
			let [e, t, n, r, i, a] = [...this.renderRoot.querySelectorAll("i")].map((e) => getComputedStyle(e).color);
			this.ink = {
				line: e,
				warning: t,
				critical: n,
				second: r,
				rail: i,
				tip: a
			};
		}
		return this.ink;
	}
	draw() {
		if (!this.canvas || !this.width || !this.height) return;
		let e = this.canvas.getContext("2d"), t = this.colours();
		e.clearRect(0, 0, this.width, this.height), this.series.length > 1 ? this.drawBars(e, t) : this.drawLine(e, t);
	}
	fade(e, t) {
		let n = e.createLinearGradient(0, 0, this.width * t, 0);
		n.addColorStop(0, `rgba(0,0,0,${.75 * this.recalled})`), n.addColorStop(.5, `rgba(0,0,0,${.55 + .4 * this.recalled})`), n.addColorStop(1, "rgba(0,0,0,1)"), e.globalCompositeOperation = "destination-in", e.fillStyle = n, e.fillRect(0, 0, this.width, this.height), e.globalCompositeOperation = "source-over";
	}
	tone(e) {
		return this.level === "warning" || this.level === "critical" ? e[this.level] : e.line;
	}
	levelOf(e) {
		return this.limits ? e >= this.limits.critical ? "critical" : e >= this.limits.warning ? "warning" : "ok" : this.level;
	}
	heat(e, t, n) {
		if (!this.limits) return this.tone(t);
		let r = (e) => Ia(e / 100), i = e.createLinearGradient(0, n(0), 0, n(100));
		return i.addColorStop(0, t.line), i.addColorStop(r(this.limits.warning - 12), t.line), i.addColorStop(r(this.limits.warning), t.warning), i.addColorStop(r(this.limits.critical - 4), t.warning), i.addColorStop(r(this.limits.critical), t.critical), i;
	}
	warmth(e) {
		if (!this.limits) return this.tone(e);
		let t = this.points.flatMap((e) => e.t >= this.cursor - 120 ? e.v[this.series[0]] ?? [] : []), n = t.reduce((e, t) => e + t, 0) / (t.length || 1), r = this.levelOf(n);
		return r === "warning" || r === "critical" ? e[r] : e.line;
	}
	drawLine(e, t) {
		let { small: n, height: r, cursor: i, held: a } = this, o = this.lines[0] ?? [], s = this.width - this.edge, c = (e) => s - (i - e) * s / 120, l = n ? 3 : 12, u = r - (n ? 2 : 8), d = this.shown?.floor ?? 0, f = this.shown?.top ?? (this.peak || this.max), p = (e) => u - (e - d) / (f - d || 1) * (u - l), m = Math.max(i - 120, o[0]?.run[0].t ?? i), h = m + (i - m) * Fa(this.arrived), g = this.heat(e, t, p), _ = [];
		for (let { run: e, m: t } of o) {
			if (e.length < 2 || c(e.at(-1).t) < 0) continue;
			let n = new Path2D();
			n.moveTo(c(e[0].t), p(e[0].v));
			for (let r = 0; r < e.length - 1; r++) {
				let i = e[r], a = e[r + 1], o = (a.t - i.t) / 3;
				n.bezierCurveTo(c(i.t + o), p(i.v + t[r] * o), c(a.t - o), p(a.v - t[r + 1] * o), c(a.t), p(a.v));
			}
			_.push({
				path: n,
				from: c(e[0].t),
				to: c(e.at(-1).t)
			});
		}
		if (e.save(), e.beginPath(), e.rect(0, 0, c(h), r), e.clip(), !this.shown?.floor) {
			e.fillStyle = this.warmth(t), e.globalAlpha = n ? .2 : .3;
			for (let { path: t, from: n, to: i } of _) {
				let a = new Path2D(t);
				a.lineTo(i, r), a.lineTo(n, r), a.closePath(), e.fill(a);
			}
			e.globalAlpha = 1;
			let i = e.createLinearGradient(0, 0, 0, r);
			if (i.addColorStop(0, "rgba(0,0,0,0)"), i.addColorStop(.55, "rgba(0,0,0,0.62)"), i.addColorStop(1, "rgba(0,0,0,1)"), e.globalCompositeOperation = "destination-out", e.fillStyle = i, e.fillRect(0, 0, this.width, r), !n) {
				let t = e.createLinearGradient(c(h) - 72, 0, c(h), 0);
				t.addColorStop(0, "rgba(0,0,0,0)"), t.addColorStop(1, "rgba(0,0,0,1)"), e.fillStyle = t, e.fillRect(c(h) - 72, 0, 72, r);
			}
			e.globalCompositeOperation = "source-over";
		}
		e.lineWidth = n ? 1.5 : 2.25, e.lineJoin = e.lineCap = "round", e.strokeStyle = g;
		for (let { path: t } of _) e.stroke(t);
		e.restore(), this.fade(e, n ? .3 : .42);
		let v = o.at(-1), y = !!v && v.run.at(-1).t >= i - this.interval, b = (e) => {
			let t = o.find(({ run: t }) => e >= t[0].t && e <= t.at(-1).t) ?? null;
			return t && ha(t.run, t.m, e);
		}, x = a == null ? null : b(a), S = this.live && y ? b(h) ?? v.run.at(-1).v : null;
		a != null && x != null ? this.shine(c(a), p(x), x) : this.shine(c(h), S == null ? null : p(S), S), a != null && x != null ? (e.save(), e.globalCompositeOperation = "destination-out", e.globalAlpha = .68 * this.recalled, e.fillRect(c(a), 0, this.width, r), e.restore(), e.fillStyle = t.rail, e.globalAlpha = .28, e.fillRect(c(a) - .5, 0, 1, r), e.globalAlpha = 1, this.lamp(e, c(a), p(x), g, t), this.tell(c(a))) : S != null && this.lamp(e, c(h), p(S), g, t, !0);
	}
	lamp(e, t, n, r, i, a = !1) {
		let o = (r, i, a = 1) => {
			e.globalAlpha = a, e.fillStyle = i, e.beginPath(), e.arc(t, n, r, 0, 7), e.fill(), e.globalAlpha = 1;
		};
		if (this.small) {
			o(2.25, r);
			return;
		}
		let s = this.beat / Aa;
		a && s < 1 && o(5 + 11 * (1 - (1 - s) ** 3), r, .2 * (1 - s) ** 2), e.globalCompositeOperation = "destination-out", o(7.5, "#000"), e.globalCompositeOperation = "source-over", o(7.5, r, .22), o(5, r), o(2, this.level === "ok" ? i.tip : "#fff", .95);
	}
	shine(e, t, n) {
		let r = this.renderRoot.querySelector(".light");
		if (!r) return;
		if (t == null || n == null) {
			r.style.opacity = "0";
			return;
		}
		r.style.getPropertyValue("--grain") || r.style.setProperty("--grain", Pa()), r.toggleAttribute("data-lit", this.arrived === 1), r.style.transform = `translate(${e.toFixed(1)}px, ${t.toFixed(1)}px)`;
		let i = this.levelOf(n), a = i === "warning" || i === "critical";
		r.dataset.tone = a ? i : "ok", r.style.opacity = (a ? .3 : .18 + .12 * Ia(n / (this.max || 100))).toFixed(2);
	}
	tell(e) {
		let t = this.renderRoot.querySelector(".when");
		if (!t) return;
		let n = t.offsetWidth / 2, r = Math.min(this.width - this.edge - n * 2, Math.max(this.edge, e - n));
		t.style.transform = `translateX(${r.toFixed(1)}px)`;
	}
	drawBars(e, t) {
		let { height: n, cursor: r, held: i, stretch: a } = this, o = Math.min(3, devicePixelRatio || 1), s = this.width - this.edge, c = Math.max(1, Math.round(2.2 * o) / o), l = Math.round(n / 2), u = l - 1.5 - c / 2, d = this.peak || Da, f = Math.floor((r - 120) / a), p = Math.floor(r / a), m = i == null ? null : Math.floor(i / a);
		e.lineCap = "round", e.lineWidth = c, this.bars.forEach((n, i) => {
			let h = i ? 1 : -1, g = new Path2D(), _ = new Path2D();
			for (let e = f; e <= p; e++) {
				let t = n.get(e);
				if (t == null) continue;
				let i = s - (r - (e + 1) * a) * s / 120, v = Math.round((i - Oa / 2) * o) / o, y = (e - f) / (p - f || 1), b = Fa(Ia(this.arrived * 1.7 - y * .7)), x = Fa(Ia((r - e * a) / a)), S = (Math.min(1, t / d) * u || 0) * b * x, C = l + h * (1 + c / 2), ee = e === m ? _ : g;
				ee.moveTo(v, C), ee.lineTo(v, C + h * Math.max(.01, S));
			}
			e.strokeStyle = i ? t.second : t.line, e.globalAlpha = m == null ? 1 : 1 - .65 * this.recalled, e.stroke(g), e.globalAlpha = 1, e.stroke(_);
		}), this.fade(e, .4);
	}
};
Ca = Q, Ca.styles = o`
    :host {
      display: block;
      position: relative;
      --line: var(--hp-accent);
      --second: var(--hp-second);
      --warning: var(--hp-warning);
      --critical: var(--hp-critical);
      --rail: var(--hp-ink);
      --tip: color-mix(in oklab, var(--hp-accent) 25%, white);
    }
    :host([rewinds]) {
      touch-action: pan-y;
      cursor: crosshair;
      outline: none;
      -webkit-tap-highlight-color: transparent;
      -webkit-user-select: none;
      user-select: none;
    }
    canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
    }
    i {
      position: absolute;
      visibility: hidden;
    }
    /* what the head of the line gives off */
    .light {
      position: absolute;
      left: -190px;
      top: -190px;
      width: 380px;
      height: 380px;
      border-radius: 50%;
      opacity: 0;
      background-color: var(--line);
      --falls: radial-gradient(
        closest-side,
        rgb(0 0 0 / 0.92) 0%,
        rgb(0 0 0 / 0.854) 7%,
        rgb(0 0 0 / 0.777) 14%,
        rgb(0 0 0 / 0.693) 21%,
        rgb(0 0 0 / 0.605) 29%,
        rgb(0 0 0 / 0.515) 36%,
        rgb(0 0 0 / 0.427) 43%,
        rgb(0 0 0 / 0.343) 50%,
        rgb(0 0 0 / 0.264) 57%,
        rgb(0 0 0 / 0.192) 64%,
        rgb(0 0 0 / 0.129) 71%,
        rgb(0 0 0 / 0.077) 79%,
        rgb(0 0 0 / 0.036) 86%,
        rgb(0 0 0 / 0.01) 93%,
        transparent
      );
      mask-image: var(--falls), var(--grain, none);
      mask-size:
        auto,
        48px 48px;
      mask-composite: intersect;
      pointer-events: none;
      transition: opacity 700ms ease;
    }
    .light[data-lit] {
      transition:
        opacity 700ms ease,
        background-color 700ms ease;
    }
    .light[data-tone="warning"] {
      background-color: var(--warning);
    }
    .light[data-tone="critical"] {
      background-color: var(--critical);
    }
    .when {
      position: absolute;
      top: 100%;
      left: 0;
      padding: 1px 0;
      color: var(--hp-ink);
      font-size: 11px;
      line-height: 14px;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      pointer-events: none;
    }
    :host(:focus-visible) canvas {
      outline: 2px solid var(--hp-accent);
      outline-offset: -2px;
      border-radius: 8px;
    }
    @media (forced-colors: active) {
      .light {
        display: none;
      }
    }
  `, q([P({ attribute: !1 })], Q.prototype, "series", void 0), q([P({ type: Number })], Q.prototype, "max", void 0), q([P()], Q.prototype, "tint", void 0), q([P({ attribute: !1 })], Q.prototype, "points", void 0), q([P({ attribute: !1 })], Q.prototype, "limits", void 0), q([P()], Q.prototype, "level", void 0), q([P({ type: Number })], Q.prototype, "interval", void 0), q([P({ type: Boolean })], Q.prototype, "live", void 0), q([P({
	type: Boolean,
	reflect: !0
})], Q.prototype, "small", void 0), q([P({ attribute: !1 })], Q.prototype, "range", void 0), q([P({
	type: Boolean,
	reflect: !0
})], Q.prototype, "rewinds", void 0), q([P({ attribute: !1 })], Q.prototype, "held", void 0);
// src/card/ups-config.ts
function La(e) {
	if (e.ups != null && typeof e.ups != "string") throw Error("ups must be the id of a UPS");
	if (e.feeds != null && typeof e.feeds != "boolean") throw Error("feeds must be true or false");
}
// src/card/ups-styles.ts
var Ra = o`
  /* a long state takes a line of its own below the name */
  header {
    flex-wrap: wrap;
    row-gap: 8px;
  }
  header > :first-child {
    flex: 1 1 0;
    min-width: 45%;
  }
  header .clip {
    display: block;
  }
  header .state {
    flex: 0 1 auto;
    align-items: flex-start;
    min-width: 0;
    max-width: 100%;
    white-space: normal;
  }
  header .state::before {
    margin-top: 7px;
  }

  .lead {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 4px 24px;
    margin-top: 16px;
    padding: 0 var(--pad);
  }
  .lead .name {
    font-size: 13px;
    line-height: 18px;
  }
  .big,
  .time {
    direction: ltr;
    width: fit-content;
    font-weight: 500;
    white-space: nowrap;
  }
  .big {
    margin-inline-start: -2px;
    font-size: 60px;
    line-height: 64px;
    letter-spacing: -0.045em;
  }
  .big hp-number[one] {
    margin-inline-start: -0.06em;
  }
  .big small {
    margin-left: 5px;
    color: var(--hp-ink-2);
    font-size: 24px;
    font-weight: 400;
    letter-spacing: 0;
  }
  .lasts {
    display: grid;
    justify-items: end;
    padding-bottom: 9px;
  }
  .lasts .quiet {
    unicode-bidi: plaintext;
  }
  dd {
    direction: ltr;
  }
  :host(:dir(rtl)) dd {
    text-align: left;
  }
  .lead > .lasts:first-child {
    justify-items: start;
  }
  .time {
    font-size: 21px;
    line-height: 28px;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
  }
  .time small {
    margin-left: 4px;
    color: var(--hp-ink-2);
    font-size: 14px;
    font-weight: 400;
    letter-spacing: 0;
  }

  /* from the socket through the battery to the machines, as the power goes */
  .path {
    --disc: 44px;
    --wide: 66px;
    --high: 28px;
    --in: 2.5px;
    --live: var(--fill, var(--hp-accent));
    display: grid;
    grid-template-columns: auto minmax(8px, 1fr) auto minmax(8px, 1fr) auto;
    align-items: center;
    row-gap: 10px;
    margin-top: 14px;
    padding: 0 var(--pad);
    direction: ltr;
  }
  .disc {
    display: grid;
    place-items: center;
    width: var(--disc);
    height: var(--disc);
    border-radius: 50%;
    background: color-mix(in srgb, var(--live) 16%, transparent);
    transition:
      background-color var(--hp-dur-state) var(--hp-ease-state),
      opacity 400ms ease;
  }
  .disc svg {
    width: 46%;
    height: 46%;
    fill: none;
    stroke: var(--hp-ink);
    stroke-width: 1.3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .vessel {
    position: relative;
    margin-right: 5px;
  }
  /* what is in it shines on the card, from as far as it reaches */
  .vessel::before {
    content: "";
    position: absolute;
    z-index: -1;
    left: calc(var(--v) * 100%);
    top: 50%;
    width: 240px;
    height: 200px;
    margin: -100px -120px;
    background: radial-gradient(
      closest-side,
      color-mix(in srgb, var(--live) 26%, transparent),
      color-mix(in srgb, var(--live) 17%, transparent) 25%,
      color-mix(in srgb, var(--live) 8%, transparent) 50%,
      color-mix(in srgb, var(--live) 2%, transparent) 75%,
      transparent
    );
    transition: opacity 700ms ease;
    pointer-events: none;
  }
  .vessel .battery {
    --w: var(--wide);
    --h: var(--high);
    --line: 1.5px;
    padding: var(--in);
  }
  .vessel .battery > span {
    border-radius: calc(var(--h) * 0.3 - var(--line) - var(--in));
  }
  .vessel .battery i {
    --light: calc(var(--v) * var(--w) * 0.5);
    --bright: 0.4;
    border-radius: calc(var(--h) * 0.12);
  }
  .vessel[data-unknown]::before,
  .vessel[data-unknown] .battery i {
    display: none;
  }
  .wire {
    position: relative;
    height: 3px;
    overflow: hidden;
    background: color-mix(in srgb, var(--live) 30%, transparent);
    transition: background-color var(--hp-dur-state) var(--hp-ease-state);
  }
  .wire::after {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(
      to right,
      transparent calc(100% - 34px),
      var(--live) calc(100% - 8px),
      color-mix(in oklab, var(--live) 45%, white)
    );
    animation: run var(--pace) linear infinite;
  }
  .wire.out::after {
    animation-delay: calc(var(--pace) * -0.45);
  }
  @keyframes run {
    from {
      transform: translateX(-100%);
    }
    to {
      transform: translateX(36px);
    }
  }
  /* nothing comes in: the wire is dark, and broken */
  [data-from="battery"] .wire.in,
  [data-from="none"] .wire {
    background: linear-gradient(to right, var(--hp-second) 50%, transparent 0) 0 0 / 7px 100%;
    opacity: 0.5;
  }
  [data-from="battery"] .wire.in::after,
  [data-from="none"] .wire::after {
    content: none;
  }
  [data-from="battery"] .disc:first-child,
  [data-from="none"] .disc {
    background: var(--hp-rail);
  }
  [data-from="battery"] .disc:first-child svg,
  [data-from="none"] .disc svg {
    stroke: var(--hp-ink-2);
  }
  .path .amount {
    display: grid;
    min-width: 0;
    font-size: 15px;
    line-height: 20px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .path .amount .quiet {
    font-weight: 400;
  }
  .path > :nth-child(6) {
    grid-column: 1 / 3;
  }
  /* wider than the battery, and centred below it without pushing the wires away */
  .path > :nth-child(7) {
    grid-column: 3;
    justify-self: center;
    justify-content: center;
    justify-items: center;
    width: 0;
    margin-right: 5px;
  }
  .path > :nth-child(8) {
    grid-column: 4 / 6;
    justify-self: end;
    text-align: right;
  }
  .amount small {
    margin-left: 1px;
    color: var(--hp-ink-2);
    font-size: 12px;
    font-weight: 400;
  }
  .amount small.word {
    margin-left: 3px;
  }

  .alarm {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin: 16px var(--pad) 0;
    padding: 9px 12px;
    border-radius: 12px;
    background: color-mix(in srgb, var(--fill) 14%, transparent);
    font-size: 13px;
    line-height: 18px;
    overflow-wrap: anywhere;
  }
  .alarm .alert {
    margin-top: 2px;
  }

  dl {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: baseline;
    gap: 7px 20px;
    margin: 0;
    padding: 18px var(--pad) 0;
    font-size: 13px;
    line-height: 18px;
    font-variant-numeric: tabular-nums;
  }
  dt {
    font-size: 13px;
    line-height: 18px;
  }
  dd {
    margin: 0;
    text-align: end;
    overflow-wrap: anywhere;
  }
  ha-card::after {
    content: "";
    display: block;
    height: 20px;
  }
  .message {
    padding: 10px var(--pad) 0;
    color: var(--hp-ink-2);
    max-width: 46ch;
  }
  .away :is(.lead, .path) {
    color: var(--hp-ink-2);
  }
  .away .vessel {
    opacity: 0.5;
  }
  .away .vessel::before {
    opacity: 0;
  }

  @container (max-width: 359px) {
    .path {
      --disc: 40px;
      --wide: 50px;
      --high: 23px;
    }
  }
  @container (max-width: 279px) {
    .path {
      --disc: 34px;
      --wide: 34px;
      --high: 18px;
      --in: 2px;
    }
    .big {
      font-size: 48px;
      line-height: 52px;
    }
    .lasts {
      justify-items: start;
      padding-bottom: 4px;
    }
    .path .amount {
      font-size: 14px;
    }
  }
  /* no room for three beside each other: the battery's own goes below */
  @container (max-width: 239px) {
    .path > :nth-child(7) {
      grid-area: 3 / 1 / 4 / -1;
      justify-self: start;
      justify-items: start;
      width: auto;
      margin: 0;
    }
    .path > :nth-child(7):empty {
      display: none;
    }
  }
  @container (max-width: 199px) {
    .path {
      --disc: 28px;
      --wide: 23px;
      --high: 13px;
      --in: 1.5px;
    }
  }
  @media (forced-colors: active) {
    .wire,
    .wire::after {
      background: Highlight;
    }
    [data-from="battery"] .wire.in,
    [data-from="none"] .wire {
      background: GrayText;
    }
    .disc {
      border: 1px solid CanvasText;
    }
    .disc svg {
      stroke: CanvasText;
    }
  }
`, za, Ba = (e, t) => new Intl.NumberFormat(t, { maximumFractionDigits: 1 }).format(e), Va = {
	enabled: "On",
	disabled: "Off",
	muted: "Muted"
}, Ha = (e, t) => new Intl.NumberFormat(t, { maximumFractionDigits: 0 }).format(e), Ua = (e) => `${(3.4 - Math.round((e ?? 25) / 25) * 2 / 4).toFixed(1)}s`, Wa = O`<path d="M6 2v3M10 2v3M4 5h8v2.5a4 4 0 0 1-8 0zM8 11.5V14" />`, Ga = O`${Wa}<path d="M2.5 13.5 13.5 2.5" />`, Ka = O`<path d="M3 3h10v4H3zM3 9h10v4H3zM5.5 5h.01M5.5 11h.01" />`, qa = (e) => D`<span class="disc"><svg viewBox="0 0 16 16">${e}</svg></span>`, Ja = class extends Ln {
	constructor(...e) {
		super(...e), this.power = new Rt(() => this.requestUpdate()), this.hosts = [], this.connection = null, this.stopHosts = null, this.ticking = null;
	}
	static getConfigElement() {
		return document.createElement(nt);
	}
	static getStubConfig() {
		return {};
	}
	setConfig(e) {
		La(e), this.take(e);
	}
	getCardSize() {
		return 6;
	}
	getGridOptions() {
		return {
			columns: 6,
			min_columns: 4,
			rows: "auto"
		};
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.power.leave(), this.stopHosts?.(), this.stopHosts = null, this.tick(!1);
	}
	follow(e) {
		this.power.follow(e), this.stopHosts && e.connection === this.connection || (this.stopHosts?.(), this.connection = e.connection, this.stopHosts = _t(e.connection, { type: `${L}/subscribe_hosts` }, ({ hosts: e }) => {
			this.hosts = e, this.requestUpdate();
		}));
	}
	updated() {
		let e = this.power.unit(this.config?.ups);
		this.tick(this.isConnected && !!e && H(e).battery);
	}
	tick(e) {
		e !== !!this.ticking && (this.ticking && clearInterval(this.ticking), this.ticking = e ? setInterval(() => this.requestUpdate(), 3e4) : null);
	}
	render() {
		let { config: e } = this;
		if (!e) return A;
		let t = this.power.unit(e.ups);
		if (!t) return this.nothingToShow(e);
		let n = this.language, { level: r, text: i, battery: a } = H(t), o = r === "off", s = a && !o ? r : "ok", c = t.charge == null ? t.load == null ? null : {
			value: t.load,
			name: "Load"
		} : {
			value: t.charge,
			name: t.estimated ? "Battery, estimated" : "Battery"
		}, l = zt(t, n), u = a && t.since ? V(Math.max(0, Date.now() / 1e3 - t.since), n) : "", d = this.mains(t, a, o), f = this.load(t), p = t.battery_voltage == null ? null : {
			value: Ba(t.battery_voltage, n),
			unit: "V",
			name: "Battery"
		}, m = [];
		t.output != null && m.push(["Output", `${Ha(t.output, n)} V`]), t.beeper && m.push(["Beeper", Va[t.beeper] ?? t.beeper]);
		let h = t.feeds.flatMap((e) => this.hosts.find((t) => t.id === e)?.name ?? []);
		e.feeds !== !1 && h.length && m.push(["Feeds", h.join(", ")]);
		let g = !!c || !!l || !!p || t.voltage != null || t.watts != null, _ = (e) => e ? `${e.name} ${e.value} ${e.unit ?? ""}` : "", v = [
			i,
			c && `${c.name} ${z(c.value, n)}%`,
			l && `${a ? "Time left" : "Would last"} ${l}`,
			u && `On battery for ${u}`,
			...g ? [
				_(d),
				_(p),
				_(f)
			] : [],
			t.alarm && `Alarm: ${t.alarm}`
		].filter(Boolean), y = o ? "none" : a ? "battery" : "mains";
		return D`<ha-card class=${o ? "away" : ""}>
      <header>
        <div>
          <h2 class="clip">${e.name || t.name}</h2>
          ${t.model ? D`<div class="quiet clip">${t.model}</div>` : A}
        </div>
        <div class="state" data-level=${o ? A : r}><bdi>${i}</bdi></div>
      </header>
      <div role="group" aria-label=${v.join(", ")}>
        ${c || l ? D`<div class="lead" aria-hidden="true">
                ${c ? D`<div>
                        <div class="quiet name">${c.name}</div>
                        <div class="big">
                          <hp-number .text=${z(c.value, n)} .value=${c.value}></hp-number
                          ><small>%</small>
                        </div>
                      </div>` : A}
                ${l ? this.lasts(l, u, a) : A}
              </div>` : A}
        ${g ? D`<div
                class="path"
                aria-hidden="true"
                data-from=${y}
                data-fill=${s}
                style="--pace:${Ua(t.load)};--v:${((t.charge ?? 0) / 100).toFixed(3)}"
              >
                ${qa(a ? Ga : Wa)}<i class="wire in"></i>
                <span class="vessel" ?data-unknown=${t.charge == null}
                  >${$n((t.charge ?? 0) / 100, s)}</span
                >
                <i class="wire out"></i>${qa(Ka)}
                ${this.amount(d)}${this.amount(p)}${this.amount(f)}
              </div>` : A}
        ${t.alarm ? D`<div class="alarm" aria-hidden="true" data-fill="warning">
                <svg class="alert" viewBox="0 0 16 16">
                  <path d="M8 1.75 14.75 13.75h-13.5z" />
                  <path class="bang" d="M8 6.25v3.5 M8 11.6v.01" />
                </svg>
                <bdi>${t.alarm}</bdi>
              </div>` : A}
        ${!g && !t.alarm ? D`<div class="message" role="status">
                ${t.status ? "This unit tells nothing about its battery." : "The NUT integration has no reading from this unit right now."}
              </div>` : A}
      </div>
      ${m.length ? D`<dl>
              ${m.map(([e, t]) => D`<dt class="quiet">${e}</dt>
                    <dd>${t}</dd>`)}
            </dl>` : A}
    </ha-card>`;
	}
	lasts(e, t, n) {
		let r = e.startsWith("about "), [i, ...a] = e.replace(/^about /, "").split(" ");
		return D`<div class="lasts">
      <div class="quiet name">${n ? "Time left" : "Would last"}</div>
      <div class="time">${r ? "~" : ""}${i}<small>${a.join(" ")}</small></div>
      ${t ? D`<div class="quiet">On battery for ${t}</div>` : A}
    </div>`;
	}
	mains(e, t, n) {
		let r = this.language;
		if (t) return {
			value: "Out",
			name: "Mains"
		};
		let i = e.frequency == null ? "Mains" : `Mains, ${Ha(e.frequency, r)} Hz`;
		return e.voltage == null ? {
			value: n ? "–" : "On",
			name: i
		} : {
			value: Ha(e.voltage, r),
			unit: "V",
			name: i
		};
	}
	load(e) {
		let t = this.language, n = e.load == null ? "" : z(e.load, t);
		return e.watts == null ? n ? {
			value: n,
			unit: "%",
			name: "Load"
		} : {
			value: "",
			name: "Load"
		} : {
			value: Ha(e.watts, t),
			unit: "W",
			name: n ? `Load, ${n}%` : "Load"
		};
	}
	amount(e) {
		if (!e) return D`<span></span>`;
		let t = e.unit ? D`<small class=${e.unit === "%" ? "" : "word"}>${e.unit}</small>` : "";
		return D`<span class="amount"
      ><span>${e.value}${t}</span><span class="quiet">${e.name}</span></span
    >`;
	}
	nothingToShow(e) {
		let { units: t, missing: n } = this.power, r = n ? "Host Pulse isn't set up. Add a machine under Settings, Devices & services." : t ? t.length ? e.ups ? "This UPS is gone. Pick another one in this card's settings." : "Pick a UPS in this card's settings." : "No UPS yet. Add yours with the NUT integration, under Settings, Devices & services." : "Looking for your UPS";
		return D`<ha-card>
      <header><h2>${e.name || "UPS"}</h2></header>
      <div class="message" role="status">${r}</div>
    </ha-card>`;
	}
};
za = Ja, za.styles = [rr, Ra];
// src/card/ups-editor.ts
var Ya = {
	ups: "UPS",
	name: "Name",
	feeds: "Say which machines it feeds",
	color: "Colour"
}, Xa = {
	ups: "The units of the NUT integration. Left empty while there is only one, that one.",
	name: "Left empty, the unit's own name.",
	feeds: "A machine is linked to its UPS in the machine's own settings, under Devices & services."
}, Za = class extends N {
	constructor(...e) {
		super(...e), this.ready = !1, this.power = new Rt(() => this.requestUpdate());
	}
	setConfig(e) {
		this.config = e;
	}
	connectedCallback() {
		super.connectedCallback(), ai().then(() => this.ready = !0), this.requestUpdate();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.power.leave();
	}
	willUpdate() {
		this.hass && this.config && this.isConnected && this.power.follow(this.hass);
	}
	schema(e) {
		let t = this.power.units ?? [], n = t.map((e) => ({
			value: e.id,
			label: e.name
		}));
		return e.ups && !t.some((t) => t.id === e.ups) && n.push({
			value: e.ups,
			label: e.ups
		}), [
			{
				name: "ups",
				selector: { select: {
					mode: "dropdown",
					options: n
				} }
			},
			{
				name: "name",
				selector: { text: {} }
			},
			{
				name: "",
				type: "grid",
				schema: [{
					name: "color",
					selector: { ui_color: {} }
				}, {
					name: "feeds",
					selector: { boolean: {} }
				}]
			}
		];
	}
	changed(e) {
		e.stopPropagation(), this.config = Z({ ...e.detail.value }, { feeds: !0 }), ci(this, this.config);
	}
	render() {
		if (!this.hass || !this.config || !this.ready) return A;
		let { config: e } = this;
		return D`<ha-form
      .hass=${this.hass}
      .data=${{
			feeds: !0,
			...Z({ ...e })
		}}
      .schema=${this.schema(e)}
      .computeLabel=${(e) => Ya[e.name] ?? e.name}
      .computeHelper=${(e) => Xa[e.name]}
      @value-changed=${this.changed}
    ></ha-form>`;
	}
};
q([P({ attribute: !1 })], Za.prototype, "hass", void 0), q([F()], Za.prototype, "config", void 0), q([F()], Za.prototype, "ready", void 0);
// src/motion/roll.ts
var Qa = (e) => e.replace(/\d/g, "#");
function $a(e, t, n = 1, r = !1) {
	let i = e.dataset.t;
	if (i === t) return;
	if (e.dataset.t = t, i == null || r || typeof e.animate != "function") {
		e.textContent = t;
		return;
	}
	let a = (e, t) => {
		let n = document.createElement("span");
		return e && (n.className = e), n.textContent = t, n;
	}, o = (e, t, r, i) => {
		e.setAttribute("aria-hidden", "true"), e.animate([{
			transform: "translateY(0)",
			opacity: 1,
			filter: "blur(0)"
		}, {
			transform: `translateY(${-n * i}%)`,
			opacity: 0,
			filter: "blur(2px)"
		}], {
			duration: r,
			delay: t,
			easing: Mn("roll"),
			fill: "forwards"
		}).finished.then(() => e.remove(), () => void 0);
	}, s = (e, t, r) => {
		e.animate([{
			transform: `translateY(${n * r}%)`,
			opacity: 0,
			filter: "blur(2px)"
		}, {
			transform: "translateY(0)",
			opacity: 1,
			filter: "blur(0)"
		}], {
			duration: An.roll.ms,
			delay: t,
			easing: Mn("roll"),
			fill: "backwards"
		});
	}, c = e.offsetWidth;
	if (e.textContent = "", Qa(i) !== Qa(t)) {
		let n = a("slot", ""), r = a(null, t), l = a("old", i);
		n.append(r, l), e.append(n), o(l, 0, 180, 45), s(r, 40, 45);
		let u = e.offsetWidth;
		c !== u && n.animate([{ width: `${c}px` }, { width: `${u}px` }], {
			duration: An.roll.ms,
			easing: Mn("roll")
		});
		return;
	}
	let l = [...i], u = [...t], d = l.length - u.length;
	u.forEach((t, n) => {
		let r = l[n + d];
		if (r === t) {
			e.append(t);
			return;
		}
		let i = a("slot", ""), c = a(null, t);
		i.append(c);
		let f = (u.length - 1 - n) * 25;
		if (r != null && r.trim()) {
			let e = a("old", r);
			i.append(e), o(e, f, 200, 60);
		}
		s(c, f, 60), e.append(i);
	});
}
// src/card/number.ts
var eo, to = class extends N {
	constructor(...e) {
		super(...e), this.text = "", this.value = 0, this.quick = !1, this.jump = !1, this.last = 0;
	}
	render() {
		return D`<span id="digits" aria-hidden="true"></span><span class="said">${this.text}</span>`;
	}
	updated() {
		let e = this.renderRoot.querySelector("#digits"), t = K() || this.jump || this.quick;
		$a(e, this.text, this.value >= this.last ? 1 : -1, t), this.toggleAttribute("one", this.text.startsWith("1")), this.jump = !1, this.last = this.value;
	}
};
eo = to, eo.styles = o`
    :host {
      display: inline-block;
      white-space: pre;
      /* digits run left to right, also where the page doesn't */
      direction: ltr;
      unicode-bidi: isolate;
      /* digits on the move stay within their line */
      clip-path: inset(0 -4px);
      font-variant-numeric: tabular-nums;
    }
    .slot {
      display: inline-block;
      position: relative;
    }
    .slot > span {
      display: inline-block;
    }
    .old {
      position: absolute;
      top: 0;
      left: 0;
    }
    .said {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
  `, q([P()], to.prototype, "text", void 0), q([P({ type: Number })], to.prototype, "value", void 0), q([P({ type: Boolean })], to.prototype, "quick", void 0);
// src/ha/announce.ts
function no(e, t, n) {
	window.customCards ??= [], window.customCards.some((t) => t.type === e) || window.customCards.push({
		type: e,
		name: t,
		description: n
	});
}
// src/ha/define.ts
function $(e, t) {
	let n = () => {
		customElements.get(e) || customElements.define(e, t);
	};
	n();
	let r = customElements, i = () => {
		customElements !== r && n();
	};
	for (let e of [
		0,
		100,
		500,
		2e3,
		5e3
	]) setTimeout(i, e);
}
$("hp-number", to), $("hp-flow", Q), $(qe, Or), $(Je, mi), $(Ye, la), $(Xe, fa), $(Ze, ii), $(Qe, di), $($e, $i), $(et, na), $(tt, Ja), $(nt, Za), no(qe, rt, "Live vitals of a machine that runs Glances"), no(Ye, `${rt} Fleet`, "All your machines at a glance, trouble first"), no(Ze, `${rt} Containers`, "Your containers, also the ones that stopped"), no($e, `${rt} Events`, "What happened to your machines, day by day"), no(tt, `${rt} UPS`, "A UPS from the NUT integration, and the machines it feeds");
