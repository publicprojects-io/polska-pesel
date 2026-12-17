# PublicProjects.PolskaPesel

Validate the **National Identification Number (PESEL)** of **Poland** — PESEL (Powszechny Elektroniczny System Ewidencji Ludności) (Polska) — in C#.

- No runtime dependencies.
- One function to check a value, one type to carry a checked value.
- Every error names the rule that failed.
- Rules and worked examples are written down in a [specification](spec/index.md).
- The C# twin of the Rust crate [`polska-pesel`](https://github.com/publicprojects-io/polska-pesel/tree/main/implementations/rust): same rules, same results.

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
dotnet add package PublicProjects.PolskaPesel
```

The package targets .NET 8 or later. Everything is in the `PublicProjects` namespace, under names unique to this identifier, so it can be used alongside the other identifier packages of this family.

## Quick start

```csharp
using PublicProjects;

// A well-formed value passes.
PolskaPesel.Validate("44051401359"); // null
PolskaPesel.IsValid("44051401359"); // true

// A malformed value fails with the rule it broke.
PolskaPesel.Validate("\u00a74051401359"); // PolskaPeselError.Characters
```

## Tutorial

### 1. Validate what the user typed

```csharp
using PublicProjects;
using Xunit;

var typed = "44051401359";
if (PolskaPesel.Validate(typed) is null)
{
    // Accept the value.
}
Assert.True(PolskaPesel.IsValid(typed));
```

### 2. Tell the user what is wrong

```csharp
using PublicProjects;
using Xunit;

static string Message(PolskaPeselError error) => error switch
{
        PolskaPeselError.Characters => "This number contains characters that are not allowed.",
        PolskaPeselError.Length => "This number has the wrong number of characters.",
        PolskaPeselError.Checksum => "This number looks mistyped: its check digit does not match.",
        PolskaPeselError.Date => "The date of birth in this number is not a real date.",
        PolskaPeselError.Structure => "This number does not follow the issuing rules.",
    _ => "This number is not valid.",
};

var error = PolskaPesel.Validate("\u00a74051401359");
Assert.Equal("This number contains characters that are not allowed.", error is { } e ? Message(e) : "");
```

### 3. Keep the validated value

```csharp
using PublicProjects;
using Xunit;

static string Record(PolskaPesel id) => $"stored {id.Value.Length} characters";

var id = PolskaPesel.Parse("44051401359");
Assert.Equal("44051401359", id.Value);
Assert.Equal("stored 11 characters", Record(id));
```

### 4. Normalize before storing

```csharp
using PublicProjects;
using Xunit;

Assert.Equal("44051401359", PolskaPesel.Compact("44051401359"));
```

### 5. Check many values at once

```csharp
using PublicProjects;
using Xunit;

string[] inputs = ["44051401359", "\u00a74051401359", ""];
var accepted = inputs.Where(PolskaPesel.IsValid).ToArray();
Assert.Equal(new[] { "44051401359" }, accepted);

var problems = inputs.Select(PolskaPesel.Validate).Where(error => error is not null).ToArray();
Assert.Equal(2, problems.Length);
```

### 6. Catch an invalid value

```csharp
using PublicProjects;
using Xunit;

var thrown = Assert.Throws<PolskaPeselException>(() => PolskaPesel.Parse("\u00a74051401359"));
Assert.Equal(PolskaPeselError.Characters, thrown.Error);
Assert.False(PolskaPesel.TryParse("\u00a74051401359", out _));
```

## Examples

Every row below is a test in this package.

| Input | Result |
|---|---|
| `44051401359` | `null` |
| `44051401358` | `PolskaPeselError.Checksum` |
| `44131401359` | `PolskaPeselError.Date` |
| `4405140135` | `PolskaPeselError.Length` |
| `4405140135a` | `PolskaPeselError.Characters` |
| `99810100006` | `null` |
| `00222900009` | `null` |
| `00610100006` | `null` |
| `00422900009` | `PolskaPeselError.Date` |
| `§4051401359` | `PolskaPeselError.Characters` |

## Format

11 numeric digits; assigned shortly after birth and unchanged for life.

## Validation rules

Eleven digits: YYMMDD with the month carrying the century (+80 for the 1800s, +20 for the 2000s, +40 for the 2100s, +60 for the 2200s), a serial, and a check digit from weights 1 3 7 9 1 3 7 9 1 3.

The rules run in order, and the first one broken is reported:

| Kind | Meaning for this identifier | Example input |
|---|---|---|
| `PolskaPeselError.Characters` | a character outside the identifier's alphabet, such as a letter where only digits belong, a lower-case letter, or a symbol | `4405140135a` |
| `PolskaPeselError.Length` | too few or too many characters once separators are removed | `4405140135` |
| `PolskaPeselError.Date` | the embedded date of birth is not a real calendar date | `44131401359` |
| `PolskaPeselError.Checksum` | the check digit or check letter does not match the rest of the number, which usually means a typing mistake | `44051401358` |

Nothing is repaired: a value is never trimmed, padded, re-cased or guessed. A value that breaks a
rule is reported, so the person who typed it can correct it.

## API

| Item | Purpose |
|---|---|
| `PolskaPesel.Validate(string) : PolskaPeselError?` | Check a value; on failure, name the rule it broke. |
| `PolskaPesel.IsValid(string?) : bool` | Check a value when only yes or no matters. |
| `PolskaPesel.Compact(string) : string` | The normalized form that is validated and stored. |
| `PolskaPesel` | A validated value: `Parse` (throws), `TryParse`, `Value`, `ToString`, equality; implements `IParsable`. |
| `PolskaPeselError` | `Characters`, `Length`, `Checksum`, `Date`, `Structure`. |
| `PolskaPesel.Describe(PolskaPeselError) : string` | A fixed description of each error kind. |
| `PolskaPeselException` | Thrown by `Parse`; `Error` names the rule. Extends `FormatException`. |

A null string is a programming error, not invalid data: `Validate`, `Compact` and `Parse` throw `ArgumentNullException`, while `IsValid` and `TryParse` return false. Full documentation is in the XML documentation comments.

## Design

- **Specification first.** [spec/index.md](spec/index.md) is the contract. A change to a rule
  changes the spec, the code, the XML documentation and the tests together.
- **Report, never repair.** Invalid input is reported, not corrected.
- **Total.** Validation returns for every string, including empty strings and any Unicode. A
  test feeds it multi-byte characters at every position.
- **Standalone.** No runtime dependencies, and no code shared with the other identifier
  packages in its family: it carries its own copy of every helper it uses.
- **Strict.** Nullable reference types, warnings as errors, and the recommended .NET analyzers; trimming- and AOT-compatible.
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
dotnet test     # unit tests, worked examples and the README examples
dotnet pack -c Release
```

## References

- [PESEL](https://en.wikipedia.org/wiki/PESEL)
- [Specification](spec/index.md)
- Lily Design System `polska-pesel-input` and `polska-pesel-view` components, whose documented format
  and validator this package follows.

## License

MIT, Apache-2.0, BSD-3-Clause, GPL-2.0-only, GPL-3.0-only, OGL-UK-3.0, CC-BY-SA-4.0; see [LICENSE.md](LICENSE.md).
