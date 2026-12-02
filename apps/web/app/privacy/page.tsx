export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 text-ink-muted sm:px-6">
      <h1 className="font-display text-3xl text-ink">Privacy</h1>
      <p className="mt-4">
        FairList processes public vacancy metadata to help you search and reach original apply links.
        We do not sell personal data. Client metrics are aggregated event counts without PII.
      </p>
      <p className="mt-4">
        Bookmarks and saved searches stay in your browser localStorage until you clear them.
      </p>
      <p className="mt-4">
        Optional email alerts store your address only after verification; unsubscribe links revoke delivery.
      </p>
    </div>
  );
}