export type HealthPayload = {
  status: "ok";
  service: "beauty-care-prototype";
  timestamp: string;
};

export function createHealthPayload(now: Date = new Date()): HealthPayload {
  return {
    status: "ok",
    service: "beauty-care-prototype",
    timestamp: now.toISOString()
  };
}
