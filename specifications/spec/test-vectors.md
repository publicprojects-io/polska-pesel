---
title: "Test vectors: National Identification Number (PESEL) (Poland)"
identifier: polska-pesel
version: 0.1.0
status: accepted
---

# Test vectors: National Identification Number (PESEL) (Poland)

Every row is a test that an implementation MUST pass ([REQ-30](requirements.md#req-30),
[REQ-31](requirements.md#req-31)). The same vectors are in
[test-vectors.json](../test-vectors.json). Each comes from the reference implementation's
documentation and tests and is checked against it. Inputs are shown in backticks;
"(empty string)" is the empty string, and `\|` stands for a vertical bar.

## Worked examples

`Expected` is `Ok` (valid) or the error kind `validate(input)` reports. `Compact form` is
`compact(input)`.

| ID | Input | Expected | Compact form |
|---|---|---|---|
| <a id="tv-1"></a>TV-1 | `44051401359` | `Ok` | `44051401359` |
| <a id="tv-2"></a>TV-2 | `44051401358` | `Checksum` | `44051401358` |
| <a id="tv-3"></a>TV-3 | `44131401359` | `Date` | `44131401359` |
| <a id="tv-4"></a>TV-4 | `4405140135` | `Length` | `4405140135` |
| <a id="tv-5"></a>TV-5 | `4405140135a` | `Characters` | `4405140135a` |
| <a id="tv-6"></a>TV-6 | `99810100006` | `Ok` | `99810100006` |
| <a id="tv-7"></a>TV-7 | `00222900009` | `Ok` | `00222900009` |
| <a id="tv-8"></a>TV-8 | `00610100006` | `Ok` | `00610100006` |
| <a id="tv-9"></a>TV-9 | `00422900009` | `Date` | `00422900009` |
| <a id="tv-10"></a>TV-10 | `§4051401359` | `Characters` | `§4051401359` |

## Compact examples

| ID | Input | `compact(input)` |
|---|---|---|
| <a id="cv-1"></a>CV-1 | `44051401359` | `44051401359` |
