import type { AuthContext } from "@/src/server/auth/context";
import {
  getAuthContextFromCookies,
  getAuthContextFromRequest
} from "@/src/server/auth/context";
import { clientMenuItems } from "@/src/domain/client/navigation";
import type { ClientMenuItem } from "@/src/domain/client/navigation";
import { prisma } from "@/src/server/db";
import type { NextRequest } from "next/server";

export type PublicSalonSummary = {
  id: string;
  code: string;
  name: string;
  phone: string | null;
  address: string;
  locationName: string;
  rating: string;
  reviewCount: number;
  openLabel: string;
  priceRange: string;
  topServices: string[];
};

export type ClientShellAccount = {
  id: string;
  email: string | null;
  name: string;
  phone: string | null;
  type: string;
};

export type ClientShellContext = {
  account: ClientShellAccount | null;
  publicSalons: PublicSalonSummary[];
  menu: readonly ClientMenuItem[];
};

const defaultServices = ["Gel Manicure", "Spa Pedicure", "Eyelash"];

function clientAccountFromAuth(context: AuthContext | null): ClientShellAccount | null {
  if (context?.portal !== "client") {
    return null;
  }

  return {
    id: context.account.id,
    email: context.account.email,
    name: context.account.name,
    phone: context.account.phone,
    type: context.account.type
  };
}

export async function listPublicSalons(): Promise<PublicSalonSummary[]> {
  const salons = await prisma.salon.findMany({
    orderBy: [{ createdAt: "asc" }],
    select: {
      id: true,
      code: true,
      name: true,
      phone: true,
      address: true,
      locations: {
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        select: {
          name: true,
          address: true
        },
        take: 1
      }
    }
  });

  return salons.map((salon) => {
    const location = salon.locations[0];

    return {
      id: salon.id,
      code: salon.code,
      name: salon.name,
      phone: salon.phone,
      address: location?.address ?? salon.address ?? "Chưa có địa chỉ",
      locationName: location?.name ?? salon.name,
      rating: "4.8",
      reviewCount: 256,
      openLabel: "Mở cửa hôm nay",
      priceRange: "$$",
      topServices: defaultServices
    };
  });
}

export async function getClientShellContextForAuth(
  authContext: AuthContext | null
): Promise<ClientShellContext> {
  return {
    account: clientAccountFromAuth(authContext),
    publicSalons: await listPublicSalons(),
    menu: clientMenuItems
  };
}

export async function getClientShellContextFromCookies() {
  return getClientShellContextForAuth(await getAuthContextFromCookies());
}

export async function getClientShellContextFromRequest(request: NextRequest) {
  return getClientShellContextForAuth(await getAuthContextFromRequest(request));
}
