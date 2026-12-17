# Spec: National Identification Number (PESEL) (Poland) — C

- **Package**: `polska-pesel-with-c`
- **Source**: [`src/polska_pesel.c`](../src/polska_pesel.c)
- **Status**: implemented
- **Twin**: the Rust crate `polska-pesel`, whose spec has the same rules and worked examples
- **Rules source**: Lily Design System `polska-pesel` components and validator; [PESEL](https://en.wikipedia.org/wiki/PESEL)

This file is the contract for the package and the source of truth. Where the code, the
Doxygen comments, the README or the tests disagree with it, this file wins: fix the other file, or
change this spec on purpose and bring the others, and the Rust twin, into line in the same change.

## Identifier

| | |
|---|---|
| Country | Poland (Polska) |
| ISO 3166 code | `PL` |
| Identifier | National Identification Number (PESEL) |
| Native name | PESEL (Powszechny Elektroniczny System Ewidencji Ludności) |
| Check digit | yes |

Eleven numeric digits in the form YYMMDDSSSSC: the date of birth (with month offset +20 for the 2000s, +40 for the 2100s, +60 for the 2200s, −20 for the 1800s), four serial digits (the penultimate digit encodes sex — odd male, even female), and a weighted Modulus-10 check digit. The PESEL is assigned shortly after birth and is permanent.

Where a person finds it: Polish ID card (dowód osobisty), passport, driving licence, birth certificate, and the obywatel.gov.pl portal.

## Format

11 numeric digits; assigned shortly after birth and unchanged for life.

## Normalization

### `size_t polska_pesel_compact(const char *value, char *out, size_t out_size)`

- The identifier with its separators (space, dot, dash, slash) removed; nothing else is touched.
- Total over strings; `NULL` compacts to the empty string; returns the full length and writes at most `out_size` bytes, NUL included.
- Idempotent: `compact(compact(x)) == compact(x)`.

| Input | `compact` |
|---|---|
| `44051401359` | `44051401359` |

## Contract

### `polska_pesel_result polska_pesel_validate(const char *value)`

- Validates the compact form; therefore validating `x` and validating `compact(x)` agree.
- Rules: Eleven digits: YYMMDD with the month carrying the century (+80 for the 1800s, +20 for the 2000s, +40 for the 2100s, +60 for the 2200s), a serial, and a check digit from weights 1 3 7 9 1 3 7 9 1 3.
- The rules are tried in this order and the first broken is returned:

1. `POLSKA_PESEL_CHARACTERS`: a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol.
2. `POLSKA_PESEL_LENGTH`: too few or too many characters once separators are removed.
3. `POLSKA_PESEL_DATE`: the embedded date of birth is not a real calendar date.
4. `POLSKA_PESEL_CHECKSUM`: the check digit or check letter does not match the rest of the number, which usually means a typing mistake.

- Nothing is repaired: no trimming to length, padding, re-casing or guessing.
- `POLSKA_PESEL_OK` means well formed, not issued.
- For every string, the result is the same as the Rust crate's `validate`
  (`Ok(())` ↔ `POLSKA_PESEL_OK`, `Err(Error::K)` ↔ `POLSKA_PESEL_K`).

- `polska_pesel_validate` returns `POLSKA_PESEL_OK` (zero) or exactly one of the five error kinds; `NULL` gives `POLSKA_PESEL_CHARACTERS`.
- `polska_pesel_is_valid(x)` is true exactly when `polska_pesel_validate(x)` is `POLSKA_PESEL_OK`.
- `polska_pesel_compact(x, out, size)` returns the length of the compact form and, when `out` is not `NULL` and `size` is not zero, writes as much of it as fits followed by a NUL (as `snprintf` does); `out` may be `NULL` (then nothing is written).
- `polska_pesel_parse(x, &v)` returns what `polska_pesel_validate(x)` returns; on `POLSKA_PESEL_OK`, `v.compact` holds the compact form, otherwise the empty string.
- `polska_pesel_describe(k)` returns the fixed description of `k`, the same text as the Rust crate's `Display`.

### Error kinds

| Kind | Description | Reachable in this package |
|---|---|---|
| `POLSKA_PESEL_CHARACTERS` | `characters that cannot appear in this identifier` | yes |
| `POLSKA_PESEL_LENGTH` | `the wrong number of characters` | yes |
| `POLSKA_PESEL_CHECKSUM` | `the check digit or check letter does not match` | yes |
| `POLSKA_PESEL_DATE` | `an embedded date that is not a real calendar date` | yes |
| `POLSKA_PESEL_STRUCTURE` | `a structural rule of the scheme is broken` | no |

No error carries any part of the input.

## Worked examples

Each row is asserted by the package's tests, and by the Rust twin's.

| Input | Result |
|---|---|
| `44051401359` | `POLSKA_PESEL_OK` |
| `44051401358` | `POLSKA_PESEL_CHECKSUM` |
| `44131401359` | `POLSKA_PESEL_DATE` |
| `4405140135` | `POLSKA_PESEL_LENGTH` |
| `4405140135a` | `POLSKA_PESEL_CHARACTERS` |
| `99810100006` | `POLSKA_PESEL_OK` |
| `00222900009` | `POLSKA_PESEL_OK` |
| `00610100006` | `POLSKA_PESEL_OK` |
| `00422900009` | `POLSKA_PESEL_DATE` |
| `§4051401359` | `POLSKA_PESEL_CHARACTERS` |

## Invariants

- Pure: no I/O, no global state, no locale; the same input always gives the same result.
- Total: no string makes validation fail with anything other than an error kind, including empty
  strings, multi-byte characters at any position and strings of any length.
- No runtime dependencies, no code shared with other packages.
- Errors never echo the input.

## Out of scope

- Whether the identifier was issued, is current, or belongs to a particular person.
- Formatting an identifier for display with separators.
- Other identifiers issued by the same authority with a different shape.

## Change workflow

A change to a rule, a signature or an error condition updates, together and in the same change:

1. this file, and the Rust twin's spec;
2. the code in `src/polska_pesel.c`, and the Rust twin's;
3. the Doxygen comments and the README;
4. the tests, including the worked examples table above.

## References

- [PESEL](https://en.wikipedia.org/wiki/PESEL)
- Lily Design System `polska-pesel-input` and `polska-pesel-view` component documentation.
