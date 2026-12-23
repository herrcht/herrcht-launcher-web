interface PortalPageProps {
  lang: 'en' | 'pt';
}

export function PortalPage({ lang }: PortalPageProps) {
  const isPt = lang === 'pt';

  return (
    <main style={{ maxWidth: 960, margin: '0 auto', padding: '48px 24px' }}>
      <h1>{isPt ? 'Herrcht — Portal' : 'Herrcht — Portal'}</h1>
      <p>
        {isPt
          ? 'Conteúdo do portal em migração de herrcht.fgd-sys.site.'
          : 'Portal content migrating from herrcht.fgd-sys.site.'}
      </p>
      <nav style={{ display: 'flex', gap: 16, marginTop: 24 }}>
        <a href={isPt ? '../en/' : '../pt/'}>
          {isPt ? 'English' : 'Português'}
        </a>
        <a href="../launch/">
          {isPt ? 'Abrir Launcher' : 'Open Launcher'}
        </a>
      </nav>
    </main>
  );
}