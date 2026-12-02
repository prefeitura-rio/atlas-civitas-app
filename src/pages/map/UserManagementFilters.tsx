import { useEffect, useId, useRef, useState } from "react";
import { Building2, Check, ChevronDown, RefreshCw, Search, X } from "lucide-react";
import { AdminButton } from "./AdminButton";
import "./user-management-filters.css";

type Props = {
  search: string;
  onSearchChange: (value: string) => void;
  organizationId: string;
  onOrganizationChange: (value: string) => void;
  organizations: { id: string; name: string; organization_type: string }[];
  loadingOrganizations: boolean;
  loading: boolean;
  onReload: () => void;
};

export function UserManagementFilters({
  search, onSearchChange, organizationId, onOrganizationChange,
  organizations, loadingOrganizations, loading, onReload,
}: Props) {
  const [open, setOpen] = useState(false);
  const [organizationSearch, setOrganizationSearch] = useState("");
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const selected = organizations.find((organization) => organization.id === organizationId);
  const query = organizationSearch.trim().toLocaleLowerCase("pt-BR");
  const options = organizations.filter((organization) =>
    `${organization.name} ${organization.organization_type}`.toLocaleLowerCase("pt-BR").includes(query)
  );
  const hasFilters = !!(search || organizationId);

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: MouseEvent) {
      if (event.target instanceof Node && !wrapperRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("mousedown", closeOutside);
    return () => document.removeEventListener("mousedown", closeOutside);
  }, [open]);

  function selectOrganization(value: string) {
    onOrganizationChange(value);
    setOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <div className="userFilters">
      <div className="userFiltersFields">
        <label className="userFiltersField">
          <span className="userFiltersLabel">Buscar usuário</span>
          <span className="userFiltersSearch">
            <Search size={17} aria-hidden="true" />
            <input
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Nome, email, CPF ou matrícula"
            />
            {search && (
              <button type="button" className="userFiltersIcon" aria-label="Limpar busca" onClick={() => onSearchChange("")}>
                <X size={14} />
              </button>
            )}
          </span>
        </label>

        <div
          className="userFiltersField userFiltersOrganization"
          ref={wrapperRef}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              setOpen(false);
              triggerRef.current?.focus();
            }
          }}
        >
          <span className="userFiltersLabel" id={`${menuId}-label`}>Organização</span>
          <button
            type="button"
            ref={triggerRef}
            className={`userFiltersTrigger ${organizationId ? "userFiltersTriggerSelected" : ""}`}
            aria-labelledby={`${menuId}-label ${menuId}-value`}
            aria-expanded={open}
            aria-controls={open ? menuId : undefined}
            aria-haspopup="dialog"
            disabled={loadingOrganizations}
            onClick={() => {
              setOrganizationSearch("");
              setOpen((value) => !value);
            }}
          >
            <Building2 size={17} aria-hidden="true" />
            <span id={`${menuId}-value`} title={selected?.name}>
              {loadingOrganizations ? "Carregando..." : selected?.name || "Todas as organizações"}
            </span>
            <ChevronDown size={15} aria-hidden="true" className={open ? "userFiltersChevronOpen" : ""} />
          </button>
          {open && (
            <div className="userFiltersMenu" id={menuId} role="dialog" aria-label="Selecionar organização">
              <label className="userFiltersSearch userFiltersMenuSearch">
                <Search size={16} aria-hidden="true" />
                <input
                  autoFocus
                  aria-label="Buscar organização"
                  placeholder="Buscar organização..."
                  value={organizationSearch}
                  onChange={(event) => setOrganizationSearch(event.target.value)}
                />
              </label>
              <div className="userFiltersOptions">
                <button type="button" className="userFiltersOption userFiltersAll" aria-pressed={!organizationId} onClick={() => selectOrganization("")}>
                  <span>Todas as organizações</span>
                  {!organizationId && <Check size={16} aria-hidden="true" />}
                </button>
                {options.map((organization) => (
                  <button type="button" className="userFiltersOption" key={organization.id} aria-pressed={organizationId === organization.id} onClick={() => selectOrganization(organization.id)}>
                    <span><strong>{organization.name}</strong><small>{organization.organization_type}</small></span>
                    {organizationId === organization.id && <Check size={16} aria-hidden="true" />}
                  </button>
                ))}
                {!options.length && <p className="userFiltersEmpty">Nenhuma organização encontrada.</p>}
              </div>
            </div>
          )}
        </div>

        <AdminButton className="userFiltersReload" onClick={onReload} title="Recarregar usuários" aria-label="Recarregar usuários" size="icon" icon={RefreshCw} loading={loading} />
      </div>
      {hasFilters && (
        <div className="userFiltersApplied">
          <span className="userFiltersHint">Filtros aplicados</span>
          {organizationId && (
            <button type="button" className="userFiltersChip" onClick={() => onOrganizationChange("")} aria-label="Remover filtro de organização">
              <Building2 size={12} aria-hidden="true" /><span>{selected?.name || "Organização selecionada"}</span><X size={12} aria-hidden="true" />
            </button>
          )}
          <button type="button" className="userFiltersClear" onClick={() => { onSearchChange(""); onOrganizationChange(""); }}>
            Limpar filtros
          </button>
        </div>
      )}
    </div>
  );
}
