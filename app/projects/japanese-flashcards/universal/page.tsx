import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
// Mounted from the universal-flashcard-app git submodule nested inside the
// japanese-flashcard-app submodule (projects/japanese-flashcard-app/universal-
// flashcard-app). Only the app UI is imported — its own root layout and
// Tailwind 4 globals are intentionally skipped so this route inherits the
// portfolio shell, same as the japanese-flashcard-app pages above it.
import UniversalFlashcardsApp from '@/projects/japanese-flashcard-app/universal-flashcard-app/app/page'

export const metadata: Metadata = {
  title: 'Universal Flashcards | Ryan Neville',
  description:
    'Flashcards and a travel phrasebook in 35 languages, with bundled native-voice pronunciation.',
}

export default function UniversalFlashcardsPage() {
  return (
    <div className="relative">
      {/* Back to portfolio */}
      <Link
        href="/#projects"
        className="fixed top-4 left-4 z-50 flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 active:bg-white/30 border border-white/20 backdrop-blur-md text-white text-sm font-medium transition-colors"
      >
        <ArrowLeft size={15} />
        <span className="hidden sm:inline">Back to portfolio</span>
      </Link>

      <UniversalFlashcardsApp />
    </div>
  )
}
