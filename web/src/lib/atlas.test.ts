import { describe, expect, it } from "vitest";
import { displayAtlasScore, displayWeights, rankBy, type Ranking, type Model } from "./atlas";
import rankingJson from "../../public/data/atlas/ranking.json";
import modelJson from "../../public/data/atlas/model.json";

const ranking = rankingJson as Ranking;
const model = modelJson as unknown as Model;
const domains = Object.fromEntries(model.indicators.map(i => [i.key, i.domain]));

describe("독자 가중치 시뮬레이터", () => {
  it("표시 가중치는 항상 100.0이고 입력 정밀도는 보존한다", () => {
    for (const input of [{a: 1, b: 1, c: 1}, ranking.presets.atlas.w, {a: 0.00001, b: 0.99999}]) {
      const original = {...input};
      expect(Object.values(displayWeights(input)).reduce((s,v)=>s+Math.round(v*10),0)).toBe(1000);
      expect(input).toEqual(original);
    }
    expect(displayWeights({a:0,b:0})).toEqual({a:0,b:0});
  });
  it("기본 가중치가 모든 대학의 CONSENSUS 순위와 점수를 복원한다", () => {
    const rows = rankBy(ranking.univ, ranking.presets.atlas.w, domains);
    expect(rows).toHaveLength(ranking.n);
    for (const row of rows) {
      expect(row.rank).toBe(row.u.rank);
      expect(Math.abs((row.s as number) - row.u.score)).toBeLessThan(0.006);
      expect(displayAtlasScore(row.s as number)).toBe(displayAtlasScore(row.u.score));
    }
  });
  it("모든 가중치가 0이면 순위를 만들지 않는다", () => {
    expect(rankBy(ranking.univ, { research: 0 })).toEqual([]);
  });
  it("다른 가중치의 결과도 평균 50·표준편차 10 척도다", () => {
    const rows = rankBy(ranking.univ, { education: 1 }, domains);
    const mean = rows.reduce((sum, row) => sum + (row.s as number), 0) / rows.length;
    const sd = Math.sqrt(rows.reduce((sum, row) => sum + ((row.s as number) - mean) ** 2, 0) / rows.length);
    expect(mean).toBeCloseTo(50, 8);
    expect(sd).toBeCloseTo(10, 8);
    expect(rows.map(row => row.u.unit)).not.toEqual(ranking.univ.map(u => u.unit));
  });
  it("사용하는 영역의 결측값을 0점으로 채우지 않는다", () => {
    const unavailable = { ...ranking.univ[0], domains: { ...ranking.univ[0].domains, value: null } };
    expect(rankBy([unavailable], { value: 1 })).toEqual([]);
  });
  it("동점 다음 순위는 1,2,2,4 방식을 따른다", () => {
    const sample = [80, 70, 70, 50].map((value, i) => ({ ...ranking.univ[0], unit: String(i), domains: { research: value } }));
    expect(rankBy(sample, { research: 1 }).map(row => row.rank)).toEqual([1, 2, 2, 4]);
  });
});
