import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowLeft, ArrowRight, Bike, Check, CheckCircle2, ChevronDown, CircleHelp, ShieldCheck, Sparkles, Wallet } from "lucide-react";
import { models, availableTerms } from "./catalog";
import "./styles.css";

const WHATSAPP = "5582998372853";
const steps = ["Sua Honda", "Seu plano", "Seus dados", "Revisão"];

function App() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    model: "", term: "", bidType: "Sem lance", bidValue: "",
    name: "", phone: "", email: "", city: "", state: "AL",
    notes: "", consent: false, conditions: false
  });
  const [errors, setErrors] = useState({});
  const update = (key, value) => setForm(old => ({ ...old, [key]: value }));
  const terms = availableTerms[form.model] || [];
  const money = value => value ? Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "Não informado";

  const message = useMemo(() => [
    "🏍️ *NOVA SOLICITAÇÃO DE CONTRATAÇÃO | CONSÓRCIO HONDA*",
    "",
    "*Moto:* " + form.model,
    "*Prazo desejado:* " + (form.term ? form.term + " meses" : "A confirmar"),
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
  ].join("\n"), [form]);

  const validate = () => {
    const e = {};
    if (step === 0 && !form.model) e.model = "Selecione o modelo da sua Honda.";
    if (step === 1) {
      if (!form.term) e.term = "Informe o prazo desejado para verificarmos a disponibilidade.";
      if (form.bidType !== "Sem lance" && (!form.bidValue || Number(form.bidValue) <= 0)) e.bidValue = "Informe um valor válido para o lance.";
    }
    if (step === 2) {
      if (!form.name.trim()) e.name = "Informe seu nome.";
      if (!form.phone.trim()) e.phone = "Informe seu WhatsApp.";
      if (!form.city.trim()) e.city = "Informe sua cidade.";
      if (!form.consent) e.consent = "Precisamos do seu consentimento para enviar os dados.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };
  const next = () => { if (validate()) setStep(s => Math.min(s + 1, 3)); };
  const back = () => { setErrors({}); setStep(s => Math.max(s - 1, 0)); };
  const send = () => {
    if (!form.conditions) { setErrors({ conditions: "Confirme a ciência das condições antes de continuar." }); return; }
    window.open("https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
  };

  return <main className="shell">
    <header className="topbar">
      <div className="brand"><div className="brand-mark">H</div><div><strong>ALAGOAS MOTOS</strong><span>CONSÓRCIO HONDA</span></div></div>
      <a className="help" href={"https://wa.me/" + WHATSAPP} target="_blank" rel="noreferrer"><CircleHelp size={16}/> Precisa de ajuda?</a>
    </header>

    <section className="hero">
      <div className="hero-copy"><span className="eyebrow"><Sparkles size={14}/> SUA PRÓXIMA CONQUISTA COMEÇA AQUI</span>
        <h1>Escolha sua Honda.<br/><em>Monte sua proposta.</em></h1>
        <p>Preencha os passos abaixo para encaminhar sua intenção de contratação diretamente ao consultor.</p>
        <div className="trust"><ShieldCheck size={17}/> Seus dados são usados somente para dar andamento ao atendimento.</div>
      </div>
      <div className="hero-bike"><div className="red-orbit"></div><Bike size={116} strokeWidth={1.1}/><span>HONDA</span></div>
    </section>

    <section className="wizard">
      <div className="step-head"><div><span className="muted">ETAPA {step + 1} DE 4</span><h2>{steps[step]}</h2></div><span className="step-percent">{(step + 1) * 25}%</span></div>
      <div className="progress"><span style={{width: ((step + 1) * 25) + "%"}}/></div>
      <nav className="step-nav">{steps.map((s, i) => <div key={s} className={i <= step ? "active" : ""}><span>{i < step ? <Check size={13}/> : i + 1}</span>{s}</div>)}</nav>

      {step === 0 && <div className="panel">
        <label className="field-label">Qual modelo você quer levar pra casa?</label>
        <p className="hint">Escolha o modelo para iniciar sua proposta.</p>
        <div className="model-grid">{models.map(model => <button type="button" key={model} onClick={() => {update("model", model); setErrors({});}} className={"model-option " + (form.model === model ? "selected" : "")}><Bike size={21}/><span>{model}</span>{form.model === model && <CheckCircle2 className="chosen" size={17}/>}</button>)}</div>
        {errors.model && <small className="error">{errors.model}</small>}
      </div>}

      {step === 1 && <div className="panel">
        <label className="field-label">Como você quer organizar seu plano?</label>
        <div className="summary-strip"><Bike size={22}/><div><small>MODELO ESCOLHIDO</small><strong>{form.model}</strong></div><button onClick={() => setStep(0)} type="button">Alterar</button></div>
        <div className="form-grid">
          <label className="field full">Prazo desejado (em meses)
            {terms.length ? <div className="select-wrap"><select value={form.term} onChange={e => update("term", e.target.value)}><option value="">Selecione o prazo</option>{terms.map(t => <option key={t} value={t}>{t} meses</option>)}</select><ChevronDown size={17}/></div> : <input type="number" min="1" max="120" placeholder="Ex.: 60" value={form.term} onChange={e => update("term", e.target.value)}/>}
            <small className="hint">{terms.length ? "Prazos cadastrados para este modelo." : "Prazo desejado sujeito à disponibilidade e confirmação na tabela vigente."}</small>{errors.term && <small className="error">{errors.term}</small>}
          </label>
          <label className="field full">Você pretende ofertar lance?
            <div className="choice-row">{["Sem lance", "Lance livre", "Lance embutido", "Lance próprio + embutido"].map(v => <button type="button" key={v} onClick={() => {update("bidType", v); if(v === "Sem lance") update("bidValue", "");}} className={form.bidType === v ? "choice selected" : "choice"}>{v}</button>)}</div>
          </label>
          {form.bidType !== "Sem lance" && <label className="field full">Valor que pretende ofertar (R$)<input type="number" min="1" placeholder="Ex.: 5000" value={form.bidValue} onChange={e => update("bidValue", e.target.value)}/>{errors.bidValue && <small className="error">{errors.bidValue}</small>}<small className="hint">A oferta não garante contemplação. Regras e limites serão confirmados pelo consultor.</small></label>}
        </div>
        <div className="notice"><Wallet size={18}/><span><strong>Importante:</strong> valores de crédito, parcelas, taxas e disponibilidade serão confirmados com a tabela oficial antes de qualquer contratação.</span></div>
      </div>}

      {step === 2 && <div className="panel">
        <label className="field-label">Vamos identificar sua proposta.</label><p className="hint">Informe seus dados de contato para o consultor continuar o atendimento.</p>
        <div className="form-grid">
          <label className="field full">Nome completo<input value={form.name} onChange={e => update("name", e.target.value)} placeholder="Como podemos te chamar?"/>{errors.name && <small className="error">{errors.name}</small>}</label>
          <label className="field">WhatsApp<input value={form.phone} onChange={e => update("phone", e.target.value)} placeholder="(82) 99999-9999" inputMode="tel"/>{errors.phone && <small className="error">{errors.phone}</small>}</label>
          <label className="field">E-mail (opcional)<input type="email" value={form.email} onChange={e => update("email", e.target.value)} placeholder="voce@email.com"/></label>
          <label className="field">Cidade<input value={form.city} onChange={e => update("city", e.target.value)} placeholder="Sua cidade"/>{errors.city && <small className="error">{errors.city}</small>}</label>
          <label className="field">Estado<select value={form.state} onChange={e => update("state", e.target.value)}>{["AL","PE","SE","BA","PB","RN","CE","PI","Outro"].map(s => <option key={s}>{s}</option>)}</select></label>
          <label className="field full">Observações (opcional)<textarea rows="3" value={form.notes} onChange={e => update("notes", e.target.value)} placeholder="Conte algo que ajude no seu atendimento..."/></label>
        </div>
        <label className="checkline"><input type="checkbox" checked={form.consent} onChange={e => update("consent", e.target.checked)}/><span>Autorizo o envio destes dados de contato e das informações da minha proposta ao consultor da Alagoas Motos, via WhatsApp, para dar continuidade ao atendimento.</span></label>
        {errors.consent && <small className="error">{errors.consent}</small>}
        <p className="privacy"><ShieldCheck size={16}/> Não informe CPF, documentos, dados bancários ou senhas neste formulário. Se necessários, serão solicitados em canal apropriado durante o processo oficial.</p>
      </div>}

      {step === 3 && <div className="panel">
        <label className="field-label">Confira sua proposta antes de enviar.</label><p className="hint">Revise os dados. O envio inicia o atendimento, não conclui a contratação.</p>
        <div className="review-card">
          <div className="review-title"><Bike size={22}/><div><small>SUA ESCOLHA</small><strong>{form.model}</strong></div></div>
          <div className="review-row"><span>Prazo desejado</span><strong>{form.term} meses</strong></div>
          <div className="review-row"><span>Modalidade de lance</span><strong>{form.bidType}</strong></div>
          {form.bidType !== "Sem lance" && <div className="review-row"><span>Valor pretendido</span><strong>{money(form.bidValue)}</strong></div>}
          <div className="review-divider"/>
          <div className="review-row"><span>Nome</span><strong>{form.name}</strong></div>
          <div className="review-row"><span>WhatsApp</span><strong>{form.phone}</strong></div>
          <div className="review-row"><span>E-mail</span><strong>{form.email || "Não informado"}</strong></div>
          <div className="review-row"><span>Cidade/UF</span><strong>{form.city}/{form.state}</strong></div>
        </div>
        <label className="checkline conditions"><input type="checkbox" checked={form.conditions} onChange={e => {update("conditions", e.target.checked); setErrors({});}}/><span>Declaro que entendi que esta é uma solicitação de atendimento, não uma contemplação ou contratação garantida. Valores, parcelas, taxas, prazos, regras de lance, análise cadastral e disponibilidade dependem de confirmação e aceite da administradora na proposta oficial.</span></label>
        {errors.conditions && <small className="error">{errors.conditions}</small>}
        <div className="notice"><ShieldCheck size={18}/><span>Ao continuar, o WhatsApp será aberto com o resumo da sua proposta. Você poderá revisar e enviar a mensagem ao consultor.</span></div>
      </div>}

      <footer className="wizard-footer">{step > 0 ? <button className="back-btn" onClick={back}><ArrowLeft size={17}/> Voltar</button> : <span/>}{step < 3 ? <button className="primary-btn" onClick={next}>Continuar <ArrowRight size={17}/></button> : <button className="primary-btn send-btn" onClick={send}>Enviar proposta no WhatsApp <ArrowRight size={17}/></button>}</footer>
    </section>
    <footer className="site-footer"><strong>ALAGOAS MOTOS</strong><span>Consórcio Honda • Arapiraca, AL</span><small>Consórcio é modalidade de autofinanciamento. A contemplação ocorre conforme regras do grupo, por sorteio ou lance, e não possui garantia de data.</small></footer>
  </main>;
}
createRoot(document.getElementById("root")).render(<App />);
