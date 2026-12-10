import React, { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Bike, Check, CheckCircle2, CircleHelp, ShieldCheck, Sparkles, Wallet } from "lucide-react";
import { models, availableTerms } from "./catalog";
import { officialPrices, officialCatalogUpdatedAt, officialCatalogSource } from "./officialCatalog";
import { normalizeBrazilWhatsapp, isValidBrazilWhatsapp, isValidPositiveAmount, isValidEmail, isValidRequestedTerm } from "./lib/validation";

export default function ProposalWizard({ seller, onBack }) {
  const steps = ["Sua Honda", "Seu plano", "Seus dados", "Revisão"];
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    model: "", plan: "vouDeHonda", term: "", bidType: "Sem lance", bidValue: "",
    name: "", phone: "", email: "", city: "", state: "AL",
    notes: "", consent: false, conditions: false
  });
  const [errors, setErrors] = useState({});
  const update = (key, value) => setForm(old => ({ ...old, [key]: value }));
  const terms = availableTerms[form.model] || [];
  const modelPrices = officialPrices[form.model];
  const selectedPlanPrices = modelPrices?.[form.plan];
  const showOfficialPrice = Boolean(modelPrices && selectedPlanPrices && Number(form.term) === modelPrices.term);
  const planLabel = form.plan === "vouDeHondaPlus" ? "#VoudeHonda+" : "#VoudeHonda";
  const money = value => Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "Não informado";
  const whatsapp = normalizeBrazilWhatsapp(seller?.whatsapp);

  const message = useMemo(() => [
    "🏍️ *NOVA SOLICITAÇÃO DE ATENDIMENTO | CONSÓRCIO HONDA*",
    "",
    "*Consultor:* " + (seller?.display_name || "Consultor Honda"),
    "*Moto:* " + form.model,
    "*Plano:* " + planLabel,
    "*Prazo desejado:* " + (form.term ? form.term + " meses" : "A confirmar"),
    "*Parcela com seguro:* " + (showOfficialPrice ? money(selectedPlanPrices.withInsurance) : "A confirmar na tabela oficial"),
    "*Parcela sem seguro:* " + (showOfficialPrice ? money(selectedPlanPrices.withoutInsurance) : "A confirmar na tabela oficial"),
    "*Lance:* " + form.bidType + (form.bidType !== "Sem lance" ? " | " + money(form.bidValue) : ""),
    "",
    "*DADOS DO INTERESSADO*",
    "*Nome:* " + form.name,
    "*WhatsApp:* " + form.phone,
    "*E-mail:* " + (form.email || "Não informado"),
    "*Cidade/UF:* " + form.city + " / " + form.state,
    "*Observações:* " + (form.notes || "Nenhuma"),
    "",
    "Cliente declarou ciência de que valores, disponibilidade, prazos, regras de lance e condições finais dependem de confirmação na proposta oficial da administradora."
  ].join("\n"), [form, seller]);

  const validate = () => {
    const e = {};
    if (step === 0 && !form.model) e.model = "Selecione o modelo da sua Honda.";
    if (step === 1) {
      if (!form.term || (terms.length ? !terms.includes(Number(form.term)) : !isValidRequestedTerm(form.term))) e.term = terms.length ? "Selecione um prazo disponível." : "Informe um prazo inteiro entre 1 e 120 meses. A disponibilidade será confirmada pelo consultor.";
      if (form.bidType !== "Sem lance" && !isValidPositiveAmount(form.bidValue)) e.bidValue = "Informe um valor válido e maior que zero para o lance.";
    }
    if (step === 2) {
      if (!form.name.trim()) e.name = "Informe seu nome.";
      if (!isValidBrazilWhatsapp(form.phone)) e.phone = "Informe um WhatsApp brasileiro válido com DDD.";
      if (!form.city.trim()) e.city = "Informe sua cidade.";
      if (!isValidEmail(form.email)) e.email = "Informe um e-mail válido ou deixe o campo vazio.";
      if (!form.consent) e.consent = "Precisamos do seu consentimento para enviar os dados.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };
  const next = () => { if (validate()) setStep(s => Math.min(s + 1, 3)); };
  const back = () => { setErrors({}); setStep(s => Math.max(s - 1, 0)); };
  const send = () => {
    if (!form.conditions) { setErrors({ conditions: "Confirme a ciência das condições antes de continuar." }); return; }
    if (!whatsapp) { setErrors({ conditions: "Este consultor ainda não configurou um WhatsApp válido." }); return; }
    if (!form.model || !form.name.trim() || !isValidBrazilWhatsapp(form.phone) || !form.city.trim() || !isValidRequestedTerm(form.term)) { setErrors({ conditions: "Revise os dados obrigatórios da proposta antes de enviar." }); return; }
    window.open("https://wa.me/" + whatsapp + "?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
  };

  return <main className="shell" style={{ "--brand": seller?.theme_primary || "#c90020", "--page-bg": seller?.theme_background || "#f5f5f6", "--ink": seller?.theme_text || "#191919" }}>
    <header className="topbar">
      <div className="brand">
        {seller?.avatar_url ? <img className="brand-avatar" src={seller.avatar_url} alt="Foto do consultor"/> : <div className="brand-mark">H</div>}
        <div><strong>{seller?.display_name || "CONSULTOR HONDA"}</strong><span>{seller?.city || "CONSÓRCIO HONDA"}</span></div>
      </div>
      <button className="help" disabled={!whatsapp} onClick={() => window.open("https://wa.me/" + whatsapp, "_blank", "noopener,noreferrer")}><CircleHelp size={16}/> Falar com o consultor</button>
    </header>
    <section className="hero">
      <div className="hero-copy"><span className="eyebrow"><Sparkles size={14}/> ATENDIMENTO PERSONALIZADO</span>
        <h1>Escolha sua Honda.<br/><em>Monte sua proposta.</em></h1>
        <p>{seller?.bio || "Preencha os passos abaixo para encaminhar sua intenção de contratação diretamente ao consultor."}</p>
        <div className="trust"><ShieldCheck size={17}/> Seus dados serão enviados ao consultor responsável pelo atendimento.</div>
      </div>
      <div className="hero-bike"><div className="red-orbit"></div><Bike size={116} strokeWidth={1.1}/><span>HONDA</span></div>
    </section>
    <section className="wizard">
      <div className="step-head"><div><span className="muted">ETAPA {step + 1} DE 4</span><h2>{steps[step]}</h2></div><span className="step-percent">{(step + 1) * 25}%</span></div>
      <div className="progress"><span style={{width: ((step + 1) * 25) + "%"}}/></div>
      <nav className="step-nav">{steps.map((s, i) => <div key={s} className={i <= step ? "active" : ""}><span>{i < step ? <Check size={13}/> : i + 1}</span>{s}</div>)}</nav>
      {step === 0 && <div className="panel">
        <label className="field-label">Qual modelo você quer levar pra casa?</label><p className="hint">Escolha o modelo para iniciar sua proposta.</p>
        <div className="model-grid">{models.map(model => <button type="button" key={model} onClick={() => {update("model", model); setErrors({});}} className={"model-option " + (form.model === model ? "selected" : "")}><Bike size={21}/><span>{model}</span>{form.model === model && <CheckCircle2 className="chosen" size={17}/>}</button>)}</div>
        {errors.model && <small className="error">{errors.model}</small>}
      </div>}
      {step === 1 && <div className="panel">
        <label className="field-label">Como você quer organizar seu plano?</label>
        <div className="summary-strip"><Bike size={22}/><div><small>MODELO ESCOLHIDO</small><strong>{form.model}</strong></div><button onClick={() => setStep(0)} type="button">Alterar</button></div>
        <div className="form-grid">
          <label className="field full">Escolha o plano
            <div className="choice-row">
              <button type="button" onClick={() => update("plan", "vouDeHonda")} className={form.plan === "vouDeHonda" ? "choice selected" : "choice"}>#VoudeHonda</button>
              <button type="button" onClick={() => update("plan", "vouDeHondaPlus")} className={form.plan === "vouDeHondaPlus" ? "choice selected" : "choice"}>#VoudeHonda+</button>
            </div>
            <small className="hint">O #VoudeHonda+ inclui percentual adicional no crédito destinado a despesas de documentação.</small>
          </label>
          <label className="field full">Prazo desejado (em meses)
            {terms.length ? <select value={form.term} onChange={e => update("term", e.target.value)}><option value="">Selecione o prazo</option>{terms.map(t => <option key={t} value={t}>{t} meses</option>)}</select> : <input type="number" min="1" max="120" step="1" placeholder="Ex.: 80" value={form.term} onChange={e => update("term", e.target.value)}/>}
            <small className="hint">{terms.length ? "Prazos cadastrados para este modelo. Confirme a disponibilidade no atendimento." : "Informe o prazo que deseja consultar. Isso não significa que o prazo esteja disponível; o consultor confirmará as condições oficiais."}</small>{errors.term && <small className="error">{errors.term}</small>}
          </label>
          {showOfficialPrice ? <div className="notice full" style={{display:"block"}}>
            <strong>Parcela oficial Honda | {planLabel} | {modelPrices.term}x</strong>
            <div className="review-row"><span>Com seguro de vida em grupo</span><strong>{money(selectedPlanPrices.withInsurance)}</strong></div>
            <div className="review-row"><span>Sem seguro</span><strong>{money(selectedPlanPrices.withoutInsurance)}</strong></div>
            <small>Fonte: página oficial do modelo. Tabela consultada em {new Date(officialCatalogUpdatedAt + "T12:00:00").toLocaleDateString("pt-BR")}.</small>
            <a href={officialCatalogSource + "/" + modelPrices.slug} target="_blank" rel="noreferrer">Conferir no site da Honda ↗</a>
          </div> : <div className="notice full"><Wallet size={18}/><span><strong>Parcela ainda não sincronizada para esta combinação.</strong> Temos valores oficiais registrados somente para alguns modelos no prazo de 80 parcelas. Não calculamos nem estimamos valores de outros prazos. Consulte a tabela atualizada no site da Honda.</span></div>}
          <label className="field full">Você pretende ofertar lance?
            <div className="choice-row">{["Sem lance", "Lance livre", "Lance embutido", "Lance próprio + embutido"].map(v => <button type="button" key={v} onClick={() => {update("bidType", v); if(v === "Sem lance") update("bidValue", "");}} className={form.bidType === v ? "choice selected" : "choice"}>{v}</button>)}</div>
          </label>
          {form.bidType !== "Sem lance" && <label className="field full">Valor que pretende ofertar (R$)<input type="number" min="1" placeholder="Ex.: 5000" value={form.bidValue} onChange={e => update("bidValue", e.target.value)}/>{errors.bidValue && <small className="error">{errors.bidValue}</small>}<small className="hint">A oferta não garante contemplação. Regras e limites serão confirmados pelo consultor.</small></label>}
        </div>
        <div className="notice"><Wallet size={18}/><span><strong>Importante:</strong> valores de crédito, parcelas, taxas e disponibilidade serão confirmados com a tabela oficial antes de qualquer contratação.</span></div>
      </div>}
      {step === 2 && <div className="panel">
        <label className="field-label">Vamos identificar sua proposta.</label><p className="hint">Informe seus dados para o consultor continuar o atendimento.</p>
        <div className="form-grid">
          <label className="field full">Nome completo<input value={form.name} onChange={e => update("name", e.target.value)} placeholder="Como podemos te chamar?"/>{errors.name && <small className="error">{errors.name}</small>}</label>
          <label className="field">WhatsApp<input type="tel" value={form.phone} onChange={e => update("phone", e.target.value)} placeholder="(82) 99999-9999" inputMode="tel"/>{errors.phone && <small className="error">{errors.phone}</small>}</label>
          <label className="field">E-mail (opcional)<input type="email" value={form.email} onChange={e => update("email", e.target.value)} placeholder="voce@email.com"/>{errors.email && <small className="error">{errors.email}</small>}</label>
          <label className="field">Cidade<input value={form.city} onChange={e => update("city", e.target.value)} placeholder="Sua cidade"/>{errors.city && <small className="error">{errors.city}</small>}</label>
          <label className="field">Estado<select value={form.state} onChange={e => update("state", e.target.value)}>{["AL","PE","SE","BA","PB","RN","CE","PI","Outro"].map(s => <option key={s}>{s}</option>)}</select></label>
          <label className="field full">Observações (opcional)<textarea rows="3" value={form.notes} onChange={e => update("notes", e.target.value)} placeholder="Conte algo que ajude no seu atendimento..."/></label>
        </div>
        <label className="checkline"><input type="checkbox" checked={form.consent} onChange={e => update("consent", e.target.checked)}/><span>Autorizo o envio destes dados de contato e das informações da minha proposta ao consultor responsável, via WhatsApp, para dar continuidade ao atendimento.</span></label>
        {errors.consent && <small className="error">{errors.consent}</small>}
        <p className="privacy"><ShieldCheck size={16}/> Não informe CPF, documentos, dados bancários ou senhas neste formulário.</p>
      </div>}
      {step === 3 && <div className="panel">
        <label className="field-label">Confira sua proposta antes de enviar.</label><p className="hint">O envio inicia o atendimento, não conclui a contratação.</p>
        <div className="review-card">
          <div className="review-title"><Bike size={22}/><div><small>SUA ESCOLHA</small><strong>{form.model}</strong></div></div>
          <div className="review-row"><span>Plano</span><strong>{planLabel}</strong></div>
          <div className="review-row"><span>Prazo desejado</span><strong>{form.term} meses</strong></div>
          <div className="review-row"><span>Parcela com seguro</span><strong>{showOfficialPrice ? money(selectedPlanPrices.withInsurance) : "A confirmar"}</strong></div>
          <div className="review-row"><span>Parcela sem seguro</span><strong>{showOfficialPrice ? money(selectedPlanPrices.withoutInsurance) : "A confirmar"}</strong></div>
          <div className="review-row"><span>Modalidade de lance</span><strong>{form.bidType}</strong></div>
          {form.bidType !== "Sem lance" && <div className="review-row"><span>Valor pretendido</span><strong>{money(form.bidValue)}</strong></div>}
          <div className="review-divider"/><div className="review-row"><span>Nome</span><strong>{form.name}</strong></div>
          <div className="review-row"><span>WhatsApp</span><strong>{form.phone}</strong></div>
          <div className="review-row"><span>E-mail</span><strong>{form.email || "Não informado"}</strong></div>
          <div className="review-row"><span>Cidade/UF</span><strong>{form.city}/{form.state}</strong></div>
        </div>
        <label className="checkline conditions"><input type="checkbox" checked={form.conditions} onChange={e => {update("conditions", e.target.checked); setErrors({});}}/><span>Declaro que entendi que esta é uma solicitação de atendimento, não uma contemplação ou contratação garantida. Valores, parcelas, taxas, prazos, regras de lance, análise cadastral e disponibilidade dependem de confirmação na proposta oficial.</span></label>
        {errors.conditions && <small className="error">{errors.conditions}</small>}
        <div className="notice"><ShieldCheck size={18}/><span>O WhatsApp será aberto com o resumo da proposta para revisão e envio. Valores apresentados são referências oficiais e dependem de confirmação na proposta da administradora.</span></div>
      </div>}
      <footer className="wizard-footer">{step > 0 ? <button className="back-btn" onClick={back}><ArrowLeft size={17}/> Voltar</button> : <button className="back-btn" onClick={onBack}><ArrowLeft size={17}/> Página do consultor</button>}{step < 3 ? <button className="primary-btn" onClick={next}>Continuar <ArrowRight size={17}/></button> : <button className="primary-btn send-btn" onClick={send}>Enviar proposta no WhatsApp <ArrowRight size={17}/></button>}</footer>
    </section>
    <footer className="site-footer"><strong>{seller?.display_name || "CONSULTOR HONDA"}</strong><span>{seller?.city || "Atendimento personalizado"}</span><small>Consórcio é modalidade de autofinanciamento. A contemplação ocorre conforme regras do grupo, por sorteio ou lance, e não possui garantia de data.</small></footer>
  </main>;
}