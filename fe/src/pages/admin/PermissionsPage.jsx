import { useEffect, useMemo, useState } from "react";
import { Check, Minus, Search } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { ROLE_LABELS, ROLE_TONES } from "@/lib/roles";
import { Badge, Card, ErrorText, Input, PageHeader, Select, Spinner, useToast } from "@/component/admin/ui";

export default function PermissionsPage() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [matrix, setMatrix] = useState(null);
  const [users, setUsers] = useState(null);
  const [query, setQuery] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api("/auth/permissions"), api("/users")])
      .then(([m, u]) => {
        setMatrix(m);
        setUsers(u.users);
      })
      .catch((e) => setError(e.message));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (users || []).filter(
      (u) => !q || u.name.toLowerCase().includes(q) || u.email.includes(q) || (u.phone || "").includes(q)
    );
  }, [users, query]);

  const changeRole = async (target, role) => {
    setSavingId(target.id);
    try {
      const data = await api(`/users/${target.id}`, { method: "PATCH", body: { role } });
      setUsers((list) => list.map((u) => (u.id === target.id ? data.user : u)));
      toast(`${data.user.name} → ${ROLE_LABELS[role]}`);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setSavingId(null);
    }
  };

  if (error) return <ErrorText>{error}</ErrorText>;
  if (!matrix || !users) return <Spinner />;

  return (
    <>
      <PageHeader title="Phân quyền" description="Mỗi vai trò có một bộ quyền cố định. Gán vai trò cho người dùng bên dưới." />

      {/* Role / permission matrix */}
      <div className="mb-10 overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-border">
            <tr>
              <th className="px-5 py-4 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">Quyền</th>
              {matrix.roles.map((role) => (
                <th key={role.key} className="px-5 py-4 text-center">
                  <Badge tone={ROLE_TONES[role.key]}>{role.label}</Badge>
                  <p className="mt-1.5 text-[11px] font-normal text-muted-foreground">{role.description}</p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(matrix.permissions).map(([key, label]) => (
              <tr key={key} className="border-b border-border last:border-0">
                <td className="px-5 py-3">
                  <p>{label}</p>
                  <p className="font-mono text-[11px] text-muted-foreground">{key}</p>
                </td>
                {matrix.roles.map((role) => (
                  <td key={role.key} className="px-5 py-3 text-center">
                    {role.permissions.includes(key) ? (
                      <Check className="mx-auto h-4 w-4 text-primary" strokeWidth={2.5} />
                    ) : (
                      <Minus className="mx-auto h-4 w-4 text-muted-foreground/40" />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Role assignment */}
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-left font-serif text-2xl">Gán vai trò</h2>
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="!pl-10" placeholder="Tìm người dùng…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {filtered.map((u) => (
          <Card key={u.id} className="flex items-center justify-between gap-4 !py-4">
            <div className="min-w-0">
              <p className="truncate font-medium">
                {u.name} {u.id === me.id && <span className="text-xs text-muted-foreground">(bạn)</span>}
              </p>
              <p className="truncate text-xs text-muted-foreground">{u.email}</p>
            </div>
            <Select
              className="!w-40 shrink-0"
              value={u.role}
              disabled={u.id === me.id || savingId === u.id}
              onChange={(e) => changeRole(u, e.target.value)}
              aria-label={`Vai trò của ${u.name}`}
            >
              {matrix.roles.map((role) => (
                <option key={role.key} value={role.key}>
                  {role.label}
                </option>
              ))}
            </Select>
          </Card>
        ))}
        {filtered.length === 0 && <p className="text-sm text-muted-foreground">Không tìm thấy người dùng.</p>}
      </div>
    </>
  );
}
