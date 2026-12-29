import { solids } from "@randajan/props";


export class Say extends Function {
    constructor(lexicon, locale, dateOptions={}) {
        super();

        const _say = (phraseId) => _say.or(phraseId, `{${phraseId}}`);

        solids(_say, {lexicon, locale, dateOptions:Object.freeze(dateOptions)});

        return Object.setPrototypeOf(_say, new.target.prototype);
    }

    has(phraseId) {
        const { lexicon, locale } = this;
        return lexicon.lookup(locale.id, phraseId) != null;
    }

    or(phraseId, fallback) {
        const { lexicon, locale } = this;
        return lexicon.lookup(locale.id, phraseId) ?? fallback;
    }

    num(phraseId, num, opt={}) {
        const { locale } = this;
        const phrase = this.or(phraseId, `{{#} ${phraseId}}`);
        return locale.inflect(phrase, num, opt);
    }

    date(value=Date.now(), opt={}) {
        const { lexicon, locale, dateOptions } = this;
        return locale._formatDate(value, {...lexicon.dateOptions, ...dateOptions, ...opt}, "Date");
    }

    dateTime(value=Date.now(), opt={}) {
        const { lexicon, locale, dateOptions } = this;
        return locale._formatDate(value, {...lexicon.dateOptions, ...dateOptions, ...opt});
    }

    time(value=Date.now(), opt={}) {
        const { lexicon, locale, dateOptions } = this;
        return locale._formatDate(value, {...lexicon.dateOptions, ...dateOptions, ...opt}, "Time");
    }

    all(text) {
        return String(text ?? "").replace(/\p{L}+/gu, this);
    }

    random(filter, fallback="") {
        const { lexicon, locale } = this;
        const c = lexicon.collect(locale.id, filter);
        const list = [...Object.values(c)];
        const l = list.length;
        if (!l) { return fallback; }
        const n = Math.floor(Math.random() * l);
        return list[n];
    }
}
