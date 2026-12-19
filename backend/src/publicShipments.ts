import type { FastifyInstance } from "fastify";
import type { DatabaseSync } from "node:sqlite";

export function registerPublicShipments(app: FastifyInstance, database: DatabaseSync): void {
  app.get<{ Params: { id: string } }>("/v1/api/public/shipments/:id", {
    config: { rateLimit: { max: 100, timeWindow: 60_000 } },
    schema: {
      tags: ["public"],
      response: { 200: { type: "object", properties: { shipmentId: { type: "string" }, status: { type: "string" }, milestoneCount: { type: "integer" }, updatedAt: { type: "string" } }, required: ["shipmentId", "status", "milestoneCount", "updatedAt"] } },
    },
  }, async (request, reply) => {
    const row = database.prepare(`SELECT shipment_id AS shipmentId, status, milestone_count AS milestoneCount, updated_at AS updatedAt FROM shipment_state WHERE shipment_id = ?`).get(request.params.id) as { shipmentId: string; status: string; milestoneCount: number; updatedAt: string } | undefined;
    if (!row) return reply.code(404).send({ error: "shipment_not_found" });
    return row;
  });
}
