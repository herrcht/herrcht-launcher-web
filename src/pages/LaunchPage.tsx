export function LaunchPage() {
  return (
    <main style={{ maxWidth: 960, margin: '0 auto', padding: '48px 24px' }}>
      <h1>Herrcht Launcher</h1>
      <p>Federated server discovery and manual instances coming next.</p>
      <nav style={{ display: 'flex', gap: 16, marginTop: 24 }}>
        <a href="../en/">Portal (EN)</a>
        <a href="../pt/">Portal (PT)</a>
      </nav>
    </main>
  );
}