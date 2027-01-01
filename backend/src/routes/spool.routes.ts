import { Type } from "@sinclair/typebox";
import type { FastifyPluginAsync, FastifyReply } from "fastify";
import type { SpoolReading } from "@pandaroo/shared";
import {
  SpoolScanSchema,
  SpoolPatchSchema,
  SpoolHistoryEventPatchSchema,
  SpoolHistoryEventSchema,
  SpoolHistoryQuerySchema,
  SpoolHistoryResponseSchema,
  UsageResponseSchema,
  type SpoolScan,
  type SpoolPatch,
  type SpoolHistoryEventPatch,
  type SpoolHistoryQuery,
} from "./schemas.js";
import type { SpoolService } from "../services/spool.service.js";
import type { SpoolHistoryService } from "../services/spool-history.service.js";
import {
  ErrorCode,
  ErrorResponse,
  ArchivedSpoolResponse,
  LocalSpoolResponse,
  conflict,
  errorBody,
  notFound,
} from "./schemas.js";

export interface SpoolRouteDeps {
  spoolService: SpoolService;
  spoolHistoryService: SpoolHistoryService;
}

const DEFAULT_HISTORY_LIMIT = 1000;
const DEFAULT_HISTORY_WINDOW_DAYS = 30;

function removeFailed(reply: FastifyReply, reason: "not_found" | "ams_loaded") {
  return reason === "ams_loaded"
    ? conflict(
        reply,
        "Unload the spool from the AMS first.",
        ErrorCode.AmsLoaded,
      )
    : notFound(reply, "Spool not found.");
}

export const spoolRoutes: FastifyPluginAsync<SpoolRouteDeps> = async (
  app,
  { spoolService, spoolHistoryService },
) => {
  app.get(
    "/api/spools",
    {
      schema: {
        operationId: "listSpools",
        tags: ["Spools"],
        description: "List tracked spools.",
        response: { 200: Type.Array(LocalSpoolResponse) },
      },
    },
    async () => {
      return spoolService.list();
    },
  );

  app.get<{ Params: { tagId: string } }>(
    "/api/spools/:tagId",
    {
      schema: {
        operationId: "getSpool",
        tags: ["Spools"],
        description: "Fetch a spool by tag id.",
        params: Type.Object({ tagId: Type.String({ minLength: 1 }) }),
        response: { 200: LocalSpoolResponse, 404: ErrorResponse },
      },
    },
    async (req, reply) => {
      const spool = spoolService.findByTagId(req.params.tagId);
      if (!spool) {
        return notFound(reply, "Spool not found.");
      }
      return spool;
    },
  );

  const ScanResponse = Type.Object({
    spool: LocalSpoolResponse,
    created: Type.Boolean(),
  });

  app.post(
    "/api/spools/scan",
    {
      schema: {
        operationId: "scanSpool",
        tags: ["Spools"],
        description:
          "Add or update a spool from a scanned NFC tag. 201 on create, 200 on update.",
        body: SpoolScanSchema,
        response: { 200: ScanResponse, 201: ScanResponse },
      },
    },
    async (req, reply) => {
      const body = req.body as SpoolScan;
      const scan: SpoolReading = {
        tag_id: body.uid,
        variant_id: body.variant_id,
        material: body.material,
        product: body.product,
        color_hex: body.color_hex,
        color_hexes: body.color_hexes ?? null,
        weight: body.weight,
        temp_min: body.temp_min,
        temp_max: body.temp_max,
        remain: body.remain ?? null,
      };
      const result = spoolService.upsert(scan, { source: "scan" })!;
      if (result.created) reply.code(201);
      return result;
    },
  );

  app.patch<{ Params: { tagId: string } }>(
    "/api/spools/:tagId",
    {
      schema: {
        operationId: "patchSpool",
        tags: ["Spools"],
        description: "Update spool fields. 409 when remain is AMS-managed.",
        params: Type.Object({ tagId: Type.String({ minLength: 1 }) }),
        body: SpoolPatchSchema,
        response: {
          200: LocalSpoolResponse,
          404: ErrorResponse,
          409: ErrorResponse,
        },
      },
    },
    async (req, reply) => {
      const body = req.body as SpoolPatch;
      const result = spoolService.patch(req.params.tagId, body);
      if (result.ok) return result.spool;
      if (result.reason === "ams_managed") {
        return conflict(
          reply,
          "Unload the spool from the AMS first.",
          ErrorCode.AmsManagedRemain,
        );
      }
      return notFound(reply, "Spool not found.");
    },
  );

  app.get(
    "/api/spools/archived",
    {
      schema: {
        operationId: "listArchivedSpools",
        tags: ["Spools"],
        description: "List archived spools, last archived first.",
        response: { 200: Type.Array(ArchivedSpoolResponse) },
      },
    },
    async () => spoolService.listArchived(),
  );

  app.get(
    "/api/usage",
    {
      schema: {
        operationId: "getUsage",
        tags: ["Spools"],
        description:
          "Filament used per spool and per day, in grams, archived spools included.",
        response: { 200: UsageResponseSchema },
      },
    },
    async () => ({
      ...spoolHistoryService.usage(),
      archived_spools: spoolService.listArchived(),
    }),
  );

  app.get<{ Params: { tagId: string }; Querystring: SpoolHistoryQuery }>(
    "/api/spools/:tagId/history",
    {
      schema: {
        operationId: "getSpoolHistory",
        tags: ["Spools"],
        description:
          "Event history for a spool. Newest first, cursor-paginated via `before`.",
        params: Type.Object({ tagId: Type.String({ minLength: 1 }) }),
        querystring: SpoolHistoryQuerySchema,
        response: { 200: SpoolHistoryResponseSchema, 404: ErrorResponse },
      },
    },
    async (req, reply) => {
      const spool = spoolService.findByTagId(req.params.tagId);
      if (!spool) {
        return notFound(reply, "Spool not found.");
      }

      const now = new Date();
      const fromDate =
        req.query.from ??
        new Date(
          now.getTime() - DEFAULT_HISTORY_WINDOW_DAYS * 24 * 60 * 60 * 1000,
        ).toISOString();
      const toDate = req.query.to ?? now.toISOString();
      const limit = req.query.limit ?? DEFAULT_HISTORY_LIMIT;

      const events = spoolHistoryService.list(req.params.tagId, {
        from: fromDate,
        to: toDate,
        before: req.query.before,
        limit: limit + 1,
      });

      const hasMore = events.length > limit;
      const trimmed = hasMore ? events.slice(0, limit) : events;

      return {
        events: trimmed,
        has_more: hasMore,
        range: { from: fromDate, to: toDate },
      };
    },
  );

  app.patch<{
    Params: { tagId: string; eventId: string };
    Body: SpoolHistoryEventPatch;
  }>(
    "/api/spools/:tagId/history/:eventId",
    {
      schema: {
        operationId: "updateSpoolHistoryEvent",
        tags: ["Spools"],
        description: "Edit a manual (adjust) history event.",
        params: Type.Object({
          tagId: Type.String({ minLength: 1 }),
          eventId: Type.String({ pattern: "^[0-9]+$" }),
        }),
        body: SpoolHistoryEventPatchSchema,
        response: {
          200: SpoolHistoryEventSchema,
          400: ErrorResponse,
          404: ErrorResponse,
        },
      },
    },
    async (req, reply) => {
      const eventId = Number(req.params.eventId);
      const result = spoolHistoryService.updateManual(
        req.params.tagId,
        eventId,
        req.body,
      );
      if (!result.ok) {
        if (result.reason === "not_manual") {
          reply.code(400);
          return errorBody(
            "Only manual events can be edited.",
            ErrorCode.NotManual,
          );
        }
        return notFound(reply, "History event not found.");
      }
      return result.event;
    },
  );

  app.delete<{ Params: { tagId: string; eventId: string } }>(
    "/api/spools/:tagId/history/:eventId",
    {
      schema: {
        operationId: "deleteSpoolHistoryEvent",
        tags: ["Spools"],
        description: "Delete a manual (adjust) history event.",
        params: Type.Object({
          tagId: Type.String({ minLength: 1 }),
          eventId: Type.String({ pattern: "^[0-9]+$" }),
        }),
        response: { 204: Type.Null(), 400: ErrorResponse, 404: ErrorResponse },
      },
    },
    async (req, reply) => {
      const eventId = Number(req.params.eventId);
      const result = spoolHistoryService.deleteManual(
        req.params.tagId,
        eventId,
      );
      if (!result.ok) {
        if (result.reason === "not_manual") {
          reply.code(400);
          return errorBody(
            "Only manual events can be removed.",
            ErrorCode.NotManual,
          );
        }
        return notFound(reply, "History event not found.");
      }
      reply.code(204);
      return;
    },
  );

  app.post<{ Params: { tagId: string } }>(
    "/api/spools/:tagId/archive",
    {
      schema: {
        operationId: "archiveSpool",
        tags: ["Spools"],
        description:
          "Hide a finished spool and keep its history. It comes back when it is scanned or loaded in an AMS. 409 when loaded in an AMS.",
        params: Type.Object({ tagId: Type.String({ minLength: 1 }) }),
        response: { 204: Type.Null(), 404: ErrorResponse, 409: ErrorResponse },
      },
    },
    async (req, reply) => {
      const result = spoolService.archive(req.params.tagId);
      if (!result.ok) return removeFailed(reply, result.reason);
      reply.code(204);
      return;
    },
  );

  app.post<{ Params: { tagId: string } }>(
    "/api/spools/:tagId/unarchive",
    {
      schema: {
        operationId: "unarchiveSpool",
        tags: ["Spools"],
        description: "Put an archived spool back in the inventory.",
        params: Type.Object({ tagId: Type.String({ minLength: 1 }) }),
        response: { 204: Type.Null(), 404: ErrorResponse },
      },
    },
    async (req, reply) => {
      if (!spoolService.unarchive(req.params.tagId))
        return notFound(reply, "Spool not found.");
      reply.code(204);
      return;
    },
  );

  app.delete<{ Params: { tagId: string } }>(
    "/api/spools/:tagId",
    {
      schema: {
        operationId: "deleteSpool",
        tags: ["Spools"],
        description:
          "Delete a spool and its history. 409 when loaded in an AMS.",
        params: Type.Object({ tagId: Type.String({ minLength: 1 }) }),
        response: { 204: Type.Null(), 404: ErrorResponse, 409: ErrorResponse },
      },
    },
    async (req, reply) => {
      const { tagId } = req.params;
      const result = spoolService.delete(tagId);
      if (!result.ok) return removeFailed(reply, result.reason);

      reply.code(204);
      return;
    },
  );
};
