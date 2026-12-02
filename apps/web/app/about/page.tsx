export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 text-ink-muted sm:px-6">
      <h1 className="font-display text-3xl text-ink">About FairList</h1>
      <p className="mt-4">
        FairList is a free global job search surface. Listings link to employer-published vacancies;
        Apply always resolves to an approved host on the original source when the posting is open.
      </p>
      <h2 className="mt-8 font-display text-xl text-ink">Removal &amp; data handling</h2>
      <p className="mt-2">
        Publishers may contact{" "}
        <a href="mailto:removal@fairlist.example" className="text-accent">
          removal@fairlist.example
        </a>{" "}
        to request takedown or correction. Source operators can pause feeds from the FairList operator
        console.
      </p>
    </div>
  );
}