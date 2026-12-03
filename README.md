# National Identification Number (PESEL) (Poland)

Validate the **National Identification Number (PESEL)** of **Poland** — PESEL (Powszechny Elektroniczny System Ewidencji Ludności) (Polska) across
15 programming languages, backed by a single language-neutral specification.

## At a glance

| | |
|---|---|
| Country | Poland (Polska), ISO 3166 code `PL` |
| Identifier | National Identification Number (PESEL) |
| Native name | PESEL (Powszechny Elektroniczny System Ewidencji Ludności) |
| Example | `44051401359` (compact form `44051401359`) |
| Check digit | yes, verified by every package |
| Error kinds reported | `Characters`, `Length`, `Date`, `Checksum` |

Eleven numeric digits in the form YYMMDDSSSSC: the date of birth (with month offset +20 for the 2000s, +40 for the 2100s, +60 for the 2200s, −20 for the 1800s), four serial digits (the penultimate digit encodes sex — odd male, even female), and a weighted Modulus-10 check digit. The PESEL is assigned shortly after birth and is permanent.

**Where to find it:** Polish ID card (dowód osobisty), passport, driving licence, birth certificate, and the obywatel.gov.pl portal.

## Format and validation rules

**Format:** 11 numeric digits; assigned shortly after birth and unchanged for life.

**Rules:** Eleven digits: YYMMDD with the month carrying the century (+80 for the 1800s, +20 for the 2000s, +40 for the 2100s, +60 for the 2200s), a serial, and a check digit from weights 1 3 7 9 1 3 7 9 1 3.

Validation is not verification: a valid value is well formed, not proof that the identifier was
issued or belongs to a particular person.

## Specification

- [Language-neutral specification](../specifications/polska-pesel-with-specifications/spec/index.md)
- [Algorithm (pseudocode)](../specifications/polska-pesel-with-specifications/spec/algorithm.md)
- [Test vectors (JSON)](../specifications/polska-pesel-with-specifications/test-vectors.json)
- [PESEL](https://en.wikipedia.org/wiki/PESEL)

## Implementations

Every package is standalone, has zero runtime dependencies, and agrees with the Rust reference
crate on every input:

| Language | Package | Documentation | Package spec |
|---|---|---|---|
| C | [`polska-pesel-c`](polska-pesel-c/) | [README](polska-pesel-c/README.md) | [spec](polska-pesel-c/spec/index.md) |
| C++ | [`polska-pesel-cpp`](polska-pesel-cpp/) | [README](polska-pesel-cpp/README.md) | [spec](polska-pesel-cpp/spec/index.md) |
| C# | [`polska-pesel-csharp`](polska-pesel-csharp/) | [README](polska-pesel-csharp/README.md) | [spec](polska-pesel-csharp/spec/index.md) |
| Elixir | [`polska-pesel-elixir`](polska-pesel-elixir/) | [README](polska-pesel-elixir/README.md) | [spec](polska-pesel-elixir/spec/index.md) |
| Go | [`polska-pesel-go`](polska-pesel-go/) | [README](polska-pesel-go/README.md) | [spec](polska-pesel-go/spec/index.md) |
| Java | [`polska-pesel-java`](polska-pesel-java/) | [README](polska-pesel-java/README.md) | [spec](polska-pesel-java/spec/index.md) |
| JavaScript | [`polska-pesel-javascript`](polska-pesel-javascript/) | [README](polska-pesel-javascript/README.md) | [spec](polska-pesel-javascript/spec/index.md) |
| Kotlin | [`polska-pesel-kotlin`](polska-pesel-kotlin/) | [README](polska-pesel-kotlin/README.md) | [spec](polska-pesel-kotlin/spec/index.md) |
| PHP | [`polska-pesel-php`](polska-pesel-php/) | [README](polska-pesel-php/README.md) | [spec](polska-pesel-php/spec/index.md) |
| Python | [`polska-pesel-python`](polska-pesel-python/) | [README](polska-pesel-python/README.md) | [spec](polska-pesel-python/spec/index.md) |
| Ruby | [`polska-pesel-ruby`](polska-pesel-ruby/) | [README](polska-pesel-ruby/README.md) | [spec](polska-pesel-ruby/spec/index.md) |
| Rust | [`polska-pesel-rust`](polska-pesel-rust/) | [README](polska-pesel-rust/README.md) | [spec](polska-pesel-rust/spec/index.md) |
| Swift | [`polska-pesel-swift`](polska-pesel-swift/) | [README](polska-pesel-swift/README.md) | [spec](polska-pesel-swift/spec/index.md) |
| TypeScript | [`polska-pesel-typescript`](polska-pesel-typescript/) | [README](polska-pesel-typescript/README.md) | [spec](polska-pesel-typescript/spec/index.md) |
| Zig | [`polska-pesel-zig`](polska-pesel-zig/) | [README](polska-pesel-zig/README.md) | [spec](polska-pesel-zig/spec/index.md) |

## Privacy and security

A national identifier is personal data. Validate it at the point of entry, store it only where
needed, and keep it out of logs, URLs, analytics, and error messages. None of these packages log,
store, or transmit input, and their errors carry no part of the rejected value.

## License

MIT, Apache-2.0, BSD-3-Clause, GPL-2.0-only, GPL-3.0-only, OGL-UK-3.0, CC-BY-SA-4.0; see [LICENSE.md](../LICENSE.md).
