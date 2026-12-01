export const UNIFIED_LOGIN_PATH = "/customer/login";

export function isAdminOrOpsRole(role) {
  return role === "ADMIN" || role === "OPERATIONS";
}

/**
 * Resolve the primary home route strictly for a user's authenticated role.
 */
export function getDashboardPathForRole(role) {
  if (isAdminOrOpsRole(role)) return "/admin";
  if (role === "PARTNER") return "/partner";
  if (role === "CUSTOMER") return "/customer";
  return UNIFIED_LOGIN_PATH;
}

/**
 * Resolve the appropriate home dashboard route based on active portal path and user role.
 */
export function resolveNoroHomePath(pathname = "/", user = null) {
  if (user?.role) {
    return getDashboardPathForRole(user.role);
  }

  if (pathname === "/login") {
    return "/";
  }

  if (pathname.startsWith("/admin")) {
    return pathname.startsWith("/admin/login") ? "/" : "/admin";
  }

  if (pathname.startsWith("/partner")) {
    const isPartnerAuth =
      pathname.startsWith("/partner/login") || pathname.startsWith("/partner/register");
    return isPartnerAuth ? "/" : "/partner";
  }

  if (pathname.startsWith("/customer")) {
    const isCustomerAuth =
      pathname.startsWith("/customer/login") || pathname.startsWith("/customer/register");
    return isCustomerAuth ? "/" : "/customer";
  }

  return "/";
}
