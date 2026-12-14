/** Admin dashboard access for the separate panel. */
const ADMIN_EMAILS = new Set(["zaradigitalseva@gmail.com"]);
export function isAdminEmail(email: string | null | undefined): boolean {
 return typeof email === "string" && ADMIN_EMAILS.has(email.trim().toLowerCase());
}
