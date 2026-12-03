/**
 * @file polska_pesel.h
 * @brief Validate the National Identification Number (PESEL) of Poland (PESEL (Powszechny
 *     Elektroniczny System Ewidencji Ludności)).
 *
 * Eleven numeric digits in the form YYMMDDSSSSC: the date of birth (with month offset +20 for the
 * 2000s, +40 for the 2100s, +60 for the 2200s, −20 for the 1800s), four serial digits (the
 * penultimate digit encodes sex — odd male, even female), and a weighted Modulus-10 check digit.
 * The PESEL is assigned shortly after birth and is permanent.
 *
 * Eleven digits: YYMMDD with the month carrying the century (+80 for the 1800s, +20 for the 2000s,
 * +40 for the 2100s, +60 for the 2200s), a serial, and a check digit from weights 1 3 7 9 1 3 7 9 1
 * 3.
 *
 * The rules are tried in order and the first one broken is reported:
 *
 * - POLSKA_PESEL_CHARACTERS: a character outside the identifier's alphabet, such as a letter where
 *   only digits belong, a lower-case letter, or a symbol.
 * - POLSKA_PESEL_LENGTH: too few or too many characters once separators are removed.
 * - POLSKA_PESEL_DATE: the embedded date of birth is not a real calendar date.
 * - POLSKA_PESEL_CHECKSUM: the check digit or check letter does not match the rest of the number,
 *   which usually means a typing mistake.
 *
 * Nothing is repaired: a value is never trimmed to length, padded, re-cased or guessed. A value
 * that passes is well formed; it does not prove that the identifier was issued.
 *
 * Strings are NUL-terminated and read as bytes (UTF-8), exactly as the Rust crate reads its
 * &str. Every function is total: it returns for any string of any length and any bytes, never
 * reads or writes out of bounds, and keeps no state, so it is safe to call from any thread.
 *
 * This library is the C twin of the Rust crate polska-pesel: same rules, same error kinds, same
 * worked examples. The contract is in spec/index.md.
 */
#ifndef POLSKA_PESEL_H
#define POLSKA_PESEL_H

#include <stdbool.h>
#include <stddef.h>

#ifdef __cplusplus
extern "C" {
#endif

/**
 * The result of validation: POLSKA_PESEL_OK, or why the identifier failed (which rule it broke).
 *
 * The error kinds are the same in every identifier library of this family, and match the Rust
 * crates' Error variants. Describe one with polska_pesel_describe(); the description never contains
 * any part of the input, so it is safe to log.
 */
typedef enum polska_pesel_result {
    /** Every rule passes: the value is well formed. */
    POLSKA_PESEL_OK = 0,
    /**
     * Characters: Characters that cannot appear in this identifier. For this identifier: a
     * character outside the identifier's alphabet, such as a letter where only digits belong, a
     * lower-case letter, or a symbol.
     */
    POLSKA_PESEL_CHARACTERS = 1,
    /**
     * Length: The wrong number of characters. For this identifier: too few or too many characters
     * once separators are removed.
     */
    POLSKA_PESEL_LENGTH = 2,
    /**
     * Checksum: The check digit or check letter does not match. For this identifier: the check
     * digit or check letter does not match the rest of the number, which usually means a typing
     * mistake.
     */
    POLSKA_PESEL_CHECKSUM = 3,
    /**
     * Date: An embedded date of birth that is not a real calendar date. For this identifier: the
     * embedded date of birth is not a real calendar date.
     */
    POLSKA_PESEL_DATE = 4,
    /**
     * Structure: Another structural rule of the scheme (an unassigned prefix, a reserved block, an
     * impossible serial). Never reported by this identifier; it exists so that every identifier
     * package has the same error kinds.
     */
    POLSKA_PESEL_STRUCTURE = 5,
} polska_pesel_result;

/**
 * The size of polska_pesel_value::compact: longer than the compact form of any valid value.
 */
#define POLSKA_PESEL_VALUE_CAPACITY 64

/**
 * A National Identification Number (PESEL) (Poland) that has passed polska_pesel_validate(), held
 * in its compact form. Make one with polska_pesel_parse(); two spellings of one identifier give
 * equal compact strings (compare them with strcmp).
 */
typedef struct polska_pesel_value {
    /** The compact form, NUL-terminated. */
    char compact[POLSKA_PESEL_VALUE_CAPACITY];
} polska_pesel_value;

/**
 * Validates a National Identification Number (PESEL) (Poland). The value is first reduced to its
 * compact form (see polska_pesel_compact()); the rules then run in order and the first one broken
 * is returned. A passing value is well formed; it is not proof that the identifier was issued.
 *
 * @param value A NUL-terminated string, read as UTF-8 bytes. NULL is rejected as
 *              POLSKA_PESEL_CHARACTERS.
 * @return POLSKA_PESEL_OK when every rule passes, otherwise the kind of the first rule broken.
 */
polska_pesel_result polska_pesel_validate(const char *value);

/**
 * True when polska_pesel_validate() returns POLSKA_PESEL_OK.
 *
 * @param value A NUL-terminated string, or NULL (which is not valid).
 */
bool polska_pesel_is_valid(const char *value);

/**
 * As polska_pesel_validate(), for a string given by its bytes and length rather than
 * NUL-terminated, so
 * it may contain NUL bytes (which no identifier allows).
 *
 * @param value  The bytes of the string; NULL is rejected as POLSKA_PESEL_CHARACTERS.
 * @param length The number of bytes.
 */
polska_pesel_result polska_pesel_validate_n(const char *value, size_t length);

/**
 * True when polska_pesel_validate_n() returns POLSKA_PESEL_OK.
 *
 * @param value  The bytes of the string, or NULL (which is not valid).
 * @param length The number of bytes.
 */
bool polska_pesel_is_valid_n(const char *value, size_t length);

/**
 * Writes the form that is validated and stored. The identifier with its separators (space, dot,
 * dash, slash) removed; nothing else is touched. It never fails: validation, not normalization,
 * decides whether a value is acceptable. Applying it twice gives the same result as applying it
 * once.
 *
 * It behaves like snprintf: it returns the length of the whole compact form (without the NUL)
 * and, when out_size is not zero, writes as much of it as fits in out_size - 1 bytes followed by
 * a NUL. The result was cut short exactly when the return value is out_size or more; a cut may
 * fall inside a multi-byte character. Nothing is written when out_size is zero.
 *
 * @param value    A NUL-terminated string; NULL compacts to the empty string.
 * @param out      The buffer to write to; may be NULL (nothing is written).
 * @param out_size The size of out in bytes.
 * @return The length of the compact form, which may be more than out_size - 1.
 */
size_t polska_pesel_compact(const char *value, char *out, size_t out_size);

/**
 * As polska_pesel_compact(), for a string given by its bytes and length rather than NUL-terminated.
 * A NUL
 * byte in the value is kept in the compact form like any other non-separator byte, so use the
 * returned length rather than strlen on the result.
 *
 * @param value    The bytes of the string; NULL compacts to the empty string.
 * @param length   The number of bytes.
 * @param out      The buffer to write to; may be NULL (nothing is written).
 * @param out_size The size of out in bytes.
 * @return The length of the compact form, which may be more than out_size - 1.
 */
size_t polska_pesel_compact_n(const char *value, size_t length, char *out, size_t out_size);

/**
 * Validates the value as polska_pesel_validate() does and, when it is valid, keeps its compact
 * form.
 *
 * @param value A NUL-terminated string, or NULL (rejected as POLSKA_PESEL_CHARACTERS).
 * @param out   Receives the compact form when the result is POLSKA_PESEL_OK, and the empty string
 *              otherwise; NULL is rejected as POLSKA_PESEL_CHARACTERS.
 * @return The same result as polska_pesel_validate().
 */
polska_pesel_result polska_pesel_parse(const char *value, polska_pesel_value *out);

/**
 * A short lower-case description of a result, the same text as the Rust crate's Display for
 * the matching Error (and "valid" for POLSKA_PESEL_OK). It never contains any part of the input.
 *
 * @param result A polska_pesel_result value.
 * @return A static string; "unknown result" for a value outside the enum.
 */
const char *polska_pesel_describe(polska_pesel_result result);

#ifdef __cplusplus
}
#endif

#endif /* POLSKA_PESEL_H */
