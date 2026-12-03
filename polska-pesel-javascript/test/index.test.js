import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { compact, ERROR_MESSAGES, IdentifierError, isValid, PolskaPesel, validate } from "../src/index.js";

/** @typedef {import("../src/index.js").ValidationResult} ValidationResult */

/**
 * Every worked example in spec/index.md, with its documented result.
 *
 * @type {ReadonlyArray<readonly [string, ValidationResult]>}
 */
const WORKED = [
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

describe("@publicprojects/polska-pesel-with-javascript", () => {
    test("the documented example is valid, and every constructor agrees with validate", () => {
        assert.deepEqual(validate("44051401359"), { valid: true });
        assert.equal(isValid("44051401359"), true);
        const id = PolskaPesel.parse("44051401359");
        assert.equal(id.value, compact("44051401359"));
        assert.equal(id.value, "44051401359");
        assert.equal(String(id), id.value);
        assert.equal(JSON.parse(JSON.stringify(id)), id.value);
        assert.equal(PolskaPesel.tryParse("44051401359")?.equals(id), true);
        assert.equal(PolskaPesel.parse(compact("44051401359")).equals(id), true);
        assert.equal(id.equals(null), false);
        assert.equal(id.equals(undefined), false);
        assert.equal(id.equals(id.value), false);
        assert.equal(id.equals({}), false);
    });

    for (const [value, expected] of WORKED) {
        test(`worked example ${JSON.stringify(value)}`, () => {
            assert.deepEqual(validate(value), expected);
            assert.equal(isValid(value), expected.valid);
            if (expected.valid) {
                assert.equal(PolskaPesel.parse(value).value, compact(value));
            } else {
                assert.throws(() => PolskaPesel.parse(value), { name: "IdentifierError", kind: expected.error });
                assert.equal(PolskaPesel.tryParse(value), undefined);
            }
        });
    }

    test("compact is idempotent, and validating a value or its compact form agrees", () => {
        for (const [value] of WORKED) {
            const once = compact(value);
            assert.equal(compact(once), once);
            assert.deepEqual(validate(once), validate(value));
        }
    });

    test("validation is total: no string throws", () => {
        const example = [..."44051401359"];
        for (let i = 0; i < example.length; i++) {
            for (const replacement of ["é", "€", "𝟘", "\u0000", "a", "Z", "-", " "]) {
                const chars = [...example];
                chars[i] = replacement;
                assert.doesNotThrow(() => validate(chars.join("")));
                assert.doesNotThrow(() => compact(chars.join("")));
            }
        }
        for (let i = 0; i + 1 < example.length; i++) {
            for (const replacement of ["é", "ß", "Ñ", "𝟘"]) {
                const chars = [...example];
                chars.splice(i, 2, replacement);
                assert.doesNotThrow(() => validate(chars.join("")));
            }
        }
        for (let n = 0; n < 40; n++) {
            for (const c of ["0", "9", "A", "é", "€", "§"]) {
                assert.doesNotThrow(() => validate(c.repeat(n)));
            }
        }
        // A lone surrogate is a JavaScript string too.
        assert.doesNotThrow(() => validate("\ud800" + "44051401359"));
    });

    test("errors name the rule and never echo the input", () => {
        assert.deepEqual(validate("§4051401359"), { valid: false, error: "Characters" });
        assert.throws(() => PolskaPesel.parse("§4051401359"), IdentifierError);
        try {
            PolskaPesel.parse("§4051401359");
            assert.fail("expected an IdentifierError");
        } catch (error) {
            assert.ok(error instanceof IdentifierError);
            assert.equal(error.kind, "Characters");
            assert.equal(error.message, ERROR_MESSAGES.Characters);
            assert.equal(error.message.includes("§"), false);
        }
        assert.equal(PolskaPesel.tryParse("§4051401359"), undefined);
        assert.equal(ERROR_MESSAGES.Checksum, "the check digit or check letter does not match");
        assert.equal(Object.isFrozen(ERROR_MESSAGES), true);
    });

    test("a value that is not a string is a programming error", () => {
        // @ts-expect-error: a number is not a string.
        assert.throws(() => validate(42), { name: "TypeError", message: /^validate:/ });
        // @ts-expect-error: a number is not a string.
        assert.throws(() => isValid(42), { name: "TypeError", message: /^isValid:/ });
        // @ts-expect-error: null is not a string.
        assert.throws(() => compact(null), { name: "TypeError", message: /^compact:/ });
        // @ts-expect-error: undefined is not a string.
        assert.throws(() => PolskaPesel.parse(undefined), { name: "TypeError", message: /^PolskaPesel\.parse:/ });
        // @ts-expect-error: undefined is not a string.
        assert.throws(() => PolskaPesel.tryParse(undefined), { name: "TypeError", message: /^PolskaPesel\.tryParse:/ });
    });

    test("the constructor is private", () => {
        // @ts-expect-error: the constructor is private.
        assert.throws(() => new PolskaPesel(Symbol("PolskaPesel"), "44051401359"), TypeError);
    });
});

describe("@publicprojects/polska-pesel-with-javascript: scheme-specific cases", () => {
    test("checks century offsets and leap years", () => {
        assert.deepEqual(validate("99810100006"), { valid: true });
        assert.deepEqual(validate("00222900009"), { valid: true });
        assert.deepEqual(validate("00610100006"), { valid: true });
        assert.deepEqual(validate("00422900009"), { valid: false, error: "Date" });
        assert.deepEqual(validate("44051401358"), { valid: false, error: "Checksum" });
    });
});
