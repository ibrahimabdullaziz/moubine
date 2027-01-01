import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'

import { LoginView } from '@/components/site/account/LoginView'
import { AccountPage } from '@/components/site/account/AccountPage'
import { StudentForm, type StudentTexts } from '@/components/site/account/StudentForm'
import { ButtonLink, Button } from '@/components/ui/Button'
import { Link } from '@/components/ui/Link'
import { getSessionUser } from '@/data/session'
import config from '@payload-config'
import { getPayload } from 'payload'
import type { LocalizedPage } from '@/i18n/alternates'
import { DEFAULT_LOCALE, isLocale } from '@/i18n/locales'

import { archiveStudent, logOut } from './actions'

const page: LocalizedPage = { pathname: '/account' }

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Account.home')
  return { title: t('metaTitle'), robots: { index: false, follow: false } }
}

/**
 * The signed-in person's space (plan 17): their student profiles, yours or your children's, to
 * add, change or archive, and the way to book. Someone not signed in sees the log-in form here. It
 * only ever lists the profiles of the signed-in account. Per request, never indexed. The booking
 * list and balance come with plans 25 and later.
 */
export default async function AccountHome() {
  const current = await getLocale()
  const locale = isLocale(current) ? current : DEFAULT_LOCALE
  const user = await getSessionUser()
  if (!user) return <LoginView page={page} locale={locale} />

  const t = await getTranslations('Account')
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'students',
    where: { account: { equals: user!.id } },
    sort: 'createdAt',
    limit: 50,
    depth: 0,
    overrideAccess: true,
  })
  const active = docs.filter((student) => !student.archived)
  const archived = docs.filter((student) => student.archived)
  const studentTexts = t.raw('student') as StudentTexts
  const preference = (value?: string | null) =>
    value === 'male'
      ? t('student.teacherMale')
      : value === 'female'
        ? t('student.teacherFemale')
        : null

  return (
    <AccountPage
      page={page}
      crumbs={[{ label: t('home.title') }]}
      title={t('home.hello', { name: user!.name })}
    >
      <div className="flex flex-col gap-12">
        {active.length === 0 ? (
          <section className="flex max-w-[34rem] flex-col gap-4">
            <h2 className="font-display text-3xl leading-[1.2] font-normal">
              {t('home.first.title')}
            </h2>
            <p className="text-lg text-muted">{t('home.first.text')}</p>
            <StudentForm texts={studentTexts} locale={locale} idPrefix="first" />
          </section>
        ) : (
          <section className="flex flex-col gap-6">
            <h2 className="font-display text-3xl leading-[1.2] font-normal">
              {t('home.students')}
            </h2>
            <ul className="flex flex-col gap-4">
              {active.map((student) => (
                <li key={student.id} className="rounded-card bg-white p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <p className="font-display text-2xl">{student.displayName}</p>
                    <p className="text-muted">
                      {student.isChild && student.birthYear
                        ? t('home.child', { year: student.birthYear })
                        : t('home.self')}
                      {student.level &&
                        ` · ${t('home.level', { level: t(`student.levels.${student.level}`) })}`}
                      {preference(student.teacherGenderPreference) &&
                        ` · ${t('home.teacher', { preference: preference(student.teacherGenderPreference)! })}`}
                    </p>
                  </div>
                  <details className="mt-4">
                    <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium underline underline-offset-[6px]">
                      {t('student.edit')}
                    </summary>
                    <div className="mt-4">
                      <StudentForm
                        texts={studentTexts}
                        locale={locale}
                        idPrefix={`edit-${student.id}`}
                        initial={{
                          id: String(student.id),
                          displayName: student.displayName,
                          isChild: student.isChild ?? false,
                          birthYear: student.birthYear,
                          level: student.level,
                          teacherGenderPreference: student.teacherGenderPreference,
                        }}
                      />
                      <form action={archiveStudent} className="mt-4">
                        <input type="hidden" name="id" value={String(student.id)} />
                        <input type="hidden" name="locale" value={locale} />
                        <Button type="submit" variant="text">
                          {t('student.archive')}
                        </Button>
                      </form>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
            <details>
              <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium underline underline-offset-[6px]">
                {t('student.add')}
              </summary>
              <div className="mt-4">
                <StudentForm texts={studentTexts} locale={locale} idPrefix="add" />
              </div>
            </details>
            <div>
              <ButtonLink href="/book" data-main-action>
                {t('home.book')}
              </ButtonLink>
            </div>
          </section>
        )}

        {archived.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="font-display text-2xl font-normal">{t('home.archived')}</h2>
            <ul className="flex flex-col gap-2">
              {archived.map((student) => (
                <li key={student.id} className="flex flex-wrap items-center justify-between gap-3">
                  <span>{student.displayName}</span>
                  <form action={archiveStudent}>
                    <input type="hidden" name="id" value={String(student.id)} />
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="restore" value="on" />
                    <Button type="submit" variant="text">
                      {t('student.restore')}
                    </Button>
                  </form>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
          <Link href="/account/settings">{t('home.settings')}</Link>
          <form action={logOut}>
            <input type="hidden" name="locale" value={locale} />
            <Button type="submit" variant="text">
              {t('home.logout')}
            </Button>
          </form>
        </div>
      </div>
    </AccountPage>
  )
}
