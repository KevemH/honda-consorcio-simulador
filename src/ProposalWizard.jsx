import React, { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Bike, MessageCircle, ShieldCheck, Sparkles, Gauge, Zap, Trophy, Route, Flag, CircleDot, Cog, Flame, Star, Compass } from "lucide-react";
import { models, modelImages } from "./catalog";
import { officialPrices, officialCatalogUpdatedAt, planLabels } from "./officialCatalog";
import { normalizeBrazilWhatsapp } from "./lib/validation";

const TERM_OPTIONS = [12, 18, 24, 36, 48, 60, 80, 99];
const money = value => Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const plansFor = model => ["standard", "documentation", "advance"].filter(key => Boolean(officialPrices[model]?.[key]));
const SELLER_SYMBOLS = { bike: Bike, shield: ShieldCheck, gauge: Gauge, zap: Zap, trophy: Trophy, route: Route, flag: Flag, wheel: CircleDot, cog: Cog, flame: Flame, star: Star, compass: Compass };

export default function ProposalWizard({ seller, initialModel = "", onBack }) {
  const [model, setModel] = useState(initialModel);
  const initialPlans = plansFor(initialModel);
  const [planType, setPlanType] = useState(initialPlans[0] || "standard");
  const [term, setTerm] = useState(initialPlans[0] === "advance" ? "72" : "80");
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState({});
  const whatsapp = normalizeBrazilWhatsapp(seller?.whatsapp);
  const SellerSymbol = SELLER_SYMBOLS[seller?.profile_symbol] || Bike;
  const sellerAccent = seller?.theme_primary || "#ff2948";
  const planOptions = plansFor(model);
  const activePlanType = planOptions.includes(planType) ? planType : (planOptions[0] || "standard");
  const activePlan = officialPrices[model]?.[activePlanType];
  const selectedPrice = activePlan?.[Number(term)] || null;
  const priceWithInsurance = selectedPrice?.[0];
  const priceWithoutInsurance = selectedPrice?.[1];

  const message = useMemo(() => [
    "🏍️ *QUERO SABER MAIS SOBRE O CONSÓRCIO HONDA*",
    "",
    "*Consultor:* " + (seller?.display_name || "Consultor Honda"),
    "*Modelo:* " + model,
    "*Plano:* " + (planLabels[activePlanType] || "A confirmar"),
    "*Prazo:* " + term + " meses",
    "*Parcela oficial:* " + (selectedPrice ? money(priceWithInsurance) + " com seguro / " + money(priceWithoutInsurance) + " sem seguro" : "A confirmar com o consultor"),
    "*Nome:* " + name.trim(),
    "*Detalhes:* " + (notes.trim() || "Não informado")
  ].join("\n"), [seller, model, activePlanType, term, selectedPrice, priceWithInsurance, priceWithoutInsurance, name, notes]);

  const changeModel = value => {
    setModel(value);
    const nextPlans = plansFor(value);
    const nextPlan = nextPlans[0] || "standard";
    setPlanType(nextPlan);
    setTerm(nextPlan === "advance" ? "72" : "80");
    setErrors({});
  };

  const send = () => {
    const nextErrors = {};
    if (!model) nextErrors.model = "Selecione uma moto para continuar.";
    if (!name.trim()) nextErrors.name = "Digite seu nome para o consultor identificar seu atendimento.";
    if (!whatsapp) nextErrors.whatsapp = "O WhatsApp deste consultor ainda não está configurado.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    window.location.href = "https://wa.me/" + whatsapp + "?text=" + encodeURIComponent(message);
  };

  return <main className="quick-quote" style={{"--neon-red":sellerAccent,"--brand":sellerAccent,"--seller-accent":sellerAccent,"--neon-bg":seller?.theme_background || "#090b13","--seller-text":seller?.theme_text || "#f7f7fb"}}>
    <header className="quote-topbar">
      <button type="button" className="quote-back" onClick={onBack}><ArrowLeft size={17}/> Voltar à vitrine</button>
      <div className="quote-brand">
        <span className="quote-seller-symbol"><SellerSymbol size={20}/></span>
        {seller?.avatar_url && <img className="quote-seller-avatar" src={seller.avatar_url} alt={"Foto de "+(seller?.display_name || "consultor")} />}
        <div><strong>{seller?.display_name || "CONSULTOR HONDA"}</strong><small>HONDA • SIMULAÇÃO RÁPIDA</small></div>
      </div>
      <span className="quote-live"><i/> ATENDIMENTO DIRETO</span>
    </header>
    <section className="quote-layout">
      <div className="quote-intro">
        <span className="quote-kicker"><Sparkles size={14}/> SUA PRÓXIMA CONQUISTA</span>
        <h1>Escolha. Simule.<br/><em>Chame no WhatsApp.</em></h1>
        <p>Escolha sua Honda, confira as condições disponíveis e fale diretamente com seu consultor.</p>
        <div className="quote-trust"><ShieldCheck size={16}/> Atendimento feito por {seller?.display_name || "seu consultor Honda"}</div>
        <div className="quote-bike-stage">
          <div className="quote-bike-grid" aria-hidden="true"/>
          <div className="quote-bike-glow"/>
          <div className="quote-bike-orbit quote-bike-orbit-one"/>
          <div className="quote-bike-orbit quote-bike-orbit-two"/>
          <div className="quote-bike-floor"/>
          <div className="quote-bike-reflection"/>
          <img key={model} className="quote-bike-image" src={modelImages[model] || ""} alt={model ? "Honda "+model : "Escolha uma Honda"} onError={e=>{e.currentTarget.style.visibility="hidden";}}/>
          <span className="quote-bike-caption"><small>MODELO SELECIONADO</small><strong>{model || "Escolha sua Honda"}</strong><em>PRONTA PARA A PRÓXIMA FASE</em></span>
          <span className="quote-bike-side-mark"><SellerSymbol size={15}/> {seller?.display_name || "HONDA"} <i/> CONSÓRCIO</span>
        </div>
      </div>
      <section className="quote-card">
        <div className="quote-card-head"><span>01 / SUA SIMULAÇÃO</span><span className="quote-chip">RÁPIDO E FÁCIL</span></div>
        <label className="quote-label" htmlFor="quote-model">Modelo da moto</label>
        {initialModel ? <div className="quote-selected-model"><Bike size={20}/><strong>{model}</strong><span>MODELO SELECIONADO</span></div> : <select id="quote-model" value={model} onChange={e=>changeModel(e.target.value)}><option value="">Escolha o modelo</option>{models.map(m=><option key={m} value={m}>{m}</option>)}</select>}
        {errors.model && <small className="quote-error">{errors.model}</small>}
        {planOptions.length > 1 && <>
          <label className="quote-label" htmlFor="quote-plan">Modalidade do plano</label>
          <select id="quote-plan" value={activePlanType} onChange={e=>{setPlanType(e.target.value);setTerm(e.target.value==="advance"?"72":"80");}}>
            {planOptions.map(p=><option key={p} value={p}>{planLabels[p] || p}</option>)}
          </select>
        </>}
        <label className="quote-label" htmlFor="quote-term">Prazo do consórcio</label>
        <select id="quote-term" value={term} onChange={e=>setTerm(e.target.value)}>
          {(activePlanType==="advance" ? [72] : TERM_OPTIONS).map(t=><option key={t} value={String(t)}>{t} meses</option>)}
        </select>
        <div className="quote-price">
          <span>PARCELA {selectedPrice ? "DA TABELA OFICIAL" : "DO PLANO"}</span>
          {selectedPrice ? <><strong>{money(priceWithInsurance)}<small>/mês</small></strong><div className="quote-price-details"><span>Com seguro prestamista</span><b>{money(priceWithInsurance)}</b><span>Sem seguro prestamista</span><b>{money(priceWithoutInsurance)}</b></div></> : <><strong className="quote-price-pending">Sob consulta</strong><small className="quote-price-note">A tabela enviada não apresenta um valor confirmado para esta combinação. O consultor confirma a condição.</small></>}
          {selectedPrice && <small className="quote-updated">Tabela oficial com vigência em {new Date(officialCatalogUpdatedAt+"T12:00:00").toLocaleDateString("pt-BR")}</small>}
        </div>
        <label className="quote-label" htmlFor="quote-name">Seu nome</label>
        <input id="quote-name" value={name} onChange={e=>{setName(e.target.value);setErrors(old=>({...old,name:""}));}} placeholder="Como podemos te chamar?"/>
        {errors.name && <small className="quote-error">{errors.name}</small>}
        <label className="quote-label" htmlFor="quote-notes">Quer deixar algum detalhe? <small>OPCIONAL</small></label>
        <textarea id="quote-notes" rows="3" value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Ex.: quero saber sobre lance, disponibilidade..."/>
        {errors.whatsapp && <small className="quote-error">{errors.whatsapp}</small>}
        <button type="button" className="quote-send" onClick={send}><MessageCircle size={19}/> {seller?.button_text || "Ir para meu WhatsApp"} <ArrowRight size={18}/></button>
        <p className="quote-legal">Valores e condições estão sujeitos à confirmação na proposta oficial. Seguro prestamista é acrescido somente quando contratado.</p>
      </section>
    </section>
    <footer className="quote-footer"><span>HONDA CONSÓRCIO</span><span>{seller?.city || "Atendimento personalizado"}</span></footer>
  </main>;
}
