/**
 * Stanford Root is shutting down. This sits above the header on the front page
 * and can't be dismissed, so visitors see it before their data is deleted. It
 * has no client state, so it never pops in after hydration.
 *
 * BrowsePageShell renders it too, so the front page's Suspense fallback has
 * the same height as the loaded page.
 */
const SHUTDOWN_DATE = 'December 11th'

export function ShutdownBanner() {
  return (
    <div
      role="status"
      className="flex-none border-b border-cardinal-red/25 border-l-4 border-l-cardinal-red bg-cardinal-red/5 px-4 py-2.5 text-sm text-foreground dark:border-cardinal-red-light/40 dark:border-l-cardinal-red-light dark:bg-cardinal-red-light/10"
    >
      <p className="mx-auto max-w-5xl leading-relaxed">
        <span className="font-semibold text-cardinal-red dark:text-cardinal-red-light">
          Unfortunately, Stanford Root will no longer be available after {SHUTDOWN_DATE}.
        </span>{' '}
        All accounts and saved schedules will be deleted and the site will no
        longer be accessible. For future course searching/planning use, consider
        visiting{' '}
        <a
          href="https://carta.stanford.edu/"
          className="font-medium underline underline-offset-2 hover:text-cardinal-red dark:hover:text-cardinal-red-light"
        >
          carta.stanford.edu
        </a>
        . Thank you.
      </p>
    </div>
  )
}
