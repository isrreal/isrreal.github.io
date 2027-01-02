const root = document.documentElement;
const themeToggle = document.querySelector('.theme-toggle');
const themeIcon = document.querySelector('.theme-icon');
const navToggle = document.querySelector('.nav-toggle');
const navMenu = document.querySelector('.nav-menu');
const nav = document.querySelector('.nav');
const header = document.querySelector('.site-header');
const year = document.querySelector('#current-year');
const languageToggle = document.querySelector('.language-toggle');
const languageCode = document.querySelector('.language-code');
const languageName = document.querySelector('.language-label');
const page = root.dataset.page;

// Reuse Plausible's existing installation. Only allowlisted, non-personal
// properties are emitted; destinations, emails and arbitrary query data are not.
window.plausible = window.plausible || function () {
  (window.plausible.q = window.plausible.q || []).push(arguments);
};
function trackPortfolioEvent(name, props = {}) {
  window.plausible(name, { props: { language: root.lang, ...props } });
}

const incomingCampaign = new URLSearchParams(window.location.search);
const campaignKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
function preserveCampaign(link) {
  // Fragment-only links already retain the current query. Keep their selectors
  // intact for section navigation, the active-section observer and translations.
  if (link.getAttribute('href')?.startsWith('#')) return;
  const target = new URL(link.href, window.location.href);
  if (target.origin !== window.location.origin || !/\/$|\.html$/.test(target.pathname)) return;
  let changed = false;
  campaignKeys.forEach((key) => {
    if (incomingCampaign.has(key) && !target.searchParams.has(key)) {
      target.searchParams.set(key, incomingCampaign.get(key));
      changed = true;
    }
  });
  if (link.classList.contains('language-toggle') && !target.hash && window.location.hash) {
    target.hash = window.location.hash;
    changed = true;
  }
  if (changed) link.href = target.href;
}

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]');
  if (!link) return;
  const target = new URL(link.href, window.location.href);
  if (target.protocol === 'mailto:') trackPortfolioEvent('email_click');
  else if (target.hostname === 'www.linkedin.com') trackPortfolioEvent('linkedin_click');
  else if (/\.pdf$/.test(target.pathname)) {
    trackPortfolioEvent(link.hasAttribute('download') ? 'cv_download' : 'cv_open', {
      role: link.dataset.cvRole || 'ml', cv_language: link.dataset.cvLanguage || currentLanguage,
    });
  } else if (target.origin === location.origin && /\/projetos\//.test(target.pathname)) {
    const technical = target.pathname.endsWith('/tecnico.html');
    trackPortfolioEvent(technical ? 'technical_evidence_open' : 'project_open', {
      project: target.pathname.match(/\/projetos\/([^/]+)/)?.[1] || 'project',
    });
  }
  preserveCampaign(link);
}, true);

// Precompute URLs so keyboard activation, middle-click and copied links retain UTM.
document.querySelectorAll('a[href]').forEach(preserveCampaign);
document.querySelectorAll('details.evidence-detail').forEach((detail) => {
  detail.addEventListener('toggle', () => {
    if (detail.open) trackPortfolioEvent('technical_evidence_open', { section: detail.id || detail.closest('[id]')?.id || 'evidence' });
  });
});

document.querySelectorAll('[data-copy-email]').forEach((button) => {
  button.addEventListener('click', async () => {
    const email = button.dataset.copyEmail;
    trackPortfolioEvent('email_click');
    let copied = false;
    try {
      await navigator.clipboard.writeText(email);
      copied = true;
    } catch {
      const field = document.createElement('textarea');
      field.value = email;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.append(field);
      field.select();
      copied = document.execCommand('copy');
      field.remove();
    }
    const feedback = button.parentElement.querySelector('.copy-feedback');
    if (feedback) feedback.textContent = copied
      ? (root.lang === 'en' ? 'Email copied.' : 'E-mail copiado.')
      : (root.lang === 'en' ? 'Could not copy the email.' : 'Não foi possível copiar o e-mail.');
  });
});

const interfaceText = {
  pt: {
    openMenu: 'Abrir menu',
    closeMenu: 'Fechar menu',
    lightTheme: 'Ativar tema claro',
    darkTheme: 'Ativar tema escuro',
    switchLanguage: 'Mudar para inglês',
    languageName: 'Idioma',
  },
  en: {
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    lightTheme: 'Use light theme',
    darkTheme: 'Use dark theme',
    switchLanguage: 'Switch to Portuguese',
    languageName: 'Language',
  },
};

const englishPages = {
  "404": {
    title: "Page not found | Israel Souza Ferreira",
    description: "Page not found on Israel Souza Ferreira’s portfolio.",
    content: [
      [".skip-link", "Skip to content"],
      [".nav-menu a[href=\"/#projetos\"]", "Projects"],
      [".nav-menu a[href=\"/#curriculo\"]", "Résumé"],
      [".nav-menu a[href=\"/#contato\"]", "Contact"],
      [".case-hero .eyebrow", "Error 404"],
      [".case-title", "This page does not exist."],
      ["#erro-texto", "The address may have changed, or the link you followed is out of date. The projects are all one click away from here."],
      [".hero-actions a:nth-child(1)", "Go to the homepage"],
      [".hero-actions a:nth-child(2)", "View projects"],
      ["footer .text-link", "Back to portfolio"],
    ],
    attributes: [
      ["nav", "aria-label", "Main navigation"],
      [".brand", "aria-label", "Back to portfolio"],
    ],
  },
  "home": {
    title: "Israel Souza Ferreira | Data Science & Machine Learning",
    description: "Data Science and machine-learning projects with problem formulation, evaluation, and evidence. Explore selected work, experience, and tailored résumés.",
    content: [
      [".skip-link", "Skip to content"],
      [".nav-menu a[href=\"#experiencia\"]", "Experience"],
      [".nav-menu a[href=\"#projetos\"]", "Projects"],
      [".nav-menu a[href=\"#competencias\"]", "Skills"],
      [".nav-menu a[href=\"#curriculo\"]", "Résumé"],
      [".nav-menu a[href=\"#contato\"]", "Contact"],
      ["footer .footer-content > p:last-child", "Built with HTML, CSS, and JavaScript."],
    ],
    attributes: [
      ["nav", "aria-label", "Main navigation"],
      [".brand", "aria-label", "Home page"],
      [".hero-meta", "aria-label", "Professional information"],
      [".first-impression-card", "aria-label", "Professional profile in twenty seconds"],
      [".impact-band", "aria-label", "Highlighted results"],
      ["#projetos .project-card:nth-child(1) .tag-list", "aria-label", "Project technologies"],
      ["#projetos .project-card:nth-child(2) .tag-list", "aria-label", "Project technologies"],
      ["#projetos .project-card:nth-child(3) .tag-list", "aria-label", "Project technologies"],
      ["#curriculo .contact-actions", "aria-label", "Résumé actions"],
    ],
  },
  "face-clock": {
    title: "Face Clock Evoluir | Israel Souza Ferreira",
    description: "Facial recognition time clock for a school on a basic computer. Explore simulations, medical note screening and design decisions.",
    content: [
      [".skip-link", "Skip to content"],
      [".nav-menu a[href=\"../../index.html#projetos\"]", "Projects"],
      [".nav-menu a[href=\"tecnico.html\"]", "Technical breakdown"],
      [".nav-menu a[href*=\"face-clock-evoluir-public\"]", "Public repository"],
      ["footer .text-link", "Back to portfolio"],
    ],
    attributes: [
      ["nav", "aria-label", "Main navigation"],
      [".brand", "aria-label", "Back to portfolio"],
      [".system-flow", "aria-label", "Flow from facial recognition to attendance record"],
    ],
  },
  "face-clock-tecnico": {
    title: "Face Clock Evoluir — technical breakdown | Israel Souza Ferreira",
    description: "Face Clock Evoluir in testing. Face recognition, medical note screening, load, memory and CPU delivery.",
    content: [
      [".skip-link", "Skip to content"],
      [".nav-menu a[href=\"index.html\"]", "Case study"],
      [".nav-menu a[href=\"../../index.html#projetos\"]", "Projects"],
      [".nav-menu a[href*=\"face-clock-evoluir-public\"]", "Public repository"],
      [".case-breadcrumb", "← Back to the case study"],
      ["footer .text-link", "Back to portfolio"],
    ],
    attributes: [
      ["nav", "aria-label", "Main navigation"],
      [".brand", "aria-label", "Back to portfolio"],
    ],
  },
  "triple-roman": {
    title: "Triple Roman Domination | Israel Souza Ferreira",
    description: "How to defend an empire with half the troops: Constantine’s strategy explained visually, and the thesis that proposed the first algorithms for the problem.",
    content: [
      [".skip-link", "Skip to content"],
      [".nav-menu a[href=\"../../index.html#projetos\"]", "Projects"],
      [".nav-menu a[href=\"tecnico.html\"]", "Technical breakdown"],
      [".nav-menu a[href*=\"Triple-Roman\"]", "Repository"],
      ["#trd-lab-kicker", "Try it"],
      ["#trd-lab-titulo", "Distribute the legions of the empire."],
      ["#trd-help", "Click a region to change its troops: 0 → 2 → 3 → 4. The map flags right away who has been left exposed."],
      ["#trd-map-titulo", "Interactive map of the eight regions of the empire"],
      ["#trd-map-desc", "Each circle is a region and each line is a border. The number inside a circle is its amount of legions. Use Tab to move across regions and Enter to change their troops."],
      ["#trd-score-custo-rotulo", "Cost"],
      ["#trd-score-custo-unidade", "legions"],
      ["#trd-score-otimo-rotulo", "Best possible"],
      ["#trd-score-otimo-unidade", "legions"],
      ["#trd-botao-otimo", "Show an optimal solution"],
      ["#trd-botao-limpar", "Empty the map"],
      ["#trd-lab-nota", "The map starts on one of five optimal solutions, with eight legions."],
      ["#trd-legenda-vazio", "no troops, depends on its neighbours"],
      ["#trd-legenda-tropas", "holding troops, sends one less than it has"],
      ["#trd-legenda-exposto", "exposed: short of three legions of defence"],
      ["footer .text-link", "Back to portfolio"],
    ],
    attributes: [
      ["nav", "aria-label", "Main navigation"],
      [".brand", "aria-label", "Back to portfolio"],
      [".trd-legend", "aria-label", "Map legend"],
    ],
  },
  "triple-roman-tecnico": {
    title: "Triple Roman Domination — technical breakdown | Israel Souza Ferreira",
    description: "Technical deep dive into the thesis on Triple Roman Domination: formal definition, the counterexample that breaks the previous ILP formulation, the GA and ACO algorithms, and the result tables.",
    content: [
      [".skip-link", "Skip to content"],
      [".nav-menu a[href=\"index.html\"]", "Overview"],
      [".nav-menu a[href=\"../../index.html#projetos\"]", "Projects"],
      [".nav-menu a[href*=\"Triple-Roman\"]", "Repository"],
      [".case-breadcrumb", "← Back to the overview"],
      [".case-hero .eyebrow", "Technical deep dive · Triple Roman Domination"],
      [".case-title", "Model, algorithms, and experiments."],
      ["#trdt-intro", "Formal definition, ILP formulation correction, GA and ACO metaheuristics, and results on 362 graphs."],
      [".case-hero .hero-actions a:nth-child(1)", "See the correction of the exact model"],
      [".case-hero .hero-actions a:nth-child(2)", "See the algorithms"],
      [".case-hero .hero-actions a:nth-child(3)", "See the results"],
      [".case-meta li:nth-child(1)", "Integer Linear Programming"],
      [".case-meta li:nth-child(2)", "Genetic Algorithm"],
      ["#trdt-def-kicker", "Definition"],
      ["#trdt-def-titulo", "The problem, formally."],
      ["#trdt-def-lead", "In a graph <em>G</em>, <em>h</em> assigns each vertex a label in {0, 1, 2, 3, 4}; <em>AN(v)</em> is the active neighbourhood of <em>v</em>."],
      ["#trdt-def-formula-kicker", "Triple Roman Domination function"],
      ["#trdt-def-formula-nota", "The weight of <em>h</em> is the sum of labels; γ<sub>3R</sub>(G) is the smallest valid weight. The decision version is NP-complete."],
      ["#trdt-def-equivalencia", "The overview uses the same inequality: every active neighbour contributes <em>h(u) − 1</em>, and the vertex itself contributes <em>h(v)</em>."],
      ["#trdt-def-teorema", "<strong>Reduction:</strong> an optimal function exists without label 1; the work therefore uses only {0, 2, 3, 4}."],
      ["#trdt-def-limites", "The bounds used as reference in the work: γ<sub>3R</sub>(G) ≥ ⌈4n / (Δ+1)⌉ for connected graphs with Δ ≥ 3 and n ≥ 2 (Valenzuela-Tripodoro <em>et al.</em>, 2024), and γ<sub>3R</sub>(G) ≤ 3n/2 for connected graphs with δ ≥ 2 (Hajjari <em>et al.</em>, 2023)."],
      ["#trdt-pli-kicker", "Exact model"],
      ["#trdt-pli-titulo", "A published formulation that accepts an invalid solution."],
      ["#trdt-pli-lead", "The only Integer Linear Programming formulation available for the problem (Vengaldas <em>et al.</em>, 2023) uses six binary variables per vertex and four families of constraints. The constraint responsible for zero-labelled vertices is linearly too loose: there are labellings that satisfy it without being triple Roman domination functions."],
      ["#trdt-pli-restricao-kicker", "The faulty constraint"],
      ["#trdt-pli-restricao-nota", "Here <em>q</em>, <em>r</em>, and <em>s</em> indicate labels 2, 3, and 4; <em>t</em> and <em>x</em> indicate the existence of some neighbour labelled 2 and some neighbour labelled 3. Summing fractions lets two neighbours labelled 2 “pay” the constraint together with the indicator <em>t</em>, even though two neighbours labelled 2 are not enough under the definition."],
      ["#trdt-c10-titulo", "Ten-vertex cycle with an invalid labelling accepted by the previous model"],
      ["#trdt-c10-desc", "Ten vertices arranged in a circle. Seven receive label 2 and three receive label 0. Each vertex labelled 0 has exactly two neighbours labelled 2, which does not satisfy the definition of the problem."],
      ["#trdt-c10-legenda", "Counterexample on the cycle C<sub>10</sub>. Each vertex labelled 0 has two neighbours labelled 2, which yields ⅔ + ½ = 7/6 ≥ 1 in the constraint above. Under the definition, however, it only receives 1 + 1 = 2 legions of defence, below the required 3."],
      ["#trdt-pli-consequencia", "The authors refine that model into two further versions and show they are equivalent to one another. Since the faulty constraint is precisely the one modelling zero-labelled vertices and it remains in all three versions, all three inherit the flaw."],
      ["#trdt-pli-nova-kicker", "The proposed formulation"],
      ["#trdt-pli-nova-nota", "The constraint is the definition itself written in binary variables, after cancelling the |AN(v)| term: a neighbour labelled 2 contributes 1, one labelled 3 contributes 2, and one labelled 4 contributes 3 — exactly “sends everything but one legion”. Dropping the label 1 through the theorem above reduces the model from 6|V| variables and 4|V| constraints to 3|V| variables and 2|V| constraints."],
      ["#trdt-alg-kicker", "Algorithms"],
      ["#trdt-alg-titulo", "Two metaheuristics, the same solution format."],
      ["#trdt-alg-lead", "Both algorithms search vectors in {0, 2, 3, 4}<sup>n</sup> and minimize their sum; only the exploration differs."],
      ["#trdt-ga-kicker", "FLGA"],
      ["#trdt-ga-titulo", "Genetic algorithm."],
      ["#trdt-ga-item1", "<strong>Initial population by heuristic:</strong> four variants were compared. H1 draws a vertex, labels it 2, and zeroes its neighbourhood; H2 does the same with label 4 and then tries to lower labels; H3 walks the vertices in decreasing order of degree; H4 mixes the three in equal parts. H4 won and defines the FLGA."],
      ["#trdt-ga-item2", "<strong>Repair instead of discard:</strong> crossover and mutation produce infeasible solutions often. Rather than rejecting them, the <code>feasibilityCheck</code> routine walks the violated vertices and raises the label to the minimum that restores feasibility. The population is fully feasible at the end of every generation."],
      ["#trdt-ga-item3", "<strong>Greedy reduction:</strong> <code>decreaseLabels</code> tries to lower each label (4 → 3 → 2 → 0) and undoes any change that breaks feasibility for the vertex or its active neighbourhood. This is what keeps the repair step from accumulating needless slack."],
      ["#trdt-ga-item4", "<strong>Operators:</strong> tournament selection, one- or two-point crossover drawn for each pair, mutation replacing one position with a random label, and elitism preserving ⌈population × rate⌉ individuals."],
      ["#trdt-ga-item5", "<strong>Stopping:</strong> a maximum number of generations, or a maximum number of consecutive generations without improvement — whichever comes first."],
      ["#trdt-tabela-h-titulo", "Comparison between the four initial-population heuristics"],
      ["#trdt-tabela-h-cabecalho", "<th scope=\"col\">Graph</th><th scope=\"col\">|V|</th><th scope=\"col\">H1</th><th scope=\"col\">H2</th><th scope=\"col\">H3</th><th scope=\"col\">H4</th><th scope=\"col\">ILP</th>"],
      ["#trdt-aco-kicker", "ACO-FL"],
      ["#trdt-aco-titulo", "Ant colony optimization with local search."],
      ["#trdt-aco-lead", "The implementation follows the <em>Max-Min Ant System</em> inside the <em>Hyper-Cube Framework</em>: every vertex carries a pheromone τ<sub>v</sub> ∈ [0,1], initialized at 0.5 and bounded to [0.001, 0.999]."],
      ["#trdt-aco-item1", "<strong>Construction:</strong> each ant picks vertices to receive label 4 and zeroes their neighbourhood, until the auxiliary graph is exhausted. The choice uses deg(u) · τ<sub>u</sub>: with a fixed probability it takes the maximum, otherwise it draws by proportional roulette."],
      ["#trdt-aco-item2", "<strong>Extend and reduce:</strong> <code>extendSolution</code> promotes a fraction of the vertices to label 4, deliberately making the solution more expensive in order to escape local minima; <code>reduceSolution</code> then walks the vertices in decreasing order of degree, lowering labels while feasibility holds."],
      ["#trdt-aco-item3", "<strong>RVNS local search:</strong> it destroys part of the solution, rebuilds, extends, and reduces. The intensity of the destruction grows with the neighbourhood level k, which rises on every iteration without improvement and returns to 1 as soon as a better solution appears."],
      ["#trdt-aco-item4", "<strong>Pheromones guided by convergence:</strong> the factor φ decides the weight of the iteration best against the global best — only the iteration best while φ &lt; 0.4, only the global best once φ ≥ 0.8. If φ goes past 0.99, pheromones are reinitialized to avoid stagnation."],
      ["#trdt-tabela-rvns-titulo", "Contribution of the RVNS local search"],
      ["#trdt-tabela-rvns-cabecalho", "<th scope=\"col\">Graph</th><th scope=\"col\">|V|</th><th scope=\"col\">ACO with RVNS</th><th scope=\"col\">ACO without RVNS</th><th scope=\"col\">ILP</th>"],
      ["#trdt-exp-kicker", "Protocol"],
      ["#trdt-exp-titulo", "How the experiments were set up."],
      ["#trdt-exp-item1", "<strong>Instances — 362 graphs:</strong> 50 sparse matrices from the BAI collection, 186 from Harwell-Boeing, 56 graphs from Miscellaneous Networks, 10 graphs from each classic family (cycles, paths, stars, and trees), and 30 Erdős-Rényi random graphs from 25 to 250 vertices with connection probability 0.2, 0.5, and 0.8."],
      ["#trdt-exp-item2", "<strong>Exact reference:</strong> the ILP model was implemented in Python with Pyomo and NetworkX. The free CPLEX edition is limited to a thousand variables and a thousand constraints, which covers graphs of up to 333 vertices; beyond that, CBC was used. Each instance had at most 900 seconds, and the solver returns the best solution found — which is not always provably optimal."],
      ["#trdt-exp-item4", "<strong>Environment:</strong> Intel Core i5-8265U at 1.60 GHz, 8 GB of RAM, Ubuntu 22.04.5 LTS. Metaheuristics in C++ compiled with G++ 11.4.0 and the flags <code>-std=c++17 -Wall -Wextra -Ofast -finline-functions -march=native</code>."],
      ["#trdt-tabela-param-aco-titulo", "ACO parameters returned by irace"],
      ["#trdt-tabela-param-aco-cabecalho", "<th scope=\"col\">Parameter</th><th scope=\"col\">Search range</th><th scope=\"col\">With RVNS</th><th scope=\"col\">Without RVNS</th>"],
      ["#trdt-tabela-param-ga-titulo", "FLGA parameters returned by irace"],
      ["#trdt-tabela-param-ga-cabecalho", "<th scope=\"col\">Parameter</th><th scope=\"col\">Search range</th><th scope=\"col\">Tuned value</th>"],
      ["#trdt-tabela-param-ga-nota", "The population size is the order of the graph divided by the value in the last column."],
      ["#trdt-res-kicker", "Results"],
      ["#trdt-res-titulo", "ACO-FL and FLGA, compared with the exact reference when available."],
      ["#trdt-res-lead", "Gap compares the best metaheuristic result with the ILP reference. ACO-FL led most observed cases, but FLGA wins on some graphs."],
      ["#trdt-tabela-cmp-titulo", "ACO-FL, FLGA, and ILP on the random graphs"],
      ["#trdt-tabela-cmp-nota", "Excerpt of 9 of the 30 random graphs. The gap is computed over the better of the two metaheuristics. On g100-.5 and g225-.8 it is FLGA that comes out ahead, reaching the optimum on the latter."],
      ["#trdt-met-kicker", "Results and impact communicated"],
      ["#trdt-met-titulo", "The three metrics behind every claim."],
      ["#trdt-met-lead", "Runtime, fitness, and gap were defined before the experiments and applied to both algorithms and the exact model."],
      ["#trdt-met1-tag", "Criterion 1"],
      ["#trdt-met1-titulo", "Runtime"],
      ["#trdt-met2-tag", "Criterion 2"],
      ["#trdt-met2-titulo", "Fitness, the weight of the solution"],
      ["#trdt-met3-tag", "Criterion 3"],
      ["#trdt-met3-titulo", "Relative gap"],
      ["#trdt-met4-tag", "How it is computed"],
      ["#trdt-met4-titulo", "gap = (best − ILP) / ILP"],
      ["#trdt-met4-texto", "The numerator uses the better of the two metaheuristics."],
      ["#trdt-met-impacto-intro", "Research contributions:"],
      ["#trdt-met-impacto-1", "<strong>Corrected formulation:</strong> a counterexample demonstrating the published ILP flaw."],
      ["#trdt-met-impacto-2", "<strong>Implementation:</strong> genetic-algorithm and ant-colony metaheuristics."],
      ["#trdt-met-impacto-4", "<strong>Experimental selection:</strong> RVNS local search and H4 initial population compared under the same protocol."],
      ["#trdt-lim-kicker", "Limits of what was measured"],
      ["#trdt-lim-titulo", "What the numbers do not say."],
      ["#trdt-lim-item3", "<strong>One run per instance.</strong> The metaheuristics are stochastic, and the reported results do not come from multiple runs with confidence intervals, which rules out claiming small differences between the two algorithms."],
      ["#trdt-lim-item4", "<strong>Open work.</strong> Widening the hyperparameter search, testing other selection, crossover, mutation, and elitism strategies for the GA, evaluating other choice mechanisms for the ACO, and cutting runtime through implementation optimizations."],
      ["#trdt-cta-kicker", "Project context"],
      ["#trdt-cta-titulo", "Back to the overview of the problem."],
      [".case-cta .contact-actions a:nth-child(1)", "See the overview"],
      [".case-cta .contact-actions a:nth-child(2)", "Open on GitHub"],
      [".case-cta .contact-actions a:nth-child(3)", "Open thesis"],
      ["footer .text-link", "Back to portfolio"],
    ],
    attributes: [
      ["nav", "aria-label", "Main navigation"],
      [".brand", "aria-label", "Back to portfolio"],
      [".case-meta", "aria-label", "Topics on this page"],
      ["#ga .case-list", "aria-label", "Components of the genetic algorithm"],
      ["#aco .case-list", "aria-label", "Stages of the ant colony algorithm"],
      ["#experimentos .case-list", "aria-label", "Experimental protocol"],
      ["#metricas .case-list", "aria-label", "Impact communicated"],
      ["#limites .case-list", "aria-label", "Limitations of the study"],
    ],
  },
  "auxilio": {
    title: "Emergency Aid | Data Engineering — Israel Souza Ferreira",
    description: "Public-data ingestion, measured memory growth, and interpretation of controlled experiments.",
    content: [
      [".skip-link", "Skip to content"],
      ["footer .text-link", "Back to portfolio"],
    ],
    attributes: [
      ["nav", "aria-label", "Main navigation"],
      [".brand", "aria-label", "Home page"],
    ],
  },
  "auxilio-tecnico": {
    title: "Emergency Aid | Ingestion Experiments — Israel Souza Ferreira",
    description: "PostgreSQL ingestion baselines, RSS checkpoints, and limitations.",
    content: [
      [".skip-link", "Skip to content"],
      ["footer .text-link", "Back to portfolio"],
    ],
    attributes: [
      ["nav", "aria-label", "Main navigation"],
      [".brand", "aria-label", "Home page"],
    ],
  },
};

const inlineTranslations = [...document.querySelectorAll("[data-en]")].map((element) => ({
  element, pt: element.innerHTML, en: element.dataset.en,
}));

// Translate attributes independently from content, preserving nodes and listeners.
const inlineAttributeTranslations = [];
for (const attribute of ['aria-label', 'alt', 'title', 'placeholder']) {
  document.querySelectorAll(`[data-en-${attribute}]`).forEach((element) => {
    inlineAttributeTranslations.push({
      element, attribute, pt: element.getAttribute(attribute),
      en: element.getAttribute(`data-en-${attribute}`),
    });
  });
}

const originalContent = new Map();
const originalAttributes = new Map();
const pageTranslations = englishPages[page];

// Inline translations take precedence over legacy selector maps. Discard
// obsolete selectors and avoid replacing a parent that contains translated leaves.
if (pageTranslations) {
  pageTranslations.content = pageTranslations.content.filter(([selector]) => {
    const element = document.querySelector(selector);
    return element && !element.hasAttribute('data-en') && !element.querySelector('[data-en]');
  });
  pageTranslations.attributes = pageTranslations.attributes.filter(([selector, attribute]) => {
    return document.querySelector(selector)?.hasAttribute(attribute);
  });
}

pageTranslations?.content.forEach(([selector]) => {
  const element = document.querySelector(selector);
  if (element) originalContent.set(element, element.innerHTML);
});

pageTranslations?.attributes.forEach(([selector, attribute]) => {
  const element = document.querySelector(selector);
  if (element) originalAttributes.set(selector + ':' + attribute, element.getAttribute(attribute));
});

const originalTitle = document.title;
const descriptionMeta = document.querySelector('meta[name="description"]');
const originalDescription = descriptionMeta?.getAttribute('content');

let currentLanguage = 'pt';

function applyLanguage(language) {
  currentLanguage = language;
  root.lang = language === 'en' ? 'en' : 'pt-BR';

  pageTranslations?.content.forEach(([selector, english]) => {
    const element = document.querySelector(selector);
    if (!element) return;
    element.innerHTML = language === 'en' ? english : originalContent.get(element);
  });

  pageTranslations?.attributes.forEach(([selector, attribute, english]) => {
    const element = document.querySelector(selector);
    if (!element) return;
    const original = originalAttributes.get(selector + ':' + attribute);
    element.setAttribute(attribute, language === 'en' ? english : original);
  });

  inlineTranslations.forEach(({ element, pt, en }) => {
    element.innerHTML = language === 'en' ? en : pt;
  });

  inlineAttributeTranslations.forEach(({ element, attribute, pt, en }) => {
    if (language === 'pt' && pt === null) element.removeAttribute(attribute);
    else element.setAttribute(attribute, language === 'en' ? en : pt);
  });

  document.title = language === 'en' ? pageTranslations?.title || originalTitle : originalTitle;
  if (descriptionMeta) {
    descriptionMeta.setAttribute(
      'content',
      language === 'en' ? pageTranslations?.description || originalDescription : originalDescription
    );
  }

  const resumeFiles = language === 'en'
    ? {
        pdf: root.dataset.resumePdfEn || '/assets/israel-cv-ds-en.pdf',
        tex: '/assets/israel-cv-ds-en.tex',
        text: '/assets/israel-cv-ds-en.txt',
        download: 'Israel-Souza-Ferreira-Resume.pdf',
      }
    : {
        pdf: root.dataset.resumePdfPt || '/assets/israel-cv-ds-pt.pdf',
        tex: '/assets/israel-cv-ds-pt.tex',
        text: '/assets/israel-cv-ds-pt.txt',
        download: 'Israel-Souza-Ferreira-Curriculo.pdf',
      };

  document.querySelectorAll('[data-resume-action]').forEach((link) => {
    const action = link.dataset.resumeAction;

    if (action === 'text') {
      link.href = resumeFiles.text;
      link.setAttribute('download', '');
      return;
    }

    if (action === 'source') {
      link.href = resumeFiles.tex;
      link.setAttribute('download', '');
      link.removeAttribute('target');
      link.removeAttribute('rel');
      return;
    }

    link.href = resumeFiles.pdf;

    if (action === 'download') {
      link.setAttribute('download', resumeFiles.download);
      link.removeAttribute('target');
      link.removeAttribute('rel');
      return;
    }

    link.removeAttribute('download');
    link.setAttribute('target', '_blank');
    link.setAttribute('rel', 'noopener noreferrer');
  });

  languageCode.textContent = language === 'en' ? 'PT' : 'EN';
  languageName.textContent = interfaceText[language].languageName;
  const languageLabel = interfaceText[language].switchLanguage;
  languageToggle.setAttribute('aria-label', languageLabel);
  languageToggle.setAttribute('title', languageLabel);

  const menuIsOpen = navToggle.getAttribute('aria-expanded') === 'true';
  const menuLabel = menuIsOpen
    ? interfaceText[language].closeMenu
    : interfaceText[language].openMenu;
  navToggle.setAttribute('aria-label', menuLabel);
  navToggle.querySelector('.sr-only').textContent = menuLabel;

  try {
    localStorage.setItem('portfolio-language', language);
  } catch {
    // Language switching remains available when storage is unavailable.
  }
  document.dispatchEvent(new CustomEvent('portfolio:languagechange', { detail: { language } }));
}

// The URL defines the language so indexed pages and no-JS content agree.
applyLanguage(root.dataset.staticLanguage === 'en' ? 'en' : 'pt');

// Add visible column labels before narrow-screen tables are restyled as cards.
const responsiveTables = [...document.querySelectorAll('.case-table')];
const responsiveTableLabelsReady = responsiveTables.every((table) => {
  const headers = [...table.querySelectorAll('thead th')].map((cell) => cell.textContent.trim());
  if (!headers.length) return false;

  table.querySelectorAll('tbody tr').forEach((row) => {
    [...row.cells].forEach((cell) => {
      const label = headers[cell.cellIndex] || headers[0];
      if (cell.tagName === 'TD' && label) cell.dataset.label = label;
    });
  });

  return true;
});

if (responsiveTableLabelsReady && responsiveTables.length) {
  root.dataset.responsiveTables = 'true';
}

function setTheme(theme) {
  root.dataset.theme = theme;
  try {
    localStorage.setItem('portfolio-theme', theme);
  } catch {
    // O tema continua funcional quando o armazenamento está indisponível.
  }
  themeIcon.textContent = theme === 'dark' ? '☀' : '☾';
  const themeLabel = theme === 'dark'
    ? interfaceText[currentLanguage].lightTheme
    : interfaceText[currentLanguage].darkTheme;
  themeToggle.setAttribute('aria-label', themeLabel);
  themeToggle.setAttribute('title', themeLabel);
}

let savedTheme;
try {
  savedTheme = localStorage.getItem('portfolio-theme');
} catch {
  savedTheme = null;
}
const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
setTheme(savedTheme || (systemPrefersDark ? 'dark' : 'light'));

themeToggle.addEventListener('click', () => {
  setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
});

languageToggle.addEventListener('click', () => {
  trackPortfolioEvent('language_change', { language: currentLanguage === 'pt' ? 'en' : 'pt' });
});

function closeMenu() {
  navMenu.classList.remove('open');
  navToggle.setAttribute('aria-expanded', 'false');
  navToggle.setAttribute('aria-label', interfaceText[currentLanguage].openMenu);
  navToggle.querySelector('.sr-only').textContent = interfaceText[currentLanguage].openMenu;
}

navToggle.addEventListener('click', () => {
  const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
  navToggle.setAttribute('aria-expanded', String(!isOpen));
  navMenu.classList.toggle('open', !isOpen);
  const menuLabel = isOpen
    ? interfaceText[currentLanguage].openMenu
    : interfaceText[currentLanguage].closeMenu;
  navToggle.setAttribute('aria-label', menuLabel);
  navToggle.querySelector('.sr-only').textContent = menuLabel;
});

navMenu.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', closeMenu);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeMenu();
});

document.addEventListener('click', (event) => {
  if (!nav.contains(event.target)) closeMenu();
});

window.addEventListener('resize', () => {
  if (window.innerWidth > 820) closeMenu();
});

window.addEventListener(
  'scroll',
  () => header.classList.toggle('scrolled', window.scrollY > 12),
  { passive: true }
);

const navigationLinks = [...navMenu.querySelectorAll('a[href^="#"]')];
const sections = navigationLinks
  .map((link) => document.querySelector(link.getAttribute('href')))
  .filter(Boolean);

const sectionObserver = new IntersectionObserver(
  (entries) => {
    const visibleSection = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

    if (!visibleSection) return;

    navigationLinks.forEach((link) => {
      const isCurrent = link.getAttribute('href') === `#${visibleSection.target.id}`;
      link.setAttribute('aria-current', String(isCurrent));
    });
  },
  { rootMargin: '-20% 0px -65%', threshold: [0.1, 0.5] }
);

sections.forEach((section) => sectionObserver.observe(section));

document.querySelectorAll('.card-clickable').forEach((card) => {
  const primaryLink = card.querySelector('.card-primary-link');
  if (!primaryLink) return;

  card.addEventListener('click', (event) => {
    if (event.target.closest('a, button')) return;
    // Não navega quando o clique apenas encerra uma seleção de texto do card.
    if (window.getSelection()?.toString()) return;
    window.location.assign(primaryLink.href);
  });
});

year.textContent = new Date().getFullYear();

/* Mapa interativo da Dominação Romana Tripla — só existe na visão geral do projeto. */
const trdLab = document.querySelector('.trd-lab');

if (trdLab) {
  const trdOptimalWeight = 8;
  const trdLabelCycle = [0, 2, 3, 4];
  const trdOptimalSolution = { iberia: 4, constantinopla: 4 };

  const trdNeighbours = {
    britania: ['galia', 'iberia'],
    galia: ['britania', 'iberia', 'roma'],
    iberia: ['britania', 'galia', 'roma', 'africa'],
    roma: ['galia', 'iberia', 'africa', 'constantinopla', 'egito'],
    africa: ['iberia', 'roma', 'egito'],
    constantinopla: ['roma', 'asiamenor', 'egito'],
    asiamenor: ['constantinopla', 'egito'],
    egito: ['roma', 'africa', 'constantinopla', 'asiamenor'],
  };

  const trdRegionNames = {
    pt: {
      britania: 'Britânia',
      galia: 'Gália',
      iberia: 'Ibéria',
      roma: 'Roma',
      africa: 'África do Norte',
      constantinopla: 'Constantinopla',
      asiamenor: 'Ásia Menor',
      egito: 'Egito',
    },
    en: {
      britania: 'Britain',
      galia: 'Gaul',
      iberia: 'Iberia',
      roma: 'Rome',
      africa: 'North Africa',
      constantinopla: 'Constantinople',
      asiamenor: 'Asia Minor',
      egito: 'Egypt',
    },
  };

  const trdMessages = {
    pt: {
      empty: 'Mapa vazio: as oito regiões estão descobertas.',
      exposedOne: 'Uma região não reúne três legiões de defesa.',
      exposedMany: (total) => `${total} regiões não reúnem três legiões de defesa.`,
      optimal: 'Império protegido pelo custo mínimo. Não existe arranjo mais barato.',
      valid: (weight) => `Império protegido, mas por ${weight} legiões: o melhor arranjo custa ${trdOptimalWeight}.`,
      node: (name, value, exposed) => exposed
        ? `${name}: ${value} legiões, região desprotegida. Ative para alterar.`
        : `${name}: ${value} legiões. Ative para alterar.`,
    },
    en: {
      empty: 'Empty map: all eight regions are uncovered.',
      exposedOne: 'One region does not reach three legions of defence.',
      exposedMany: (total) => `${total} regions do not reach three legions of defence.`,
      optimal: 'The empire is protected at minimum cost. No cheaper arrangement exists.',
      valid: (weight) => `The empire is protected, but at ${weight} legions: the best arrangement costs ${trdOptimalWeight}.`,
      node: (name, value, exposed) => exposed
        ? `${name}: ${value} legions, region left exposed. Activate to change.`
        : `${name}: ${value} legions. Activate to change.`,
    },
  };

  const trdNodes = [...trdLab.querySelectorAll('.trd-node')];
  const trdStatus = trdLab.querySelector('#trd-status');
  const trdStatusText = trdLab.querySelector('#trd-status-text');
  const trdCost = trdLab.querySelector('#trd-score-custo');
  const trdLabels = {};

  trdNodes.forEach((node) => {
    const value = Number(node.querySelector('.trd-node-value').textContent) || 0;
    trdLabels[node.dataset.region] = value;
  });

  /* Defesa disponível em v: as tropas da própria região mais o que cada vizinho
     ativo pode enviar, já descontada a legião que ele precisa deixar em casa. */
  function trdDefence(region) {
    return trdNeighbours[region].reduce(
      (total, neighbour) => (trdLabels[neighbour] > 0 ? total + trdLabels[neighbour] - 1 : total),
      trdLabels[region]
    );
  }

  function trdRender() {
    const language = currentLanguage === 'en' ? 'en' : 'pt';
    const names = trdRegionNames[language];
    const messages = trdMessages[language];
    let weight = 0;
    let exposed = 0;

    trdNodes.forEach((node) => {
      const region = node.dataset.region;
      const value = trdLabels[region];
      const isExposed = trdDefence(region) < 3;

      weight += value;
      if (isExposed) exposed += 1;

      node.classList.toggle('is-troops', value > 0 && !isExposed);
      node.classList.toggle('is-exposed', isExposed);
      node.querySelector('.trd-node-value').textContent = String(value);
      node.querySelector('.trd-node-name').textContent = names[region];
      node.setAttribute('aria-label', messages.node(names[region], value, isExposed));
    });

    trdCost.textContent = String(weight);
    trdStatus.classList.toggle('is-exposed', exposed > 0);

    if (weight === 0) {
      trdStatusText.textContent = messages.empty;
    } else if (exposed === 1) {
      trdStatusText.textContent = messages.exposedOne;
    } else if (exposed > 1) {
      trdStatusText.textContent = messages.exposedMany(exposed);
    } else if (weight === trdOptimalWeight) {
      trdStatusText.textContent = messages.optimal;
    } else {
      trdStatusText.textContent = messages.valid(weight);
    }
  }

  function trdCycleRegion(region) {
    const next = (trdLabelCycle.indexOf(trdLabels[region]) + 1) % trdLabelCycle.length;
    trdLabels[region] = trdLabelCycle[next];
    trdRender();
  }

  trdNodes.forEach((node) => {
    node.addEventListener('click', () => trdCycleRegion(node.dataset.region));
    node.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      trdCycleRegion(node.dataset.region);
    });
  });

  trdLab.querySelectorAll('[data-trd-action]').forEach((button) => {
    button.addEventListener('click', () => {
      Object.keys(trdLabels).forEach((region) => {
        trdLabels[region] = button.dataset.trdAction === 'optimal'
          ? trdOptimalSolution[region] || 0
          : 0;
      });
      trdRender();
    });
  });

  document.addEventListener('portfolio:languagechange', trdRender);
  trdRender();
}

// Native disclosures remain usable without JavaScript. Deep links reveal their target.
function revealAnchor() {
  let target;
  try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); }
  catch { return; }
  if (!target) return;
  let ancestor = target;
  while (ancestor) {
    if (ancestor instanceof HTMLDetailsElement) ancestor.open = true;
    ancestor = ancestor.parentElement;
  }
  target.scrollIntoView({ block: 'start' });
}
window.addEventListener('hashchange', revealAnchor);
if (location.hash) requestAnimationFrame(revealAnchor);
