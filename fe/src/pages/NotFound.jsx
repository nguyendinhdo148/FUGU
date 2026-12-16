import { tr } from "@/lib/i18n";
import { useSeo } from "@/lib/seo";

export const NotFound = () => {
    useSeo({ title: tr("Page not found"), noindex: true });
    return (
        <main className="notfound-container relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-onyx px-6 text-center text-white">
            <div
                className="pointer-events-none absolute left-1/2 top-1/3 h-96 w-96 -translate-x-1/2 rounded-full bg-gold-500/15 blur-[120px]"
                aria-hidden="true"
            />
            <p className="relative text-[11px] font-semibold uppercase tracking-[0.5em] text-gold-300">
                Maxim Saigon
            </p>
            <h1 className="relative mt-6 font-serif text-[7rem] md:text-[11rem] font-medium leading-none text-gold">
                404
            </h1>
            <p className="relative mt-2 font-serif text-2xl md:text-3xl italic text-white/90">
                {tr("Page Not Found")}
            </p>
            <p className="relative mt-4 max-w-md text-sm md:text-base font-light text-stone-400">
                {tr("Sorry, the page you are looking for does not exist.")}
            </p>
            <a href="/" className="btn-lux relative mt-10">
                {tr("Return Home")}
            </a>
        </main>
    )
}
