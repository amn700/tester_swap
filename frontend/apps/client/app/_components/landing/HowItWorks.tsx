import { ButtonLink } from "./ButtonLink";

const steps = [
  {
    title: "Choose your path",
    description: "Teach a skill, learn something new, or do both. It's up to you.",
  },
  {
    title: "Find the right person",
    description:
      "Meet a student for a skill you teach, or a teacher for something you want to learn.",
  },
  {
    title: "Make it work for you",
    description:
      "Set up a lesson that fits your schedule. Teaching and learning can happen with different people.",
  },
];

export function HowItWorks() {
  return (
    <section
      aria-labelledby="how-it-works-title"
      className="bg-background px-6 py-[176px] max-[700px]:px-4 max-[700px]:py-28"
      id="how-it-works"
    >
      <div className="mx-auto w-full max-w-[1120px]">
        <div className="mx-auto mb-16 max-w-[620px] text-center">
          <h2
            id="how-it-works-title"
            className="mb-4 mt-0 text-[clamp(30px,3.8vw,42px)] font-semibold tracking-[-.05em]"
          >
            How it works
          </h2>
          <p className="m-0 text-base leading-7 text-muted-foreground">
            Teach what you know, learn what interests you, or do both, on your
            terms.
          </p>
        </div>

        <ol className="m-0 grid list-none grid-cols-3 gap-8 p-0 max-[700px]:grid-cols-1 max-[700px]:gap-10">
          {steps.map((step, index) => (
            <li key={step.title} className="relative">
              <div className="mb-6 flex items-center gap-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-full border border-primary/60 text-sm font-semibold text-primary">
                  {index + 1}
                </span>
                {index < steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="h-px flex-1 bg-border max-[700px]:hidden"
                  />
                )}
              </div>
              <h3 className="mb-3 mt-0 text-lg font-semibold">{step.title}</h3>
              <p className="m-0 max-w-[34ch] text-base leading-6 text-muted-foreground">
                {step.description}
              </p>
            </li>
          ))}
        </ol>

        <div className="mt-20 flex items-center justify-between gap-6 border-t border-border pt-10 max-[700px]:flex-col max-[700px]:items-start">
          <p className="m-0 text-lg text-foreground">Ready to swap some skills?</p>
          <ButtonLink href="/signup">Create an account</ButtonLink>
        </div>
      </div>
    </section>
  );
}
