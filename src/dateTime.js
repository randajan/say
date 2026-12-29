
const formatRem = {
    Date: ["hour", "minute", "second", "dayPeriod"],
    Time: ["weekday", "era", "year", "month", "day"],
};


const formatStyles = {
    numeric: {
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
        second: "numeric"
    },

    "2-digit": {
        year: "2-digit",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    }
};

export const formatDateTime = (date, localeId, formatOpt={}, formatMethod="")=>{
    const { style="numeric", ...passOpt } = formatOpt;

    if (style !== "numeric" && style !== "2-digit") {
        throw new TypeError(`style must be 'numeric' or '2-digit'`);
    }

    if (formatMethod !== "" && formatMethod !== "Time" && formatMethod !== "Date") {
        throw new TypeError(`formatMethod must be 'Date' or 'Time'`);
    }

    const def = formatStyles[style];

    const opt = {...def, ...passOpt};

    for (let i in opt) {
        if (opt[i] == null || opt[i] == "none" || opt[i] == "hide") { delete opt[i]; }
    }

    const rems = formatRem[formatMethod];
    if (rems) {
        for (const rem of rems) { delete opt[rem]; }
    }

    return date[`toLocale${formatMethod}String`](localeId, opt);
}
