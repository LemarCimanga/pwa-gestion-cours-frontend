import { redirect } from "next/navigation";

import { ROUTES } from "@/lib/constants";

/**
 * Page racine : redirige vers /login.
 * Le middleware prendra le relais pour les utilisateurs deja connectes
 * (redirection vers /dashboard ou /admin/dashboard selon le role).
 */
export default function HomePage() {
  redirect(ROUTES.LOGIN);
}