import { describe, expect, test } from "vitest";

import { compact, ERROR_MESSAGES, IdentifierError, isValid, validate, PolskaPesel, type ValidationResult } from "../src/index.js";

/** Every worked example in spec/index.md, with its documented result. */
const WORKED: ReadonlyArray<readonly [string, ValidationResult]> = [
    ["44051401359", { valid: true }],
    ["44051401358", { valid: false, error: "Checksum" }],
    ["44131401359", { valid: false, error: "Date" }],
    ["4405140135", { valid: false, error: "Length" }],
    ["4405140135a", { valid: false, error: "Characters" }],
    ["99810100006", { valid: true }],
    ["00222900009", { valid: true }],
    ["00610100006", { valid: true }],
    ["00422900009", { valid: false, error: "Date" }],
    ["§4051401359", { valid: false, error: "Characters" }],
];

describe("@publicprojects/polska-pesel-with-typescript", () => {
    test("the documented example is valid, and every constructor agrees with validate", () => {
        expect(validate("44051401359")).toEqual({ valid: true });
        expect(isValid("44051401359")).toBe(true);
        const id = PolskaPesel.parse("44051401359");
        expect(id.value).toBe(compact("44051401359"));
        expect(id.value).toBe("44051401359");
        expect(String(id)).toBe(id.value);
        expect(JSON.parse(JSON.stringify(id))).toBe(id.value);
        expect(PolskaPesel.tryParse("44051401359")?.equals(id)).toBe(true);
        expect(id.equals(id)).toBe(true);
        expect(id.equals(PolskaPesel.parse(compact("44051401359")))).toBe(true);
        expect(id.equals(null)).toBe(false);
        expect(id.equals(undefined)).toBe(false);
        expect(id.equals(id.value)).toBe(false);
        expect(id.equals({})).toBe(false);
    });

    test.each(WORKED)("worked example %j", (value, expected) => {
        expect(validate(value)).toEqual(expected);
        expect(isValid(value)).toBe(expected.valid);
        if (expected.valid) {
            expect(PolskaPesel.parse(value).value).toBe(compact(value));
        } else {
            expect(() => PolskaPesel.parse(value)).toThrow(IdentifierError);
            try {
                PolskaPesel.parse(value);
            } catch (error) {
                expect((error as IdentifierError).kind).toBe(expected.error);
            }
            expect(PolskaPesel.tryParse(value)).toBeUndefined();
        }
    });

    test("compact is idempotent, and validating a value or its compact form agrees", () => {
        for (const [value] of WORKED) {
            const once = compact(value);
            expect(compact(once)).toBe(once);
            expect(validate(once)).toEqual(validate(value));
        }
    });

    test("validation is total: no string throws", () => {
        const example = [..."44051401359"];
        for (let i = 0; i < example.length; i++) {
            for (const replacement of ["é", "€", "𝟘", "\u0000", "a", "Z", "-", " "]) {
                const chars = [...example];
                chars[i] = replacement;
                expect(() => validate(chars.join(""))).not.toThrow();
                expect(() => compact(chars.join(""))).not.toThrow();
            }
        }
        for (let i = 0; i + 1 < example.length; i++) {
            for (const replacement of ["é", "ß", "Ñ"]) {
                const chars = [...example];
                chars.splice(i, 2, replacement);
                expect(() => validate(chars.join(""))).not.toThrow();
            }
        }
        for (let n = 0; n < 40; n++) {
            for (const c of ["0", "9", "A", "é", "€", "§"]) {
                expect(() => validate(c.repeat(n))).not.toThrow();
            }
        }
        expect(() => validate("\ud800" + "44051401359")).not.toThrow();
    });

    test("errors name the rule and never echo the input", () => {
        const result = validate("§4051401359");
        expect(result).toEqual({ valid: false, error: "Characters" });
        expect(() => PolskaPesel.parse("§4051401359")).toThrow(IdentifierError);
        try {
            PolskaPesel.parse("§4051401359");
        } catch (error) {
            expect(error).toBeInstanceOf(IdentifierError);
            expect((error as IdentifierError).kind).toBe("Characters");
            expect((error as IdentifierError).message).toBe(ERROR_MESSAGES.Characters);
            expect((error as IdentifierError).message).not.toContain("§");
        }
        expect(PolskaPesel.tryParse("§4051401359")).toBeUndefined();
        expect(ERROR_MESSAGES.Checksum).toBe("the check digit or check letter does not match");
        expect(Object.isFrozen(ERROR_MESSAGES)).toBe(true);
    });

    test("a value that is not a string is a programming error", () => {
        expect(() => validate(42 as unknown as string)).toThrow(/^validate:/);
        expect(() => isValid(42 as unknown as string)).toThrow(/^isValid:/);
        expect(() => compact(null as unknown as string)).toThrow(/^compact:/);
        expect(() => PolskaPesel.parse(undefined as unknown as string)).toThrow(/^PolskaPesel\.parse:/);
        expect(() => PolskaPesel.tryParse(undefined as unknown as string)).toThrow(/^PolskaPesel\.tryParse:/);
    });
});

describe("@publicprojects/polska-pesel-with-typescript: scheme-specific cases", () => {
    test("checks century offsets and leap years", () => {
        expect(validate("99810100006")).toEqual({ valid: true });
        expect(validate("00222900009")).toEqual({ valid: true });
        expect(validate("00610100006")).toEqual({ valid: true });
        expect(validate("00422900009")).toEqual({ valid: false, error: "Date" });
        expect(validate("44051401358")).toEqual({ valid: false, error: "Checksum" });
    });
});
