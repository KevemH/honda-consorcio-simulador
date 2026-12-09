import React, { useEffect, useState } from "react";
import { ArrowRight, Bike, CheckCircle2, CircleUserRound, LayoutDashboard, LogOut, Palette, ShieldCheck, Store, UserCheck, XCircle } from "lucide-react";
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
      <header className="public-top"><strong>CONSÓRCIO HONDA</strong><a href="#/login">Área do vendedor</a></header>
      <section className="public-hero" style={publicProfile.cover_url ? {backgroundImage:"linear-gradient(90deg,rgba(0,0,0,.78),rgba(0,0,0,.18)),url("+publicProfile.cover_url+")"} : {}}>
        <div className="public-person">{publicProfile.avatar_url ? <img src={publicProfile.avatar_url} alt="Foto do consultor"/> : <div className="public-avatar-fallback"><CircleUserRound size={44}/></div>}
          <span className="eyebrow">CONSULTOR(A) HONDA</span><h1>{publicProfile.display_name}</h1><p>{publicProfile.city}</p><p className="public-bio">{publicProfile.bio || "Atendimento personalizado para ajudar você a planejar sua próxima Honda."}</p>
          <button className="primary-btn" onClick={() => setShowWizard(true)}>{publicProfile.button_text || "Montar minha proposta"} <ArrowRight size={18}/></button>
        </div>
      </section>
      <footer className="public-footer">Consórcio é modalidade de autofinanciamento. A contemplação segue as regras do grupo e não possui data garantida.</footer>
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

  if (!session) return <main className="platform-shell"><section className="setup-card home-card"><div className="platform-logo"><Bike/></div><span className="eyebrow">PLATAFORMA DE VENDEDORES HONDA</span><h1>Uma página de vendas com a sua identidade.</h1><p>Crie seu perfil, personalize sua página e compartilhe seu próprio link para receber propostas diretamente no seu WhatsApp.</p><div className="home-actions"><button className="primary-btn" onClick={()=>{setAuthMode("signup");go("cadastro");}}>Criar minha página <ArrowRight size={17}/></button><button className="secondary-btn" onClick={()=>{setAuthMode("login");go("login");}}>Já tenho cadastro</button></div><div className="home-features"><span><Palette/> Personalização livre</span><span><ShieldCheck/> Aprovação de cadastro</span><span><Store/> Link individual</span></div></section></main>;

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