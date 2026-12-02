import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Building2, Check, ChevronDown, KeyRound, Save, Search, UserRound } from "lucide-react";
import { AdminButton } from "./AdminButton";
import { fetchJson } from "./shared";
import { generateStrongPassword } from "./passwordSuggestions";
import { normalizeRole, roleLabel, USER_ROLES, type UserRole } from "./roles";
import type { AdminUser } from "./types";
import "./user-editor.css";

type Organization = { id: string; name: string; organization_type: string };
type FormValues = {
  full_name: string;
  email: string;
  cpf: string | null;
  matricula: string | null;
  organization_id: string | null;
  role: UserRole;
  is_active: boolean;
};

function valuesFromUser(user: AdminUser): FormValues {
  return {
    full_name: (user.full_name || "").trim(),
    email: user.email.trim().toLowerCase(),
    cpf: (user.cpf || "").replace(/\D/g, "") || null,
    matricula: (user.matricula || "").trim() || null,
    organization_id: user.organization_id || null,
    role: normalizeRole(user.role),
    is_active: user.is_active,
  };
}

export function AdminUserEditor({ apiBase, token, userId, organizations, viewerRole, onCancel, onSaved }: {
  apiBase: string;
  token: string;
  userId: string;
  organizations: Organization[];
  viewerRole: UserRole;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [original, setOriginal] = useState<AdminUser | null>(null);
  const [form, setForm] = useState<FormValues | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [changePassword, setChangePassword] = useState(false);
  const [password, setPassword] = useState("");
  const [organizationOpen, setOrganizationOpen] = useState(false);
  const [organizationSearch, setOrganizationSearch] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const profileTriggerRef = useRef<HTMLButtonElement>(null);
  const organizationRef = useRef<HTMLDivElement>(null);
  const organizationTriggerRef = useRef<HTMLButtonElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    editorRef.current?.focus();
    editorRef.current?.scrollIntoView({ block: "start" });
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    async function load() {
      try {
        const user = await fetchJson<AdminUser>(`${apiBase}/users/${encodeURIComponent(userId)}`, {
          headers: { Authorization: `Bearer ${token}` }, signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (viewerRole === "manager" && !["user", "user_stream"].includes(user.role)) {
          throw new Error("Gestor não pode editar admin ou outro gestor.");
        }
        setOriginal(user);
        setForm(valuesFromUser(user));
      } catch (cause) {
        if (!controller.signal.aborted) setLoadError(cause instanceof Error ? cause.message : "Não foi possível carregar o usuário.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [apiBase, token, userId, viewerRole, attempt]);

  useEffect(() => {
    if (!organizationOpen && !profileOpen) return;
    function closeOutside(event: MouseEvent) {
      if (!(event.target instanceof Node)) return;
      if (!organizationRef.current?.contains(event.target)) setOrganizationOpen(false);
      if (!profileRef.current?.contains(event.target)) setProfileOpen(false);
    }
    document.addEventListener("mousedown", closeOutside);
    return () => document.removeEventListener("mousedown", closeOutside);
  }, [organizationOpen, profileOpen]);

  useEffect(() => {
    if (profileOpen) profileRef.current?.querySelector<HTMLButtonElement>('[role="option"][aria-selected="true"]')?.focus();
  }, [profileOpen]);

  function setField<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setForm((current) => current ? { ...current, [key]: value } : current);
    setError(null);
  }

  const normalized = form ? {
    ...form, full_name: form.full_name.trim(), email: form.email.trim().toLowerCase(),
    cpf: (form.cpf || "").replace(/\D/g, "") || null, matricula: (form.matricula || "").trim() || null,
  } : null;
  const baseline = original ? valuesFromUser(original) : null;
  const patch: Partial<FormValues> & { password?: string } = {};
  if (normalized && baseline) {
    for (const key of Object.keys(baseline) as Array<keyof FormValues>) {
      if (normalized[key] !== baseline[key]) Object.assign(patch, { [key]: normalized[key] });
    }
  }
  if (changePassword && password) patch.password = password;
  const changedCount = Object.keys(patch).length;
  const selectedOrganization = organizations.find((organization) => organization.id === form?.organization_id);
  const organizationOptions = organizations.filter((organization) =>
    organization.name.toLocaleLowerCase("pt-BR").includes(organizationSearch.trim().toLocaleLowerCase("pt-BR"))
  );

  function cancel() {
    if (saving) return;
    if ((changedCount || password) && !window.confirm("Descartar as alterações deste usuário?")) return;
    onCancel();
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!normalized || !changedCount || saving) return;
    if (patch.full_name !== undefined && normalized.full_name.length < 3) return setError("Informe um nome com pelo menos 3 caracteres.");
    if (patch.email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized.email)) return setError("Informe um email válido.");
    if (patch.cpf && patch.cpf.length !== 11) return setError("CPF deve ter 11 dígitos.");
    if (("cpf" in patch || "matricula" in patch) && !normalized.cpf && !normalized.matricula) return setError("Informe cpf ou matrícula.");
    if ("organization_id" in patch && !patch.organization_id) return setError("Selecione uma organização.");
    if (patch.password && (patch.password.length < 8 || new TextEncoder().encode(patch.password).length > 72)) return setError("A senha deve ter pelo menos 8 caracteres e no máximo 72 bytes.");
    setSaving(true);
    setError(null);
    try {
      await fetchJson(`${apiBase}/users/${encodeURIComponent(userId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(patch),
      });
      onSaved();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível salvar as alterações.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="userEditor" ref={editorRef} tabIndex={-1}>
      <div className="userEditorHeader">
        <span className="userEditorAvatar"><UserRound size={23} /></span>
        <div>
          <h2>Editar usuário</h2>
          <p className="userEditorIdentity">
            {original ? (
              <>
                {original.full_name && <><span className="userEditorIdentityName">{original.full_name}</span><span aria-hidden="true">·</span></>}
                <span>{original.email}</span>
              </>
            ) : "Carregando dados do usuário"}
          </p>
        </div>
        <AdminButton onClick={cancel} disabled={saving} variant="ghost" size="small" icon={ArrowLeft} className="userEditorBack">Voltar para usuários</AdminButton>
      </div>
      {loading ? <div role="status" className="userEditorLoading">Carregando usuário...</div> : loadError ? (
        <div role="alert" className="userEditorError">{loadError} <AdminButton size="small" onClick={() => setAttempt((value) => value + 1)}>Tentar novamente</AdminButton></div>
      ) : form && (
        <form onSubmit={save}>
          <fieldset disabled={saving} className="userEditorFields">
            <section className="userEditorSection">
              <h3>Dados pessoais</h3>
              <div className="userEditorGrid">
                <label>Nome completo<input value={form.full_name} maxLength={255} onChange={(event) => setField("full_name", event.target.value)} /></label>
                <label>Email<input type="email" value={form.email} onChange={(event) => setField("email", event.target.value)} /></label>
                <label><span>CPF <small>Opcional se houver matrícula</small></span><input value={form.cpf || ""} inputMode="numeric" maxLength={14} onChange={(event) => setField("cpf", event.target.value)} /></label>
                <label><span>Matrícula <small>Opcional se houver CPF</small></span><input value={form.matricula || ""} maxLength={80} onChange={(event) => setField("matricula", event.target.value)} /></label>
              </div>
            </section>
            <section className="userEditorSection">
              <h3>Organização e acesso</h3>
              <div className="userEditorGrid">
                <div className="userEditorOrganization" ref={organizationRef} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOrganizationOpen(false); }} onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); setOrganizationOpen(false); organizationTriggerRef.current?.focus(); } }}>
                  <span className="userEditorLabel" id="user-editor-organization-label">Organização</span>
                  <button ref={organizationTriggerRef} type="button" className="userEditorOrganizationTrigger" aria-labelledby="user-editor-organization-label user-editor-organization-value" aria-haspopup="dialog" aria-expanded={organizationOpen} onClick={() => { setProfileOpen(false); setOrganizationSearch(""); setOrganizationOpen((value) => !value); }}>
                    <Building2 size={16} /><span id="user-editor-organization-value">{selectedOrganization?.name || original?.organization_name || original?.orgao || "Selecionar organização"}</span><ChevronDown size={14} />
                  </button>
                  {organizationOpen && (
                    <div className="userEditorOrganizationMenu" role="dialog" aria-label="Selecionar organização do usuário">
                      <div className="userEditorOrganizationSearch"><Search size={15} /><input autoFocus aria-label="Buscar organização" placeholder="Buscar organização..." value={organizationSearch} onChange={(event) => setOrganizationSearch(event.target.value)} /></div>
                      <div className="userEditorOrganizationOptions">
                        {organizationOptions.map((organization) => <button type="button" key={organization.id} aria-pressed={organization.id === form.organization_id} onClick={() => { setField("organization_id", organization.id); setOrganizationOpen(false); organizationTriggerRef.current?.focus(); }}><span>{organization.name}</span>{organization.id === form.organization_id && <Check size={15} />}</button>)}
                        {!organizationOptions.length && <p>Nenhuma organização encontrada.</p>}
                      </div>
                    </div>
                  )}
                </div>
                <div className="userEditorProfile">
                  <span className="userEditorLabel" id="user-editor-profile-label">Perfil</span>
                  <div
                    className="customSelect"
                    ref={profileRef}
                    onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setProfileOpen(false); }}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") {
                        event.stopPropagation();
                        setProfileOpen(false);
                        profileTriggerRef.current?.focus();
                      }
                      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
                      event.preventDefault();
                      if (!profileOpen) {
                        setOrganizationOpen(false);
                        setProfileOpen(true);
                        return;
                      }
                      const options = Array.from(profileRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') || []);
                      const index = options.indexOf(document.activeElement as HTMLButtonElement);
                      const nextIndex = event.key === "Home" ? 0 : event.key === "End" ? options.length - 1 : (index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
                      options[nextIndex]?.focus();
                    }}
                  >
                    <button
                      ref={profileTriggerRef}
                      type="button"
                      className="customSelectBtn"
                      aria-labelledby="user-editor-profile-label user-editor-profile-value"
                      aria-haspopup="listbox"
                      aria-expanded={profileOpen}
                      aria-controls={profileOpen ? "user-editor-profile-options" : undefined}
                      onClick={() => { setOrganizationOpen(false); setProfileOpen((value) => !value); }}
                    >
                      <span id="user-editor-profile-value">{roleLabel(form.role)}</span>
                      <span className="customSelectChevron" />
                    </button>
                    {profileOpen && (
                      <div className="customSelectMenu" id="user-editor-profile-options" role="listbox" aria-labelledby="user-editor-profile-label">
                        {USER_ROLES.filter((role) => viewerRole !== "manager" || ["user", "user_stream"].includes(role)).map((role) => (
                          <button
                            key={role}
                            type="button"
                            role="option"
                            aria-selected={form.role === role}
                            className={`customSelectItem ${form.role === role ? "customSelectItemActive" : ""}`}
                            onClick={() => { setField("role", role); setProfileOpen(false); profileTriggerRef.current?.focus(); }}
                          >
                            {roleLabel(role)}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <label className="userEditorActive"><input type="checkbox" checked={form.is_active} onChange={(event) => setField("is_active", event.target.checked)} /><span>Usuário ativo<small>Permite acesso ao sistema conforme o perfil e a validade do usuário.</small></span></label>
            </section>
            <section className="userEditorSection userEditorSecurity">
              <div><h3><KeyRound size={16} />Senha</h3><p>A senha atual é mantida até você definir uma nova.</p></div>
              <AdminButton type="button" size="small" className="userEditorPasswordToggle" aria-expanded={changePassword} onClick={() => { setChangePassword((value) => !value); setPassword(""); }}>{changePassword ? "Cancelar troca de senha" : "Alterar senha"}</AdminButton>
              {changePassword && (
                <label className="userEditorPassword">Nova senha
                  <div>
                    <input
                      autoComplete="off"
                      spellCheck={false}
                      type="text"
                      title="Clique no campo para gerar uma senha. Clique novamente para trocar."
                      value={password}
                      onChange={(event) => { setPassword(event.target.value); setError(null); }}
                      onClick={() => { setPassword(generateStrongPassword()); setError(null); }}
                    />
                  </div>
                </label>
              )}
            </section>
          </fieldset>
          {error && <p role="alert" className="userEditorError">{error}</p>}
          <div className="userEditorFooter adminFormActions">
            <span role="status">{changedCount ? `${changedCount} ${changedCount > 1 ? "alterações pendentes" : "alteração pendente"}` : "Nenhuma alteração pendente"}</span>
            <AdminButton type="button" onClick={cancel} disabled={saving}>Cancelar</AdminButton>
            <AdminButton type="submit" variant="primary" icon={Save} disabled={!changedCount || saving} loading={saving}>Salvar alterações</AdminButton>
          </div>
        </form>
      )}
    </div>
  );
}
