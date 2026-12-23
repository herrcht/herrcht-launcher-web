export type PortalLang = 'en' | 'pt';

export interface ComponentItem {
  index: string;
  title: string;
  description: string;
  links: { label: string; href: string }[];
}

export interface PortalCopy {
  nav: {
    overview: string;
    ecosystem: string;
    releases: string;
    documentation: string;
    contributing: string;
    toggleMenu: string;
    langSwitchLabel: string;
    langSwitchHref: string;
    launch: string;
  };
  hero: {
    eyebrow: string;
    titleLine1: string;
    titleAccent: string;
    description: string;
    primaryCta: string;
    secondaryCta: string;
    note: string;
    metaLeft: string;
    metaRight: string;
  };
  overview: {
    eyebrow: string;
    title: string;
    lead: string;
    body: string;
    linkLabel: string;
  };
  ecosystem: {
    eyebrow: string;
    title: string;
    aside: string;
    items: ComponentItem[];
  };
  releases: {
    eyebrow: string;
    title: string;
    aside: string;
    allVersions: string;
    loading: string;
    error: string;
    empty: string;
    apiNote: string;
  };
  documentation: {
    eyebrow: string;
    title: string;
    lead: string;
    portalTitle: string;
    portalDesc: string;
    wikiNote: string;
  };
  contributing: {
    eyebrow: string;
    title: string;
    lead: string;
    exploreRepos: string;
    discussions: string;
    guidelines: string;
    note: string;
  };
  footer: {
    tagline: string;
    community: string;
  };
}

export const PORTAL_CONTENT: Record<PortalLang, PortalCopy> = {
  en: {
    nav: {
      overview: 'Project',
      ecosystem: 'Ecosystem',
      releases: 'Releases',
      documentation: 'Documentation',
      contributing: 'Contribute',
      toggleMenu: 'Open navigation',
      langSwitchLabel: 'PT',
      langSwitchHref: '../pt/',
      launch: 'Launch game',
    },
    hero: {
      eyebrow: 'Project site · Open source',
      titleLine1: 'Build. Govern.',
      titleAccent: 'Expand your civilization.',
      description:
        'Herrcht is an open-source multiplayer civilization strategy and management game with support for independent self-hosted instances.',
      primaryCta: 'Launch game',
      secondaryCta: 'Explore source code',
      note: 'Strategy · Multiplayer · Self-hosted',
      metaLeft: '01 / PROJECT',
      metaRight: 'Ecosystem overview',
    },
    overview: {
      eyebrow: '01 — Overview',
      title: 'About the project',
      lead: 'A multiplayer strategy game focused on civilization administration and evolution.',
      body: 'The project is built across independent repositories. The server enforces instance rules and simulation state; the client provides the gameplay interface. Source code is publicly available under the Herrcht organization.',
      linkLabel: 'View organization on GitHub',
    },
    ecosystem: {
      eyebrow: '02 — Components',
      title: 'Ecosystem',
      aside: 'Independent repositories that make up and support the project.',
      items: [
        {
          index: '01',
          title: 'Server',
          description:
            'Java / Spring Boot backend. Runs game rules and enables self-hosted instances backed by PostgreSQL.',
          links: [
            { label: 'Repository ↗', href: 'https://github.com/herrcht/herrcht-server' },
            { label: 'Wiki ↗', href: 'https://github.com/herrcht/herrcht-server/wiki' },
          ],
        },
        {
          index: '02',
          title: 'Client',
          description:
            'Flutter / Dart application to play via Web as well as desktop and mobile platforms.',
          links: [
            { label: 'Repository ↗', href: 'https://github.com/herrcht/herrcht-client' },
            { label: 'Wiki ↗', href: 'https://github.com/herrcht/herrcht-client/wiki' },
          ],
        },
        {
          index: '03',
          title: 'Metaserver',
          description:
            'Public directory for discovering community Herrcht Server instances from the launcher.',
          links: [
            { label: 'Repository ↗', href: 'https://github.com/herrcht/herrcht-metaserver' },
            { label: 'Instructions ↗', href: 'https://github.com/herrcht/herrcht-metaserver#readme' },
          ],
        },
        {
          index: '04',
          title: 'Herrcht Mail SDK',
          description:
            'Lightweight, zero-dependency Java 25 SPI for building custom email delivery plugins for Herrcht Server.',
          links: [
            { label: 'Repository ↗', href: 'https://github.com/herrcht/herrcht-mail-sdk' },
            { label: 'Instructions ↗', href: 'https://github.com/herrcht/herrcht-mail-sdk#readme' },
          ],
        },
      ],
    },
    releases: {
      eyebrow: '03 — Distribution',
      title: 'Releases',
      aside: 'Published versions directly from the official repositories.',
      allVersions: 'All releases ↗',
      loading: 'Loading releases…',
      error: 'Unable to load releases right now.',
      empty: 'No published releases found.',
      apiNote:
        'Data fetched from the public GitHub API. Only published releases are shown; tags without a release do not appear here.',
    },
    documentation: {
      eyebrow: '04 — Reference',
      title: 'Documentation',
      lead: 'Documentation is centralized in the Herrcht Docs portal and complemented by repository guides.',
      portalTitle: 'Herrcht Docs Portal',
      portalDesc: 'Architecture notes, contribution guidelines, and operational references.',
      wikiNote: 'Legacy wikis remain accessible from each repository.',
    },
    contributing: {
      eyebrow: '05 — Community',
      title: 'Contribute',
      lead: 'Development is public. Follow the roadmap and join through our centralized channels.',
      exploreRepos: 'Explore repositories ↗',
      discussions: 'Central Discussions ↗',
      guidelines: 'General Guidelines ↗',
      note: 'All contributions should align with the official roadmap before opening a Pull Request.',
    },
    footer: {
      tagline: 'Open-source multiplayer strategy project.',
      community: 'Built for the open-source community.',
    },
  },
  pt: {
    nav: {
      overview: 'Projeto',
      ecosystem: 'Ecossistema',
      releases: 'Releases',
      documentation: 'Documentação',
      contributing: 'Contribuir',
      toggleMenu: 'Abrir navegação',
      langSwitchLabel: 'EN',
      langSwitchHref: '../en/',
      launch: 'Acessar jogo',
    },
    hero: {
      eyebrow: 'Site do projeto · Open source',
      titleLine1: 'Construa. Administre.',
      titleAccent: 'Expanda sua civilização.',
      description:
        'Herrcht é um jogo multiplayer de estratégia e gerenciamento de civilizações, com código aberto e possibilidade de hospedar instâncias independentes.',
      primaryCta: 'Acessar o jogo',
      secondaryCta: 'Explorar código-fonte',
      note: 'Estratégia · Multiplayer · Autohospedado',
      metaLeft: '01 / PROJETO',
      metaRight: 'Uma visão geral do ecossistema',
    },
    overview: {
      eyebrow: '01 — Overview',
      title: 'Sobre o projeto',
      lead: 'Um jogo de estratégia multiplayer focado na administração e evolução de civilizações.',
      body: 'O projeto é desenvolvido em repositórios independentes. O servidor concentra as regras e a lógica da instância; o cliente oferece a interface de jogo. O código-fonte está disponível publicamente na organização Herrcht.',
      linkLabel: 'Ver organização no GitHub',
    },
    ecosystem: {
      eyebrow: '02 — Componentes',
      title: 'Ecossistema',
      aside: 'Repositórios independentes que compõem e apoiam o projeto.',
      items: [
        {
          index: '01',
          title: 'Server',
          description:
            'Backend Java / Spring Boot. Executa as regras do jogo e permite operar instâncias autohospedadas com PostgreSQL.',
          links: [
            { label: 'Repositório ↗', href: 'https://github.com/herrcht/herrcht-server' },
            { label: 'Wiki ↗', href: 'https://github.com/herrcht/herrcht-server/wiki' },
          ],
        },
        {
          index: '02',
          title: 'Client',
          description:
            'Aplicação Flutter / Dart para acessar o jogo pela Web e por plataformas desktop e mobile.',
          links: [
            { label: 'Repositório ↗', href: 'https://github.com/herrcht/herrcht-client' },
            { label: 'Wiki ↗', href: 'https://github.com/herrcht/herrcht-client/wiki' },
          ],
        },
        {
          index: '03',
          title: 'Metaserver',
          description:
            'Diretório público para descoberta de instâncias comunitárias do Herrcht Server pelo launcher.',
          links: [
            { label: 'Repositório ↗', href: 'https://github.com/herrcht/herrcht-metaserver' },
            { label: 'Instruções ↗', href: 'https://github.com/herrcht/herrcht-metaserver#-português' },
          ],
        },
        {
          index: '04',
          title: 'Herrcht Mail SDK',
          description:
            'SPI leve em Java 25, sem dependências externas, para criar plugins personalizados de entrega de e-mail para o Herrcht Server.',
          links: [
            { label: 'Repositório ↗', href: 'https://github.com/herrcht/herrcht-mail-sdk' },
            { label: 'Instruções ↗', href: 'https://github.com/herrcht/herrcht-mail-sdk#readme' },
          ],
        },
      ],
    },
    releases: {
      eyebrow: '03 — Distribuição',
      title: 'Releases',
      aside: 'Versões publicadas diretamente nos repositórios oficiais.',
      allVersions: 'Todas as versões ↗',
      loading: 'Carregando releases…',
      error: 'Não foi possível carregar as releases no momento.',
      empty: 'Nenhuma release publicada encontrada.',
      apiNote:
        'Dados obtidos da API pública do GitHub. Apenas releases publicadas são exibidas; tags sem release não aparecem aqui.',
    },
    documentation: {
      eyebrow: '04 — Referência',
      title: 'Documentação',
      lead: 'A documentação está centralizada no portal Herrcht Docs e complementada pelos guias dos repositórios.',
      portalTitle: 'Portal Herrcht Docs',
      portalDesc: 'Notas de arquitetura, diretrizes de contribuição e referências operacionais.',
      wikiNote: 'As wikis legadas continuam acessíveis em cada repositório.',
    },
    contributing: {
      eyebrow: '05 — Comunidade',
      title: 'Contribuir',
      lead: 'O desenvolvimento é público. Acompanhe o roadmap e participe pelos canais centralizados.',
      exploreRepos: 'Explorar repositórios ↗',
      discussions: 'Discussões centrais ↗',
      guidelines: 'Diretrizes gerais ↗',
      note: 'As contribuições devem estar alinhadas ao roadmap oficial antes da abertura de um Pull Request.',
    },
    footer: {
      tagline: 'Projeto open source de estratégia multiplayer.',
      community: 'Feito para a comunidade open source.',
    },
  },
};