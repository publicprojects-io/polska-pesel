// The README's code examples, run as tests so that the README cannot drift from the code.
// Generated from the same snippets as the README.
package io.publicprojects.polska_pesel

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNull
import kotlin.test.assertTrue

class ReadmeTest {
    /** README: 1. Validate what the user typed */
    @Test
    fun tutorial1() {
        val typed = "44051401359"
        if (PolskaPesel.validate(typed) == null) {
            // Accept the value.
        }
        assertTrue(PolskaPesel.isValid(typed))
    }

    /** README: 2. Tell the user what is wrong */
    @Test
    fun tutorial2() {
        fun message(error: ErrorKind): String = when (error) {
            ErrorKind.CHARACTERS -> "This number contains characters that are not allowed."
            ErrorKind.LENGTH -> "This number has the wrong number of characters."
            ErrorKind.CHECKSUM -> "This number looks mistyped: its check digit does not match."
            ErrorKind.DATE -> "The date of birth in this number is not a real date."
            ErrorKind.STRUCTURE -> "This number does not follow the issuing rules."
        }

        val error = PolskaPesel.validate("\u00a74051401359")
        assertEquals("This number contains characters that are not allowed.", error?.let { message(it) })
    }

    /** README: 3. Keep the validated value */
    @Test
    fun tutorial3() {
        val id = PolskaPesel.parse("44051401359")
        assertEquals("44051401359", id.value)
        assertEquals("stored 11 characters", "stored ${id.value.length} characters")
    }

    /** README: 4. Normalize before storing */
    @Test
    fun tutorial4() {
        assertEquals("44051401359", PolskaPesel.compact("44051401359"))
    }

    /** README: 5. Check many values at once */
    @Test
    fun tutorial5() {
        val inputs = listOf("44051401359", "\u00a74051401359", "")
        val accepted = inputs.filter { PolskaPesel.isValid(it) }
        assertEquals(listOf("44051401359"), accepted)

        val problems = inputs.mapNotNull { PolskaPesel.validate(it) }
        assertEquals(2, problems.size)
    }

    /** README: 6. Catch an invalid value */
    @Test
    fun tutorial6() {
        val thrown = assertFailsWith<IdentifierException> { PolskaPesel.parse("\u00a74051401359") }
        assertEquals(ErrorKind.CHARACTERS, thrown.kind)
        assertNull(PolskaPesel.parseOrNull("\u00a74051401359"))
    }
}
