import { useEffect, useState } from "react";
import { AdminButton } from "./AdminButton";
import { fetchJson } from "./shared";
import type { AdminUser } from "./types";

export function OrganizationUsers({
  apiBase,
  token,
  organizationId,
}: {
  apiBase: string;
  token: string;
  organizationId: string;
}) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    async function load() {
      try {
        const data = await fetchJson<AdminUser[]>(`${apiBase}/users`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        if (!Array.isArray(data)) throw new Error("Resposta inválida ao carregar usuários.");
        const members = data
          .filter((user) => user.organization_id === organizationId)
          .sort((a, b) =>
            (a.full_name || a.email).localeCompare(b.full_name || b.email, "pt-BR")
          );
        if (!controller.signal.aborted) setUsers(members);
      } catch {
        if (!controller.signal.aborted) setError("Não foi possível carregar os usuários desta organização.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [apiBase, token, organizationId, attempt]);

  return (
    <div style={{ borderTop: "1px solid rgba(10,40,75,0.10)", paddingTop: 12, fontSize: 12 }}>
      {loading ? (
        <div role="status">Carregando usuários...</div>
      ) : error ? (
        <div role="alert" style={{ color: "#991b1b" }}>
          {error}{" "}
          <AdminButton size="small" onClick={() => setAttempt((value) => value + 1)}>
            Tentar novamente
          </AdminButton>
        </div>
      ) : !users.length ? (
        <div>Nenhum usuário pertence a esta organização.</div>
      ) : (
        <div style={{ display: "grid", gap: 14 }}>
          {[true, false].map((active) => {
            const members = users.filter((user) => user.is_active === active);
            return (
              <section key={String(active)} aria-label={active ? "Usuários ativos" : "Usuários inativos"}>
                <div style={{ fontWeight: 800, marginBottom: 6, color: active ? "#166534" : "#64748b" }}>
                  {active ? "Ativos" : "Inativos"} ({members.length})
                </div>
                {!members.length ? (
                  <div style={{ color: "#64748b" }}>Nenhum usuário {active ? "ativo" : "inativo"}.</div>
                ) : (
                  <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 6 }}>
                    {members.map((user) => (
                      <li key={user.id} style={{ padding: "8px 10px", borderRadius: 8, background: "rgba(241,245,249,0.85)", overflowWrap: "anywhere" }}>
                        <div style={{ fontWeight: 700 }}>{user.full_name || user.email}</div>
                        {user.full_name && <div style={{ color: "#64748b", marginTop: 2 }}>{user.email}</div>}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
