/**
 * Role → permission map. The admin "Phân quyền" page reads this through /api/auth/permissions,
 * and every protected route checks a permission (not a role), so adding a role later is one edit here.
 */
export const PERMISSIONS = {
  "dashboard:view": "Xem trang tổng quan quản trị",
  "media:manage": "Thêm / sửa / xoá hình ảnh trên trang",
  "content:manage": "Chỉnh sửa nội dung chữ trên trang",
  "bookings:view": "Xem danh sách đặt bàn",
  "bookings:manage": "Xác nhận / huỷ / xoá đặt bàn",
  "users:manage": "Quản lý người dùng và phân quyền",
  "bookings:create": "Đặt bàn",
  "blog:write": "Viết bài blog (bài của nhân viên cần admin duyệt)",
  "blog:publish": "Duyệt / đăng / gỡ mọi bài blog",
};

export const ROLES = ["admin", "staff", "user"];

export const ROLE_INFO = {
  admin: { label: "Quản trị viên", description: "Toàn quyền, kể cả quản lý người dùng và phân quyền." },
  staff: { label: "Nhân viên", description: "Chỉnh sửa hình ảnh, nội dung, xem đặt bàn và viết blog (cần admin duyệt)." },
  user: { label: "Khách hàng", description: "Đặt bàn." },
};

export const ROLE_PERMISSIONS = {
  admin: Object.keys(PERMISSIONS),
  staff: ["dashboard:view", "media:manage", "content:manage", "bookings:view", "blog:write"],
  user: ["bookings:create"],
};

export const permissionsFor = (role) => ROLE_PERMISSIONS[role] || [];
export const hasPermission = (role, permission) => permissionsFor(role).includes(permission);
