import { useEffect, useState } from "react";
import { Pencil, Trash2, UserPlus } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { ROLE_LABELS, ROLE_TONES } from "@/lib/roles";
import {
  Badge,
  Button,
  ConfirmModal,
  ErrorText,
  Field,
  IconButton,
  Input,
  Modal,
  PageHeader,
  Select,
  Spinner,
  Toggle,
  useToast,
} from "@/component/admin/ui";

const emptyForm = { name: "", email: "", phone: "", password: "", role: "user", active: true };

const formatDate = (value) =>
  value ? new Date(value).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" }) : "—";

const UserModal = ({ open, user, onClose, onSaved }) => {
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isEdit = Boolean(user);

  useEffect(() => {
    if (open) {
      setForm(user ? { ...emptyForm, ...user, password: "" } : emptyForm);
      setError("");
    }
  }, [open, user]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async (e) => {
    e?.preventDefault();
    setBusy(true);
    setError("");
    try {
      const body = { name: form.name, email: form.email, role: form.role };
      if (form.phone) body.phone = form.phone;
      if (isEdit) body.active = form.active;
      if (isEdit && user.emailVerified === false && form.emailVerified) body.emailVerified = true;
      if (form.password) body.password = form.password;
      const data = isEdit
        ? await api(`/users/${user.id}`, { method: "PATCH", body })
        : await api("/users", { method: "POST", body });
      onSaved(data.user, isEdit);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Sửa người dùng" : "Thêm người dùng"}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={save} loading={busy}>
            {isEdit ? "Lưu" : "Tạo tài khoản"}
          </Button>
        </>
      }
    >
      <form onSubmit={save} className="space-y-4">
        <ErrorText>{error}</ErrorText>
        <Field label="Họ tên">
          <Input required value={form.name} onChange={set("name")} />
        </Field>
        <Field label="Email">
          <Input required type="email" value={form.email} onChange={set("email")} />
        </Field>
        <Field label="Số điện thoại">
          <Input type="tel" value={form.phone || ""} onChange={set("phone")} />
        </Field>
        <Field
          label={isEdit ? "Mật khẩu mới" : "Mật khẩu"}
          hint={isEdit ? "Để trống nếu không đổi. Tối thiểu 8 ký tự." : "Tối thiểu 8 ký tự."}
        >
          <Input
            type="password"
            autoComplete="new-password"
            required={!isEdit}
            minLength={8}
            value={form.password}
            onChange={set("password")}
          />
        </Field>
        <Field
          label="Vai trò"
          hint="Quản trị viên: toàn quyền. Nhân viên: sửa ảnh, nội dung, xem đặt bàn. Khách hàng: đặt bàn, đánh giá."
        >
          <Select value={form.role} onChange={set("role")}>
            <option value="user">{ROLE_LABELS.user}</option>
            <option value="staff">{ROLE_LABELS.staff}</option>
            <option value="admin">{ROLE_LABELS.admin}</option>
          </Select>
        </Field>
        {isEdit && (
          <Toggle
            checked={form.active}
            onChange={(active) => setForm((f) => ({ ...f, active }))}
            label={form.active ? "Đang hoạt động" : "Đã khoá"}
          />
        )}
        {isEdit && user.emailVerified === false && (
          <Toggle
            checked={Boolean(form.emailVerified)}
            onChange={(emailVerified) => setForm((f) => ({ ...f, emailVerified }))}
            label={form.emailVerified ? "Xác nhận email này (cho phép đặt bàn)" : "Email chưa xác minh – bật để xác minh giúp khách"}
          />
        )}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
};

export default function UsersPage() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState({ open: false, user: null });
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    api("/users")
      .then((d) => setUsers(d.users))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const onSaved = (saved, isEdit) => {
    setUsers((list) => (isEdit ? list.map((u) => (u.id === saved.id ? saved : u)) : [saved, ...list]));
    toast(isEdit ? "Đã cập nhật người dùng" : "Đã tạo người dùng");
  };

  const confirmDelete = async () => {
    setDeleteBusy(true);
    try {
      await api(`/users/${deleting.id}`, { method: "DELETE" });
      setUsers((list) => list.filter((u) => u.id !== deleting.id));
      toast("Đã xoá người dùng");
      setDeleting(null);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Người dùng"
        description="Tất cả tài khoản: quản trị viên, nhân viên và khách hàng."
        actions={
          <Button onClick={() => setModal({ open: true, user: null })}>
            <UserPlus className="h-4 w-4" /> Thêm người dùng
          </Button>
        }
      />
      <ErrorText>{error}</ErrorText>

      {loading ? (
        <Spinner />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-border text-xs uppercase tracking-[0.12em] text-muted-foreground">
              <tr>
                <th className="px-5 py-3 font-semibold">Người dùng</th>
                <th className="px-5 py-3 font-semibold">Vai trò</th>
                <th className="px-5 py-3 font-semibold">Trạng thái</th>
                <th className="px-5 py-3 font-semibold">Đăng nhập gần nhất</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-3.5">
                    <p className="font-medium">
                      {u.name} {u.id === me.id && <span className="text-xs text-muted-foreground">(bạn)</span>}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {u.email}
                      {u.phone ? ` · ${u.phone}` : ""}
                    </p>
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge tone={ROLE_TONES[u.role]}>{ROLE_LABELS[u.role]}</Badge>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone={u.active ? "green" : "red"}>{u.active ? "Hoạt động" : "Đã khoá"}</Badge>
                      {u.emailVerified === false && <Badge tone="gold">Chưa xác minh email</Badge>}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-muted-foreground">{formatDate(u.lastLoginAt)}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-1.5">
                      <IconButton label="Sửa" onClick={() => setModal({ open: true, user: u })}>
                        <Pencil className="h-4 w-4" />
                      </IconButton>
                      <IconButton
                        label="Xoá"
                        disabled={u.id === me.id}
                        onClick={() => setDeleting(u)}
                        className="hover:!border-red-500/50 hover:!text-red-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <UserModal
        open={modal.open}
        user={modal.user}
        onClose={() => setModal({ open: false, user: null })}
        onSaved={onSaved}
      />
      <ConfirmModal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={deleteBusy}
        title="Xoá người dùng?"
        message={`Tài khoản ${deleting?.email ?? ""} sẽ bị xoá vĩnh viễn và không thể đăng nhập nữa.`}
      />
    </>
  );
}
