import { useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button, Card, ErrorText, Field, Input, PageHeader, useToast } from "@/component/admin/ui";
import { AvatarEditor } from "@/component/AvatarEditor";

export default function AccountPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.newPassword !== form.confirm) return setError("Mật khẩu nhập lại không khớp");
    setBusy(true);
    try {
      await api("/auth/me/password", {
        method: "PATCH",
        body: { currentPassword: form.currentPassword, newPassword: form.newPassword },
      });
      setForm({ currentPassword: "", newPassword: "", confirm: "" });
      toast("Đã đổi mật khẩu");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Tài khoản" description={`${user.name} · ${user.email}`} />
      <Card className="mb-5 max-w-lg">
        <AvatarEditor />
      </Card>
      <Card className="max-w-lg">
        <h2 className="mb-4 font-serif text-2xl">Đổi mật khẩu</h2>
        <form onSubmit={submit} className="space-y-4">
          <ErrorText>{error}</ErrorText>
          <Field label="Mật khẩu hiện tại">
            <Input type="password" required autoComplete="current-password" value={form.currentPassword} onChange={set("currentPassword")} />
          </Field>
          <Field label="Mật khẩu mới" hint="Tối thiểu 8 ký tự.">
            <Input type="password" required minLength={8} autoComplete="new-password" value={form.newPassword} onChange={set("newPassword")} />
          </Field>
          <Field label="Nhập lại mật khẩu mới">
            <Input type="password" required minLength={8} autoComplete="new-password" value={form.confirm} onChange={set("confirm")} />
          </Field>
          <Button type="submit" loading={busy}>
            Cập nhật mật khẩu
          </Button>
        </form>
      </Card>
    </>
  );
}
