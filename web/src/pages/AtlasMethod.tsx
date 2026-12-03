import { useTranslation, Link } from "../lib/i18n";
import AtlasReproducibility from "../components/AtlasReproducibility";
import { Loading, Notes, PageHead, Section } from "../components/ui";
import { DOMAIN_KO, MODEL_KO, type Excluded, type Model, type Ranking } from "../lib/atlas";
import { useData } from "../lib/data";
import { AGENCY_LABEL } from "../lib/labels";
const ALL_DOM_KO: Record<string, string> = { ...DOMAIN_KO, reputation: "평판조사", awards: "교수·동문 수상", size: "규모 보정", industry: "산학협력" };
const f = (x: number, d = 1) => x.toLocaleString("ko-KR", { maximumFractionDigits: d, minimumFractionDigits: d });
export default function AtlasMethod() {
    const { tr } = useTranslation();
    const { data: M } = useData<Model>("atlas/model.json");
    const { data: R } = useData<Ranking>("atlas/ranking.json");
    const { data: E } = useData<Excluded>("atlas/excluded.json");
    if (!M || !R || !E)
        return <Loading />;
    const doms = Object.keys(M.weights.initial);
    const pc1 = M.pca.components[0];
    return (<div>
      <PageHead kicker="ATLAS METHOD" title={tr("ATLAS INDEX\uB294 \uC774\uB807\uAC8C \uB9CC\uB4E4\uC5C8\uB2E4")}>{tr("{0}\uB144 \uACF5\uC2DC \uAE30\uC900 {1}\uAC1C \uB300\uD559, {2}\uAC1C \uC9C0\uD45C, 5\uAC1C \uC601\uC5ED.", R.year, M.n_evaluated, M.indicators.length)}</PageHead>

      <AtlasReproducibility />

      <Section title={tr("1. \uAC00\uC911\uCE58: 5\uAC1C \uD3C9\uAC00\uAE30\uAD00\uC758 \uC9C0\uD45C \uAD6C\uC131\uC744 \uD1B5\uD569")}>
        <div className="scroll-x"><table className="data min-w-[640px]">
          <thead><tr><th>{tr("\uD3C9\uAC00 \uC601\uC5ED")}</th><th className="text-right">{tr("\uCD08\uAE30\uAC12(\uB300\uBD84\uB958)")}</th><th className="text-right">{tr("\uC138\uBD80 \uC9C0\uD45C \uC7AC\uBD84\uB958")}</th>{tr(Object.keys(M.weights.per_agency).map((a) => <th key={a} className="text-right">{tr(AGENCY_LABEL[a])}</th>))}<th className="text-right">{tr("ATLAS \uC801\uC6A9")}</th></tr></thead>
          <tbody>{tr(doms.map((d) => (<tr key={d}><td>{tr(ALL_DOM_KO[d])}</td><td className="num text-right">{tr(f(M.weights.initial[d], 2))}%</td><td className="num text-right">{tr(f(M.weights.reclassified_all[d] ?? 0, 2))}%</td>
              {tr(Object.values(M.weights.per_agency).map((w, i) => <td key={i} className="num text-right text-ink-soft">{tr(f(w[d] ?? 0))}</td>))}
              <td className="num text-right font-medium">{tr(M.weights.consensus_available[d] != null ? tr("{0}%", f(100 * M.weights.consensus_available[d], 1)) : "–")}</td></tr>)))}</tbody>
        </table></div>
        <Notes>
          <p>{tr("\uCD08\uAE30\uAC12\uC740 \uAC01 \uAE30\uAD00\uC774 \uBC1C\uD45C\uD55C \uB300\uBD84\uB958\uB97C \uAE30\uC900\uC73C\uB85C \uB0B8 \uAC12\uC785\uB2C8\uB2E4. \uC138\uBD80 \uC9C0\uD45C\uB97C \uD558\uB098\uC529 \uB2E4\uC2DC \uBD84\uB958\uD558\uBA74(\uC608: \uD55C\uACBD '\uC5F0\uAD6C\uC131\uACFC' \uC548\uC758 \uD3C9\uD310\uB3C4 8%\uC640 \uC0B0\uD559\uD611\uB825 10%, \uC911\uC559\uC77C\uBCF4 '\uAD50\uC218\uC5F0\uAD6C' \uC548\uC758 \uC0B0\uD559\uD611\uB825 20\uC810) \uC5F0\uAD6C\uC131\uACFC \uBE44\uC911\uC774 \uC904\uACE0 \uD3C9\uD310\u00B7\uC0B0\uD559\uD611\uB825 \uBE44\uC911\uC774 \uB298\uC5B4\uB0A9\uB2C8\uB2E4. \uAE30\uAD00\uB9C8\uB2E4 \uD569\uACC4\uB97C 100\uC73C\uB85C \uB9DE\uCD98 \uB4A4 5\uAC1C \uAE30\uAD00\uC5D0 \uAC19\uC740 \uBE44\uC911(1/5)\uC744 \uC8FC\uC5C8\uC2B5\uB2C8\uB2E4.")}</p>
          <p>{tr("ATLAS \uC801\uC6A9 \uC5F4\uC740 \uC790\uB8CC\uB97C \uD655\uBCF4\uD55C 5\uAC1C \uC601\uC5ED\uB9CC \uB0A8\uACA8 \uD569\uC774 100%\uAC00 \uB418\uB3C4\uB85D \uB2E4\uC2DC \uB098\uB208 \uAC12\uC785\uB2C8\uB2E4. \uD3C9\uD310\uC870\uC0AC\u00B7\uC218\uC0C1\u00B7\uC0B0\uD559\uD611\uB825\uC740 \uC790\uB8CC\uAC00 \uC5C6\uAC70\uB098 \uB300\uD559\uB9C8\uB2E4 \uACF5\uC2DC \uC5EC\uBD80\uAC00 \uB2EC\uB77C \uB123\uC9C0 \uC54A\uC558\uACE0, \uB2E4\uB978 \uC9C0\uD45C\uB85C \uB300\uC2E0\uD558\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.")}</p>
        </Notes>
      </Section>

      <Section title={tr("2. \uC9C0\uD45C")}>
        <div className="scroll-x"><table className="data min-w-[820px]">
          <thead><tr><th>{tr("\uC601\uC5ED")}</th><th>{tr("\uC9C0\uD45C")}</th><th className="text-right">{tr("\uC911\uC559\uAC12")}</th><th className="text-right">{tr("\uCD5C\uC18C\u2013\uCD5C\uB300")}</th><th className="text-right">{tr("\uC65C\uB3C4")}</th><th className="text-right">{tr("\uADF9\uB2E8\uAC12")}</th><th>{tr("\uBCC0\uD658")}</th><th className="text-right">VIF</th></tr></thead>
          <tbody>{tr(M.indicators.map((x) => (<tr key={x.key}><td className="text-[12px] text-ink-soft whitespace-nowrap">{tr(DOMAIN_KO[x.domain])}</td><td>{tr(x.ko)}{tr(x.dir < 0 && <span className="text-[11px] text-ink-muted">{tr(" (\uB0AE\uC744\uC218\uB85D \uC88B\uC74C)")}</span>)}</td>
              <td className="num text-right">{tr(f(x.desc.median, 2))}</td><td className="num text-right text-ink-soft">{tr(f(x.desc.min, 1))}–{tr(f(x.desc.max, 1))}</td>
              <td className="num text-right">{tr(f(x.desc.skew, 2))}</td><td className="num text-right">{tr(x.desc.outliers_iqr)}</td>
              <td className="text-[12px]">{tr("{0}\uC0C1\uD558\uC704 1% \uC708\uC800\uB77C\uC774\uC9D5 \u00B7 Z", x.log ? "로그 · " : "")}</td><td className={`num text-right ${x.vif > 5 ? "text-burgundy" : ""}`}>{tr(f(x.vif, 1))}</td></tr>)))}</tbody>
        </table></div>
        <h3 className="mt-5 font-bold text-navy text-[15px]">{tr("\uC4F0\uC9C0 \uC54A\uC740 \uC9C0\uD45C")}</h3>
        <ul className="mt-2 text-[14px] space-y-1">{tr(M.excluded_indicators.map((x) => <li key={x.name}><b>{tr(x.name)}</b> — <span className="text-ink-soft">{tr(x.reason)}</span></li>))}</ul>
        {tr(M.high_corr_pairs.length > 0 && <p className="mt-3 text-[13px] text-ink-soft">{tr("\uC2A4\uD53C\uC5B4\uB9CC \uC0C1\uAD00 0.8 \uC774\uC0C1\uC778 \uC9C0\uD45C \uC30D: {0}", M.high_corr_pairs.map(([a, b, r]) => tr("{0} \u00B7 {1} ({2})", M.indicators.find((i) => i.key === a)?.ko, M.indicators.find((i) => i.key === b)?.ko, r)).map(item => tr(item)).join(", "))}</p>)}
        <Notes>
          <p>{tr("\uC9C0\uD45C\uB294 \uB192\uC744\uC218\uB85D \uC88B\uC740 \uBC29\uD5A5\uC73C\uB85C \uB9DE\uCD98 \uB4A4, \uCE58\uC6B0\uCE5C \uAE08\uC561\u00B7\uB17C\uBB38 \uC9C0\uD45C\uB294 \uB85C\uADF8\uB85C \uBC14\uAFB8\uACE0 \uC0C1\uD558\uC704 1%\uB97C \uACBD\uACC4\uAC12\uC73C\uB85C \uB20C\uB7EC(\uC708\uC800\uB77C\uC774\uC9D5) Z\uC810\uC218\uB85C \uD45C\uC900\uD654\uD588\uC2B5\uB2C8\uB2E4. \uAE08\uC561 \uC9C0\uD45C\uB294 \uADF8\uD574 \uC804\uAD6D \uC911\uC559\uAC12 \uB300\uBE44 \uAC12\uC785\uB2C8\uB2E4. \uC601\uC5ED \uC810\uC218\uB294 \uC601\uC5ED \uC548 \uC9C0\uD45C Z\uC810\uC218\uC758 \uD3C9\uADE0\uC785\uB2C8\uB2E4. \uADF9\uB2E8\uAC12\uC740 \uC0AC\uBD84\uC704\uBC94\uC704 3\uBC30 \uBC16\uC758 \uB300\uD559 \uC218\uC785\uB2C8\uB2E4.")}</p>
          <p>{tr(M.openalex.used ? <>{tr("\uD53C\uC778\uC6A9 \uC9C0\uD45C\uB294 OpenAlex\uC758 \uBD84\uC57C\u00B7\uC5F0\uB3C4 \uC815\uADDC\uD654 \uD53C\uC778\uC6A9 \uBC31\uBD84\uC704\uB85C \uC13C \uC0C1\uC704 10%\u00B71% \uB17C\uBB38 \uBE44\uC728\uC774\uBA70, \uCD5C\uADFC 4\uB144 \uB17C\uBB38(\uC608: {0}\uB144 \uD3C9\uAC00 \u2194 {1}\u2013{2}\uB144 \uB17C\uBB38) 50\uD3B8 \uC774\uC0C1\uC778 \uB300\uD559\uB9CC \uACC4\uC0B0\uD588\uC2B5\uB2C8\uB2E4.", R.year, R.year - 4, R.year - 1)}</> : <>{tr("OpenAlex \uD53C\uC778\uC6A9 \uC9C0\uD45C\uB294 \uC218\uC9D1 \uCDA9\uC871\uB960 {0}%\uB85C \uD3EC\uD568 \uAE30\uC900(90%)\uC5D0 \uBABB \uBBF8\uCCD0 \uC774\uBC88 \uC810\uC218\uC5D0\uC11C \uC81C\uC678\uD588\uC2B5\uB2C8\uB2E4. \uBD80\uBD84 \uC218\uC9D1\uAC12\uC740 0\uC73C\uB85C \uCC44\uC6B0\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.", f(100 * M.openalex.coverage, 0))}</>)}</p>
        </Notes>
      </Section>

      <Section title={tr("3. \uD45C\uC900\uD654 \uBC29\uC2DD\uACFC \uBAA8\uD615 \uBE44\uAD50")}>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <h3 className="font-bold text-navy text-[15px] mb-2">{tr("\uD45C\uC900\uD654 \uBC29\uC2DD\uC744 \uBC14\uAFB8\uBA74")}</h3>
            <div className="scroll-x"><table className="data"><thead><tr><th>{tr("\uBC29\uC2DD")}</th><th className="text-right">{tr("\uC2A4\uD53C\uC5B4\uB9CC")}</th><th className="text-right">{tr("\uCF04\uB2EC")}</th><th className="text-right">{tr("\uCD5C\uB300 \uC21C\uC704 \uC774\uB3D9")}</th></tr></thead>
              <tbody>{tr(Object.entries(M.normalization).map(([k, v]) => <tr key={k}><td>{tr(k)}</td><td className="num text-right">{tr(v.spearman)}</td><td className="num text-right">{tr(v.kendall)}</td><td className="num text-right">{tr(v.max_rank_shift)}</td></tr>))}</tbody></table></div>
          </div>
          <div>
            <h3 className="font-bold text-navy text-[15px] mb-2">{tr("\uBAA8\uD615\uB07C\uB9AC\uC758 \uC21C\uC704 \uC0C1\uAD00")}</h3>
            <div className="scroll-x"><table className="data"><thead><tr><th>{tr("\uBAA8\uD615")}</th><th className="text-right">{tr("\uC2A4\uD53C\uC5B4\uB9CC")}</th><th className="text-right">{tr("\uCF04\uB2EC")}</th></tr></thead>
              <tbody>{tr(M.model_corr.filter((c) => c.a !== "objective" && c.b !== "objective").map((c) => <tr key={c.a + c.b}><td className="text-[13px]">{tr(MODEL_KO[c.a])} · {tr(MODEL_KO[c.b])}</td><td className="num text-right">{tr(c.spearman)}</td><td className="num text-right">{tr(c.kendall)}</td></tr>))}</tbody></table></div>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <h3 className="font-bold text-navy text-[15px] mb-2">{tr("PCA\u00B7\uC5D4\uD2B8\uB85C\uD53C \uAC00\uC911\uCE58(\uD1B5\uACC4\uC801 \uAC00\uC911\uCE58)")}</h3>
            <div className="scroll-x"><table className="data"><thead><tr><th>{tr("\uC9C0\uD45C")}</th><th className="text-right">PCA</th><th className="text-right">{tr("\uC5D4\uD2B8\uB85C\uD53C")}</th><th className="text-right">{tr("PC1 \uC801\uC7AC\uB7C9")}</th></tr></thead>
              <tbody>{tr(M.indicators.map((x) => <tr key={x.key}><td className="text-[13px]">{tr(x.ko)}</td><td className="num text-right">{tr(f(100 * M.weights.pca[x.key]))}%</td><td className="num text-right">{tr(f(100 * M.weights.entropy[x.key]))}%</td><td className="num text-right">{tr(pc1.loadings[x.key])}</td></tr>))}</tbody></table></div>
            <p className="mt-2 text-[12px] text-ink-soft">{tr("\uACE0\uC733\uAC12 1 \uCD08\uACFC \uC8FC\uC131\uBD84 {0}\uAC1C, \uCCAB \uC8FC\uC131\uBD84 \uC124\uBA85\uB825 {1}%{2}. \uD1B5\uACC4\uC801 \uAC00\uC911\uCE58\uB294 \uC9C0\uD45C\uC758 \uBD84\uC0B0 \uAD6C\uC870\uB97C \uBC18\uC601\uD560 \uBFD0 \uAD50\uC721\uC801 \uC911\uC694\uB3C4\uB97C \uB73B\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.", M.pca.kept.length, f(100 * pc1.explained), M.pca.pc1_mixed_signs ? ". 첫 주성분 적재량에 음수가 섞여 있어 하나의 '경쟁력' 축으로 해석하기 어렵습니다" : "")}</p>
          </div>
          <div>
            <h3 className="font-bold text-navy text-[15px] mb-2">{tr("\uBBFC\uAC10\uB3C4: \uC601\uC5ED \uAC00\uC911\uCE58\uB97C \uC808\uBC18\u00B71.5\uBC30\uB85C")}</h3>
            <div className="scroll-x"><table className="data"><thead><tr><th>{tr("\uC601\uC5ED")}</th><th className="text-right">{tr("\uBC30\uC728")}</th><th className="text-right">{tr("\uC2A4\uD53C\uC5B4\uB9CC")}</th><th className="text-right">{tr("\uD3C9\uADE0 \uC774\uB3D9")}</th><th className="text-right">{tr("\uCD5C\uB300 \uC774\uB3D9")}</th></tr></thead>
              <tbody>{tr(M.sensitivity.map((s) => <tr key={s.domain + s.factor}><td className="text-[13px]">{tr(DOMAIN_KO[s.domain])}</td><td className="num text-right">×{tr(s.factor)}</td><td className="num text-right">{tr(s.spearman)}</td><td className="num text-right">{tr(s.mean_abs_shift)}</td><td className="num text-right">{tr(s.max_shift)}</td></tr>))}</tbody></table></div>
          </div>
        </div>
        <Notes>
          <p>{tr("\uADDC\uBAA8 \uBCF4\uC815: \uAE30\uBCF8 \uBAA8\uD615\uC740 1\uC778\uB2F9 \uC9C0\uD45C\uB9CC \uC368\uC11C \uADDC\uBAA8 \uD6A8\uACFC\uB97C \uC9C0\uD45C \uC548\uC5D0\uC11C \uCC98\uB9AC\uD569\uB2C8\uB2E4. \uBE44\uAD50\uC6A9\uC73C\uB85C \uADDC\uBAA8(\uCD1D \uB17C\uBB38\u00B7\uCD1D \uC5F0\uAD6C\uBE44\u00B7\uC7AC\uD559\uC0DD \uC218)\uB97C \uB3C5\uB9BD \uC601\uC5ED\uC73C\uB85C \uB454 \uBAA8\uD615\uB3C4 \uACC4\uC0B0\uD588\uC2B5\uB2C8\uB2E4({0} \uB300\uBE44 \uC2A4\uD53C\uC5B4\uB9CC {1}).", MODEL_KO.consensus, M.model_corr.find((c) => c.a === "consensus" && c.b === "consensus_size")?.spearman)}</p>
        </Notes>
      </Section>

      <Section title={tr("4. \uB300\uD559 \uC720\uD615(\uAD70\uC9D1)\uACFC \uAD6C\uC870 \uC694\uC778")}>
        <p className="text-[14px] text-ink-soft mb-3">{tr("\uC601\uC5ED \uC810\uC218\uB85C k-\uD3C9\uADE0 \uAD70\uC9D1 \uBD84\uC11D(k={0}, \uC2E4\uB8E8\uC5E3 {1}).", M.clusters.k, M.clusters.silhouette[String(M.clusters.k)])}</p>
        <div className="scroll-x"><table className="data min-w-[640px]"><thead><tr><th>{tr("\uC720\uD615")}</th><th className="text-right">{tr("\uB300\uD559 \uC218")}</th>{tr(["research", "education", "outcomes", "sustainability", "international"].map((d) => <th key={d} className="text-right">{tr(DOMAIN_KO[d])}</th>))}</tr></thead>
          <tbody>{tr(R.clusters.map((c) => <tr key={c.id}><td className="whitespace-nowrap">{tr(c.label)}</td><td className="num text-right">{tr(c.n)}</td>{tr(Object.values(c.centroid).map((v, i) => <td key={i} className="num text-right">{tr(f(50 + 10 * v))}</td>))}</tr>))}</tbody></table></div>
        <h3 className="mt-5 font-bold text-navy text-[15px] mb-2">{tr("\uAD6C\uC870 \uC694\uC778\uBCC4 \uD3C9\uADE0 \uC810\uC218")}</h3>
        <div className="scroll-x"><table className="data"><thead><tr><th>{tr("\uC694\uC778")}</th><th className="text-right">{tr("\uD574\uB2F9")}</th><th className="text-right">{tr("\uBE44\uD574\uB2F9")}</th><th className="text-right">{tr("\uD3C9\uADE0 \uC810\uC218(\uD574\uB2F9/\uBE44\uD574\uB2F9)")}</th><th className="text-right">{tr("p\uAC12")}</th></tr></thead>
          <tbody>{tr(M.structure.map((s) => <tr key={s.factor}><td>{tr(s.factor)}</td><td className="num text-right">{tr(s.n_yes)}</td><td className="num text-right">{tr(s.n_no)}</td><td className="num text-right">{tr(f(s.mean_t_yes))} / {tr(f(s.mean_t_no))}</td><td className="num text-right">{tr(s.mannwhitney_p < 0.001 ? "<0.001" : f(s.mannwhitney_p, 3))}</td></tr>))}</tbody></table></div>
        <p className="mt-2 text-[12px] text-ink-soft">{tr("\uC5EC\uC12F \uC694\uC778\uC744 \uD568\uAED8 \uB123\uC740 \uD68C\uADC0\uC758 \uC124\uBA85\uB825 R\u00B2 = {0}. \uC758\uB300 \uBCF4\uC720\u00B7\uADDC\uBAA8 \uAC19\uC740 \uAD6C\uC870\uAC00 \uC810\uC218\uC640 \uD568\uAED8 \uC6C0\uC9C1\uC778\uB2E4\uB294 \uB73B\uC774\uBA70, \uC6D0\uC778\uC774\uB77C\uB294 \uB73B\uC740 \uC544\uB2D9\uB2C8\uB2E4.", M.structure_reg.r2)}</p>
      </Section>

      <Section title={tr("5. \uD3C9\uAC00\uC5D0\uC11C \uC81C\uC678\uD55C \uB300\uD559")} id="excluded">
        <p className="text-[14px] text-ink-soft mb-2">{tr("\uC77C\uBC18\uB300\uD559(\uD559\uAD50\uC885\uB958 '\uB300\uD559\uAD50') \uC911 {0}\uACF3. \uC81C2~4\uCEA0\uD37C\uC2A4\uB294 \uBCF8\uAD50\uC5D0 \uD569\uCCD0 \uD3C9\uAC00\uD588\uACE0, \uBD84\uAD50\uB294 \uB530\uB85C \uD3C9\uAC00\uD588\uC2B5\uB2C8\uB2E4.", E.length)}</p>
        <div className="scroll-x"><table className="data min-w-[560px]"><thead><tr><th>{tr("\uB300\uD559")}</th><th>{tr("\uC124\uB9BD")}</th><th>{tr("\uC0AC\uC720")}</th></tr></thead>
          <tbody>{tr(E.map((e) => <tr key={e.unit}><td className="whitespace-nowrap">{tr(e.name)}</td><td className="text-[12px]">{tr(e.estab)}</td><td className="text-[13px] text-ink-soft">{tr(e.reason)}</td></tr>))}</tbody></table></div>
        <p className="mt-3 text-[13px]"><Link className="underline text-navy" to="/stability">{tr("\uAC00\uC911\uCE58\uB97C \uBC14\uAFD4\uB3C4 \uC21C\uC704\uAC00 \uC720\uC9C0\uB418\uB294\uC9C0 \uBCF4\uAE30 \u2192")}</Link></p>
      </Section>
    </div>);
}
