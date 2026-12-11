import React, { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Bike, CheckCircle2, ChevronRight, CircleUserRound, LayoutDashboard, Link2, LogOut, MessageCircle, Palette, ShieldCheck, Smartphone, SlidersHorizontal, Store, XCircle, Gauge, Zap, Trophy, Route, Flag, CircleDot, Cog, Flame, Star, Compass } from "lucide-react";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import { slugify, normalizeBrazilWhatsapp, isValidBrazilWhatsapp } from "./lib/validation";
import ProposalWizard from "./ProposalWizard";
import { models } from "./catalog";
import "./styles.css";
import "./platform.css";

const THEME_PALETTES = [
  { id:"red", name:"Honda Red", color:"#ff2948" },
  { id:"cyan", name:"Neon Cyan", color:"#00d9ff" },
  { id:"blue", name:"Electric Blue", color:"#477bff" },
  { id:"violet", name:"Cyber Violet", color:"#a855f7" },
  { id:"green", name:"Neon Green", color:"#39e58c" },
  { id:"amber", name:"Turbo Amber", color:"#ffad33" }
];
const PROFILE_SYMBOLS = [
  { id:"bike", name:"Moto", Icon:Bike }, { id:"shield", name:"Escudo", Icon:ShieldCheck },
  { id:"gauge", name:"Velocímetro", Icon:Gauge }, { id:"zap", name:"Energia", Icon:Zap },
  { id:"trophy", name:"Conquista", Icon:Trophy }, { id:"route", name:"Estrada", Icon:Route },
  { id:"flag", name:"Bandeira", Icon:Flag }, { id:"wheel", name:"Roda", Icon:CircleDot },
  { id:"cog", name:"Engrenagem", Icon:Cog }, { id:"flame", name:"Potência", Icon:Flame },
  { id:"star", name:"Destaque", Icon:Star }, { id:"compass", name:"Direção", Icon:Compass }
];
function SymbolMark({symbol="bike",size=24}) {
  const Icon = PROFILE_SYMBOLS.find(item=>item.id===symbol)?.Icon || Bike;
  return <Icon size={size}/>;
}
function readRoute() {
  const value = window.location.hash.replace(/^#\/?/, "");
  return value ? value.split("/") : ["home"];
}
function App() {
  const [route, setRoute] = useState(readRoute());
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [authMode, setAuthMode] = useState("login");
  const [auth, setAuth] = useState({ email:"", password:"", display_name:"", slug:"", whatsapp:"", city:"" });
  const [profiles, setProfiles] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showWizard, setShowWizard] = useState(false);
  const [selectedModel, setSelectedModel] = useState("");
  const [publicProfile, setPublicProfile] = useState(null);
  const [publicLoading, setPublicLoading] = useState(false);
  const [uploading, setUploading] = useState({ avatar: false, cover: false });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    const change = () => { setRoute(readRoute()); setShowWizard(false); };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) setSession(nextSession);
    });
    supabase.auth.getSession()
      .then(({ data, error: authError }) => {
        if (authError) throw authError;
        if (active) setSession(data.session);
      })
      .catch(authError => {
        if (active) {
          setError(authError.message || "Não foi possível verificar sua sessão.");
          setLoading(false);
        }
      });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      if (!session?.user) {
        if (active) { setProfile(null); setLoading(false); }
        return;
      }
      try {
        const { data, error: err } = await supabase.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
        if (err) throw err;
        if (active) setProfile(data || null);
      } catch (err) {
        if (active) {
          setProfile(null);
          setError(err.message || "Não foi possível carregar seu perfil.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProfile();
    return () => { active = false; };
  }, [session]);

  useEffect(() => {
    let active = true;
    async function loadPublic() {
      if (route[0] !== "v" || !route[1]) { setPublicProfile(null); setPublicLoading(false); return; }
      if (!supabase) { setPublicProfile(null); setPublicLoading(false); return; }
      setPublicLoading(true);
      try {
        const { data, error: err } = await supabase.from("profiles").select("id,display_name,slug,whatsapp,city,bio,avatar_url,cover_url,theme_primary,theme_background,theme_text,button_text,profile_symbol,status,role").eq("slug", route[1]).eq("status", "approved").maybeSingle();
        if (err) throw err;
        if (active) setPublicProfile(data || null);
      } catch (err) {
        if (active) {
          setPublicProfile(null);
          setError(err.message || "Não foi possível carregar esta página.");
        }
      } finally {
        if (active) setPublicLoading(false);
      }
    }
    if (supabase) loadPublic();
    return () => { active = false; };
  }, [route]);

  useEffect(() => {
    if (profile) setEditing({ ...profile });
  }, [profile]);

  const go = path => { window.location.hash = "/" + path; setError(""); setNotice(""); };
  const setField = (key, value) => setAuth(old => ({...old, [key]:value}));

  async function submitAuth(event) {
    event.preventDefault(); setError(""); setNotice("");
    try {
      if (!supabase) throw new Error("A autenticação ainda não está configurada.");
      if (authMode === "signup") {
        const normalizedSlug = slugify(auth.slug || auth.display_name);
        if (!auth.display_name.trim()) throw new Error("Informe seu nome profissional.");
        if (!normalizedSlug) throw new Error("Escolha um endereço válido para sua página.");
        if (!isValidBrazilWhatsapp(auth.whatsapp)) throw new Error("Informe um WhatsApp brasileiro válido com DDD.");
        if (auth.password.length < 8) throw new Error("A senha precisa ter pelo menos 8 caracteres.");
        const { data, error: err } = await supabase.auth.signUp({
          email: auth.email.trim().toLowerCase(), password: auth.password,
          options: { data: { display_name: auth.display_name.trim(), slug: normalizedSlug, whatsapp: normalizeBrazilWhatsapp(auth.whatsapp), city: auth.city.trim() } }
        });
        if (err) throw err;
        if (data.session) go("painel");
        else setNotice("Cadastro recebido! Sua conta ficará pendente até a aprovação do administrador. Se a confirmação por e-mail estiver ativada, confirme seu endereço antes de entrar.");
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email:auth.email, password:auth.password });
        if (err) throw err;
        go("painel");
      }
    } catch (err) { setError(err.message || "Não foi possível concluir."); }
  }

  async function uploadImage(kind, file) {
    if (!file) return;
    setError(""); setNotice("");
    const allowedTypes = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" };
    if (!profile?.id) { setError("Entre novamente para enviar imagens."); return; }
    if (!allowedTypes[file.type]) { setError("Formato não permitido. Use JPG, PNG, WEBP, GIF ou AVIF."); return; }
    if (file.size > 5 * 1024 * 1024) { setError("A imagem deve ter no máximo 5 MB."); return; }
    const extension = allowedTypes[file.type];
    const path = profile.id + "/" + kind + "-" + Date.now() + "." + extension;
    setUploading(old => ({ ...old, [kind]: true }));
    try {
      const { error: uploadError } = await supabase.storage.from("vendor-assets").upload(path, file, {
        cacheControl: "3600", contentType: file.type, upsert: false
      });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from("vendor-assets").getPublicUrl(path);
      const field = kind === "avatar" ? "avatar_url" : "cover_url";
      setEditing(old => ({ ...old, [field]: data.publicUrl }));
      setNotice("Imagem enviada! Clique em “Salvar personalização” para publicar na sua página.");
    } catch (err) {
      setError(err.message || "Não foi possível enviar a imagem.");
    } finally {
      setUploading(old => ({ ...old, [kind]: false }));
    }
  }

  async function saveProfile(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!editing || !profile?.id) return;
    setSavingProfile(true);
    try {
      const payload = {
        avatar_url: editing.avatar_url || "",
        theme_primary: editing.theme_primary || "#ff2948",
        profile_symbol: editing.profile_symbol || "bike"
      };
      const { data, error: err } = await supabase.from("profiles").update(payload).eq("id", profile.id).select().single();
      if (err) throw err;
      setProfile(data);
      setEditing(data);
      setNotice("Sua página foi atualizada!");
    } catch (err) {
      setError(err.message || "Não foi possível salvar sua página.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function loadVendors() {
    try {
      const { data, error: err } = await supabase.from("profiles").select("*").order("created_at", {ascending:false});
      if (err) throw err;
      setProfiles(data || []);
    } catch (err) {
      setError(err.message || "Não foi possível carregar os vendedores.");
    }
  }
  useEffect(() => { if(profile?.role === "admin" && profile?.status === "approved" && route[0] === "admin") loadVendors(); }, [profile, route]);

  async function changeStatus(id, status) {
    if (!["pending", "approved", "rejected", "suspended"].includes(status)) {
      setError("Situação solicitada inválida.");
      return;
    }
    try {
      const { error: err } = await supabase.from("profiles").update({status}).eq("id", id);
      if (err) throw err;
      setNotice("Situação do vendedor atualizada.");
      await loadVendors();
    } catch (err) {
      setError(err.message || "Não foi possível atualizar o acesso.");
    }
  }
  async function logout() {
    try {
      if (supabase) {
        const { error: err } = await supabase.auth.signOut();
        if (err) throw err;
      }
      setProfile(null);
      go("home");
    } catch (err) {
      setError(err.message || "Não foi possível encerrar a sessão.");
    }
  }
  async function copyProfileLink() {
    const link = window.location.origin + window.location.pathname + "#/v/" + profile.slug;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(link);
      } else {
        const field = document.createElement("textarea");
        field.value = link;
        field.setAttribute("readonly", "");
        field.style.position = "absolute";
        field.style.left = "-9999px";
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand("copy");
        field.remove();
        if (!copied) throw new Error("Seu navegador não permitiu copiar o link.");
      }
      setNotice("Link da sua vitrine copiado!");
    } catch (err) {
      setError(err.message || "Não foi possível copiar o link. Copie o endereço manualmente.");
    }
  }

  if (!isSupabaseConfigured) return <main className="platform-shell"><section className="setup-card"><div className="platform-logo"><Bike/></div><span className="eyebrow">PLATAFORMA DE CONSULTORES HONDA</span><h1>Seu espaço de vendas começa aqui.</h1><p>O sistema já está preparado para autenticação e perfis individuais. Falta conectar seu projeto Supabase para ativar os cadastros.</p><ol><li>Crie um projeto no Supabase.</li><li>Execute o arquivo <code>supabase/schema.sql</code> no SQL Editor.</li><li>Configure <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> nas variáveis de ambiente.</li><li>Publique novamente a aplicação.</li></ol><p className="setup-note">Não coloque a chave <code>service_role</code> no frontend.</p><a className="primary-btn" href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">Abrir Supabase <ArrowRight size={16}/></a></section></main>;

  if (loading) return <div className="platform-loading">Carregando sua área...</div>;

  if (route[0] === "v") {
    if (publicLoading) return <div className="platform-loading">Carregando página...</div>;
    if (showWizard && publicProfile) return <ProposalWizard seller={publicProfile} initialModel={selectedModel} onBack={() => setShowWizard(false)}/>;
    if (!publicProfile) return <main className="platform-shell"><section className="setup-card"><h1>Página não encontrada</h1><p>Este endereço não existe ou o vendedor ainda não foi aprovado.</p><button className="primary-btn" onClick={() => go("home")}>Voltar ao início</button></section></main>;
    const normalizedSellerWhatsapp = normalizeBrazilWhatsapp(publicProfile.whatsapp);
    const hasWhatsapp = Boolean(normalizedSellerWhatsapp);
    const whatsappUrl = hasWhatsapp ? "https://wa.me/" + normalizedSellerWhatsapp : null;
    const featuredModels = models.map(name => ({
      name,
      type: name.startsWith("Pop") || name.startsWith("Biz") || name.startsWith("Elite") ? "URBANA" :
        name.startsWith("CG") || name.startsWith("CB") ? "STREET" :
        name.includes("Bros") || name.includes("XRE") || name.includes("Tornado") || name.includes("Africa") || name.includes("TRX") ? "ADVENTURE" : "SCOOTER / TOURING",
      image: name === "Pop 110i ES" ? "https://www.honda.com.br/motos/sites/hda/files/2026-04/HOME_Lateral_860x550_Pop%20azul.webp" :
        name.startsWith("Biz") ? "https://www.honda.com.br/motos/sites/hda/files/2026-05/Home%20-%20EX%20-%20Cinza%20Perolizado%20%28%20Pearl%20Stark%20Gray%20%29%20HERO.webp" :
        name === "CG 160 Titan" ? "https://www.honda.com.br/motos/sites/hda/files/2026-10/CG%20Titan%20Lateral%20Azul%20copy_1.webp" :
        name.includes("Bros") ? "https://www.honda.com.br/motos/sites/hda/files/2026-09/0260%20HONDA%20MOTOS%2031-08-26%20ok%20b.webp" : ""
    }));
    const ProfileSymbol = PROFILE_SYMBOLS.find(item=>item.id===publicProfile.profile_symbol)?.Icon || Bike;
    return <main className="public-profile storefront" style={{"--brand":publicProfile.theme_primary || "#ff2948","--page-bg":"#09090e","--ink":"#f7f7fa"}}>
      <header className="store-header">
        <a className="store-logo" href={"#/v/"+publicProfile.slug} onClick={e=>{e.preventDefault();document.getElementById("top")?.scrollIntoView({behavior:"smooth"});}}><span className="store-logo-symbol"><ProfileSymbol size={21}/></span><span><strong>{publicProfile.display_name}</strong><small>CONSULTOR HONDA</small></span></a>
        <nav className="store-menu"><a href={"#/v/"+publicProfile.slug} onClick={e=>{e.preventDefault();document.getElementById("modelos")?.scrollIntoView({behavior:"smooth"});}}>Modelos</a><a href={"#/v/"+publicProfile.slug} onClick={e=>{e.preventDefault();document.getElementById("consorcio")?.scrollIntoView({behavior:"smooth"});}}>Consórcio</a><a href={"#/v/"+publicProfile.slug} onClick={e=>{e.preventDefault();document.getElementById("sobre")?.scrollIntoView({behavior:"smooth"});}}>Meu atendimento</a></nav>
        {hasWhatsapp ? <a className="store-whatsapp" href={whatsappUrl} target="_blank" rel="noreferrer"><MessageCircle size={16}/> <span>Falar comigo</span></a> : <span className="store-whatsapp" aria-disabled="true">WhatsApp não configurado</span>}
      </header>

      <section className="store-hero" id="top" style={publicProfile.cover_url ? {backgroundImage:"linear-gradient(90deg,rgba(9,10,13,.94) 0%,rgba(9,10,13,.78) 48%,rgba(9,10,13,.25) 100%),url("+publicProfile.cover_url+")"} : {}}>
        <div className="store-hero-content">
          <span className="store-eyebrow"><i/> SUA CONQUISTA COMEÇA AQUI</span>
          <h1>Sua próxima Honda<br/><em>começa com um plano.</em></h1>
          <p>Escolha o modelo que combina com você e conte comigo para encontrar o caminho ideal para conquistar sua moto.</p>
          <div className="store-hero-actions"><button onClick={()=>document.getElementById("modelos")?.scrollIntoView({behavior:"smooth"})}>{publicProfile.button_text || "Escolher minha moto"} <ArrowRight size={18}/></button><a href={"#/v/"+publicProfile.slug} onClick={e=>{e.preventDefault();document.getElementById("modelos")?.scrollIntoView({behavior:"smooth"});}}>Explorar modelos <ChevronRight size={17}/></a></div>
          <div className="store-consultant-chip">{publicProfile.avatar_url ? <img src={publicProfile.avatar_url} alt=""/> : <span className="store-avatar-fallback"><CircleUserRound size={22}/></span>}<span><strong>{publicProfile.display_name}</strong><small>{publicProfile.city ? "Consultor Honda • "+publicProfile.city : "Seu consultor Honda"}</small></span><span className="store-online-dot"/></div>
        </div>
        <button type="button" className="store-hero-product" onClick={()=>{setSelectedModel("Pop 110i ES");setShowWizard(true);}} aria-label="Selecionar Honda Pop 110i ES"><div className="store-product-orbit"/><img src="https://www.honda.com.br/motos/sites/hda/files/2026-04/HOME_Lateral_860x550_Pop%20azul.webp" alt="Honda Pop 110i ES"/><div className="store-product-tag"><small>DESTAQUE HONDA</small><strong>Pop 110i ES</strong><span>Conheça as opções de consórcio</span></div></button>
        <div className="store-hero-watermark">HONDA</div>
      </section>

      <section className="store-proofbar"><div><ShieldCheck size={19}/><span><strong>Atendimento personalizado</strong><small>Do primeiro contato à sua conquista</small></span></div><div><SlidersHorizontal size={19}/><span><strong>Plano sob medida</strong><small>Escolha prazo e modalidade</small></span></div><div><MessageCircle size={19}/><span><strong>Contato direto</strong><small>Converse com seu consultor</small></span></div></section>

      <section className="store-models" id="modelos">
        <div className="store-section-head"><div><span className="store-eyebrow dark">ESCOLHA A SUA HONDA</span><h2>Qual delas combina<br/>com a sua próxima fase?</h2></div><button onClick={()=>document.getElementById("modelos")?.scrollIntoView({behavior:"smooth"})}>Ver opções de consórcio <ArrowUpRight size={16}/></button></div>
        <div className="store-model-grid">{featuredModels.map((model,index)=><button className={"store-model-card model-tone-"+index} key={model.name} onClick={()=>{setSelectedModel(model.name);setShowWizard(true);}}><span className="model-card-top"><small>{model.type}</small><ArrowUpRight size={17}/></span><span className="model-bike-art">{model.image ? <img src={model.image} alt={"Honda "+model.name} loading="lazy"/> : <span className="model-bike-placeholder"><Bike size={76}/><small>HONDA</small></span>}</span><span className="model-card-bottom"><strong>{model.name}</strong><small>Conhecer planos e parcelas <ChevronRight size={14}/></small></span></button>)}</div>
        <p className="store-model-note">Modelos da tabela Honda de dezembro/2026. Escolha sua moto para ver as modalidades e os prazos disponíveis.</p>
      </section>

      <section className="store-consortium" id="consorcio">
        <div className="store-consortium-art"><div className="consortium-ring ring-one"/><div className="consortium-ring ring-two"/><ProfileSymbol size={150} strokeWidth={.85}/><span>PLANEJE HOJE.<br/>CONQUISTE NO SEU TEMPO.</span></div>
        <div className="store-consortium-copy"><span className="store-eyebrow">CONSÓRCIO NACIONAL HONDA</span><h2>Um caminho planejado para chegar à sua Honda.</h2><p>Com o consórcio, você participa de um grupo e pode ser contemplado por sorteio ou lance, conforme as regras. Eu te ajudo a entender os planos e escolher uma opção alinhada ao que você procura.</p><ul><li><CheckCircle2 size={17}/> Sem juros, com taxa de administração</li><li><CheckCircle2 size={17}/> Possibilidade de contemplação por sorteio ou lance</li><li><CheckCircle2 size={17}/> Acompanhamento próximo do seu consultor</li></ul><button onClick={()=>document.getElementById("modelos")?.scrollIntoView({behavior:"smooth"})}>Escolher minha moto <ArrowRight size={17}/></button></div>
      </section>

      <section className="store-steps"><div className="store-section-head centered"><div><span className="store-eyebrow dark">É MAIS SIMPLES DO QUE PARECE</span><h2>Da escolha ao atendimento,<br/>um passo de cada vez.</h2></div></div><div className="store-step-grid"><article><b>01</b><span className="step-icon"><Bike size={23}/></span><h3>Escolha sua moto</h3><p>Encontre o modelo que faz sentido para sua rotina e seus planos.</p></article><article><b>02</b><span className="step-icon"><SlidersHorizontal size={23}/></span><h3>Monte sua simulação</h3><p>Informe o plano, o prazo e os detalhes que deseja avaliar.</p></article><article><b>03</b><span className="step-icon"><MessageCircle size={23}/></span><h3>Converse comigo</h3><p>Recebo sua solicitação e continuo o atendimento pelo WhatsApp.</p></article></div></section>

      <section className="store-about" id="sobre"><div className="store-about-photo">{publicProfile.avatar_url ? <img src={publicProfile.avatar_url} alt={"Foto de "+publicProfile.display_name}/> : <CircleUserRound size={72}/>}<span>SEU CONSULTOR HONDA</span></div><div className="store-about-copy"><span className="store-eyebrow dark">ATENDIMENTO DE PESSOA PARA PESSOA</span><h2>Conte comigo para sua próxima conquista.</h2><p>{publicProfile.bio || "Estou aqui para ajudar você a conhecer as opções de consórcio Honda, esclarecer dúvidas e acompanhar sua jornada até a conquista da sua moto."}</p><strong>{publicProfile.display_name}</strong><small>{publicProfile.city || "Consultor Honda"}</small>{hasWhatsapp ? <a href={whatsappUrl} target="_blank" rel="noreferrer"><MessageCircle size={17}/> Chamar no WhatsApp</a> : <span className="store-contact-disabled">WhatsApp não configurado</span>}</div></section>

      <section className="store-final-cta"><span className="store-eyebrow">VAMOS COMEÇAR?</span><h2>A Honda que você quer<br/>pode estar mais perto.</h2><p>Faça sua simulação e receba atendimento personalizado.</p><button onClick={()=>document.getElementById("modelos")?.scrollIntoView({behavior:"smooth"})}>Escolher minha moto <ArrowRight size={18}/></button></section>
      <footer className="store-footer"><div className="store-footer-brand"><Bike size={20}/><span><strong>{publicProfile.display_name}</strong><small>CONSULTOR HONDA</small></span></div><p>Consórcio é uma modalidade de autofinanciamento. A contemplação ocorre por sorteio ou lance, conforme as regras do grupo, sem garantia de data.</p>{hasWhatsapp ? <a href={whatsappUrl} target="_blank" rel="noreferrer">WhatsApp <ArrowUpRight size={14}/></a> : <span>WhatsApp não configurado</span>}</footer>
    </main>;
  }

  if (route[0] === "cadastro" || route[0] === "login") {
    return <main className="platform-shell auth-shell">
      <section className="auth-showcase"><a className="auth-brand" href="#/home"><span><Bike size={23}/></span><strong>HONDA <small>CONSULTOR DIGITAL</small></strong></a><div className="auth-showcase-copy"><span className="eyebrow">SUA OPERAÇÃO DIGITAL</span><h2>Seu trabalho merece uma experiência <em>à altura.</em></h2><p>Organize sua vitrine, apresente os modelos Honda e transforme interesse em conversas comerciais.</p></div><div className="auth-screen-preview"><div className="auth-preview-top"><span/><span/><span/></div><div className="auth-preview-cover"><small>CONSULTOR HONDA</small><strong>Sua próxima Honda começa aqui.</strong></div><div className="auth-preview-content"><div className="auth-preview-pill">VITRINE PERSONALIZADA</div><div className="auth-preview-bike"><Bike size={35}/><span><strong>Modelos Honda</strong><small>Conheça as opções</small></span></div><div className="auth-preview-bars"><i/><i/><i/></div></div></div><div className="auth-showcase-foot"><span><ShieldCheck size={15}/> Acesso individual e protegido</span><span>PLATAFORMA DE CONSULTORES HONDA</span></div></section>
      <section className="auth-card"><button className="text-link" onClick={() => go("home")}>← Voltar ao início</button><div className="auth-mobile-mark"><span className="platform-logo"><Bike/></span></div><span className="eyebrow">ÁREA DO CONSULTOR</span><h1>{authMode === "signup" ? "Crie seu acesso." : "Que bom ter você de volta."}</h1><p>{authMode === "signup" ? "Cadastre seus dados profissionais. Seu perfil será publicado depois da aprovação." : "Entre para acessar seu painel e gerenciar sua vitrine digital."}</p>
        <form onSubmit={submitAuth} className="platform-form">{authMode === "signup" && <><label>Nome profissional<input required value={auth.display_name} onChange={e=>setField("display_name",e.target.value)} placeholder="Seu nome"/></label><label>Endereço da sua página<div className="slug-input"><span>/v/</span><input required value={auth.slug} onChange={e=>setField("slug",slugify(e.target.value))} placeholder="seu-nome"/></div></label><label>WhatsApp comercial<input required value={auth.whatsapp} onChange={e=>setField("whatsapp",e.target.value)} placeholder="(82) 99999-9999"/></label><label>Cidade<input required value={auth.city} onChange={e=>setField("city",e.target.value)} placeholder="Sua cidade"/></label></>}<label>E-mail<input type="email" required value={auth.email} onChange={e=>setField("email",e.target.value)} placeholder="voce@email.com"/></label><label>Senha<input type="password" minLength="8" required value={auth.password} onChange={e=>setField("password",e.target.value)} placeholder="Mínimo de 8 caracteres"/></label>{error && <p className="platform-error">{error}</p>}{notice && <p className="platform-notice">{notice}</p>}<button className="primary-btn full-btn" type="submit">{authMode === "signup" ? "Enviar cadastro para aprovação" : "Entrar na plataforma"} <ArrowRight size={17}/></button></form><button className="text-link centered" onClick={()=>{setAuthMode(authMode==="signup"?"login":"signup");setError("");setNotice("");}}>{authMode==="signup"?"Já tem uma conta? Entrar":"Ainda não tem conta? Cadastre-se"}</button><div className="auth-security"><ShieldCheck size={15}/> Seus dados são utilizados para gerenciar seu acesso à plataforma.</div>
      </section>
    </main>;
  }

  if (route[0] === "admin") {
    if (!profile || profile.role !== "admin" || profile.status !== "approved") return <main className="platform-shell"><section className="setup-card"><h1>Acesso restrito</h1><p>Esta área é exclusiva do administrador da plataforma.</p><button className="primary-btn" onClick={()=>go("painel")}>Voltar ao painel</button></section></main>;
    const pending = profiles.filter(p=>p.status==="pending");
    return <main className="dashboard-shell dashboard-admin"><header className="dashboard-top"><div className="platform-logo"><Bike/></div><div><strong>Administração</strong><small>Gestão de vendedores</small></div><button onClick={logout} className="logout-btn"><LogOut size={16}/> Sair</button></header><section className="dashboard-content"><div className="dashboard-heading"><span className="eyebrow">CONTROLE DA PLATAFORMA</span><h1>Vendedores cadastrados</h1><p>Aprove, rejeite ou suspenda os acessos à plataforma.</p></div><div className="stat-row"><div className="stat-card"><strong>{profiles.length}</strong><span>Total de perfis</span></div><div className="stat-card"><strong>{pending.length}</strong><span>Aguardando aprovação</span></div><div className="stat-card"><strong>{profiles.filter(p=>p.status==="approved"&&p.role==="vendor").length}</strong><span>Vendedores ativos</span></div></div>{error&&<p className="platform-error">{error}</p>}{notice&&<p className="platform-notice">{notice}</p>}<div className="vendor-list">{profiles.filter(p=>p.role!=="admin").map(p=><article className="vendor-row" key={p.id}><div className="vendor-avatar">{p.avatar_url?<img src={p.avatar_url} alt=""/>:<CircleUserRound/>}</div><div className="vendor-info"><strong>{p.display_name}</strong><span>{p.city} • /v/{p.slug}</span><small>{p.whatsapp}</small></div><span className={"status-pill "+p.status}>{p.status==="pending"?"Pendente":p.status==="approved"?"Aprovado":p.status==="rejected"?"Rejeitado":"Suspenso"}</span><div className="vendor-actions">{(p.status==="pending"||p.status==="rejected")&&<button className="approve-btn" onClick={()=>changeStatus(p.id,"approved")}><CheckCircle2 size={15}/> Aprovar</button>}{p.status==="pending"&&<button className="reject-btn" onClick={()=>changeStatus(p.id,"rejected")}><XCircle size={15}/> Rejeitar</button>}{p.status==="approved"&&<button className="reject-btn" onClick={()=>changeStatus(p.id,"suspended")}><XCircle size={15}/> Suspender</button>}{p.status==="suspended"&&<button className="approve-btn" onClick={()=>changeStatus(p.id,"approved")}><CheckCircle2 size={15}/> Reativar</button>}</div></article>)}</div></section></main>;
  }

  if (!session) return <main className="marketing-shell">
    <header className="marketing-nav">
      <a className="marketing-brand" href="#/home"><span className="marketing-brand-mark"><Bike size={22}/></span><span>HONDA <small>CONSULTOR DIGITAL</small></span></a>
      <nav><a href="#recursos">Recursos</a><a href="#como-funciona">Como funciona</a></nav>
      <div className="marketing-nav-actions"><button className="nav-login" onClick={()=>{setAuthMode("login");go("login");}}>Entrar</button><button className="nav-cta" onClick={()=>{setAuthMode("signup");go("cadastro");}}>Criar minha página <ArrowRight size={15}/></button></div>
    </header>

    <section className="marketing-hero">
      <div className="marketing-hero-copy">
        <span className="marketing-kicker"><span/> PLATAFORMA PARA CONSULTORES HONDA</span>
        <h1>Seu atendimento Honda merece uma <em>presença digital de verdade.</em></h1>
        <p>Tenha sua própria página de vendas, simulador de consórcio e ferramentas para transformar interesse em conversa no WhatsApp.</p>
        <div className="marketing-hero-actions">
          <button className="marketing-primary" onClick={()=>{setAuthMode("signup");go("cadastro");}}>Criar minha página <ArrowRight size={17}/></button>
          <button className="marketing-secondary" onClick={()=>{setAuthMode("login");go("login");}}>Já tenho cadastro</button>
        </div>
        <div className="marketing-proof"><span><CheckCircle2 size={16}/> Perfil individual</span><span><CheckCircle2 size={16}/> Personalização própria</span><span><CheckCircle2 size={16}/> Atendimento direto</span></div>
      </div>
      <div className="marketing-visual">
        <div className="visual-glow"/>
        <div className="visual-float visual-float-top"><span className="float-icon"><Link2 size={17}/></span><div><strong>Seu link exclusivo</strong><small>Pronto para compartilhar</small></div><CheckCircle2 size={17}/></div>
        <div className="phone-mockup">
          <div className="phone-speaker"/>
          <div className="phone-screen">
            <div className="phone-cover"><span>CONSULTOR HONDA</span><div className="phone-avatar">KH</div></div>
            <div className="phone-profile"><strong>Seu nome aqui</strong><small>Consultor Honda • Sua cidade</small><p>Atendimento personalizado para ajudar você a conquistar sua próxima Honda.</p><div className="phone-action">Montar minha proposta <ArrowUpRight size={14}/></div></div>
            <div className="phone-section-label">ESCOLHA SUA HONDA</div>
            <div className="phone-bike-row"><span><Bike size={20}/></span><div><strong>Simulador Honda</strong><small>Modelos e opções de plano</small></div><ArrowRight size={15}/></div>
            <div className="phone-bottom"><span/><span/><span/></div>
          </div>
        </div>
        <div className="visual-float visual-float-bottom"><span className="float-whatsapp">↗</span><div><strong>Lead no seu WhatsApp</strong><small>Com os dados da proposta</small></div></div>
      </div>
    </section>

    <section className="marketing-strip"><div><strong>Uma estrutura completa</strong><span>para você divulgar seu trabalho com sua própria identidade.</span></div><div className="strip-items"><span><Smartphone size={17}/> Mobile first</span><span><SlidersHorizontal size={17}/> Personalizável</span><span><ShieldCheck size={17}/> Acesso controlado</span></div></section>

    <section className="marketing-section" id="recursos">
      <div className="section-heading"><span className="marketing-kicker">FERRAMENTAS PARA O DIA A DIA</span><h2>Mais do que um link na bio.<br/><em>Uma estrutura para vender.</em></h2><p>Seu cliente encontra as informações, escolhe o modelo e chega até você com uma intenção de compra mais clara.</p></div>
      <div className="marketing-feature-grid">
        <article className="marketing-feature feature-large"><div className="feature-icon"><Store size={22}/></div><span className="feature-index">01 / VITRINE DIGITAL</span><h3>Sua página, sua identidade.</h3><p>Use sua foto, capa, apresentação, cores e link personalizado. Cada consultor tem seu próprio espaço para divulgar.</p><div className="feature-mini-profile"><div className="mini-cover"/><div className="mini-avatar">KH</div><strong>Seu nome profissional</strong><small>Consultor Honda • Sua cidade</small><span>Montar minha proposta <ArrowRight size={13}/></span></div></article>
        <article className="marketing-feature"><div className="feature-icon"><Bike size={22}/></div><span className="feature-index">02 / SIMULADOR</span><h3>O cliente começa a proposta online.</h3><p>Uma jornada guiada para escolher a moto, o plano, o prazo e informar os dados de contato.</p><div className="feature-models"><span>POP</span><span>BIZ</span><span>CG</span><span>BROS</span><span>SAHARA</span></div></article>
        <article className="marketing-feature"><div className="feature-icon"><Palette size={22}/></div><span className="feature-index">03 / PERSONALIZAÇÃO</span><h3>Sem cara de página genérica.</h3><p>O vendedor controla os elementos da própria vitrine, enquanto a plataforma mantém a estrutura e a experiência organizadas.</p><div className="color-swatches"><i/><i/><i/><span>IDENTIDADE DO CONSULTOR</span></div></article>
        <article className="marketing-feature"><div className="feature-icon"><Smartphone size={22}/></div><span className="feature-index">04 / EXPERIÊNCIA MOBILE</span><h3>Feita para abrir no celular.</h3><p>Compartilhe o endereço no Instagram, WhatsApp ou onde seu cliente estiver. A navegação se adapta à tela.</p><div className="mobile-preview"><div/><div/><div/></div></article>
      </div>
    </section>

    <section className="marketing-how" id="como-funciona">
      <div className="how-copy"><span className="marketing-kicker">SIMPLES DE COMEÇAR</span><h2>Do cadastro ao seu link de vendas.</h2><p>Você cria sua conta, aguarda a aprovação e personaliza sua página. Depois, é só compartilhar seu endereço exclusivo.</p><button className="marketing-primary" onClick={()=>{setAuthMode("signup");go("cadastro");}}>Quero criar meu perfil <ArrowRight size={17}/></button></div>
      <div className="how-steps"><div><b>01</b><span><strong>Faça seu cadastro</strong><small>Informe seus dados profissionais e crie seu acesso.</small></span><CheckCircle2 size={18}/></div><div><b>02</b><span><strong>Aguarde a aprovação</strong><small>O administrador libera o acesso à plataforma.</small></span><CheckCircle2 size={18}/></div><div><b>03</b><span><strong>Personalize sua página</strong><small>Adicione foto, capa, cores e informações de contato.</small></span><CheckCircle2 size={18}/></div><div><b>04</b><span><strong>Compartilhe e atenda</strong><small>Envie seu link e receba solicitações no WhatsApp.</small></span><CheckCircle2 size={18}/></div></div>
    </section>

    <section className="marketing-bottom-cta"><div><span className="marketing-kicker">SUA PRESENÇA DIGITAL COMEÇA AQUI</span><h2>Seu próximo cliente pode estar a um clique.</h2><p>Crie seu perfil e monte uma vitrine que tenha a sua cara.</p></div><button className="marketing-primary" onClick={()=>{setAuthMode("signup");go("cadastro");}}>Criar minha página <ArrowRight size={17}/></button></section>
    <footer className="marketing-footer"><a className="marketing-brand" href="#/home"><span className="marketing-brand-mark"><Bike size={20}/></span><span>HONDA <small>CONSULTOR DIGITAL</small></span></a><span>Plataforma independente para organização do atendimento de consultores Honda.</span><button onClick={()=>{setAuthMode("login");go("login");}}>Área do vendedor <ArrowUpRight size={14}/></button></footer>
  </main>;

  if (!profile) return <main className="platform-shell"><section className="setup-card"><h1>Perfil ainda não carregado</h1><p>Saia e entre novamente. Se o problema continuar, confira a configuração do banco.</p><button className="primary-btn" onClick={logout}>Sair</button></section></main>;
  if (profile.status !== "approved") return <main className="platform-shell"><section className="setup-card"><div className="pending-icon"><ShieldCheck/></div><span className="eyebrow">CADASTRO RECEBIDO</span><h1>{profile.status==="rejected"?"Cadastro não aprovado":profile.status==="suspended"?"Acesso suspenso":"Estamos revisando seu cadastro"}</h1><p>{profile.status==="rejected"?"Entre em contato com o administrador para entender os próximos passos.":profile.status==="suspended"?"Seu acesso foi suspenso. Entre em contato com o administrador para verificar a situação.":"Seu perfil está aguardando aprovação. Assim que o administrador liberar seu acesso, você poderá personalizar e divulgar sua página."}</p><button className="secondary-btn" onClick={logout}>Sair da conta</button></section></main>;

  return <main className="dashboard-shell dashboard-vendor"><header className="dashboard-top dashboard-topbar"><div className="platform-logo"><Bike/></div><div><strong>Meu painel</strong><small>Olá, {profile.display_name}</small></div><button onClick={logout} className="logout-btn"><LogOut size={16}/> Sair</button></header><section className="dashboard-content"><div className="dashboard-heading"><span className="eyebrow">SEU ESPAÇO DE VENDAS</span><h1>Vamos deixar sua vitrine pronta para vender.</h1><p>Cuide da sua identidade digital e compartilhe seu endereço com seus clientes.</p></div><div className="vendor-welcome-card"><div><span>SEU PERFIL PROFISSIONAL</span><h2>Uma presença digital com a sua identidade.</h2><p>Personalize sua página e tenha um endereço profissional para divulgar no Instagram e WhatsApp.</p><a href="#editor" onClick={e=>{e.preventDefault();document.getElementById("editor")?.scrollIntoView({behavior:"smooth"});}}>Personalizar minha vitrine <ArrowRight size={16}/></a></div><div className="welcome-art"><div className="welcome-phone"><div/><div/><div/><span><Bike size={30}/></span><i/><i/><i/></div></div></div>
    <div className="share-card"><div><small>SEU ENDEREÇO EXCLUSIVO</small><strong>{window.location.origin+window.location.pathname+"#/v/"+profile.slug}</strong></div><button onClick={copyProfileLink}>Copiar link</button><a href={"#/v/"+profile.slug} target="_blank">Visualizar ↗</a></div>
    {error&&<p className="platform-error">{error}</p>}{notice&&<p className="platform-notice">{notice}</p>}
    {editing&&<form id="editor" className="editor-card" onSubmit={saveProfile} style={{"--brand":editing.theme_primary||"#ff2948"}}>
      <div className="editor-title"><span className="editor-title-icon"><Palette/></span><div><strong>Personalização da vitrine</strong><small>Escolha uma identidade neon. O layout e as informações comerciais permanecem padronizados.</small></div></div>
      <div className="personalization-section"><span className="personalization-label">COR DA SUA VITRINE</span><p>Seis combinações neon, sempre com fundo escuro e texto claro.</p><div className="theme-palette-grid">{THEME_PALETTES.map(palette=><button type="button" key={palette.id} className={"theme-swatch "+(editing.theme_primary===palette.color?"selected":"")} onClick={()=>setEditing({...editing,theme_primary:palette.color})} aria-pressed={editing.theme_primary===palette.color}><i style={{"--swatch":palette.color}}/><span>{palette.name}</span>{editing.theme_primary===palette.color&&<CheckCircle2 size={16}/>}</button>)}</div></div>
      <div className="personalization-section"><span className="personalization-label">SÍMBOLO DO CONSULTOR</span><p>Escolha um emblema para identificar sua página.</p><div className="profile-symbol-grid">{PROFILE_SYMBOLS.map(({id,name,Icon})=><button type="button" key={id} className={"profile-symbol-option "+((editing.profile_symbol||"bike")===id?"selected":"")} onClick={()=>setEditing({...editing,profile_symbol:id})} aria-pressed={(editing.profile_symbol||"bike")===id}><Icon size={23}/><span>{name}</span></button>)}</div></div>
      <label className="wide image-upload-field profile-avatar-upload">FOTO DE PERFIL
        <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={e=>uploadImage("avatar",e.target.files?.[0])} disabled={uploading.avatar}/>
        <small>{uploading.avatar ? "Enviando foto..." : "Envie uma foto sua. JPG, PNG, WEBP ou AVIF, até 5 MB."}</small>
        {editing.avatar_url&&<img className="upload-preview avatar-upload-preview" src={editing.avatar_url} alt="Prévia da foto de perfil"/>}
      </label>
      <div className="editor-preview personalization-preview" style={{"--brand":editing.theme_primary||"#ff2948"}}><div className="preview-dot" style={{background:editing.theme_primary||"#ff2948"}}/>{editing.avatar_url?<img className="upload-preview avatar-upload-preview" src={editing.avatar_url} alt="Prévia do perfil"/>:<span className="preview-symbol"><SymbolMark symbol={editing.profile_symbol||"bike"} size={25}/></span>}<strong>{profile.display_name}</strong><span>CONSULTOR HONDA</span><p>Identidade visual aplicada à sua vitrine.</p></div>
      <button className="primary-btn full-btn" type="submit" disabled={savingProfile||uploading.avatar}>{savingProfile?"Salvando...":"Salvar personalização"}</button>
    </form>}
    {profile.role==="admin"&&<button className="secondary-btn admin-link" onClick={()=>go("admin")}><LayoutDashboard size={17}/> Abrir administração</button>}</section></main>;
}
export default App;