"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FormEvent } from "react";
import { ArrowLeft, ArrowRight, Search, ShieldCheck, UsersRound, X } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { Toast } from "@/components/toast";
import type { AccountRole, AccountStatus, AccountUser } from "@/types/auth";
import {LanguageSwitcher,useLanguage} from "@/i18n/language";

type ManagedUser = AccountUser;
type UserListResponse = { users: ManagedUser[]; total: number; page: number; pageSize: number; pageCount: number };
const roles: AccountRole[] = ["USER", "VOLUNTEER", "MODERATOR", "ADMIN", "SUPER_ADMIN"];
const statuses: AccountStatus[] = ["ACTIVE", "INACTIVE", "SUSPENDED"];
const rank: Record<AccountRole, number> = { USER: 0, VOLUNTEER: 1, MODERATOR: 2, ADMIN: 3, SUPER_ADMIN: 4 };

export function UserManagement() {
  const {t}=useLanguage();
  const router = useRouter();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [actor, setActor] = useState<{ id: string; role: AccountRole } | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState<"success" | "error">("success");
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<AccountRole | "">("");
  const [statusFilter, setStatusFilter] = useState<AccountStatus | "">("");
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<ManagedUser | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");

  const filters = useMemo(() => ({ query, roleFilter, statusFilter, page }), [query, roleFilter, statusFilter, page]);
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const params = new URLSearchParams({ page: String(filters.page), pageSize: "12" });
      if (filters.query) params.set("q", filters.query);
      if (filters.roleFilter) params.set("role", filters.roleFilter);
      if (filters.statusFilter) params.set("status", filters.statusFilter);
      const [list, session] = await Promise.all([
        api<UserListResponse>(`/api/users?${params.toString()}`),
        api<{ user: { id: string; role: AccountRole } }>("/api/users/me"),
      ]);
      setUsers(list.users); setPageCount(list.pageCount); setTotal(list.total); setActor(session.user);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) router.replace("/login");
      else {
        const message = cause instanceof ApiError ? cause.message : "Could not load user accounts.";
        setError(message); setToast(message); setToastTone("error");
      }
    } finally { setLoading(false); }
  }, [filters, router]);

  useEffect(() => { void load(); }, [load]);

  function canManage(user: ManagedUser) {
    if (!actor || actor.id === user.id) return false;
    return actor.role === "SUPER_ADMIN" || rank[actor.role] > rank[user.role];
  }

  async function updateRole(user: ManagedUser, role: AccountRole) {
    if (role === user.role || !canManage(user)) return;
    if (!window.confirm(`Change ${user.name}'s role from ${t(user.role.toLowerCase())} to ${t(role.toLowerCase())}?`)) return;
    setBusyId(user.id);
    try {
      const result = await api<{ user: ManagedUser }>(`/api/users/${encodeURIComponent(user.id)}/role`, { method: "PATCH", body: JSON.stringify({ role }) });
      setUsers((current) => current.map((item) => item.id === user.id ? result.user : item));
      setToast(`${user.name}'s role was updated.`); setToastTone("success");
    } catch (cause) {
      const message = cause instanceof ApiError ? cause.message : "Could not update this role.";
      setError(message); setToast(message); setToastTone("error");
    } finally { setBusyId(""); }
  }

  async function updateStatus(user: ManagedUser, status: AccountStatus) {
    if (status === user.status || !canManage(user)) return;
    if (!window.confirm(`Set ${user.name}'s account status to ${t(status.toLowerCase()).toLowerCase()}?`)) return;
    setBusyId(user.id);
    try {
      const result = await api<{ user: ManagedUser }>(`/api/users/${encodeURIComponent(user.id)}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      setUsers((current) => current.map((item) => item.id === user.id ? result.user : item));
      setToast(`${user.name}'s account is now ${t(`status_${status.toLowerCase()}`).toLowerCase()}.`); setToastTone("success");
    } catch (cause) {
      const message = cause instanceof ApiError ? cause.message : "Could not update this account status.";
      setError(message); setToast(message); setToastTone("error");
    } finally { setBusyId(""); }
  }

  async function showDetails(user: ManagedUser) {
    try {
      const result = await api<{ user: ManagedUser }>(`/api/users/${encodeURIComponent(user.id)}`);
      setSelected(result.user);
      setEditName(result.user.name); setEditEmail(result.user.email);
    } catch (cause) {
      const message = cause instanceof ApiError ? cause.message : "Could not load user details.";
      setError(message); setToast(message); setToastTone("error");
    }
  }

  async function saveDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !canManage(selected)) return;
    setBusyId(selected.id);
    try {
      const result = await api<{ user: ManagedUser }>(`/api/users/${encodeURIComponent(selected.id)}`, {
        method: "PATCH", body: JSON.stringify({ name: editName, email: editEmail }),
      });
      setSelected(result.user);
      setUsers((current) => current.map((item) => item.id === result.user.id ? result.user : item));
      setToast(`${result.user.name}'s profile was updated.`); setToastTone("success");
    } catch (cause) {
      const message = cause instanceof ApiError ? cause.message : "Could not update this profile.";
      setError(message); setToast(message); setToastTone("error");
    } finally { setBusyId(""); }
  }

  async function signOut() { await api("/api/auth/logout", { method: "POST" }).catch(() => undefined); router.replace("/"); }

  return <main className="account-page"><header className="account-header"><Link className="auth-wordmark" href="/">seba<span>.</span><small>FOUNDATION</small></Link><LanguageSwitcher/><button className="signout-button" onClick={signOut}>{t("signOut")}</button></header><div className="admin-main"><Link href="/profile" className="account-home"><ArrowLeft size={15} /> Your profile</Link><div className="account-heading admin-heading"><div className="account-avatar"><UsersRound size={24} /></div><div><p className="eyebrow">{t("peopleAccess")}</p><h1>{t("adminUsers")}</h1><p>{t("userManagementDescription")}</p></div></div>
    <form className="user-filters" onSubmit={(event) => { event.preventDefault(); setPage(1); setQuery(queryInput.trim()); }}><label className="user-search"><span className="sr-only">{t("searchByName")}</span><Search size={16} /><input value={queryInput} onChange={(event) => setQueryInput(event.target.value)} placeholder={t("searchByName")} /><button type="submit">{t("search")}</button></label><label><span className="sr-only">{t("filterByRole")}</span><select value={roleFilter} onChange={(event) => { setPage(1); setRoleFilter(event.target.value as AccountRole | ""); }}><option value="">{t("allRoles")}</option>{roles.map((role) => <option key={role} value={role}>{t(`role_${role.toLowerCase()}`)}</option>)}</select></label><label><span className="sr-only">{t("filterByStatus")}</span><select value={statusFilter} onChange={(event) => { setPage(1); setStatusFilter(event.target.value as AccountStatus | ""); }}><option value="">{t("allStatuses")}</option>{statuses.map((status) => <option key={status} value={status}>{t(`status_${status.toLowerCase()}`)}</option>)}</select></label></form>
    {error && <p className="form-error" role="alert">{t(error)}</p>}{loading ? <p className="account-loading">Loading accounts…</p> : users.length ? <><section className="user-table-wrap"><table className="user-table"><thead><tr><th>{t("person")}</th><th>{t("joined")}</th><th>{t("role")}</th><th>{t("status")}</th><th>{t("details")}</th></tr></thead><tbody>{users.map((user) => { const permitted = canManage(user); const availableRoles = actor?.role === "SUPER_ADMIN" ? roles : roles.filter((role) => rank[role] < rank.ADMIN); return <tr key={user.id}><td><span className="managed-name">{user.name}{user.id === actor?.id && <small>{t("you")}</small>}</span><span className="managed-email">{user.email}</span></td><td>{new Date(user.createdAt).toLocaleDateString()}</td><td><label className="sr-only" htmlFor={`role-${user.id}`}>{t("role")}: {user.name}</label><select id={`role-${user.id}`} value={user.role} disabled={!permitted || busyId === user.id} onChange={(event) => void updateRole(user, event.target.value as AccountRole)}>{!availableRoles.includes(user.role) && <option value={user.role}>{t(`role_${user.role.toLowerCase()}`)}</option>}{availableRoles.map((role) => <option key={role} value={role}>{t(`role_${role.toLowerCase()}`)}</option>)}</select></td><td><label className="sr-only" htmlFor={`status-${user.id}`}>{t("status")}: {user.name}</label><select id={`status-${user.id}`} className={`status-select status-${user.status.toLowerCase()}`} value={user.status} disabled={!permitted || busyId === user.id} onChange={(event) => void updateStatus(user, event.target.value as AccountStatus)}>{statuses.map((status) => <option key={status} value={status}>{t(`status_${status.toLowerCase()}`)}</option>)}</select></td><td><button className="detail-button" onClick={() => void showDetails(user)}>{t("view")}</button></td></tr>; })}</tbody></table></section><div className="pagination"><span>{total} account{total === 1 ? "" : "s"} · Page {page} of {Math.max(1, pageCount)}</span><div><button className="button button-outline" disabled={page <= 1 || loading} onClick={() => setPage((current) => Math.max(1, current - 1))}><ArrowLeft size={14} /> Previous</button><button className="button button-outline" disabled={pageCount === 0 || page >= pageCount || loading} onClick={() => setPage((current) => current + 1)}>{t("next")} <ArrowRight size={14} /></button></div></div></> : <div className="account-card user-empty"><ShieldCheck size={20} /><h2>{t("noResults")}</h2><p>{t("tryAnotherSearch")}</p></div>}
    <p className="admin-note">{t("userSecurityNote")}</p></div><footer className="account-footer">© 2026 Seba Foundation · Made with care</footer>
    {selected && <div className="detail-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}><section className="detail-dialog" role="dialog" aria-modal="true" aria-labelledby="user-detail-title"><button className="detail-close" aria-label={t("close")} onClick={() => setSelected(null)}><X size={18} /></button><p className="eyebrow">{t("accountDetails")}</p><h2 id="user-detail-title">{selected.name}</h2><dl><div><dt>{t("role")}</dt><dd>{t(`role_${selected.role.toLowerCase()}`)}</dd></div><div><dt>{t("status")}</dt><dd>{t(`status_${selected.status.toLowerCase()}`)}</dd></div><div><dt>{t("joined")}</dt><dd>{new Date(selected.createdAt).toLocaleString()}</dd></div><div><dt>{t("lastSignIn")}</dt><dd>{selected.lastLoginAt ? new Date(selected.lastLoginAt).toLocaleString() : "Not yet"}</dd></div></dl>{canManage(selected) && <form className="auth-form managed-profile-form" onSubmit={saveDetails}><h3>{t("updateProfile")}</h3><label>{t("fullName")}<input value={editName} onChange={(event) => setEditName(event.target.value)} minLength={2} maxLength={80} required /></label><label>{t("emailAddress")}<input type="email" value={editEmail} onChange={(event) => setEditEmail(event.target.value)} maxLength={254} required /></label><button className="button button-dark" disabled={busyId === selected.id}>{busyId === selected.id ? "Saving…" : "Save profile"}<ArrowRight size={15} /></button></form>}</section></div>}
    <Toast message={toast} tone={toastTone} onClose={() => setToast("")} /></main>;
}
