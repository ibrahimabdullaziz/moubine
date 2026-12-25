import { getLocale, getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'

import { BalanceMeter } from '@/components/account/BalanceMeter'
import { SessionCard } from '@/components/account/SessionCard'
import { SlotPicker } from '@/components/booking/SlotPicker'
import { Stepper } from '@/components/booking/Stepper'
import { Arch, archLift, ArchPanel, ArchPhoto } from '@/components/brand/Arch'
import { LettersArc } from '@/components/brand/LettersArc'
import { LettersRing } from '@/components/brand/LettersRing'
import { OpenBook } from '@/components/brand/OpenBook'
import { ArabicWord } from '@/components/site/ArabicWord'
import { CourseCard, PackageCard, PostCard, TeacherCard } from '@/components/site/Cards'
import { ChatBubble, MessagePreview } from '@/components/site/ChatBubble'
import { PriceTag } from '@/components/site/PriceTag'
import { SectionHeading } from '@/components/site/SectionHeading'
import { EmptyState, ErrorState } from '@/components/site/States'
import { WhatsAppLink } from '@/components/site/WhatsAppLink'
import { Accordion } from '@/components/ui/Accordion'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card, CardTitle, Separator } from '@/components/ui/Card'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  Sheet,
  SheetContent,
  SheetTrigger,
} from '@/components/ui/Dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu'
import { cn } from '@/components/ui/cn'
import { Checkbox, Field, Input, Select, Textarea } from '@/components/ui/Field'
import { Icon } from '@/components/ui/Icon'
import { Link } from '@/components/ui/Link'
import { PhoneInput } from '@/components/ui/PhoneInput'
import { RadioCards } from '@/components/ui/RadioCards'
import { Skeleton } from '@/components/ui/Skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs'
import { Toaster } from '@/components/ui/Toast'
import { getRingLetters } from '@/data/content'
import { formatDate } from '@/i18n/format'
import type { Locale } from '@/i18n/locales'

import { CopyDemo, ToastDemo } from './ToastDemo'

const STATES = ['normal', 'hover', 'focus', 'active', 'disabled', 'loading'] as const

const ZONES = [
  ['Europe/Paris', 'paris'],
  ['Europe/Brussels', 'brussels'],
  ['Europe/Zurich', 'zurich'],
  ['America/Toronto', 'montreal'],
  ['Africa/Casablanca', 'casablanca'],
  ['Africa/Algiers', 'algiers'],
  ['Africa/Tunis', 'tunis'],
  ['Africa/Dakar', 'dakar'],
  ['Europe/London', 'london'],
  ['Africa/Cairo', 'cairo'],
] as const

/** Six days from today, with sample free times (UTC) and the third day full. */
function sampleSlots(now: Date) {
  const days: string[] = []
  const slots: string[] = []
  for (let offset = 1; offset <= 6; offset++) {
    const day = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset),
    )
    const date = day.toISOString().slice(0, 10)
    days.push(date)
    if (offset === 3) continue
    const times = offset === 2 ? ['08:30', '13:00', '16:30', '18:00', '19:30'] : ['16:30', '18:00']
    for (const time of times) slots.push(`${date}T${time}:00.000Z`)
  }
  return { days, slots }
}

export async function ComponentsShowcase() {
  const t = await getTranslations('Design.components')
  const tc = await getTranslations('Components')
  const tb = await getTranslations('Booking')
  const tz = await getTranslations('TimeZones')
  const locale = (await getLocale()) as Locale
  const letters = await getRingLetters(locale)
  const now = new Date()
  const { days, slots } = sampleSlots(now)
  const sessionStart = new Date(
    Math.ceil((now.getTime() + 20 * 60_000) / 60_000) * 60_000,
  ).toISOString()
  const price = (size: 'sm' | 'md' | 'lg', className?: string) => (
    <PriceTag
      cents={null}
      placeholder={t('s.price')}
      locale={locale}
      size={size}
      className={className}
    />
  )

  return (
    <div className="flex flex-col gap-24">
      <p className="max-w-[40em] text-muted">{t('intro')}</p>

      <Group title={t('groups.buttons')}>
        <StateGrid t={t}>
          {(state) => (
            <>
              <DemoButton state={state} variant="primary">
                {t('s.book')}
              </DemoButton>
              <DemoButton state={state} variant="secondary" icon={<Icon name="chat" />}>
                {t('s.whatsapp')}
              </DemoButton>
              <DemoButton state={state} variant="text">
                {t('s.text')}
              </DemoButton>
              <DemoButton state={state} variant="danger" size="sm">
                {t('s.danger')}
              </DemoButton>
            </>
          )}
        </StateGrid>
        <Specimen caption="sm">
          <Button size="sm">{t('s.small')}</Button>
          <Button size="sm" variant="secondary" icon={<Icon name="chat" />}>
            {t('s.whatsapp')}
          </Button>
        </Specimen>
      </Group>

      <Group title={t('groups.buttonsDark')}>
        <div className="rounded-panel bg-green p-6 text-paper">
          <StateGrid t={t} tone="dark">
            {(state) => (
              <>
                <DemoButton state={state} variant="primary" tone="dark">
                  {t('s.book')}
                </DemoButton>
                <DemoButton
                  state={state}
                  variant="secondary"
                  tone="dark"
                  icon={<Icon name="chat" />}
                >
                  {t('s.whatsapp')}
                </DemoButton>
                <DemoButton state={state} variant="text" tone="dark">
                  {t('s.text')}
                </DemoButton>
              </>
            )}
          </StateGrid>
        </div>
      </Group>

      <Group title={t('groups.links')}>
        <Specimen caption="standalone">
          <Link href="/design">{t('s.text')}</Link>
          <Link href="/design" data-demo="hover">
            {t('s.text')}
          </Link>
          <Link href="/design" data-demo="focus">
            {t('s.text')}
          </Link>
        </Specimen>
        <Specimen caption="inline">
          <p>
            {t('s.inlineBefore')}{' '}
            <Link href="/design" variant="inline">
              {t('s.legal')}
            </Link>{' '}
            {t('s.inlineAfter')}
          </p>
        </Specimen>
      </Group>

      <Group title={t('groups.fields')}>
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
          <Field id="demo-name" label={t('s.name')}>
            <Input autoComplete="name" />
          </Field>
          <Field id="demo-name-hover" label={`${t('s.name')} (${t('states.hover')})`}>
            <Input data-demo="hover" defaultValue={t('s.sampleName')} />
          </Field>
          <Field id="demo-name-focus" label={`${t('s.name')} (${t('states.focus')})`}>
            <Input data-demo="focus" defaultValue={t('s.sampleName')} />
          </Field>
          <Field id="demo-name-error" label={t('s.name')} error={t('s.nameError')}>
            <Input defaultValue="M" />
          </Field>
          <Field id="demo-name-disabled" label={`${t('s.name')} (${t('states.disabled')})`}>
            <Input disabled defaultValue={t('s.sampleName')} />
          </Field>
          <Field id="demo-note" label={t('s.note')} hint={t('s.noteHint')}>
            <Textarea rows={2} />
          </Field>
          <Field id="demo-level" label={t('s.level')}>
            <Select defaultValue="zero">
              <option value="zero">{t('s.levelZero')}</option>
              <option value="reading">{t('s.levelReading')}</option>
              <option value="fluent">{t('s.levelFluent')}</option>
            </Select>
          </Field>
          <PhoneInput
            id="demo-phone"
            name="phone"
            label={t('s.phone')}
            countryLabel={tc('countryCode')}
            hint={t('s.phoneHint')}
            locale={locale}
          />
          <PhoneInput
            id="demo-phone-error"
            name="phoneError"
            label={t('s.phone')}
            countryLabel={tc('countryCode')}
            error={t('s.phoneError')}
            locale={locale}
            defaultCountry="BE"
          />
        </div>
        <div className="flex flex-col gap-4">
          <Checkbox id="demo-consent" label={t('s.consent')} />
          <Checkbox id="demo-consent-error" label={t('s.consent')} error={t('s.consentError')} />
          <Checkbox id="demo-consent-disabled" label={t('s.consent')} disabled defaultChecked />
        </div>
      </Group>

      <Group title={t('groups.choices')}>
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
          <RadioCards
            name="forWhom"
            legend={t('s.forWhom')}
            defaultValue="me"
            options={[
              { value: 'me', label: t('s.me') },
              { value: 'child', label: t('s.child') },
            ]}
          />
          <RadioCards
            name="attendance"
            legend={t('s.attendance')}
            error={t('s.attendanceError')}
            options={[
              { value: 'present', label: t('s.present') },
              { value: 'absent', label: t('s.absent'), disabled: true },
            ]}
          />
          <RadioCards
            name="package"
            legend={t('s.packageChoice')}
            defaultValue="8"
            className="md:col-span-2"
            options={[
              { value: '4', label: t('s.p4'), description: t('s.p4Note') },
              { value: '8', label: t('s.p8'), description: t('s.p8Note') },
              { value: '12', label: t('s.p12'), description: t('s.p12Note') },
            ]}
          />
          <div className="rounded-panel bg-green p-6 text-paper md:col-span-2">
            <RadioCards
              name="forWhomDark"
              tone="dark"
              legend={t('s.forWhom')}
              defaultValue="child"
              options={[
                { value: 'me', label: t('s.me') },
                { value: 'child', label: t('s.child') },
              ]}
            />
          </div>
        </div>
      </Group>

      <Group title={t('groups.status')}>
        <Specimen caption="Badge">
          <Badge tone="success">{t('s.confirmed')}</Badge>
          <Badge tone="warm">{t('s.pending')}</Badge>
          <Badge>{t('s.done')}</Badge>
          <Badge tone="danger">{t('s.cancelled')}</Badge>
        </Specimen>
        <Specimen caption="Avatar">
          <Avatar name={t('s.sampleName')} />
          <Avatar name={t('s.sampleNameAr')} size={64} />
          <Avatar name={t('s.teacher')} size={40} />
        </Specimen>
      </Group>

      <Group title={t('groups.cards')}>
        <div className="grid gap-7 md:grid-cols-2 xl:grid-cols-4">
          {(
            [
              ['white', 'cardWhite'],
              ['warm', 'cardWarm'],
              ['mint', 'cardMint'],
              ['dark', 'cardDark'],
            ] as const
          ).map(([tone, key]) => (
            <Card key={tone} tone={tone}>
              <CardTitle>{t(`s.${key}`)}</CardTitle>
              <p>{t('s.cardText')}</p>
              <Separator tone={tone === 'dark' ? 'dark' : tone === 'mint' ? 'mint' : 'light'} />
              <p className="text-base">{t('s.validUntil')}</p>
            </Card>
          ))}
        </div>
        <Specimen caption={`Skeleton (${t('states.loading')})`}>
          <div aria-busy className="flex w-full max-w-md flex-col gap-3 rounded-card bg-white p-8">
            <Skeleton shape="text" className="h-6 w-1/2" />
            <Skeleton shape="text" className="w-full" />
            <Skeleton shape="text" className="w-4/5" />
            <div className="flex gap-2.5 pt-2">
              <Skeleton shape="pill" className="h-[54px] w-26" />
              <Skeleton shape="pill" className="h-[54px] w-26" />
            </div>
          </div>
          <div aria-busy className="flex items-center gap-4 rounded-card bg-green p-8">
            <Skeleton shape="circle" tone="dark" className="size-12" />
            <Skeleton shape="text" tone="dark" className="h-[60px] w-40" />
          </div>
        </Specimen>
      </Group>

      <Group title={t('groups.overlays')}>
        <Specimen caption="Dialog, Sheet, DropdownMenu, Tooltip, Toast">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="danger" size="sm">
                {t('s.danger')}
              </Button>
            </DialogTrigger>
            <DialogContent
              title={t('s.dialogTitle')}
              description={t('s.dialogText')}
              closeLabel={tc('close')}
            >
              <div className="flex flex-wrap gap-3 pt-2">
                <DialogClose asChild>
                  <Button variant="danger">{t('s.dialogConfirm')}</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button variant="secondary">{t('s.dialogKeep')}</Button>
                </DialogClose>
              </div>
            </DialogContent>
          </Dialog>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="secondary" size="sm" icon={<Icon name="menu" />}>
                {t('s.sheetOpen')}
              </Button>
            </SheetTrigger>
            <SheetContent title={t('s.sheetOpen')} closeLabel={tc('close')} tone="dark">
              <nav className="flex flex-col text-xl">
                {[t('s.course1'), t('s.course2'), t('s.postTopic')].map((item) => (
                  <Link key={item} href="/design" className="no-underline">
                    {item}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>

          <DropdownMenu>
            <DropdownMenuTrigger className="flex min-h-11 cursor-pointer items-center gap-2 rounded-pill border border-field bg-white px-[18px] text-base hover:border-green">
              {t('s.menuOpen')}
              <Icon name="chevron-down" size={18} className="text-gold-dark" />
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>{t('s.menuLabel')}</DropdownMenuLabel>
              <DropdownMenuRadioGroup value="me">
                <DropdownMenuRadioItem value="me">{t('s.menuMe')}</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="child">{t('s.menuChild')}</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem>{t('s.menuLogout')}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <CopyDemo label={t('s.tooltip')} copied={t('s.copied')} />
          <ToastDemo label={t('s.toast')} message={t('s.copied')} />
        </Specimen>
        <Specimen caption="Tabs">
          <Tabs defaultValue="upcoming" className="w-full max-w-xl">
            <TabsList>
              <TabsTrigger value="upcoming">{t('s.tabUpcoming')}</TabsTrigger>
              <TabsTrigger value="past">{t('s.tabPast')}</TabsTrigger>
              <TabsTrigger value="documents" disabled>
                {t('s.tabDocuments')}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="upcoming">{t('s.sessionTitle')}</TabsContent>
            <TabsContent value="past">{t('s.studentCourse')}</TabsContent>
          </Tabs>
        </Specimen>
        <Toaster label={tc('notifications')} closeLabel={tc('close')} />
      </Group>

      <Group title={t('groups.accordion')}>
        <Accordion
          items={[
            { id: 'demo-faq-1', question: t('s.faq1q'), answer: <p>{t('s.faq1a')}</p>, open: true },
            { id: 'demo-faq-2', question: t('s.faq2q'), answer: <p>{t('s.faq2a')}</p> },
          ]}
        />
      </Group>

      <Group title={t('groups.headings')}>
        <SectionHeading as="h3" title={t('s.headingStacked')} />
        <SectionHeading
          as="h3"
          layout="split"
          title={t('s.headingSplit')}
          description={t('s.headingSplitText')}
        />
        <div className="rounded-panel bg-green p-8">
          <SectionHeading
            as="h3"
            tone="dark"
            title={t('s.headingStacked')}
            description={t('s.headingSplitText')}
          />
        </div>
      </Group>

      <Group title={t('groups.arch')}>
        <div className="grid items-end gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <Arch ratio={1.25} className="w-full text-green" />
          <ArchPhoto alt={t('s.photoAlt')} placeholder={t('s.photoPlaceholder')} />
          <ArchPhoto alt={t('s.photoAlt')} placeholder={t('s.photoPlaceholder')} tone="light" />
          <div className="flex aspect-[4/5] flex-col items-center justify-center rounded-t-full bg-green-light pt-[12%]">
            <ArabicWord font="display" className="text-[64px] leading-[1.5] text-gold">
              {t('s.sampleLetters')}
            </ArabicWord>
            <OpenBook className="w-[46%]" />
          </div>
        </div>
        <div className="grid gap-8 sm:grid-cols-2">
          {[undefined, 'hover'].map((demo) => (
            <div
              key={demo ?? 'rest'}
              tabIndex={0}
              data-demo={demo}
              className="group relative h-72 overflow-hidden rounded-card bg-green-light p-8 text-paper"
            >
              <p className="font-display text-[28px] leading-[1.3] font-medium">
                {t('s.archLift')}
              </p>
              <Arch
                ratio={1.25}
                className={cn('absolute -bottom-48 left-1/2 -ml-30 w-60 text-green', archLift)}
              />
            </div>
          ))}
        </div>
        <div className="max-w-sm">
          <ArchPanel
            rise
            arch={
              <>
                <span className="text-muted-on-dark">
                  {formatDate(sessionStart, locale, 'Europe/Paris')}
                </span>
                <span className="font-display text-[60px] leading-[1.2] text-gold">
                  <bdi>17:30</bdi>
                </span>
                <Button tone="dark" className="mt-[18px]">
                  {t('s.continue')}
                </Button>
              </>
            }
          >
            <h4 className="font-display text-[28px] leading-[1.3] font-medium">
              {t('s.archPanelTitle')}
            </h4>
            <p className="flex items-center gap-3">
              <Icon name="phone" className="text-gold" />
              {t('s.archPanelLine')}
            </p>
          </ArchPanel>
        </div>
      </Group>

      <Group title={t('groups.letters')}>
        <div className="grid gap-10 md:grid-cols-2">
          {[0, 12, 28].map((lit) => (
            <div key={lit} className="rounded-card bg-green px-6 pt-6 pb-4 text-paper">
              <LettersArc lit={lit} pulse={lit === 12} label={t('s.arcLabel', { lit })}>
                <span className="font-display text-[clamp(20px,2vw,28px)] leading-[1.4] font-medium">
                  {t('s.arcCaption', { lit })}
                </span>
                {lit < 28 && (
                  <span className="text-muted-on-dark">
                    {t('s.arcNext', { letter: letters[lit]?.letter ?? '' })}
                  </span>
                )}
              </LettersArc>
            </div>
          ))}
          <div className="rounded-card bg-white p-6">
            <LettersArc lit={12} tone="light" label={t('s.arcLabel', { lit: 12 })} />
          </div>
        </div>
        <div className="-mx-page overflow-hidden bg-green pt-15">
          <LettersRing letters={letters} rise />
        </div>
      </Group>

      <Group title={t('groups.whatsapp')}>
        <Specimen caption="WhatsAppLink">
          <WhatsAppLink message={t('s.previewMessage')}>{t('s.whatsapp')}</WhatsAppLink>
          <WhatsAppLink variant="primary" message={t('s.previewMessage')}>
            {t('s.confirmWhatsApp')}
          </WhatsAppLink>
          <WhatsAppLink iconOnly label={t('s.whatsapp')} />
        </Specimen>
        <div className="grid gap-8 md:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-[22px] bg-paper p-4 ring-12 ring-green">
            <ChatBubble from="institute">{t('s.chatIn')}</ChatBubble>
            <ChatBubble from="visitor">{t('s.chatOut')}</ChatBubble>
          </div>
          <MessagePreview
            label={t('s.previewLabel')}
            message={t('s.previewMessage')}
            action={
              <WhatsAppLink variant="primary" block message={t('s.previewMessage')}>
                {t('s.confirmWhatsApp')}
              </WhatsAppLink>
            }
            note={t('s.previewNote')}
          />
        </div>
        <p>
          {t('s.arabicBefore')}{' '}
          <ArabicWord font="lesson" className="text-[1.5em]">
            {t('s.sampleWord')}
          </ArabicWord>{' '}
          {t('s.arabicAfter')}
        </p>
      </Group>

      <Group title={t('groups.lists')}>
        <div className="grid gap-x-12 md:grid-cols-2">
          <CourseCard href="/design" title={t('s.course1')} audience={t('s.course1For')} />
          <CourseCard href="/design" title={t('s.course2')} audience={t('s.course2For')} />
          <PostCard
            href="/design"
            topic={t('s.postTopic')}
            title={t('s.postTitle')}
            excerpt={t('s.postExcerpt')}
            date={t('s.postDate')}
          />
        </div>
        <div className="-mx-page bg-gold-pale px-page py-16">
          <TeacherCard
            title={t('s.teacherTitle')}
            bio={t('s.teacherBio')}
            credentials={t('s.teacherCredentials')}
            photoAlt={t('s.photoAlt')}
            photoPlaceholder={t('s.photoPlaceholder')}
            headingLevel={3}
            action={<WhatsAppLink>{t('s.ask')}</WhatsAppLink>}
          />
        </div>
      </Group>

      <Group title={t('groups.pricing')}>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] items-center">
          <PackageCard
            name={t('s.p4')}
            price={price('md')}
            note={t('s.p4Note')}
            action={<Link href="/design">{t('s.choose', { name: t('s.p4') })}</Link>}
          />
          <PackageCard
            featured
            name={t('s.p8')}
            price={price('lg')}
            note={t('s.p8Note')}
            action={
              <ButtonLink href="/design" tone="dark">
                {t('s.choose', { name: t('s.p8') })}
              </ButtonLink>
            }
          />
          <PackageCard
            name={t('s.p12')}
            price={price('md')}
            note={t('s.p12Note')}
            action={<Link href="/design">{t('s.choose', { name: t('s.p12') })}</Link>}
          />
        </div>
        <Specimen caption="PriceTag">
          <PriceTag
            cents={4500}
            locale={locale}
            placeholder={t('s.price')}
            size="sm"
            suffix={t('s.perSession')}
          />
          {price('sm')}
        </Specimen>
      </Group>

      <Group title={t('groups.booking')}>
        <div className="flex flex-wrap items-center justify-between gap-6 border-b border-line pb-3">
          <Stepper
            steps={[tb('steps.course'), tb('steps.time'), tb('steps.details')]}
            current={1}
            label={tb('stepsLabel')}
            progress={tb('progress', { current: 2, total: 3 })}
          />
        </div>
        <div className="max-w-3xl">
          <SlotPicker
            name="slot"
            slots={slots}
            days={days}
            locale={locale}
            defaultTimeZone="Europe/Paris"
            timeZones={ZONES.map(([id, key]) => ({ id, label: tz(key) }))}
            labels={{
              timeZone: tb('timeZone'),
              day: tb('day'),
              morning: tb('morning'),
              afternoon: tb('afternoon'),
              noSlots: tb('noSlots'),
              full: tb('full'),
            }}
          />
        </div>
      </Group>

      <Group title={t('groups.account')}>
        <div className="grid items-start gap-7 lg:grid-cols-[1.6fr_1fr]">
          <SessionCard
            start={sessionStart}
            durationMinutes={60}
            timeZone="Europe/Paris"
            zoneLabel={tz('at', { city: tz('paris') })}
            locale={locale}
            heading={t('s.next')}
            title={t('s.sessionTitle')}
            actions={
              <>
                <WhatsAppLink variant="primary" tone="dark" icon={null}>
                  {t('s.open')}
                </WhatsAppLink>
                <Link href="/design">{t('s.move')}</Link>
              </>
            }
            footnote={t('s.sessionFoot')}
          />
          <SessionCard
            size="compact"
            start={sessionStart}
            durationMinutes={60}
            timeZone="Africa/Cairo"
            zoneLabel={tz('at', { city: tz('cairo') })}
            locale={locale}
            person={t('s.student')}
            title={t('s.studentCourse')}
            note={t('s.teacherNote')}
            actions={
              <WhatsAppLink to={null} variant="primary" tone="dark" icon="phone">
                {t('s.call')}
              </WhatsAppLink>
            }
          />
          <BalanceMeter
            remainingMinutes={300}
            totalMinutes={480}
            sessionMinutes={60}
            validUntil={t('s.validUntil')}
            action={
              <ButtonLink href="/design" size="sm">
                {t('s.small')}
              </ButtonLink>
            }
          />
          <BalanceMeter remainingMinutes={90} totalMinutes={480} sessionMinutes={60} />
        </div>
      </Group>

      <Group title={t('groups.empty')}>
        <div className="grid gap-7 md:grid-cols-2">
          <EmptyState
            title={t('s.emptyTitle')}
            text={t('s.emptyText')}
            action={
              <ButtonLink href="/design" size="sm">
                {t('s.emptyAction')}
              </ButtonLink>
            }
          />
          <ErrorState
            title={t('s.errorTitle')}
            text={t('s.errorText')}
            action={
              <Button size="sm" variant="secondary">
                {t('s.retry')}
              </Button>
            }
          />
        </div>
      </Group>
    </div>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-8 border-t-2 border-green pt-6">
      <h3 className="text-2xl leading-[1.45]">{title}</h3>
      {children}
    </section>
  )
}

function Specimen({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3.5">
      <div className="flex max-w-full flex-wrap items-center gap-4">{children}</div>
      <span className="text-base text-muted">{caption}</span>
    </div>
  )
}

type Translate = Awaited<ReturnType<typeof getTranslations<'Design.components'>>>

function StateGrid({
  t,
  tone = 'light',
  children,
}: {
  t: Translate
  tone?: 'light' | 'dark'
  children: (state: (typeof STATES)[number]) => ReactNode
}) {
  return (
    <div className="flex flex-col">
      {STATES.map((state) => (
        <div
          key={state}
          className={`flex flex-wrap items-center gap-4 border-t py-4 ${tone === 'light' ? 'border-line' : 'border-line-on-dark'}`}
        >
          <span
            className={`w-36 flex-none text-base ${tone === 'light' ? 'text-muted' : 'text-muted-on-dark'}`}
          >
            {t(`states.${state}`)}
          </span>
          {children(state)}
        </div>
      ))}
    </div>
  )
}

function DemoButton({
  state,
  ...props
}: { state: (typeof STATES)[number] } & React.ComponentProps<typeof Button>) {
  return (
    <Button
      {...props}
      data-demo={state === 'hover' || state === 'focus' || state === 'active' ? state : undefined}
      disabled={state === 'disabled'}
      loading={state === 'loading'}
      tabIndex={state === 'normal' ? undefined : -1}
    />
  )
}
