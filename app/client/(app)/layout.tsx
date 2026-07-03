import { ClientShell } from "@/src/ui/client/ClientShell";
import { getClientShellContextFromCookies } from "@/src/server/client/context";

export default async function ClientAppLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const context = await getClientShellContextFromCookies();

  return <ClientShell context={context}>{children}</ClientShell>;
}
