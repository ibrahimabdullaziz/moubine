import messages from '../../../messages/fr.json'

export default function HomePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-2 p-6 text-center">
      <h1 className="text-3xl font-semibold">{messages.Site.name}</h1>
      <p>{messages.Site.description}</p>
      <p className="text-sm opacity-70">{messages.Site.comingSoon}</p>
    </main>
  )
}
