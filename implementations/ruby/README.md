# polska-pesel-with-ruby

Validate the **National Identification Number (PESEL)** of **Poland** — PESEL (Powszechny Elektroniczny System Ewidencji Ludności) (Polska) — in Ruby.

- No runtime dependencies.
- One function to check a value, one type to carry a checked value.
- Every error names the rule that failed.
- Rules and worked examples are written down in a [specification](spec/index.md).
- The Ruby twin of the Rust crate [`polska-pesel`](https://github.com/publicprojects-io/polska-pesel/tree/main/implementations/rust): same rules, same results.

## Introduction

Eleven numeric digits in the form YYMMDDSSSSC: the date of birth (with month offset +20 for the 2000s, +40 for the 2100s, +60 for the 2200s, −20 for the 1800s), four serial digits (the penultimate digit encodes sex — odd male, even female), and a weighted Modulus-10 check digit. The PESEL is assigned shortly after birth and is permanent.

**Where to find it:** Polish ID card (dowód osobisty), passport, driving licence, birth certificate, and the obywatel.gov.pl portal.

| | |
|---|---|
| Country | Poland (Polska), ISO 3166 code `PL` |
| Identifier | National Identification Number (PESEL) |
| Native name | PESEL (Powszechny Elektroniczny System Ewidencji Ludności) |
| Check digit | yes, verified by this package |

People mistype identifiers. A check digit, where the scheme has one, catches most single-digit
mistakes and swapped neighbours; format and date rules catch much of the rest. Validating at
the point of entry turns a silent data-quality problem into an immediate, specific message.

Validation is not verification. A valid value is well formed; only the issuing authority can say
whether it was issued, and to whom.

## Installation

```sh
gem install publicprojects-polska-pesel
```

Or in a Gemfile:

```ruby
gem "publicprojects-polska-pesel"
```

The gem needs Ruby 3.0 or later and has no dependencies. Load it with `require "publicprojects/polska_pesel"`; everything lives in the module `PublicProjects::PolskaPesel`, so gems of this family can be loaded together.

## Quick start

```ruby
require "publicprojects/polska_pesel"

# A well-formed value passes.
PublicProjects::PolskaPesel.validate("44051401359") # => nil
PublicProjects::PolskaPesel.valid?("44051401359") # => true

# A malformed value fails with the rule it broke.
PublicProjects::PolskaPesel.validate("§4051401359") # => :characters
```

## Tutorial

### 1. Validate what the user typed

```ruby
require "publicprojects/polska_pesel"

typed = "44051401359"
PublicProjects::PolskaPesel.validate(typed) # => nil
PublicProjects::PolskaPesel.valid?(typed) # => true
```

### 2. Tell the user what is wrong

```ruby
require "publicprojects/polska_pesel"

messages = {
  characters: "This number contains characters that are not allowed.",
  length: "This number has the wrong number of characters.",
  checksum: "This number looks mistyped: its check digit does not match.",
  date: "The date of birth in this number is not a real date.",
  structure: "This number does not follow the issuing rules."
}

error = PublicProjects::PolskaPesel.validate("§4051401359")
error # => :characters
messages.fetch(error) # => "This number contains characters that are not allowed."
```

### 3. Keep the validated value

```ruby
require "publicprojects/polska_pesel"

number = PublicProjects::PolskaPesel::Identifier.parse("44051401359")
number.value # => "44051401359"
number.to_s # => "44051401359"
"stored #{number.value.length} characters" # => "stored 11 characters"
```

### 4. Normalize before storing

```ruby
require "publicprojects/polska_pesel"

PublicProjects::PolskaPesel.compact("44051401359") # => "44051401359"
```

### 5. Check many values at once

```ruby
require "publicprojects/polska_pesel"

inputs = ["44051401359", "§4051401359", ""]
inputs.select { |value| PublicProjects::PolskaPesel.valid?(value) } # => ["44051401359"]
inputs.count { |value| PublicProjects::PolskaPesel.validate(value) } # => 2
```

### 6. Catch an invalid value

```ruby
require "publicprojects/polska_pesel"

error =
  begin
    PublicProjects::PolskaPesel::Identifier.parse("§4051401359")
  rescue PublicProjects::PolskaPesel::Error => e
    e
  end
error.kind # => :characters
error.message # => "characters that cannot appear in this identifier"
PublicProjects::PolskaPesel.describe(:characters) # => "characters that cannot appear in this identifier"

PublicProjects::PolskaPesel::Identifier.try_parse("§4051401359") # => nil
```

## Examples

Every row below is a test in this package.

| Input | Result |
|---|---|
| `44051401359` | `nil` |
| `44051401358` | `:checksum` |
| `44131401359` | `:date` |
| `4405140135` | `:length` |
| `4405140135a` | `:characters` |
| `99810100006` | `nil` |
| `00222900009` | `nil` |
| `00610100006` | `nil` |
| `00422900009` | `:date` |
| `§4051401359` | `:characters` |

## Format

11 numeric digits; assigned shortly after birth and unchanged for life.

## Validation rules

Eleven digits: YYMMDD with the month carrying the century (+80 for the 1800s, +20 for the 2000s, +40 for the 2100s, +60 for the 2200s), a serial, and a check digit from weights 1 3 7 9 1 3 7 9 1 3.

The rules run in order, and the first one broken is reported:

| Kind | Meaning for this identifier | Example input |
|---|---|---|
| `:characters` | a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol | `4405140135a` |
| `:length` | too few or too many characters once separators are removed | `4405140135` |
| `:date` | the embedded date of birth is not a real calendar date | `44131401359` |
| `:checksum` | the check digit or check letter does not match the rest of the number, which usually means a typing mistake | `44051401358` |

Nothing is repaired: a value is never trimmed, padded, re-cased or guessed. A value that breaks a
rule is reported, so the person who typed it can correct it.

## API

| Item | Purpose |
|---|---|
| `PublicProjects::PolskaPesel.validate(value) -> Symbol or nil` | Check a value; on failure, name the rule it broke. |
| `PublicProjects::PolskaPesel.valid?(value) -> true or false` | Check a value when only yes or no matters. |
| `PublicProjects::PolskaPesel.compact(value) -> String` | The normalized form that is validated and stored. |
| `PublicProjects::PolskaPesel.describe(kind) -> String` | A fixed description of an error kind. |
| `PublicProjects::PolskaPesel::Identifier` | A validated, frozen value: `.parse(value)` or `.new(value)` (raise `Error`), `.try_parse(value)` (returns `nil`), `#value`, `#to_s`; `==`, `eql?`, `hash` and `<=>` use the compact form. |
| `PublicProjects::PolskaPesel::Error` | Raised by `parse`; `#kind` names the rule (`:characters`, `:length`, `:checksum`, `:date`, `:structure`). Subclass of `ArgumentError`. |
| `PublicProjects::PolskaPesel::KINDS` | The five error kinds, in order. |

A value that is not a `String` is a programming error, not invalid data: every function raises `TypeError` for it. Input is read as UTF-8: a string in another encoding is converted, and invalid bytes never raise (they are reported as `:characters` like any other character outside the scheme). Full documentation is in the YARD comments (`yard doc`).

## Design

- **Specification first.** [spec/index.md](spec/index.md) is the contract. A change to a rule
  changes the spec, the code, the YARD documentation comments and the tests together.
- **Report, never repair.** Invalid input is reported, not corrected.
- **Total.** Validation returns for every string, including empty strings and any Unicode. A
  test feeds it multi-byte characters at every position.
- **Standalone.** No runtime dependencies, and no code shared with the other identifier
  packages in its family: it carries its own copy of every helper it uses.
- **Strict.** Warning-free under `ruby -w`; frozen string literals; ASCII-only character tests (explicit ranges such as `[0-9]`, never `[[:digit:]]`, which accepts other scripts), as the Rust crate's byte tests.
- **Same as Rust.** Results match the Rust crate `polska-pesel` for every input.

## Privacy and security

A national identifier is personal data, and in many countries a sensitive one. Validate it where
it is entered; store it only where it is needed; keep it out of logs, URLs, analytics and error
messages. This package never logs, stores or transmits anything, and its errors carry no part
of the input.

## Limitations

- A valid value is well formed, not necessarily issued, current or belonging to the person who
  presents it. Only the issuing authority can confirm that.
- Only published rules are applied. The check digit is verified.
- Rules follow the scheme as documented in the references below; issuing practice can change.

## Development

```sh
rake test               # unit tests, worked examples and the README examples
ruby -wc lib/**/*.rb     # syntax and warnings
gem build *.gemspec
```

## References

- [PESEL](https://en.wikipedia.org/wiki/PESEL)
- [Specification](spec/index.md)
- Lily Design System `polska-pesel-input` and `polska-pesel-view` components, whose documented format
  and validator this package follows.

## License

MIT, Apache-2.0, BSD-3-Clause, GPL-2.0-only, GPL-3.0-only, OGL-UK-3.0, CC-BY-SA-4.0; see [LICENSE.md](LICENSE.md).
