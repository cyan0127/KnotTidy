import { describe, expect, it } from "vitest";
import { LOCALES, dictionaries, type MessageKey } from "../src/i18n";

describe("locale dictionaries", () => {
  it("keeps complete key parity across all 6 languages", () => {
    expect(LOCALES).toEqual(["zh-CN", "en", "zh-TW", "ja", "ko", "es"]);
    const keys = Object.keys(dictionaries.en).sort() as MessageKey[];
    for (const locale of LOCALES) {
      expect(Object.keys(dictionaries[locale]).sort()).toEqual(keys);
      for (const key of keys) {
        expect(dictionaries[locale][key].length).toBeGreaterThan(0);
      }
    }
  });
});
