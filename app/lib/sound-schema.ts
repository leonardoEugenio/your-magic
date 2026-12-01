import { z } from "zod";
import { FALLOFFS } from "@/app/types/sound";

export const RANGE_MIN = 1;
// be34: 50 (a mineradora é ouvida até 50 células, pedido do usuário).
export const RANGE_MAX = 50;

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

// be29: parâmetros de um som carregado (catálogo do jogo).
export const PITCH_MIN = 0.5;
export const PITCH_MAX = 2;
export const PITCH_VARIANCE_MAX = 0.2;

export const soundSpecSchema = z.object({
  files: z.array(z.string().regex(/^[a-z0-9-]+$/)).min(1),
  rmsDb: z.number().max(0),
  pitch: z.number().min(PITCH_MIN).max(PITCH_MAX),
  pitchVariance: z.number().min(0).max(PITCH_VARIANCE_MAX),
  profile: soundProfileSchema,
});
