import React, { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Bike, CheckCircle2, CircleUserRound, LayoutDashboard, Link2, LogOut, Palette, ShieldCheck, Smartphone, SlidersHorizontal, Store, UserCheck, XCircle } from "lucide-react";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import ProposalWizard from "./ProposalWizard";
import "./styles.css";
import "./platform.css";

function readRoute() {
  const value = window.location.hash.replace(/^#\/?/, "");
  return value ? value.split("/") : ["home"];
}
function slugify(value) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
function normalizeBrazilWhatsapp(value) { const digits = String(value || "").replace(/\D/g, ""); return digits.startsWith("55") || (digits.length !== 10 && digits.length !== 11) ? digits : "55" + digits; }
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
  const [publicProfile, setPublicProfile] = useState(null);
  const [publicLoading, setPublicLoading] = useState(false);
  const [uploading, setUploading] = useState({ avatar: false, cover: false });

  useEffect(() => {
    const change = () => { setRoute(readRoute()); setShowWizard(false); };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({data}) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      if (!session?.user) { if(active){setProfile(null);setLoading(false);} return; }
      const { data, error: err } = await supabase.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
      if (active) { setProfile(data || null); if(err) setError(err.message); setLoading(false); }
    }
    loadProfile();
    return () => { active = false; };
  }, [session]);

  useEffect(() => {
    let active = true;
    async function loadPublic() {
      if (route[0] !== "v" || !route[1]) { setPublicProfile(null); setPublicLoading(false); return; }
      setPublicLoading(true);
      const { data } = await supabase.from("profiles").select("id,display_name,slug,whatsapp,city,bio,avatar_url,cover_url,theme_primary,theme_background,theme_text,button_text,status,role").eq("slug", route[1]).eq("status", "approved").maybeSingle();
      if (active) { setPublicProfile(data || null); setPublicLoading(false); }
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
      if (authMode === "signup") {
        const normalizedSlug = slugify(auth.slug || auth.display_name);
        if (!normalizedSlug) throw new Error("Escolha um endereço válido para sua página.");
        if (auth.password.length < 8) throw new Error("A senha precisa ter pelo menos 8 caracteres.");
        const { data, error: err } = await supabase.auth.signUp({
          email: auth.email, password: auth.password,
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
    if (!file.type.startsWith("image/")) { setError("Escolha um arquivo de imagem."); return; }
    if (file.size > 5 * 1024 * 1024) { setError("A imagem deve ter no máximo 5 MB."); return; }
    const extension = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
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
    event.preventDefault(); setError(""); setNotice("");
    const payload = {
      display_name: editing.display_name.trim(), slug: slugify(editing.slug),
      whatsapp: normalizeBrazilWhatsapp(editing.whatsapp), city: editing.city,
      bio: editing.bio || "", avatar_url: editing.avatar_url || "", cover_url: editing.cover_url || "",
      theme_primary: editing.theme_primary, theme_background: editing.theme_background,
      theme_text: editing.theme_text, button_text: editing.button_text || "Montar minha proposta"
    };
    const { data, error: err } = await supabase.from("profiles").update(payload).eq("id", profile.id).select().single();
    if (err) setError(err.message);
    else { setProfile(data); setEditing(data); setNotice("Sua página foi atualizada!"); }
  }

  async function loadVendors() {
    const { data, error: err } = await supabase.from("profiles").select("*").order("created_at", {ascending:false});
    if (err) setError(err.message); else setProfiles(data || []);
  }
  useEffect(() => { if(profile?.role === "admin" && route[0] === "admin") loadVendors(); }, [profile, route]);

  async function changeStatus(id, status) {
    const { error: err } = await supabase.from("profiles").update({status}).eq("id", id);
    if (err) setError(err.message); else { setNotice("Situação do vendedor atualizada."); loadVendors(); }
  }
  async function logout() { await supabase.auth.signOut(); setProfile(null); go("home"); }

  if (!isSupabaseConfigured) return <main className="platform-shell"><section className="setup-card"><div className="platform-logo"><Bike/></div><span className="eyebrow">PLATAFORMA DE CONSULTORES HONDA</span><h1>Seu espaço de vendas começa aqui.</h1><p>O sistema já está preparado para autenticação e perfis individuais. Falta conectar seu projeto Supabase para ativar os cadastros.</p><ol><li>Crie um projeto no Supabase.</li><li>Execute o arquivo <code>supabase/schema.sql</code> no SQL Editor.</li><li>Configure <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> nas variáveis de ambiente.</li><li>Publique novamente a aplicação.</li></ol><p className="setup-note">Não coloque a chave <code>service_role</code> no frontend.</p><a className="primary-btn" href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">Abrir Supabase <ArrowRight size={16}/></a></section></main>;

  if (loading) return <div className="platform-loading">Carregando sua área...</div>;

  if (route[0] === "v") {
    if (publicLoading) return <div className="platform-loading">Carregando página...</div>;
    if (showWizard && publicProfile) return <ProposalWizard seller={publicProfile} onBack={() => setShowWizard(false)}/>;
    if (!publicProfile) return <main className="platform-shell"><section className="setup-card"><h1>Página não encontrada</h1><p>Este endereço não existe ou o vendedor ainda não foi aprovado.</p><button className="primary-btn" onClick={() => go("home")}>Voltar ao início</button></section></main>;
    return <main className="public-profile" style={{"--brand":publicProfile.theme_primary,"--page-bg":publicProfile.theme_background,"--ink":publicProfile.theme_text}}>
      <header className="seller-nav"><div className="seller-brand"><span className="seller-brand-mark"><Bike size={19}/></span><div><strong>{publicProfile.display_name}</strong><small>CONSULTOR(A) HONDA</small></div></div><a href={"https://wa.me/"+normalizeBrazilWhatsapp(publicProfile.whatsapp)} target="_blank" rel="noreferrer"><span>Falar com consultor</span><ArrowUpRight size={16}/></a></header>
      <section className="seller-hero" style={publicProfile.cover_url ? {backgroundImage:"linear-gradient(90deg,rgba(10,10,14,.86),rgba(10,10,14,.35)),url("+publicProfile.cover_url+")"} : {}}>
        <div className="seller-hero-inner">
          <div className="seller-profile-photo">{publicProfile.avatar_url ? <img src={publicProfile.avatar_url} alt={"Foto de "+publicProfile.display_name}/> : <CircleUserRound size={52}/>}</div>
          <span className="seller-kicker">SEU PRÓXIMO PASSO COMEÇA AQUI</span>
          <h1>Encontre sua próxima <em>Honda.</em></h1>
          <p className="seller-name">{publicProfile.display_name} {publicProfile.city ? "• "+publicProfile.city : ""}</p>
          <p className="seller-bio">{publicProfile.bio || "Atendimento personalizado para ajudar você a planejar sua próxima Honda."}</p>
          <button className="seller-main-cta" onClick={() => setShowWizard(true)}>{publicProfile.button_text || "Montar minha proposta"} <ArrowRight size={18}/></button>
          <span className="seller-secure"><ShieldCheck size={15}/> Atendimento direto com seu consultor</span>
        </div>
      </section>
      <section className="seller-benefits"><div><span><Bike size={19}/></span><strong>Escolha seu modelo</strong><small>Conheça as opções Honda</small></div><div><span><SlidersHorizontal size={19}/></span><strong>Monte sua proposta</strong><small>Plano e prazo desejados</small></div><div><span><Smartphone size={19}/></span><strong>Fale diretamente</strong><small>Continue pelo WhatsApp</small></div></section>
      <section className="seller-next-step"><div><span className="seller-kicker">ATENDIMENTO PERSONALIZADO</span><h2>Vamos encontrar a Honda certa para você?</h2><p>Inicie sua proposta em poucos passos. Você informa o que procura e seu consultor continua o atendimento com você.</p></div><button onClick={() => setShowWizard(true)}>{publicProfile.button_text || "Montar minha proposta"} <ArrowRight size={17}/></button></section>
      <footer className="seller-footer"><div><strong>{publicProfile.display_name}</strong><span>{publicProfile.city || "Consultor Honda"}</span></div><p>Consórcio é modalidade de autofinanciamento. A contemplação ocorre conforme as regras do grupo, por sorteio ou lance, e não possui garantia de data.</p><a href={"https://wa.me/"+normalizeBrazilWhatsapp(publicProfile.whatsapp)} target="_blank" rel="noreferrer">WhatsApp <ArrowUpRight size={14}/></a></footer>
    </main>;
  }

  if (route[0] === "cadastro" || route[0] === "login") {
    return <main className="platform-shell"><section className="auth-card"><button className="text-link" onClick={() => go("home")}>← Voltar</button><div className="platform-logo"><Bike/></div><span className="eyebrow">ÁREA DO CONSULTOR</span><h1>{authMode === "signup" ? "Cadastre seu perfil" : "Entre na sua conta"}</h1><p>{authMode === "signup" ? "Crie sua página personalizada. Ela será publicada depois da aprovação." : "Acesse seu painel e gerencie sua página de vendas."}</p>
      <form onSubmit={submitAuth} className="platform-form">
        {authMode === "signup" && <><label>Nome profissional<input required value={auth.display_name} onChange={e=>setField("display_name",e.target.value)} placeholder="Seu nome"/></label><label>Endereço da sua página<div className="slug-input"><span>/v/</span><input required value={auth.slug} onChange={e=>setField("slug",slugify(e.target.value))} placeholder="seu-nome"/></div></label><label>WhatsApp comercial<input required value={auth.whatsapp} onChange={e=>setField("whatsapp",e.target.value)} placeholder="(82) 99999-9999"/></label><label>Cidade<input required value={auth.city} onChange={e=>setField("city",e.target.value)} placeholder="Sua cidade"/></label></>}
        <label>E-mail<input type="email" required value={auth.email} onChange={e=>setField("email",e.target.value)} placeholder="voce@email.com"/></label><label>Senha<input type="password" minLength="8" required value={auth.password} onChange={e=>setField("password",e.target.value)} placeholder="Mínimo de 8 caracteres"/></label>
        {error && <p className="platform-error">{error}</p>}{notice && <p className="platform-notice">{notice}</p>}
        <button className="primary-btn full-btn" type="submit">{authMode === "signup" ? "Enviar cadastro para aprovação" : "Entrar"} <ArrowRight size={17}/></button>
      </form><button className="text-link centered" onClick={()=>{setAuthMode(authMode==="signup"?"login":"signup");setError("");setNotice("");}}>{authMode==="signup"?"Já tem uma conta? Entrar":"Ainda não tem conta? Cadastre-se"}</button></section></main>;
  }

  if (route[0] === "admin") {
    if (!profile || profile.role !== "admin") return <main className="platform-shell"><section className="setup-card"><h1>Acesso restrito</h1><p>Esta área é exclusiva do administrador da plataforma.</p><button className="primary-btn" onClick={()=>go("painel")}>Voltar ao painel</button></section></main>;
    const pending = profiles.filter(p=>p.status==="pending");
    return <main className="dashboard-shell"><header className="dashboard-top"><div className="platform-logo"><Bike/></div><div><strong>Administração</strong><small>Gestão de vendedores</small></div><button onClick={logout} className="logout-btn"><LogOut size={16}/> Sair</button></header><section className="dashboard-content"><div className="dashboard-heading"><span className="eyebrow">CONTROLE DA PLATAFORMA</span><h1>Vendedores cadastrados</h1><p>Aprove, rejeite ou suspenda os acessos à plataforma.</p></div><div className="stat-row"><div className="stat-card"><strong>{profiles.length}</strong><span>Total de perfis</span></div><div className="stat-card"><strong>{pending.length}</strong><span>Aguardando aprovação</span></div><div className="stat-card"><strong>{profiles.filter(p=>p.status==="approved"&&p.role==="vendor").length}</strong><span>Vendedores ativos</span></div></div>{error&&<p className="platform-error">{error}</p>}{notice&&<p className="platform-notice">{notice}</p>}<div className="vendor-list">{profiles.filter(p=>p.role!=="admin").map(p=><article className="vendor-row" key={p.id}><div className="vendor-avatar">{p.avatar_url?<img src={p.avatar_url} alt=""/>:<CircleUserRound/>}</div><div className="vendor-info"><strong>{p.display_name}</strong><span>{p.city} • /v/{p.slug}</span><small>{p.whatsapp}</small></div><span className={"status-pill "+p.status}>{p.status==="pending"?"Pendente":p.status==="approved"?"Aprovado":p.status==="rejected"?"Rejeitado":"Suspenso"}</span><div className="vendor-actions">{p.status!=="approved"&&<button className="approve-btn" onClick={()=>changeStatus(p.id,"approved")}><CheckCircle2 size={15}/> Aprovar</button>}{p.status!=="rejected"&&<button className="reject-btn" onClick={()=>changeStatus(p.id,"rejected")}><XCircle size={15}/> Rejeitar</button>}</div></article>)}</div></section></main>;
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
  if (profile.status !== "approved") return <main className="platform-shell"><section className="setup-card"><div className="pending-icon"><ShieldCheck/></div><span className="eyebrow">CADASTRO RECEBIDO</span><h1>{profile.status==="rejected"?"Cadastro não aprovado":"Estamos revisando seu cadastro"}</h1><p>{profile.status==="rejected"?"Entre em contato com o administrador para entender os próximos passos.":"Seu perfil está aguardando aprovação. Assim que o administrador liberar seu acesso, você poderá personalizar e divulgar sua página."}</p><button className="secondary-btn" onClick={logout}>Sair da conta</button></section></main>;

  return <main className="dashboard-shell"><header className="dashboard-top"><div className="platform-logo"><Bike/></div><div><strong>Meu painel</strong><small>Olá, {profile.display_name}</small></div><button onClick={logout} className="logout-btn"><LogOut size={16}/> Sair</button></header><section className="dashboard-content"><div className="dashboard-heading"><span className="eyebrow">ÁREA DO VENDEDOR</span><h1>Personalize sua página.</h1><p>Altere sua identidade visual e compartilhe seu endereço exclusivo.</p></div>
    <div className="share-card"><div><small>SEU LINK PÚBLICO</small><strong>{window.location.origin+window.location.pathname+"#/v/"+profile.slug}</strong></div><button onClick={()=>navigator.clipboard?.writeText(window.location.origin+window.location.pathname+"#/v/"+profile.slug)}>Copiar link</button><a href={"#/v/"+profile.slug} target="_blank">Visualizar ↗</a></div>
    {error&&<p className="platform-error">{error}</p>}{notice&&<p className="platform-notice">{notice}</p>}
    {editing&&<form className="editor-card" onSubmit={saveProfile}><div className="editor-title"><Palette/><div><strong>Identidade da sua página</strong><small>Personalize conteúdo, cores e imagens.</small></div></div><div className="editor-grid">
      <label>Nome de exibição<input required value={editing.display_name} onChange={e=>setEditing({...editing,display_name:e.target.value})}/></label>
      <label>Link personalizado<div className="slug-input"><span>/v/</span><input required value={editing.slug} onChange={e=>setEditing({...editing,slug:slugify(e.target.value)})}/></div></label>
      <label>WhatsApp comercial<input required value={editing.whatsapp} onChange={e=>setEditing({...editing,whatsapp:e.target.value})}/></label>
      <label>Cidade<input value={editing.city} onChange={e=>setEditing({...editing,city:e.target.value})}/></label>
      <label className="wide">Apresentação<textarea rows="3" value={editing.bio} onChange={e=>setEditing({...editing,bio:e.target.value})} placeholder="Conte como você pode ajudar o cliente."/></label>
      <label className="wide image-upload-field">Foto de perfil
        <input type="file" accept="image/*" onChange={e=>uploadImage("avatar",e.target.files?.[0])} disabled={uploading.avatar}/>
        <small>{uploading.avatar ? "Enviando foto..." : "Escolha uma imagem do celular ou computador (máx. 5 MB)."}</small>
        {editing.avatar_url && <img className="upload-preview avatar-upload-preview" src={editing.avatar_url} alt="Prévia da foto de perfil"/>}
      </label>
      <label className="wide image-upload-field">Imagem de capa
        <input type="file" accept="image/*" onChange={e=>uploadImage("cover",e.target.files?.[0])} disabled={uploading.cover}/>
        <small>{uploading.cover ? "Enviando capa..." : "Escolha uma imagem para o fundo da sua página (máx. 5 MB)."}</small>
        {editing.cover_url && <img className="upload-preview cover-upload-preview" src={editing.cover_url} alt="Prévia da imagem de capa"/>}
      </label>
      <label>Cor principal<input type="color" value={editing.theme_primary} onChange={e=>setEditing({...editing,theme_primary:e.target.value})}/></label>
      <label>Cor de fundo<input type="color" value={editing.theme_background} onChange={e=>setEditing({...editing,theme_background:e.target.value})}/></label>
      <label>Cor do texto<input type="color" value={editing.theme_text} onChange={e=>setEditing({...editing,theme_text:e.target.value})}/></label>
      <label>Texto do botão<input value={editing.button_text} onChange={e=>setEditing({...editing,button_text:e.target.value})}/></label>
    </div><div className="editor-preview" style={{"--brand":editing.theme_primary,"--page-bg":editing.theme_background,"--ink":editing.theme_text}}><div className="preview-dot" style={{background:editing.theme_primary}}/>{editing.avatar_url&&<img className="upload-preview avatar-upload-preview" src={editing.avatar_url} alt="Prévia do perfil"/>}{editing.cover_url&&<img className="upload-preview cover-upload-preview" src={editing.cover_url} alt="Prévia da capa"/>}<strong>{editing.display_name}</strong><span>{editing.city}</span><p>{editing.bio||"Sua apresentação aparecerá aqui."}</p><button type="button" style={{background:editing.theme_primary}}>{editing.button_text}</button></div><button className="primary-btn full-btn" type="submit">Salvar personalização</button></form>}
    {profile.role==="admin"&&<button className="secondary-btn admin-link" onClick={()=>go("admin")}><LayoutDashboard size={17}/> Abrir administração</button>}</section></main>;
}
export default App;