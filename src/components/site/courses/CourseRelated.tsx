import { getTranslations } from 'next-intl/server'

import { CourseCard, PostCard } from '@/components/site/Cards'
import type { Course, Post } from '@/payload-types'

import { courseForWhom, courseHref } from './links'

/**
 * "Et après ?": three other courses as rows, as in the design, and under them up to two articles
 * that list this course among their related courses ("À lire aussi").
 */
export async function CourseRelated({
  courses,
  posts,
  tone = 'paper',
}: {
  courses: Course[]
  posts: Post[]
  /** The background, so it never repeats the section above it. */
  tone?: 'paper' | 'white'
}) {
  const t = await getTranslations('Courses.course')
  const labels = await getTranslations('CourseLabels')
  const rows = courses.flatMap((course) => {
    const href = courseHref(course)
    return href ? [{ course, href }] : []
  })
  const articles = posts.filter((post) => post.slug)
  if (!rows.length && !articles.length) return null

  return (
    <section className={tone === 'white' ? 'bg-white' : undefined}>
      <div className="mx-auto max-w-[1248px] px-page py-section">
        {rows.length > 0 && (
          <>
            <h2 className="mb-9 font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]">
              {t('relatedTitle')}
            </h2>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-x-12">
              {rows.map(({ course, href }) => (
                <CourseCard
                  key={course.id}
                  href={href}
                  title={course.title}
                  audience={courseForWhom(course, labels)}
                />
              ))}
            </div>
          </>
        )}
        {articles.length > 0 && (
          <>
            <h2 className="mt-16 mb-6 font-display text-[clamp(28px,2.6vw,36px)] leading-[1.25] font-normal ar:leading-[1.4]">
              {t('articlesTitle')}
            </h2>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-x-12">
              {articles.map((post) => (
                <PostCard
                  key={post.id}
                  href={{ pathname: '/blog/[slug]', params: { slug: post.slug! } }}
                  title={post.title}
                  excerpt={post.excerpt}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
