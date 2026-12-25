import { v } from "convex/values";

export const petSpeciesValidator = v.optional(
  v.union(
    v.literal("mametchi"),
    v.literal("kuchipatchi"),
    v.literal("mimitchi"),
    v.literal("flowetchi"),
    v.literal("violetchi"), // legacy saves
    v.literal("gozarutchi"),
    v.literal("memetchi"),
    v.literal("mamekitty"),
    v.literal("bongbongee"),
    v.literal("cinnamoroll"),
    v.literal("kirby"),
    v.literal("puffle-blue"),
    v.literal("puffle-pink"),
    v.literal("puffle-green"),
    v.literal("puffle-black"),
    v.literal("puffle-purple"),
    v.literal("puffle-red"),
    v.literal("puffle-yellow"),
    v.literal("puffle-white"),
    v.literal("puffle-orange"),
    v.literal("puffle-brown"),
  ),
);

export const equippedAccessoriesValidator = v.optional(
  v.object({
    headLeft: v.optional(v.string()),
    headRight: v.optional(v.string()),
    body: v.optional(v.string()),
    extra: v.optional(v.string()),
  }),
);

export const villageValidator = v.object({
  day: v.string(),
  talked: v.array(v.string()),
  gifted: v.array(v.string()),
  favours: v.array(v.string()),
  claimed: v.array(v.string()),
  picked: v.array(v.string()),
  progress: v.record(v.string(), v.number()),
  points: v.record(v.string(), v.number()),
  found: v.record(v.string(), v.number()),
  known: v.array(v.string()),
  news: v.string(),
});
