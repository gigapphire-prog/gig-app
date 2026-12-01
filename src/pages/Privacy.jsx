export default function Privacy() {
  const sections = [
    ['What we collect', 'Account details (name, email, phone, city, ZIP), customer job details, worker profile details, trade credentials, identity documents you upload for verification, booking and payment records, messages sent through the platform, and reviews.'],
    ['How we use it', 'To operate the marketplace: matching jobs with workers, scheduling, verification review, payments and payouts, dispute handling, notifications, and platform administration.'],
    ['Identity and credential documents', 'Verification documents are stored privately and are available to the worker who uploaded them and to authorized GIG administrators reviewing the submission. They are not shown on public worker profiles.'],
    ['Payments', 'Card details are handled by our payment provider. GIG does not store full card numbers or sensitive payment credentials in its database. Payment status, amounts and commission records are stored against the job.'],
    ['Messaging', 'Job conversations are visible to the two participants and to administrators when handling a dispute or support request.'],
    ['Sharing', 'We do not sell personal data. Information is shared with the payment provider to process payments and payouts, and with service providers needed to operate the platform.'],
    ['Retention', 'Records are retained while an account is active and as needed for payment, tax, dispute and legal obligations.'],
    ['Your choices', 'You can update profile details in account settings, control your availability, and contact GIG to request account assistance. Some records must be retained for transaction and compliance reasons.'],
    ['Security', 'Access is role-based and enforced server-side. Sensitive operations such as verification decisions and settings changes are recorded in administrative audit logs.'],
  ];
  return (
    <div className="container-gig max-w-3xl py-14">
      <p className="eyebrow text-brand-orange">Legal</p>
      <h1 className="mt-3 font-display text-[clamp(2rem,4vw,2.8rem)] font-black tracking-[-0.04em]">Privacy Policy</h1>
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
        Review this policy with qualified counsel and adapt it to your entity, data practices and state requirements before public launch.
      </p>
    </div>
  );
}