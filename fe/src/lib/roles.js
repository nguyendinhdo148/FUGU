export const ROLE_LABELS = {
  admin: "Quản trị viên",
  staff: "Nhân viên",
  user: "Khách hàng",
};

export const ROLE_TONES = { admin: "gold", staff: "neutral", user: "green" };

export const BOOKING_STATUS = {
  pending: { label: "Pending", vi: "Chờ xác nhận", tone: "gold" },
  confirmed: { label: "Confirmed", vi: "Đã xác nhận", tone: "green" },
  cancelled: { label: "Cancelled", vi: "Đã huỷ", tone: "red" },
  completed: { label: "Completed", vi: "Hoàn thành", tone: "neutral" },
};

/** Where to land after signing in: staff/admin go to the dashboard, customers to their bookings. */
export const homeFor = (user) =>
  user?.permissions?.includes("dashboard:view") ? "/admin" : "/my-bookings";
