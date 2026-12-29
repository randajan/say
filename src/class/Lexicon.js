import { solids } from "@randajan/props";
import { Locale } from "./Locale";
import { Say } from "./Say";


export class Lexicon {


    #SayClass = Say;

    constructor({
        locales = [],
        translations = {},
        parent = null,
        dateOptions = {},
        SayClass=Say
    } = {}) {

        const siblings = [];
        locales = Locale.normalizeAll(locales, (localeId) => parent?.resolveLocale(localeId, false));
        translations = translations ?? {};

        solids(this, {
            locales,
            localeIndex: Locale.makeLocalesIndex(locales),
            translations,
            dateOptions:Object.freeze(dateOptions),
            parent,
            siblings
        });

        if (typeof SayClass !== "function" || (SayClass !== Say && !(SayClass.prototype instanceof Say))) {
            throw new TypeError("SayClass must be Say or a subclass of Say");
        }
        this.#SayClass = SayClass;
    }

    lookupSelf(localeId, phraseId) {
        const i = this.localeIndex[localeId];
        if (i == null) { return; }
        const arr = this.translations?.[phraseId];
        if (!Array.isArray(arr)) { return; }
        return arr[i];
    }

    lookupSiblings(localeId, phraseId, seen=new WeakSet()) {
        const { siblings } = this;
        if (!siblings.length) { return; }
        for (const sibling of siblings) {
            const r = sibling.lookup(localeId, phraseId, seen);
            if (r != null) { return r; }
        }
    }

    lookupParent(localeId, phraseId, seen=new WeakSet()) {
        const { parent } = this;
        return parent?.lookup(localeId, phraseId, seen);
    }

    lookup(localeId, phraseId, seen=new WeakSet()) {
        if (seen.has(this)) { return; } else { seen.add(this); }

        const vh = this.lookupSelf(localeId, phraseId);
        if (vh != null) { return vh; }

        const vb = this.lookupSiblings(localeId, phraseId, seen);
        if (vb != null) { return vb; }

        const vp = this.lookupParent(localeId, phraseId, seen);
        if (vp != null) { return vp; }
    }

    collectSelf(localeId, filter, collector={}) {
        const i = this.localeIndex[localeId];
        if (i == null) { return collector; }

        for (const key in this.translations) {
            if (Object.hasOwn(collector, key)) { continue; }
            if (!filter(key)) { continue; }
            const arr = this.translations[key];
            if (!Array.isArray(arr) || arr[i] == null) { continue; }
            collector[key] = arr[i];
        }

        return collector;
    }

    collectSiblings(localeId, filter, collector={}, seen=new WeakSet()) {
        const { siblings } = this;
        if (!siblings.length) { return collector; }
        for (const sibling of siblings) {
            collector = sibling.collect(localeId, filter, collector, seen);
        }
        return collector;
    }

    collectParent(localeId, filter, collector={}, seen=new WeakSet()) {
        const { parent } = this;
        return parent?.collect(localeId, filter, collector, seen);
    }

    collect(localeId, filter, collector={}, seen=new WeakSet()) {
        if (seen.has(this)) { return collector; }
        seen.add(this);

        this.collectSelf(localeId, filter, collector);
        this.collectSiblings(localeId, filter, collector, seen);
        this.collectParent(localeId, filter, collector, seen);

        return collector;
    }

    resolveLocaleSelf(localeId) {
        const i = this.localeIndex[localeId];
        if (i == null) { return; }
        return this.locales[i];
    }

    resolveLocaleParent(localeId, seen=new WeakSet()) {
        const { parent } = this;
        return parent?.resolveLocale(localeId, false, seen);
    }

    resolveLocaleSiblings(localeId, seen=new WeakSet()) {
        const { siblings } = this;
        if (!siblings.length) { return; }
        for (const sibling of siblings) {
            const r = sibling.resolveLocale(localeId, false, seen);
            if (r) { return r; }
        }
    }

    resolveLocale(localeId, throwError=true, seen=new WeakSet()) {
        if (seen.has(this)) { return; } else { seen.add(this); }

        const vh = this.resolveLocaleSelf(localeId);
        if (vh) { return vh; }

        const vp = this.resolveLocaleParent(localeId, seen);
        if (vp) { return vp; }

        const vb = this.resolveLocaleSiblings(localeId, seen);
        if (vb) { return vb; }

        if (!throwError) { return; }
        throw new Error(`Locale '${localeId}' not found.`);
    }

    extend({ locales, translations, dateOptions} = {}) {
        if (!locales) { locales = this.locales; }
        if (!dateOptions) { dateOptions = this.dateOptions; }
        const SayClass = this.#SayClass;
        const Lexicon = this.constructor;
        return new Lexicon({locales, translations, dateOptions, parent:this, SayClass});
    }
    
    addSibling(sibling) {
        if (sibling === this) {
            throw new Error(`Lexicon.addSibling(sibling) can't accept itself`);
        }
        if (sibling === this.parent) {
            throw new Error(`Lexicon.addSibling(sibling) can't accept own parent`);
        }
        if (!(sibling instanceof Lexicon)) {
            throw new Error(`Lexicon.addSibling(sibling) must by instanceof Lexicon()`);
        }
        this.siblings.push(sibling);
        return this;
    }

    select(localeId) {
        return new this.#SayClass(this, this.resolveLocale(localeId));
    }

}
