export default function SharedPlanNotFound() {
  return (
    <section aria-labelledby="share-title" className="text-ink">
      <div className="page min-h-[75svh] sm:min-h-[82svh] max-w-[44rem] py-24 sm:py-32">
        <p className="text-[0.95rem] text-steel">Shared from Scuff</p>
        <h1
          id="share-title"
          className="mt-3 font-display text-[2.2rem] font-medium leading-[1.1] tracking-[-0.015em] sm:text-[2.8rem]"
        >
          This link is not available
        </h1>
        <p className="mt-5 text-[1.0625rem] leading-relaxed text-steel">
          It may have ended, or the person who shared it stopped sharing. Links last a year, and whoever made one can stop it any time.
          If you were sent this, ask them for a new one.
        </p>
      </div>
    </section>
  );
}
