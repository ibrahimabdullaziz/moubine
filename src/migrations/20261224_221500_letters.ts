import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'

/**
 * The 28 letters, from docs/design/letters.json as of 2026-12-24. Copied here so this migration
 * never changes: later corrections (the teacher's review) are made in the admin panel.
 * English uses the French transliteration for the name; its articulation is not written yet.
 */
const LETTERS = [
  { order: 1, glyph: "ا", name: { fr: "alif", ar: "ألف" }, articulation: { fr: "Elle naît dans le creux de la bouche et de la gorge", ar: "يخرج من جوف الفم والحلق" } },
  { order: 2, glyph: "ب", name: { fr: "bāʼ", ar: "باء" }, articulation: { fr: "Elle naît entre les lèvres", ar: "يخرج من الشفتين" } },
  { order: 3, glyph: "ت", name: { fr: "tāʼ", ar: "تاء" }, articulation: { fr: "Elle naît au bout de la langue", ar: "يخرج من طرف اللسان" } },
  { order: 4, glyph: "ث", name: { fr: "thāʼ", ar: "ثاء" }, articulation: { fr: "Elle naît au bout de la langue", ar: "يخرج من طرف اللسان" } },
  { order: 5, glyph: "ج", name: { fr: "jīm", ar: "جيم" }, articulation: { fr: "Elle naît au milieu de la langue", ar: "يخرج من وسط اللسان" } },
  { order: 6, glyph: "ح", name: { fr: "ḥāʼ", ar: "حاء" }, articulation: { fr: "Elle naît au milieu de la gorge", ar: "يخرج من وسط الحلق" } },
  { order: 7, glyph: "خ", name: { fr: "khāʼ", ar: "خاء" }, articulation: { fr: "Elle naît en haut de la gorge", ar: "يخرج من أدنى الحلق" } },
  { order: 8, glyph: "د", name: { fr: "dāl", ar: "دال" }, articulation: { fr: "Elle naît au bout de la langue", ar: "يخرج من طرف اللسان" } },
  { order: 9, glyph: "ذ", name: { fr: "dhāl", ar: "ذال" }, articulation: { fr: "Elle naît au bout de la langue", ar: "يخرج من طرف اللسان" } },
  { order: 10, glyph: "ر", name: { fr: "rāʼ", ar: "راء" }, articulation: { fr: "Elle naît au bout de la langue", ar: "يخرج من طرف اللسان" } },
  { order: 11, glyph: "ز", name: { fr: "zāy", ar: "زاي" }, articulation: { fr: "Elle naît au bout de la langue", ar: "يخرج من طرف اللسان" } },
  { order: 12, glyph: "س", name: { fr: "sīn", ar: "سين" }, articulation: { fr: "Elle naît au bout de la langue", ar: "يخرج من طرف اللسان" } },
  { order: 13, glyph: "ش", name: { fr: "shīn", ar: "شين" }, articulation: { fr: "Elle naît au milieu de la langue", ar: "يخرج من وسط اللسان" } },
  { order: 14, glyph: "ص", name: { fr: "ṣād", ar: "صاد" }, articulation: { fr: "Elle naît au bout de la langue", ar: "يخرج من طرف اللسان" } },
  { order: 15, glyph: "ض", name: { fr: "ḍād", ar: "ضاد" }, articulation: { fr: "Elle naît sur le bord de la langue", ar: "يخرج من حافة اللسان" } },
  { order: 16, glyph: "ط", name: { fr: "ṭāʼ", ar: "طاء" }, articulation: { fr: "Elle naît au bout de la langue", ar: "يخرج من طرف اللسان" } },
  { order: 17, glyph: "ظ", name: { fr: "ẓāʼ", ar: "ظاء" }, articulation: { fr: "Elle naît au bout de la langue", ar: "يخرج من طرف اللسان" } },
  { order: 18, glyph: "ع", name: { fr: "ʿayn", ar: "عين" }, articulation: { fr: "Elle naît au milieu de la gorge", ar: "يخرج من وسط الحلق" } },
  { order: 19, glyph: "غ", name: { fr: "ghayn", ar: "غين" }, articulation: { fr: "Elle naît en haut de la gorge", ar: "يخرج من أدنى الحلق" } },
  { order: 20, glyph: "ف", name: { fr: "fāʼ", ar: "فاء" }, articulation: { fr: "Elle naît entre la lèvre et les dents", ar: "يخرج من الشفة السفلى والأسنان العليا" } },
  { order: 21, glyph: "ق", name: { fr: "qāf", ar: "قاف" }, articulation: { fr: "Elle naît au fond de la langue", ar: "يخرج من أقصى اللسان" } },
  { order: 22, glyph: "ك", name: { fr: "kāf", ar: "كاف" }, articulation: { fr: "Elle naît au fond de la langue", ar: "يخرج من أقصى اللسان" } },
  { order: 23, glyph: "ل", name: { fr: "lām", ar: "لام" }, articulation: { fr: "Elle naît sur le bord de la langue", ar: "يخرج من حافة اللسان" } },
  { order: 24, glyph: "م", name: { fr: "mīm", ar: "ميم" }, articulation: { fr: "Elle naît entre les lèvres", ar: "يخرج من الشفتين" } },
  { order: 25, glyph: "ن", name: { fr: "nūn", ar: "نون" }, articulation: { fr: "Elle naît au bout de la langue", ar: "يخرج من طرف اللسان" } },
  { order: 26, glyph: "ه", name: { fr: "hāʼ", ar: "هاء" }, articulation: { fr: "Elle naît au fond de la gorge", ar: "يخرج من أقصى الحلق" } },
  { order: 27, glyph: "و", name: { fr: "wāw", ar: "واو" }, articulation: { fr: "Elle naît entre les lèvres", ar: "يخرج من الشفتين" } },
  { order: 28, glyph: "ي", name: { fr: "yāʼ", ar: "ياء" }, articulation: { fr: "Elle naît au milieu de la langue", ar: "يخرج من وسط اللسان" } },
]

/**
 * Plain SQL, not the Local API: the Local API follows today's config, so it breaks on a fresh
 * database as soon as a later migration adds a collection (it queries tables not created yet).
 * Same rows as the first version of this file, which ran through the Local API.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  for (const letter of LETTERS) {
    const result = await db.execute(
      sql`INSERT INTO "letters" ("order", "glyph") VALUES (${letter.order}, ${letter.glyph}) RETURNING "id"`,
    )
    const id = (result.rows[0] as { id: string }).id
    await db.execute(sql`
      INSERT INTO "letters_locales" ("name", "articulation", "_locale", "_parent_id") VALUES
        (${letter.name.fr}, ${letter.articulation.fr}, 'fr', ${id}),
        (${letter.name.ar}, ${letter.articulation.ar}, 'ar', ${id}),
        (${letter.name.fr}, NULL, 'en', ${id})
    `)
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DELETE FROM "letters"`)
}
