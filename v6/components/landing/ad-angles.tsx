/* Three sample Meta ads — Hook, Story, Offer — each with a figcaption saying
   why the angle exists. Static markup ported from the template; sample copy
   for a sample product. */

const ADS = [
  {
    name: "Hook",
    why: "Stops the scroll with the problem",
    img: "/landing/hook.jpg",
    text: "Your sunscreen shouldn't be the first thing people notice on your face. Invisible Shield is a transparent gel that leaves no visible white cast.",
    head: "SPF 50 with no visible white cast",
    cta: "Shop now",
  },
  {
    name: "Story",
    why: "Puts the buyer in a moment they know",
    img: "/landing/story.jpg",
    text: "8:40 am. It's already humid, and you're deciding whether to skip sunscreen again. We made Invisible Shield for that morning.",
    head: "For the mornings you skip sunscreen",
    cta: "Learn more",
  },
  {
    name: "Offer",
    why: "Leads with the price and the terms",
    img: "/landing/offer.jpg",
    text: "₹599 instead of ₹799. Invisible Shield is 25% off for seven days from launch.",
    head: "25% off for seven days: now ₹599",
    cta: "Shop now",
  },
];

export function AdAngles() {
  return (
    <div
      role="group"
      aria-label="Three sample ads"
      className="-mx-[max(5vw,18px)] mt-11 flex snap-x snap-mandatory gap-[18px] overflow-x-auto px-[max(5vw,18px)] pb-[34px] md:mx-0 md:grid md:grid-cols-3 md:gap-[clamp(18px,2.6vw,36px)] md:overflow-visible md:p-0"
    >
      {ADS.map((ad) => (
        <figure key={ad.name} className="flex w-[min(300px,80vw)] flex-none snap-start flex-col gap-[18px] md:w-auto">
          <div className="overflow-hidden rounded-2xl bg-bg-raised text-[12px] shadow-[0_1px_3px_#2a1c0a1f,0_18px_40px_-16px_#2a1c0a40]">
            <div className="flex items-center gap-[0.9em] px-[1.4em] pt-[1.3em]">
              <i className="h-[3em] w-[3em] flex-none rounded-full bg-[#e2581c]" />
              <div className="min-w-0">
                <b className="block overflow-hidden text-ellipsis whitespace-nowrap text-[1.25em] leading-[1.25]">
                  Solvéra Skin
                </b>
                <small className="text-[1.1em] text-ink-muted">Sponsored</small>
              </div>
            </div>
            <p className="mx-[1.1em] mb-[0.9em] mt-[0.8em] line-clamp-5 h-[7.1em] text-[1.28em] leading-[1.42]">
              {ad.text}
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ad.img} alt="Sample sunscreen picture" className="aspect-square w-full object-cover" />
            <div className="flex items-center justify-between gap-[1em] bg-bg-soft px-[1.4em] py-[1.1em]">
              <b className="max-h-[2.5em] overflow-hidden text-[1.22em] leading-[1.25]">{ad.head}</b>
              <span className="flex-none whitespace-nowrap rounded-[0.6em] bg-bg-raised px-[0.8em] py-[0.6em] text-[1.12em] font-semibold">
                {ad.cta}
              </span>
            </div>
          </div>
          <figcaption>
            <h3 className="text-xl font-semibold leading-[1.3] tracking-[-0.012em]">{ad.name}</h3>
            <p className="mt-1 text-ink-muted">{ad.why}</p>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
