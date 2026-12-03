# Spec: National Identification Number (PESEL) (Poland) — Elixir

- **Package**: `polska_pesel`
- **Source**: [`lib/polska_pesel.ex`](../lib/polska_pesel.ex)
- **Status**: implemented
- **Twin**: the Rust crate `polska-pesel`, whose spec has the same rules and worked examples
- **Rules source**: Lily Design System `polska-pesel` components and validator; [PESEL](https://en.wikipedia.org/wiki/PESEL)

This file is the contract for the package and the source of truth. Where the code, the
`@doc` documentation, the README or the tests disagree with it, this file wins: fix the other file, or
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

### `compact(value)`

- The identifier with its separators (space, dot, dash, slash) removed; nothing else is touched.
- Total over strings; never raises for a binary.
- Idempotent: `compact(compact(x)) == compact(x)`.

| Input | `compact` |
|---|---|
| `44051401359` | `44051401359` |

## Contract

### `validate(value)`

- Validates the compact form; therefore validating `x` and validating `compact(x)` agree.
- Rules: Eleven digits: YYMMDD with the month carrying the century (+80 for the 1800s, +20 for the 2000s, +40 for the 2100s, +60 for the 2200s), a serial, and a check digit from weights 1 3 7 9 1 3 7 9 1 3.
- The rules are tried in this order and the first broken is returned:

1. `:characters`: a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol.
2. `:length`: too few or too many characters once separators are removed.
3. `:date`: the embedded date of birth is not a real calendar date.
4. `:checksum`: the check digit or check letter does not match the rest of the number, which usually means a typing mistake.

- Nothing is repaired: no trimming to length, padding, re-casing or guessing.
- `:ok` means well formed, not issued.
- For every string, the result is the same as the Rust crate's `validate`
  (`Ok(())` ↔ `:ok`, `Err(Error::K)` ↔ `{:error, :k}`).

- `validate/1` returns either `:ok` or `{:error, kind}`, where `kind` is one of `:characters`, `:length`, `:checksum`, `:date`, `:structure`.
- `valid?(x)` is true exactly when `validate(x)` is `:ok`.
- `parse(x)` returns `{:error, kind}` exactly when `validate(x)` does; otherwise `{:ok, %PublicProjects.PolskaPesel{value: compact(x)}}`.
- `parse!(x)` returns the struct, or raises `PublicProjects.PolskaPesel.Error` with the same `kind`; its message is `describe(kind)`.
- `to_string/1` of a `%PublicProjects.PolskaPesel{}` gives the compact form; two structs are equal when their compact forms are equal.
- A non-binary argument raises `FunctionClauseError`.

### Error kinds

| Kind | Description | Reachable in this package |
|---|---|---|
| `:characters` | `characters that cannot appear in this identifier` | yes |
| `:length` | `the wrong number of characters` | yes |
| `:checksum` | `the check digit or check letter does not match` | yes |
| `:date` | `an embedded date that is not a real calendar date` | yes |
| `:structure` | `a structural rule of the scheme is broken` | no |

No error carries any part of the input.

## Worked examples

Each row is asserted by the package's tests, and by the Rust twin's.

| Input | Result |
|---|---|
| `44051401359` | `:ok` |
| `44051401358` | `{:error, :checksum}` |
| `44131401359` | `{:error, :date}` |
| `4405140135` | `{:error, :length}` |
| `4405140135a` | `{:error, :characters}` |
| `99810100006` | `:ok` |
| `00222900009` | `:ok` |
| `00610100006` | `:ok` |
| `00422900009` | `{:error, :date}` |
| `§4051401359` | `{:error, :characters}` |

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
2. the code in `lib/polska_pesel.ex`, and the Rust twin's;
3. the `@doc` documentation and the README;
4. the tests, including the worked examples table above.

## References

- [PESEL](https://en.wikipedia.org/wiki/PESEL)
- Lily Design System `polska-pesel-input` and `polska-pesel-view` component documentation.
