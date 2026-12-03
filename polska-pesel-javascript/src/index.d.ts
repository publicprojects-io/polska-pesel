/**
 * # National Identification Number (PESEL) — Poland
 *
 * Validate the National Identification Number (PESEL) of Poland (PESEL (Powszechny Elektroniczny
 * System Ewidencji Ludności)).
 *
 * Eleven numeric digits in the form YYMMDDSSSSC: the date of birth (with month offset +20 for the
 * 2000s, +40 for the 2100s, +60 for the 2200s, −20 for the 1800s), four serial digits (the
 * penultimate digit encodes sex — odd male, even female), and a weighted Modulus-10 check digit.
 * The PESEL is assigned shortly after birth and is permanent.
 *
 * **Where to find it:** Polish ID card (dowód osobisty), passport, driving licence, birth
 * certificate, and the obywatel.gov.pl portal.
 *
 * | | |
 * |---|---|
 * | Country | Poland (Polska), ISO 3166 code `PL` |
 * | Identifier | National Identification Number (PESEL) |
 * | Native name | PESEL (Powszechny Elektroniczny System Ewidencji Ludności) |
 * | Check digit | yes, verified by this package |
 *
 * ## Format
 *
 * 11 numeric digits; assigned shortly after birth and unchanged for life.
 *
 * ## Validation rules
 *
 * Eleven digits: YYMMDD with the month carrying the century (+80 for the 1800s, +20 for the 2000s,
 * +40 for the 2100s, +60 for the 2200s), a serial, and a check digit from weights 1 3 7 9 1 3 7 9 1
 * 3.
 *
 * The rules are tried in order and the first one broken is reported:
 *
 * - `"Characters"`: a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol.
 * - `"Length"`: too few or too many characters once separators are removed.
 * - `"Date"`: the embedded date of birth is not a real calendar date.
 * - `"Checksum"`: the check digit or check letter does not match the rest of the number, which usually means a typing mistake.
 *
 * Nothing is repaired: a value is never trimmed to length, padded, re-cased or guessed. A value
 * that passes is well formed; it does not prove that the identifier was issued.
 *
 * ## Example
 *
 * ```js
 * import { validate, PolskaPesel } from "@publicprojects/polska-pesel-with-javascript";
 *
 * validate("44051401359"); // { valid: true }
 * PolskaPesel.parse("44051401359").value; // "44051401359"
 * ```
 *
 * This package is the JavaScript twin of the Rust crate `polska-pesel`: same rules, same error
 * kinds, same worked examples. The contract is in `spec/index.md`.
 *
 * @packageDocumentation
 */

/**
 * The rule an identifier broke. The kinds are the same in every identifier package of this
 * family, and match the Rust crates' `Error` variants.
 */
export type ErrorKind = "Characters" | "Length" | "Checksum" | "Date" | "Structure";

/** The result of {@link validate}: valid, or invalid with the first rule broken. */
export type ValidationResult =
    | { readonly valid: true }
    | { readonly valid: false; readonly error: ErrorKind };

/**
 * A short lower-case description of each {@link ErrorKind}, the same text as the Rust crate's
 * `Display`. It never contains any part of the input.
 */
export declare const ERROR_MESSAGES: {
    readonly Characters: "characters that cannot appear in this identifier";
    readonly Length: "the wrong number of characters";
    readonly Checksum: "the check digit or check letter does not match";
    readonly Date: "an embedded date that is not a real calendar date";
    readonly Structure: "a structural rule of the scheme is broken";
};

/**
 * Thrown by {@link PolskaPesel.parse} for a value that {@link validate} rejects. Its `kind` names
 * the rule broken and its `message` is {@link ERROR_MESSAGES}`[kind]`; neither contains any
 * part of the input, so it is safe to log.
 */
export declare class IdentifierError extends Error {
    /** The rule the value broke. */
    readonly kind: ErrorKind;
    /** @param kind - The rule the value broke. */
    constructor(kind: ErrorKind);
}

/**
 * Validates a National Identification Number (PESEL) (Poland): `{ valid: true }`, or
 * `{ valid: false, error }` naming the first rule broken.
 *
 * @param value - The identifier as typed or stored, with or without separators.
 * @throws TypeError when `value` is not a string.
 *
 * @example
 * ```ts
 * validate("44051401359"); // { valid: true }
 * validate("§4051401359"); // { valid: false, error: "Characters" }
 * ```
 */
export declare function validate(value: string): ValidationResult;

/**
 * True when {@link validate} accepts the identifier.
 *
 * @param value - The identifier as typed or stored.
 * @throws TypeError when `value` is not a string.
 */
export declare function isValid(value: string): boolean;

/**
 * The identifier with its separators (space, dot, dash, slash) removed; nothing else is touched.
 *
 * @param value - The identifier as typed or stored.
 * @throws TypeError when `value` is not a string.
 *
 * @example
 * ```ts
 * compact("44051401359"); // "44051401359"
 * ```
 */
export declare function compact(value: string): string;

/**
 * A National Identification Number (PESEL) (Poland) that has passed {@link validate}, held in its
 * {@link compact} form. Make one with {@link PolskaPesel.parse} or {@link PolskaPesel.tryParse}.
 */
export declare class PolskaPesel {
    #private;
    private constructor();
    /**
     * Validates the identifier and keeps its {@link compact} form.
     *
     * @throws {@link IdentifierError} naming the first rule broken.
     * @throws TypeError when `value` is not a string.
     */
    static parse(value: string): PolskaPesel;
    /**
     * Like {@link PolskaPesel.parse}, but returns `undefined` instead of throwing for an
     * invalid value.
     *
     * @throws TypeError when `value` is not a string.
     */
    static tryParse(value: string): PolskaPesel | undefined;
    /** The identifier in its {@link compact} form. */
    get value(): string;
    /** True when both hold the same identifier (compared in {@link compact} form). */
    equals(other: unknown): boolean;
    /** The {@link compact} form, without separators. */
    toString(): string;
    /** The {@link compact} form, so `JSON.stringify` writes the identifier as a string. */
    toJSON(): string;
}
