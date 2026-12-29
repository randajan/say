import { solids } from "@randajan/props";
import { formatDecimalCfg, numFormat, toDate } from "../tools";
import { formatDateTime } from "../dateTime";

const _patternRegex = /\[.+\]/;
const _defaultInflectSelector = (() => {});



export class Locale {
    static makeLocalesIndex(locales = []) {
        const idx = {};
        for (let i = 0; i < locales.length; i++) {
            const item = locales[i];
            const id = typeof item === "string" ? item : item?.id;

            if (typeof id !== "string" || !id) {
                throw new TypeError(`Locale at index ${i} must have non-empty string 'id'.`);
            }
            if (idx[id] != null) {
                throw new Error(`Duplicate locale '${id}'.`);
            }
            idx[id] = i;
        }
        return idx;
    }

    static normalize(rawLocale, resolveById) {
        if (rawLocale instanceof Locale) { return rawLocale; }

        if (typeof rawLocale === "string") {
            return resolveById?.(rawLocale) ?? new Locale({ id: rawLocale });
        }

        if (rawLocale && typeof rawLocale === "object") {
            const locale = new Locale(rawLocale);
            if (typeof locale.id !== "string" || !locale.id) {
                throw new TypeError(`Locale object must contain non-empty string 'id'.`);
            }
            return locale;
        }

        throw new TypeError(`Locale must be string, Locale instance, or object, got '${rawLocale}'`);
    }

    static normalizeAll(locales = [], resolveById, freeze=true) {
        const arr = (locales ?? []).map((rawLocale) => Locale.normalize(rawLocale, resolveById));
        return freeze ? Object.freeze(arr) : arr;
    }

    constructor({
        id,
        inflectSelector = _defaultInflectSelector,
        numberPlaceholder = "{#}",
        nanSymbol = "?",
        nanSelect = 0,
        infinitySymbol = "\u221E",
        infinitySelect = 0,
        invalidDate = "?",
    } = {}) {
        solids(this, {
            id,
            inflectSelector,
            numberPlaceholder,
            nanSymbol,
            nanSelect,
            infinitySymbol,
            infinitySelect,
            invalidDate,
            cachedPatterns: new Map()
        });
    }

    toString() {
        return this.id;
    }

    _parsePattern(pattern) {
        return pattern.slice(1, -1).split("|");
    }

    _matchPattern(str) {
        const raw = (str.match(_patternRegex) || [])[0];
        if (!raw) { return {}; }

        const cache = this.cachedPatterns;
        let parsed = cache.get(raw);
        if (!parsed) { cache.set(raw, parsed = this._parsePattern(raw)); }

        return { raw, parsed };
    }

    _applyInflect(str, numStr, patternRaw, inflected) {
        const { numberPlaceholder } = this;
        if (patternRaw) { str = str.replace(patternRaw, inflected ?? ""); }
        return str.replace(numberPlaceholder, numStr);
    }

    _inflectByNum(str, numStr, number) {
        const p = this._matchPattern(str);
        if (p.parsed) { p.inflected = this.inflectSelector(number, p.parsed); }
        return this._applyInflect(str, numStr, p.raw, p.inflected);
    }

    _inflectDirect(str, numStr, selectKey) {
        const p = this._matchPattern(str);
        if (p.parsed) { p.inflected = p.parsed[selectKey]; }
        return this._applyInflect(str, numStr, p.raw, p.inflected);
    }

    _formatDate(value, opt, formatMethod="") {
        if (!opt || typeof opt !== "object") { opt = {}; }

        const date = toDate(value);
        if (Number.isNaN(date.getTime())) { return opt.invalidDate ?? this.invalidDate; }

        const { invalidDate, ...formatOpt } = opt;
        return formatDateTime(date, this.id, { ...this.dateOptions, ...formatOpt }, formatMethod);
    }

    inflect(str, num, opt = {}) {
        const { id, nanSelect, infinitySelect } = this;
        const { decimal, noZero, noNaN, noInfinity, noBS } = opt;

        const nanSymbol = opt.nanSymbol ?? this.nanSymbol;
        const infinitySymbol = opt.infinitySymbol ?? this.infinitySymbol;

        num = Number(num);

        if (Number.isNaN(num)) {
            if (!nanSymbol || noBS || noNaN) { return ""; }
            return this._inflectDirect(str, nanSymbol, nanSelect);
        }
        if (!Number.isFinite(num)) {
            if (!infinitySymbol || noBS || noInfinity) { return ""; }
            return this._inflectDirect(str, infinitySymbol, infinitySelect);
        }

        const decCfg = formatDecimalCfg(decimal);

        const n = numFormat(num, decCfg.maximumFractionDigits);
        if ((noZero || noBS) && n === 0) { return ""; }

        const nStr = n.toLocaleString(id, decCfg);
        return this._inflectByNum(str, nStr, n);
    }

    extend({
        id,
        inflectSelector,
        numberPlaceholder,
        nanSymbol,
        nanSelect,
        infinitySymbol,
        infinitySelect,
        invalidDate,
    }) {
        return new Locale({
            id:id || this.id,
            inflectSelector:inflectSelector || this.inflectSelector,
            numberPlaceholder:numberPlaceholder || this.numberPlaceholder,
            nanSymbol:nanSymbol || this.nanSymbol,
            nanSelect:nanSelect || this.nanSelect,
            infinitySymbol: infinitySymbol || this.infinitySymbol,
            infinitySelect: infinitySelect || this.infinitySelect,
            invalidDate: invalidDate || this.invalidDate
        });
    }
}
