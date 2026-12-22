import { resolve } from "node:path";

import { describe, expect, test } from "bun:test";

import { Generator } from "../src/generator.ts";

const VERSIONS = ["1.16.5", "1.18.2", "1.19.2", "1.20.1", "1.21.1"];

function leftovers(value: unknown, path = "$"): Array<string> {
    if (typeof value === "string") {
        return value.includes("{{") ? [path] : [];
    }
    if (Array.isArray(value)) {
        return value.flatMap((item, i) => leftovers(item, `${path}[${i}]`));
    }
    if (typeof value === "object" && value !== null && !(value instanceof Uint8Array)) {
        return Object.entries(value).flatMap(([key, item]) => [...(key.startsWith("$") || key.startsWith("...") ? [`${path}.${key}`] : []), ...leftovers(item, `${path}.${key}`)]);
    }
    return [];
}

describe("project templates", () => {
    for (const version of VERSIONS) {
        test(`each tier after Final has its own machines and both flower recipes for ${version}`, async () => {
            const generator = new Generator({ templates: resolve(import.meta.dir, "../templates"), version, loader: version === "1.21.1" ? "neoforge" : "forge" });
            const outputs = await generator.generate();
            const file = (path: string): unknown => outputs.get(generator.formats.path(path))?.content;
            const tiers = ["lunar", "solar", "nova", "pulsar", "nebula", "quasar", "galaxy", "cluster", "cosmos", "eternity"];
            let previous = "final";
            for (const [index, tier] of tiers.entries()) {
                const block = `${tier}_power_flower`;
                const id = `projectexpansion:${block}`;
                const item = (kind: string, name = tier) => ({ item: `projectexpansion:${name}_${kind}` });
                const matter = item("matter");
                expect(file(`data/projectexpansion/recipe/matter/${tier}.json`)).toMatchObject({
                    key: { M: previous === "final" ? item("star_shard", "final") : item("matter", previous), F: item("fuel", "fading") },
                    result: generator.formats.result(matter.item),
                });
                for (const kind of ["collector", "relay"]) {
                    expect(file(`data/projectexpansion/recipe/${kind}/${tier}.json`)).toMatchObject({
                        ingredients: [item(kind, previous), matter],
                        result: generator.formats.result(item(kind).item),
                    });
                }
                expect(file(`data/projectexpansion/recipe/emc_link/${tier}.json`)).toMatchObject({
                    key: { C: item("emc_link", previous), T: matter },
                    result: generator.formats.result(item("emc_link").item),
                });
                expect(file(`data/projectexpansion/recipe/collector/compressed/${tier}.json`)).toMatchObject({
                    pattern: ["CCC", "CCC", "CCC"],
                    key: { C: item("collector") },
                    result: generator.formats.result(item("compressed_collector").item),
                });
                const parts = { C: item("compressed_collector"), L: item("emc_link"), R: item("relay") };
                expect(file(`data/projectexpansion/recipe/power_flower/${tier}.json`)).toMatchObject({
                    pattern: ["CLC", "RRR", "RRR"],
                    key: parts,
                    result: generator.formats.result(id),
                });
                expect(file(`data/projectexpansion/recipe/power_flower/${tier}_upgrade.json`)).toMatchObject({
                    pattern: ["CLC", "RPR", "RRR"],
                    key: { ...parts, P: item("power_flower", previous) },
                    result: generator.formats.result(id),
                });
                expect(file(`data/projectexpansion/loot_table/blocks/${block}.json`)).toBeDefined();
                expect(file(`assets/projectexpansion/blockstates/${block}.json`)).toBeDefined();
                expect(file(`assets/projectexpansion/models/item/${block}.json`)).toEqual({ parent: `projectexpansion:block/power_flower/${tier}` });
                expect(file(`assets/projectexpansion/models/block/power_flower/${tier}.json`)).toBeDefined();
                for (const language of ["en_us", "ja_jp"]) {
                    expect(file(`assets/projectexpansion/lang/${language}.json`)).toMatchObject({
                        [`block.projectexpansion.${block}`]: expect.stringContaining(`MK ${index + 17}`),
                    });
                }
                for (const kind of ["item", "block"]) {
                    expect(file(`data/projectexpansion/tags/${kind}/power_flower.json`)).toMatchObject({ values: expect.arrayContaining([id]) });
                }
                previous = tier;
            }
        });

        test(`render cleanly for ${version}`, async () => {
            const outputs = await new Generator({ templates: resolve(import.meta.dir, "../templates"), version, loader: "forge" }).generate();
            expect(outputs.size).toBeGreaterThan(800);
            const problems = [...outputs.values()].flatMap(file => leftovers(file.content).map(at => `${file.path} ${at}`));
            expect(problems).toEqual([]);
        });
    }

    test("version specific files are only made where they're supported", async () => {
        const render = (version: string): Promise<Map<string, unknown>> => new Generator({ templates: resolve(import.meta.dir, "../templates"), version, loader: "forge" }).generate();
        const [old, current] = await Promise.all([render("1.16.5"), render("1.21.1")]);
        expect(current.has("data/projectexpansion/enchantment/alchemical_collection.json")).toBe(true);
        expect(old.has("data/projectexpansion/enchantment/alchemical_collection.json")).toBe(false);
        expect(old.has("data/projectexpansion/recipes/condenser_mk3.json")).toBe(true);
        expect(old.has("data/forge/tags/items/chests.json")).toBe(true);
    });
});
