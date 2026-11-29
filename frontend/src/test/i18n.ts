import i18next from "i18next";
import type { Translate } from "@/lib/i18n";

function echoKey(key: string, _defaultValue?: string, options?: Record<string, unknown>) {
  return options && Object.keys(options).length > 0 ? `${key}:${JSON.stringify(options)}` : key;
}

const echo = i18next.createInstance();
void echo.init({ lng: "echo", resources: {}, initAsync: false, parseMissingKeyHandler: echoKey });

export const t: Translate = echo.t;
