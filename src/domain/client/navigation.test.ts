import { describe, expect, it } from "vitest";
import {
  clientMenuItems,
  isClientRouteActive,
  type ClientRouteId
} from "./navigation";

describe("client navigation", () => {
  it("keeps the required customer tabs in order", () => {
    expect(clientMenuItems.map((item) => item.shortLabel)).toEqual([
      "Tìm",
      "Lịch",
      "Shop",
      "Journal",
      "Tài khoản"
    ]);
  });

  it("marks discovery active for /client and /client/salons", () => {
    const discover = clientMenuItems.find((item) => item.id === "discover");

    expect(discover).toBeTruthy();
    expect(isClientRouteActive(discover!, "/client")).toBe(true);
    expect(isClientRouteActive(discover!, "/client/salons")).toBe(true);
    expect(isClientRouteActive(discover!, "/client/shop")).toBe(false);
  });

  it("does not include Business App route ids", () => {
    const routeIds = new Set<ClientRouteId>(clientMenuItems.map((item) => item.id));

    expect(routeIds.has("account")).toBe(true);
    expect([...routeIds]).not.toContain("staff");
    expect([...routeIds]).not.toContain("reports");
    expect([...routeIds]).not.toContain("intercom");
  });
});
