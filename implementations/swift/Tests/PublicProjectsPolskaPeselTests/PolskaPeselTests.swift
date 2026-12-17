import Foundation
import XCTest
import PublicProjectsPolskaPesel

final class PolskaPeselTests: XCTestCase {
    /// Every worked example in spec/index.md, with its documented result (nil when valid).
    let worked: [(String, ErrorKind?)] = [
        ("44051401359", nil),
        ("44051401358", .checksum),
        ("44131401359", .date),
        ("4405140135", .length),
        ("4405140135a", .characters),
        ("99810100006", nil),
        ("00222900009", nil),
        ("00610100006", nil),
        ("00422900009", .date),
        ("§4051401359", .characters),
    ]

    /// Asserts the result of `validate` for one value; nil means valid.
    func expect(_ value: String, _ want: ErrorKind?, file: StaticString = #filePath, line: UInt = #line) {
        XCTAssertEqual(PolskaPesel.validate(value), want, "validate(\(value.debugDescription))", file: file, line: line)
    }

    /// Asserts that two strings have the same UTF-8 bytes (String == would allow canonical
    /// equivalents).
    func sameBytes(_ a: String, _ b: String, file: StaticString = #filePath, line: UInt = #line) {
        XCTAssertEqual(Array(a.utf8), Array(b.utf8), "\(a.debugDescription) != \(b.debugDescription)", file: file, line: line)
    }

    func testExampleIsValidAndEveryConstructorAgrees() throws {
        expect("44051401359", nil)
        XCTAssertTrue(PolskaPesel.isValid("44051401359"))
        let id = try PolskaPesel.parse("44051401359")
        sameBytes(id.value, PolskaPesel.compact("44051401359"))
        sameBytes(id.value, "44051401359")
        sameBytes(id.description, id.value)
        XCTAssertEqual(PolskaPesel("44051401359"), id)
        XCTAssertEqual(PolskaPesel(id.description), id)
        XCTAssertEqual(try PolskaPesel.parse(PolskaPesel.compact("44051401359")), id, "two spellings of one identifier differ")
        XCTAssertEqual(Set([id, try PolskaPesel.parse(PolskaPesel.compact("44051401359"))]).count, 1)
        XCTAssertFalse(id < id)
        let data = try JSONEncoder().encode([id])
        let encoder = JSONEncoder()
        encoder.outputFormatting = .withoutEscapingSlashes
        XCTAssertEqual(String(decoding: try encoder.encode([id]), as: UTF8.self), "[\"44051401359\"]")
        XCTAssertEqual(try JSONDecoder().decode([PolskaPesel].self, from: data), [id])
        XCTAssertThrowsError(try JSONDecoder().decode([PolskaPesel].self, from: Data("[\"§4051401359\"]".utf8)))
    }

    func testWorkedExamples() {
        for (value, want) in worked {
            expect(value, want)
            XCTAssertEqual(PolskaPesel.isValid(value), want == nil, "isValid(\(value.debugDescription)) disagrees with validate")
            XCTAssertEqual(PolskaPesel(value) == nil, want != nil)
            do {
                let id = try PolskaPesel.parse(value)
                XCTAssertNil(want, "parse(\(value.debugDescription)) accepted")
                sameBytes(id.value, PolskaPesel.compact(value))
            } catch {
                XCTAssertEqual(error as? ErrorKind, want, "parse(\(value.debugDescription)) threw \(error)")
            }
        }
    }

    func testCompactIsIdempotent() {
        for (value, want) in worked {
            let once = PolskaPesel.compact(value)
            sameBytes(PolskaPesel.compact(once), once)
            expect(once, want)
        }
    }

    func testValidationIsTotal() {
        let scalars = Array("44051401359".unicodeScalars)
        let replacements: [Unicode.Scalar] = ["é", "€", "𝟘", "\u{0}", "a", "Z", "-", " ", "\u{301}"]
        for i in scalars.indices {
            for r in replacements {
                var copied = scalars
                copied[i] = r
                let value = String(String.UnicodeScalarView(copied))
                _ = PolskaPesel.validate(value)
                _ = PolskaPesel.compact(value)
                _ = PolskaPesel(value)
            }
        }
        for i in 0..<max(scalars.count - 1, 0) {
            for r in ["é", "ß", "Ñ", "𝟘", "e\u{301}", "🇬🇧"] {
                let value = String(String.UnicodeScalarView(scalars[..<i])) + r + String(String.UnicodeScalarView(scalars[(i + 2)...]))
                _ = PolskaPesel.validate(value)
            }
        }
        for n in 0..<40 {
            for c in ["0", "9", "A", "é", "€", "§"] {
                _ = PolskaPesel.validate(String(repeating: c, count: n))
            }
        }
        // Swift strings are always valid Unicode; decoding invalid UTF-8 gives U+FFFD.
        _ = PolskaPesel.validate(String(decoding: [0xFF, 0xFE], as: UTF8.self))
    }

    func testErrorsNameTheRuleAndNeverEchoTheInput() {
        let error = PolskaPesel.validate("§4051401359")
        XCTAssertEqual(error, .characters)
        XCTAssertEqual(error?.description, "characters that cannot appear in this identifier")
        XCTAssertFalse(String(describing: error).contains("§"))
        XCTAssertEqual(ErrorKind.checksum.description, "the check digit or check letter does not match")
        XCTAssertEqual(ErrorKind.allCases.map(\.rawValue), ["Characters", "Length", "Checksum", "Date", "Structure"])
    }

    // Scheme-specific cases, ported from the Rust crate's tests.

    func testChecksCenturyOffsetsAndLeapYears() {
        expect("99810100006", nil)
        expect("00222900009", nil)
        expect("00610100006", nil)
        expect("00422900009", .date)
        expect("44051401358", .checksum)
    }
}
