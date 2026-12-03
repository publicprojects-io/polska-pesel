# Spec: National Identification Number (PESEL) (Poland) — Java

- **Package**: `io.publicprojects:polska-pesel-with-java`
- **Source**: [`src/main/java/io/publicprojects/polska_pesel/PolskaPesel.java`](../src/main/java/io/publicprojects/polska_pesel/PolskaPesel.java)
- **Status**: implemented
- **Twin**: the Rust crate `polska-pesel`, whose spec has the same rules and worked examples
- **Rules source**: Lily Design System `polska-pesel` components and validator; [PESEL](https://en.wikipedia.org/wiki/PESEL)

This file is the contract for the package and the source of truth. Where the code, the
Javadoc, the README or the tests disagree with it, this file wins: fix the other file, or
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

### `PolskaPesel.compact(String value) : String`

- The identifier with its separators (space, dot, dash, slash) removed; nothing else is touched.
- Total over strings; throws `NullPointerException` only for null.
- Idempotent: `compact(compact(x)).equals(compact(x))`.

| Input | `compact` |
|---|---|
| `44051401359` | `44051401359` |

## Contract

### `PolskaPesel.validate(String value) : Optional<ErrorKind>`

- Validates the compact form; therefore validating `x` and validating `compact(x)` agree.
- Rules: Eleven digits: YYMMDD with the month carrying the century (+80 for the 1800s, +20 for the 2000s, +40 for the 2100s, +60 for the 2200s), a serial, and a check digit from weights 1 3 7 9 1 3 7 9 1 3.
- The rules are tried in this order and the first broken is returned:

1. `ErrorKind.CHARACTERS`: a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol.
2. `ErrorKind.LENGTH`: too few or too many characters once separators are removed.
3. `ErrorKind.DATE`: the embedded date of birth is not a real calendar date.
4. `ErrorKind.CHECKSUM`: the check digit or check letter does not match the rest of the number, which usually means a typing mistake.

- Nothing is repaired: no trimming to length, padding, re-casing or guessing.
- `Optional.empty()` means well formed, not issued.
- For every string, the result is the same as the Rust crate's `validate`
  (`Ok(())` ↔ `Optional.empty()`, `Err(Error::K)` ↔ `Optional.of(ErrorKind.K)`).

- `PolskaPesel.isValid(x)` is true exactly when `validate(x)` is empty.
- `PolskaPesel.parse(x)` throws `IdentifierException` with `kind() == e` exactly when `validate(x)` is `Optional.of(e)`; otherwise it holds `compact(x)`.
- `PolskaPesel.tryParse(x)` is empty exactly when `parse` would throw.
- `value()` and `toString()` give the compact form; `equals`, `hashCode` and `compareTo` use it.
- The constructor is private.

### Error kinds

| Kind | Description | Reachable in this package |
|---|---|---|
| `ErrorKind.CHARACTERS` | `characters that cannot appear in this identifier` | yes |
| `ErrorKind.LENGTH` | `the wrong number of characters` | yes |
| `ErrorKind.CHECKSUM` | `the check digit or check letter does not match` | yes |
| `ErrorKind.DATE` | `an embedded date that is not a real calendar date` | yes |
| `ErrorKind.STRUCTURE` | `a structural rule of the scheme is broken` | no |

No error carries any part of the input.

## Worked examples

Each row is asserted by the package's tests, and by the Rust twin's.

| Input | Result |
|---|---|
| `44051401359` | `Optional.empty()` |
| `44051401358` | `Optional.of(ErrorKind.CHECKSUM)` |
| `44131401359` | `Optional.of(ErrorKind.DATE)` |
| `4405140135` | `Optional.of(ErrorKind.LENGTH)` |
| `4405140135a` | `Optional.of(ErrorKind.CHARACTERS)` |
| `99810100006` | `Optional.empty()` |
| `00222900009` | `Optional.empty()` |
| `00610100006` | `Optional.empty()` |
| `00422900009` | `Optional.of(ErrorKind.DATE)` |
| `§4051401359` | `Optional.of(ErrorKind.CHARACTERS)` |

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
2. the code in `src/main/java/io/publicprojects/polska_pesel/PolskaPesel.java`, and the Rust twin's;
3. the Javadoc and the README;
4. the tests, including the worked examples table above.

## References

- [PESEL](https://en.wikipedia.org/wiki/PESEL)
- Lily Design System `polska-pesel-input` and `polska-pesel-view` component documentation.
