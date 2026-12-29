export type DateTimeOptions = {
    [K in keyof Intl.DateTimeFormatOptions]?: Intl.DateTimeFormatOptions[K] | null | "none" | "hide";
} & { style?: "numeric" | "2-digit"; invalidDate?: string };

export interface InflectOptions {
    decimal?: number | [number, number];
    noZero?: boolean;
    noNaN?: boolean;
    noInfinity?: boolean;
    noBS?: boolean;
    nanSymbol?: string;
    infinitySymbol?: string;
}

export interface LocaleOptions {
    id: string;
    inflectSelector?: (number: number, pattern: string[]) => string | undefined;
    numberPlaceholder?: string;
    nanSymbol?: string;
    nanSelect?: number;
    infinitySymbol?: string;
    infinitySelect?: number;
    invalidDate?: string;
}

export type LocaleInput = string | Locale | LocaleOptions;
export type PhraseFilter = (phraseId: string) => boolean;
export type TranslationCollector = Record<string, string>;

export interface LexiconOptions {
    locales?: readonly LocaleInput[];
    translations?: Record<string, (string | null | undefined)[]> | null;
    parent?: Lexicon | null;
    dateOptions?: DateTimeOptions;
    SayClass?: typeof Say;
}

export type LexiconExtendOptions = Pick<LexiconOptions, "locales" | "translations" | "dateOptions">;

export class Locale {
    static makeLocalesIndex(locales?: readonly (string | { id: string })[]): Record<string, number>;
    static normalize(rawLocale: LocaleInput, resolveById?: (localeId: string) => Locale | undefined): Locale;
    static normalizeAll(locales?: readonly LocaleInput[], resolveById?: (localeId: string) => Locale | undefined, freeze?: boolean): readonly Locale[];
    constructor(options: LocaleOptions);
    readonly id: string;
    readonly inflectSelector: NonNullable<LocaleOptions["inflectSelector"]>;
    readonly numberPlaceholder: string;
    readonly nanSymbol: string;
    readonly nanSelect: number;
    readonly infinitySymbol: string;
    readonly infinitySelect: number;
    readonly invalidDate: string;
    readonly cachedPatterns: Map<string, string[]>;
    toString(): string;
    inflect(str: string, num: number, opt?: InflectOptions): string;
    extend(options: Partial<LocaleOptions>): Locale;
}

export interface Say {
    (phraseId: string): string;
}
export class Say extends Function {
    constructor(lexicon: Lexicon, locale: Locale, dateOptions?: DateTimeOptions);
    readonly lexicon: Lexicon;
    readonly locale: Locale;
    readonly dateOptions: Readonly<DateTimeOptions>;
    has(phraseId: string): boolean;
    or(phraseId: string, fallback: string): string;
    num(phraseId: string, num: number, opt?: InflectOptions): string;
    date(value?: Date | number | string, opt?: DateTimeOptions): string;
    dateTime(value?: Date | number | string, opt?: DateTimeOptions): string;
    time(value?: Date | number | string, opt?: DateTimeOptions): string;
    all(text: string): string;
    random(filter: PhraseFilter, fallback?: string): string;
}

export class Lexicon {
    constructor(options?: LexiconOptions);
    readonly locales: readonly Locale[];
    readonly localeIndex: Record<string, number>;
    readonly translations: Record<string, (string | null | undefined)[]>;
    readonly dateOptions: Readonly<DateTimeOptions>;
    readonly parent: Lexicon | null;
    readonly siblings: Lexicon[];
    lookupSelf(localeId: string, phraseId: string): string | undefined;
    lookupSiblings(localeId: string, phraseId: string, seen?: WeakSet<object>): string | undefined;
    lookupParent(localeId: string, phraseId: string, seen?: WeakSet<object>): string | undefined;
    lookup(localeId: string, phraseId: string, seen?: WeakSet<object>): string | undefined;
    collectSelf(localeId: string, filter: PhraseFilter, collector?: TranslationCollector): TranslationCollector;
    collectSiblings(localeId: string, filter: PhraseFilter, collector?: TranslationCollector, seen?: WeakSet<object>): TranslationCollector;
    collectParent(localeId: string, filter: PhraseFilter, collector?: TranslationCollector, seen?: WeakSet<object>): TranslationCollector | undefined;
    collect(localeId: string, filter: PhraseFilter, collector?: TranslationCollector, seen?: WeakSet<object>): TranslationCollector;
    resolveLocaleSelf(localeId: string): Locale | undefined;
    resolveLocaleParent(localeId: string, seen?: WeakSet<object>): Locale | undefined;
    resolveLocaleSiblings(localeId: string, seen?: WeakSet<object>): Locale | undefined;
    resolveLocale(localeId: string, throwError?: true, seen?: WeakSet<object>): Locale;
    resolveLocale(localeId: string, throwError: false, seen?: WeakSet<object>): Locale | undefined;
    extend(options?: LexiconExtendOptions): Lexicon;
    addSibling(sibling: Lexicon): this;
    select(localeId: string): Say;
}

export default Lexicon;
