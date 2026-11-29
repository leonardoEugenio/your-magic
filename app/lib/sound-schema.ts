import { z } from "zod";
import { FALLOFFS } from "@/app/types/sound";

export const RANGE_MIN = 1;
export const RANGE_MAX = 40;

// Valida o perfil de audição vindo de catálogo ou de IA.
export const soundProfileSchema = z
  .object({
    range: z.number().min(RANGE_MIN).max(RANGE_MAX),
    fullVolumeRange: z.number().min(0),
    volume: z.number().min(0).max(1),
    falloff: z.enum(FALLOFFS),
    pan: z.number().min(0).max(1).optional(),
  })
  .refine((profile) => profile.fullVolumeRange <= profile.range, {
    message: "fullVolumeRange não pode passar do alcance",
    path: ["fullVolumeRange"],
  });
