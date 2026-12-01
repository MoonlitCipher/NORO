/**
 * Resolve the appropriate home dashboard route based on active portal path and user role.
 */
export function resolveNoroHomePath(pathname = "/", user = null) {
  if (pathname === "/") {
    return user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "PARTNER"
      ? "/partner"
      : user?.role === "CUSTOMER"
      ? "/customer"
      : "/";
  }

  if (pathname.startsWith("/admin")) {
    return pathname.startsWith("/admin/login") && user?.role !== "ADMIN" ? "/" : "/admin";
  }

  if (pathname.startsWith("/partner")) {
    const isPartnerAuth =
      pathname.startsWith("/partner/login") || pathname.startsWith("/partner/register");
    return isPartnerAuth && user?.role !== "PARTNER" ? "/" : "/partner";
  }

  if (pathname.startsWith("/customer")) {
    const isCustomerAuth =
      pathname.startsWith("/customer/login") || pathname.startsWith("/customer/register");
    return isCustomerAuth && user?.role !== "CUSTOMER" ? "/" : "/customer";
  }

  if (user?.role === "ADMIN") return "/admin";
  if (user?.role === "PARTNER") return "/partner";
  if (user?.role === "CUSTOMER") return "/customer";
  return "/";
}
