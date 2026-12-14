export default function Terms() {
  const sections = [
    ['1. About GIG', 'GIG is a marketplace that connects customers with independent skilled trades professionals and labor providers across the United States. General labor is available in all 50 states; regulated trades are available where the applicable state requirements have been recorded and the worker holds an approved credential. GIG is not the employer of workers on the platform and does not perform the trade services itself.'],
    ['2. Accounts', 'You must provide accurate registration information, keep your credentials secure, and use the platform only for lawful purposes. Account types are customer, worker and administrator, and access to each workspace is enforced by the platform.'],
    ['3. Worker verification', 'Workers may offer services only after the verification steps required for their trade are reviewed. Uploading a document does not grant approval. GIG may request additional information, reject a submission, expire credentials, or suspend an account.'],
    ['4. Licensing and regulated work', 'Regulated trades require the licensing, certification and insurance that applies in the state and local jurisdiction where the work is performed. GIG records credential information supplied by workers and reviews submissions, but does not guarantee that a worker is licensed for every jurisdiction or scope of work. Customers remain responsible for confirming requirements for their project.'],
    ['5. Bookings and scheduling', 'A confirmed booking is assigned to one worker. Both parties are expected to honor confirmed schedules. Cancellations are recorded, and repeated cancellations may affect account standing.'],
    ['6. Payments and commission', 'Job amounts, platform commission and worker earnings are recorded on completed jobs. General labor is free to join for workers and customers, and GIG collects a 10% commission on completed general labor work. Licensed services require a membership after a free trial: $20 per month for workers and $14.99 per month for customers, with no GIG commission on eligible licensed jobs while the membership is active. Payments and payouts are processed through our payment provider; settlement timing depends on that provider and the connected worker account.'],
    ['7. Disputes', 'Either party may open a dispute from a job. Disputed jobs are reviewed by a GIG administrator, who may request evidence and record a resolution.'],
    ['8. Reviews', 'Reviews are limited to completed jobs and may be moderated if they contain prohibited content. GIG may hide reviews that violate these terms.'],
    ['9. Prohibited conduct', 'No fraudulent job postings, off-platform payment evasion, harassment, discrimination, misrepresentation of credentials, or attempts to bypass platform permissions.'],
    ['10. Limitation of liability', 'GIG provides the marketplace platform. To the extent permitted by law, GIG is not liable for the acts or omissions of independent workers or customers. Nothing in these terms limits rights that cannot be limited by law.'],
    ['11. Changes', 'GIG may update these terms as the marketplace evolves. Material changes will be reflected on this page.'],
  ];
  return (
    <div className="container-gig max-w-3xl py-14">
      <p className="eyebrow text-brand-orange">Legal</p>
      <h1 className="mt-3 font-display text-[clamp(2rem,4vw,2.8rem)] font-black tracking-[-0.04em]">Terms of Service</h1>
      <p className="mt-2 text-[12px] text-brand-ink/45">Last updated November 2026</p>
      <div className="mt-8 space-y-7">
        {sections.map(([title, copy]) => (
          <section key={title}>
            <h2 className="font-display text-[15px] font-extrabold text-brand-black">{title}</h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-brand-ink/60">{copy}</p>
          </section>
        ))}
      </div>
      <p className="mt-10 rounded-xl border border-black/10 bg-brand-mist/60 p-4 text-[11.5px] leading-relaxed text-brand-ink/50">
        This page is a plain-language platform policy, not legal advice. Consult qualified counsel before launching GIG publicly in your market.
      </p>
    </div>
  );
}