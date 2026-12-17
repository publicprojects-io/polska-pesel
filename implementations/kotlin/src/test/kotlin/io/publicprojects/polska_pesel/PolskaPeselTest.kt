package io.publicprojects.polska_pesel

import io.publicprojects.polska_pesel.PolskaPesel.Companion.compact
import io.publicprojects.polska_pesel.PolskaPesel.Companion.isValid
import io.publicprojects.polska_pesel.PolskaPesel.Companion.parse
import io.publicprojects.polska_pesel.PolskaPesel.Companion.parseOrNull
import io.publicprojects.polska_pesel.PolskaPesel.Companion.validate
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class PolskaPeselTest {
    /** Every worked example in spec/index.md, with its documented result (null when valid). */
    private val worked: List<Pair<String, ErrorKind?>> = listOf(
            "44051401359" to null,
            "44051401358" to ErrorKind.CHECKSUM,
            "44131401359" to ErrorKind.DATE,
            "4405140135" to ErrorKind.LENGTH,
            "4405140135a" to ErrorKind.CHARACTERS,
            "99810100006" to null,
            "00222900009" to null,
            "00610100006" to null,
            "00422900009" to ErrorKind.DATE,
            "\u00a74051401359" to ErrorKind.CHARACTERS,
    )

    /** Asserts the result of validate for one value; a null expected kind means valid. */
    private fun expect(value: String, expected: ErrorKind?) {
        assertEquals(expected, validate(value), value)
    }

    @Test
    fun exampleIsValidAndEveryConstructorAgrees() {
        expect("44051401359", null)
        assertTrue(isValid("44051401359"))
        val id = parse("44051401359")
        assertEquals(compact("44051401359"), id.value)
        assertEquals("44051401359", id.value)
        assertEquals(id.value, id.toString())
        assertEquals(id, parseOrNull("44051401359"))
        assertEquals(id.hashCode(), assertNotNull(parseOrNull("44051401359")).hashCode())
        assertEquals(0, id.compareTo(parse("44051401359")))
    }

    @Test
    fun workedExamples() {
        for ((value, expected) in worked) {
            expect(value, expected)
            assertEquals(expected == null, isValid(value), value)
            if (expected == null) {
                assertEquals(compact(value), parse(value).value, value)
            } else {
                val thrown = assertFailsWith<IdentifierException>(value) { parse(value) }
                assertEquals(expected, thrown.kind, value)
                assertNull(parseOrNull(value), value)
            }
        }
    }

    @Test
    fun compactIsIdempotent() {
        for ((value, expected) in worked) {
            val once = compact(value)
            assertEquals(once, compact(once), value)
            expect(once, expected)
        }
    }

    @Test
    fun validationIsTotal() {
        val chars = "44051401359".codePoints().toArray().map { String(Character.toChars(it)) }
        for (i in chars.indices) {
            for (replacement in listOf("\u00e9", "\u20ac", "\ud835\udfd8", "\u0000", "a", "Z", "-", " ")) {
                val value = chars.toMutableList().also { it[i] = replacement }.joinToString("")
                validate(value)
                compact(value)
            }
        }
        for (i in 0 until chars.size - 1) {
            for (replacement in listOf("\u00e9", "\u00df", "\u00d1", "\ud835\udfd8")) {
                val value = chars.subList(0, i).joinToString("") + replacement +
                    chars.subList(i + 2, chars.size).joinToString("")
                validate(value)
            }
        }
        for (n in 0 until 40) {
            for (c in listOf("0", "9", "A", "\u00e9", "\u20ac", "\u00a7")) {
                validate(c.repeat(n))
            }
        }
    }

    @Test
    fun errorsNameTheRuleAndNeverEchoTheInput() {
        expect("\u00a74051401359", ErrorKind.CHARACTERS)
        val thrown = assertFailsWith<IdentifierException> { parse("\u00a74051401359") }
        assertEquals(ErrorKind.CHARACTERS, thrown.kind)
        assertEquals(ErrorKind.CHARACTERS.description, thrown.message)
        assertFalse(assertNotNull(thrown.message).contains("\u00a7"))
        assertEquals("the check digit or check letter does not match", ErrorKind.CHECKSUM.description)
        assertEquals(
            listOf(ErrorKind.CHARACTERS, ErrorKind.LENGTH, ErrorKind.CHECKSUM, ErrorKind.DATE, ErrorKind.STRUCTURE),
            ErrorKind.entries.toList(),
        )
    }

    // Scheme-specific cases, ported from the Rust crate's tests.

    @Test
    fun checksCenturyOffsetsAndLeapYears() {
        expect("99810100006", null)
        expect("00222900009", null)
        expect("00610100006", null)
        expect("00422900009", ErrorKind.DATE)
        expect("44051401358", ErrorKind.CHECKSUM)
    }
}
