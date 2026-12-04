import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { localizedTo, translate } from "./i18n";
import english from "./en.json";

describe("bilingual presentation", () => {
  it("preserves the original Korean messages and interpolation", () => {
    expect(translate("ko", "전체 {0}곳 보기", 153)).toBe("전체 153곳 보기");
    expect(translate("ko", "포항공과대학교")).toBe("포항공과대학교");
  });
  it("translates university names and complete messages", () => {
    expect(translate("en", "포항공과대학교")).toMatch(/Pohang/i);
    expect(translate("en", "전체 {0}곳 보기", 153)).toBe("Show all 153 universities");
  });
  it("retains every interpolation placeholder in the catalog", () => {
    const placeholders = (text: string) => [...new Set(text.match(/\{\d+\}/g) ?? [])].sort();
    for (const [source, target] of Object.entries(english)) expect(placeholders(target), source).toEqual(placeholders(source));
  });
  it("does not mutate numerical values or input data", () => {
    const data = { score: 87.55, weights: [0.123456789, 0], name: "포항공과대학교" };
    const output = translate("en", data);
    expect(output.score).toBe(data.score);
    expect(output.weights).toEqual(data.weights);
    expect(output.name).toMatch(/Pohang/i);
    expect(data.name).toBe("포항공과대학교");
  });
  it("leaves React elements intact", () => {
    const element = createElement("strong", null, "153");
    expect(translate("en", element)).toBe(element);
  });
  it("retains page and type filters when switching languages", () => {
    expect(localizedTo("/?type=science", "en")).toEqual({ pathname: "/", search: "?type=science&lang=en" });
    expect(localizedTo("/?type=science&lang=en", "ko")).toEqual({ pathname: "/", search: "?type=science" });
    expect(localizedTo("/method", "en")).toEqual({ pathname: "/method", search: "?lang=en" });
  });
  it("uses lowercase databrew branding and translates redesigned UI keys", () => {
    for (const [key, value] of Object.entries(english)) {
      expect(value, key).not.toMatch(/DataBrew|DATABREW/);
    }
    expect(translate("en", "대한민국 대학 경쟁력")).toBe("Korean University Competitiveness");
    expect(translate("en", "상승 TOP 20")).toBe("Top 20 Gainers");
    expect(translate("en", "90% 신뢰 구간")).toBe("90% interval");
    expect(translate("en", "영역별 비중")).toBe("Domain share");
  });
});
