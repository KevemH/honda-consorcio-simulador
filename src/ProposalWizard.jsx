import React, { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Bike, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { models } from "./catalog";
import { officialPrices, officialCatalogUpdatedAt } from "./officialCatalog";
import { normalizeBrazilWhatsapp } from "./lib/validation";

const STANDARD_TERMS = [12, 18, 24, 36, 48, 60, 80];
const money = value => Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function ProposalWizard({ seller, initialModel = "", onBack }) {
  const [model, setModel] = useState(initialModel);
  const [term, setTerm] = useState("80");
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState({});
  const whatsapp = normalizeBrazilWhatsapp(seller?.whatsapp);
  const price = officialPrices[model];
  const selectedPrice = price && Number(term) === price.term ? price.vouDeHonda : null;

  const message = useMemo(() => [
    "🏍️ *QUERO SABER MAIS SOBRE O CONSÓRCIO HONDA*",
    "",
    "*Consultor:* " + (seller?.display_name || "Consultor Honda"),
    "*Modelo:* " + model,
    "*Prazo:* " + term + " meses",
    "*Parcela oficial:* " + (selectedPrice ? money(selectedPrice.withInsurance) + " com seguro / " + money(selectedPrice.withoutInsurance) + " sem seguro" : "A confirmar com o consultor"),
    "*Nome:* " + name.trim(),
    "*Detalhes:* " + (notes.trim() || "Não informado")
  ].join("\n"), [seller, model, term, selectedPrice, name, notes]);

  const send = () => {
    const nextErrors = {};
    if (!model) nextErrors.model = "Selecione uma moto para continuar.";
    if (!name.trim()) nextErrors.name = "Digite seu nome para o consultor identificar seu atendimento.";
    if (!whatsapp) nextErrors.whatsapp = "O WhatsApp deste consultor ainda não está configurado.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    window.location.assign("https://wa.me/" + whatsapp + "?text=" + encodeURIComponent(message));
  };

  return <main className="quick-quote" style={{"--neon-red":seller?.theme_primary || "#ff3155","--neon-bg":seller?.theme_background || "#090b13"}}>
    <header className="quote-topbar">
      <button type="button" className="quote-back" onClick={onBack}><ArrowLeft size={17}/> Voltar à vitrine</button>
      <div className="quote-brand"><span><Bike size={20}/></span><div><strong>{seller?.display_name || "CONSULTOR HONDA"}</strong><small>HONDA • SIMULAÇÃO RÁPIDA</small></div></div>
      <span className="quote-live"><i/> ATENDIMENTO DIRETO</span>
    </header>
    <section className="quote-layout">
      <div className="quote-intro">
        <span className="quote-kicker"><Sparkles size={14}/> SUA PRÓXIMA CONQUISTA</span>
        <h1>Escolha. Simule.<br/><em>Chame no WhatsApp.</em></h1>
        <p>Sem formulários intermináveis. Escolha sua Honda, confira a parcela disponível e fale diretamente comigo.</p>
        <div className="quote-trust"><ShieldCheck size={16}/> Atendimento feito por {seller?.display_name || "seu consultor Honda"}</div>
        <div className="quote-orbit"><div className="quote-orbit-inner"><Bike size={78}/><span>HONDA</span></div></div>
      </div>
      <section className="quote-card">
        <div className="quote-card-head"><span>01 / SUA SIMULAÇÃO</span><span className="quote-chip">RÁPIDO E FÁCIL</span></div>
        <label className="quote-label" htmlFor="quote-model">Modelo da moto</label>
        {initialModel ? <div className="quote-selected-model"><Bike size={20}/><strong>{model}</strong><span>MODELO SELECIONADO</span></div> : <select id="quote-model" value={model} onChange={e=>{setModel(e.target.value);setErrors({});}}><option value="">Escolha o modelo</option>{models.map(m=><option key={m} value={m}>{m}</option>)}</select>}
        {errors.model && <small className="quote-error">{errors.model}</small>}
        <label className="quote-label" htmlFor="quote-term">Prazo do consórcio</label>
        <select id="quote-term" value={term} onChange={e=>setTerm(e.target.value)}>{STANDARD_TERMS.map(t=><option key={t} value={t}>{t} meses</option>)}</select>
        <div className="quote-price">
          <span>PARCELA {selectedPrice ? "OFICIAL" : "DO PLANO"}</span>
          {selectedPrice ? <><strong>{money(selectedPrice.withInsurance)}<small>/mês</small></strong><div className="quote-price-details"><span>Com seguro</span><b>{money(selectedPrice.withInsurance)}</b><span>Sem seguro</span><b>{money(selectedPrice.withoutInsurance)}</b></div></> : <><strong className="quote-price-pending">Sob consulta</strong><small className="quote-price-note">Este valor será confirmado pelo consultor. Nenhuma parcela estimada é exibida.</small></>}
          {selectedPrice && <small className="quote-updated">Tabela oficial consultada em {new Date(officialCatalogUpdatedAt+"T12:00:00").toLocaleDateString("pt-BR")}</small>}
        </div>
        <label className="quote-label" htmlFor="quote-name">Seu nome</label>
        <input id="quote-name" value={name} onChange={e=>{setName(e.target.value);setErrors(old=>({...old,name:""}));}} placeholder="Como podemos te chamar?"/>
        {errors.name && <small className="quote-error">{errors.name}</small>}
        <label className="quote-label" htmlFor="quote-notes">Quer deixar algum detalhe? <small>OPCIONAL</small></label>
        <textarea id="quote-notes" rows="3" value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Ex.: quero saber sobre lance, disponibilidade..."/>
        {errors.whatsapp && <small className="quote-error">{errors.whatsapp}</small>}
        <button type="button" className="quote-send" onClick={send}><MessageCircle size={19}/> Ir para meu WhatsApp <ArrowRight size={18}/></button>
        <p className="quote-legal">Ao continuar, você será direcionado ao WhatsApp do consultor. Valores e condições estão sujeitos à confirmação na proposta oficial.</p>
      </section>
    </section>
    <footer className="quote-footer"><span>HONDA CONSÓRCIO</span><span>{seller?.city || "Atendimento personalizado"}</span></footer>
  </main>;
}
