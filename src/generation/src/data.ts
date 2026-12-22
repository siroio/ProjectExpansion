// Values shared by the templates, these mirror the enums in the mod

export const MOD_ID = "projectexpansion";

export const CELESTIAL = {
    lunar: { collector: "white", relay: "blue", japanese: "月光" },
    solar: { collector: "yellow", relay: "orange", japanese: "太陽" },
    nova: { collector: "orange", relay: "white", japanese: "新星" },
    pulsar: { collector: "cyan", relay: "purple", japanese: "パルサー" },
    nebula: { collector: "pink", relay: "cyan", japanese: "星雲" },
    quasar: { collector: "blue", relay: "yellow", japanese: "クエーサー" },
    galaxy: { collector: "violet", relay: "pink", japanese: "銀河" },
    cluster: { collector: "magenta", relay: "white", japanese: "銀河団" },
    cosmos: { collector: "fading", relay: "final", japanese: "宇宙" },
    eternity: { collector: "final", relay: "yellow", japanese: "永劫" },
} as const;

export const MATTER = [
    "basic", "dark", "red", "magenta",
    "pink", "purple", "violet", "blue",
    "cyan", "green", "lime", "yellow",
    "orange", "white", "fading", "final",
    ...Object.keys(CELESTIAL),
] as const;

// basic has no item, dark & red come from ProjectE and final uses the final star shard
export const MATTER_ITEMS = MATTER.filter(tier => !["basic", "dark", "red", "final"].includes(tier));
// matter blocks exist for every tier that has a matter item
export const MATTER_BLOCKS = MATTER_ITEMS;
export const FUEL = MATTER_ITEMS.filter(tier => !(tier in CELESTIAL));

export function matterTexture(color: string): string {
    return color === "final" ? "lime" : color;
}

export function tierCube(kind: "collector" | "relay" | "matter", tier: string) {
    const colors = CELESTIAL[tier as keyof typeof CELESTIAL];
    const texture = (color: string) => `${MOD_ID}:block/${kind}/${kind === "matter" ? matterTexture(color) : color}`;
    if (!colors) return { parent: "minecraft:block/cube_all", textures: { all: texture(tier) } };
    const side = texture(kind === "relay" ? colors.relay : colors.collector);
    const cap = texture(kind === "relay" ? colors.collector : colors.relay);
    return { parent: "minecraft:block/cube_bottom_top", textures: { side, bottom: cap, top: cap } };
}

export const STAR_TYPES = ["magnum", "colossal", "gargantuan"] as const;
export const STAR_TIERS = ["ein", "zwei", "drei", "vier", "sphere", "omega"] as const;

export const DYES = [
    "white", "orange", "magenta", "light_blue",
    "yellow", "lime", "pink", "gray",
    "light_gray", "cyan", "purple", "blue",
    "brown", "green", "red", "black",
] as const;

// a matter tier's item, using ProjectE's or the final star shard where we don't have one
export function matterItem(tier: string): string {
    switch (tier) {
        case "dark":
        case "red": {
            return `projecte:${tier}_matter`;
        }
        case "final": {
            return `${MOD_ID}:final_star_shard`;
        }
        default: {
            return `${MOD_ID}:${tier}_matter`;
        }
    }
}
