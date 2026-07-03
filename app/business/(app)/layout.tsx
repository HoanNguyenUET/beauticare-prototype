import { redirect } from "next/navigation";
import { BusinessShell } from "@/src/ui/business/BusinessShell";
import { getBusinessShellContextFromCookies } from "@/src/server/business/context";

export default async function BusinessAppLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const context = await getBusinessShellContextFromCookies();

  if (!context) {
    redirect("/business/login");
  }

  return <BusinessShell context={context}>{children}</BusinessShell>;
}
