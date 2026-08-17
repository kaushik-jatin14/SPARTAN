export default function EmptyState() {
  return (
    <section className="empty-state" aria-label="No scan run yet">
      <h2>No scan yet</h2>
      <p>
        SPARTAN analyses the cryptographic observations you provide and ranks the resulting findings
        by severity. v0.1 uses a local, structured observation input — it does not perform any
        network, DNS, TLS, or certificate transparency lookups.
      </p>
      <ul className="empty-state-list">
        <li>Enter a target (any descriptive string — host, library, file).</li>
        <li>Pick or type the cryptographic primitives you want analysed.</li>
        <li>
          Press <strong>Start Scan</strong> to send the observations to the SPARTAN backend.
        </li>
      </ul>
    </section>
  );
}
