import { blogPosts, solutionPages } from "@/lib/seo-content";
import { BRAND_DESCRIPTION } from "@/lib/brand";

export const MCP_SERVER_NAME = "com.mikhmoai/website";
export const MCP_SERVER_VERSION = "1.0.0";
export const MCP_PROTOCOL_VERSION = "2025-06-18";
export const MCP_INSTRUCTIONS = "Informations et guides publics MikhmoAI, en lecture seule. Ces outils ne consultent aucune donnée client et n'appellent aucune API privée. Pour gérer un routeur, consultez les pages officielles et utilisez les canaux MikhmoAI prévus à cet effet.";

export const siteOverview = {
  name: "MikhmoAI",
  publisher: "Moailte Studio (J+Services)",
  description: BRAND_DESCRIPTION,
  website: "https://mikhmoai.com/",
  products: ["MikhmoAI", "MikhmonV8", "TiketMOMO", "Starlink monitoring"],
  contact: { email: "justemoailtepro@gmail.com", whatsapp: "https://wa.me/22941438405" },
};

export const publicMcpTools = [
  { name: "get_site_overview", title: "Présentation de MikhmoAI", description: "Retourne les informations officielles publiques sur MikhmoAI et ses produits.", inputSchema: { type: "object", properties: {}, additionalProperties: false } },
  { name: "list_downloads", title: "Téléchargements MikhmoAI", description: "Liste les pages et liens officiels de téléchargement.", inputSchema: { type: "object", properties: { platform: { type: "string", enum: ["android", "windows", "linux", "mac", "all"] } }, additionalProperties: false } },
  { name: "recommend_solution", title: "Trouver une solution", description: "Associe un besoin et du matériel à une solution publique MikhmoAI, sa page et une première étape.", inputSchema: { type: "object", properties: { need: { type: "string", minLength: 2, maxLength: 200 }, material: { type: "string", maxLength: 200 }, country: { type: "string", maxLength: 80 } }, required: ["need"], additionalProperties: false } },
  { name: "search_guides", title: "Rechercher des guides", description: "Recherche les articles publics MikhmoAI par titre, résumé et mots-clés.", inputSchema: { type: "object", properties: { query: { type: "string", minLength: 2, maxLength: 160 }, limit: { type: "integer", minimum: 1, maximum: 10 } }, required: ["query"], additionalProperties: false } },
  { name: "get_guide", title: "Lire un guide", description: "Retourne le contenu et l’adresse d’un guide public identifié par son slug.", inputSchema: { type: "object", properties: { slug: { type: "string", minLength: 1, maxLength: 120 } }, required: ["slug"], additionalProperties: false } },
  { name: "get_getting_started", title: "Premiers pas", description: "Présente les premières étapes publiques pour découvrir MikhmoAI et ses guides.", inputSchema: { type: "object", properties: {}, additionalProperties: false } },
] as const;

export type PublicToolInput = Record<string, unknown>;
export type PublicToolResult = { content: [{ type: "text"; text: string }]; isError?: boolean };

const textResult = (value: unknown): PublicToolResult => ({ content: [{ type: "text", text: JSON.stringify(value) }] });
const isString = (value: unknown, min: number, max: number): value is string => typeof value === "string" && value.trim().length >= min && value.length <= max;
const inputError = (message: string): PublicToolResult => ({ content: [{ type: "text", text: message }], isError: true });

function firstStep(page: (typeof solutionPages)[number]) {
  return page.sections[0]?.paragraphs[0] ?? page.intro;
}

export function executePublicTool(name: string, input: PublicToolInput): PublicToolResult {
  const allowedFields: Record<string, string[]> = {
    get_site_overview: [], list_downloads: ["platform"], recommend_solution: ["need", "material", "country"],
    search_guides: ["query", "limit"], get_guide: ["slug"], get_getting_started: [],
  };
  if (!allowedFields[name] || Object.keys(input).some((field) => !allowedFields[name].includes(field))) return inputError("Les champs fournis ne correspondent pas au schéma de cet outil.");
  if (name === "get_site_overview") return textResult(siteOverview);
  if (name === "list_downloads") {
    const downloads = [
      { platform: "android", name: "MikhmoAI Android", url: "https://mikhmoai.com/downloads#android" },
      { platform: "windows", name: "MikhmoAI Windows", url: "https://mikhmoai.com/downloads" },
      { platform: "linux", name: "MikhmoAI Linux", url: "https://mikhmoai.com/downloads" },
      { platform: "mac", name: "MikhmoAI Mac PWA", url: "https://app.mikhmo.tech" },
    ];
    const platform = input.platform ?? "all";
    if (typeof platform !== "string" || !["android", "windows", "linux", "mac", "all"].includes(platform)) return inputError("Le champ platform doit être android, windows, linux, mac ou all.");
    return textResult(downloads.filter((item) => platform === "all" || item.platform === platform));
  }
  if (name === "recommend_solution") {
    if (!isString(input.need, 2, 200) || (input.material !== undefined && !isString(input.material, 0, 200)) || (input.country !== undefined && !isString(input.country, 0, 80))) return inputError("need (2 à 200 caractères), material (200 max) et country (80 max) doivent être des textes valides.");
    const terms = `${input.need} ${input.material ?? ""} ${input.country ?? ""}`.toLocaleLowerCase("fr").split(/[^\p{L}\p{N}]+/u).filter((term) => term.length > 2);
    const ranked = solutionPages.map((page) => {
      const haystack = `${page.title} ${page.description} ${page.intro} ${page.keywords.join(" ")} ${page.sections.flatMap((section) => [...section.paragraphs, ...(section.bullets ?? [])]).join(" ")}`.toLocaleLowerCase("fr");
      return { page, score: terms.reduce((score, term) => score + (haystack.includes(term) ? 1 : 0), 0) };
    }).sort((a, b) => b.score - a.score);
    const page = ranked[0]?.page;
    if (!page || ranked[0].score === 0) return textResult({ found: false, message: "Aucune solution ne correspond clairement à ces mots. Consultez la liste officielle des solutions.", url: "https://mikhmoai.com/solutions" });
    return textResult({ found: true, need: input.need.trim(), material: typeof input.material === "string" ? input.material.trim() : null, country: typeof input.country === "string" ? input.country.trim() : null, solution: page.title, summary: page.description, url: `https://mikhmoai.com/solutions/${page.slug}`, firstStep: firstStep(page) });
  }
  if (name === "search_guides") {
    if (!isString(input.query, 2, 160) || (input.limit !== undefined && (!Number.isInteger(input.limit) || Number(input.limit) < 1 || Number(input.limit) > 10))) return inputError("query doit contenir 2 à 160 caractères et limit doit être un entier de 1 à 10.");
    const terms = input.query.toLocaleLowerCase("fr").split(/[^\p{L}\p{N}]+/u).filter((term) => term.length > 1);
    const results = blogPosts.map((post) => {
      const haystack = `${post.title} ${post.description} ${post.intro} ${post.keywords.join(" ")}`.toLocaleLowerCase("fr");
      const score = terms.reduce((total, term) => total + (haystack.includes(term) ? 1 : 0), 0);
      return { post, score };
    }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score).slice(0, typeof input.limit === "number" ? input.limit : 5);
    return textResult(results.map(({ post }) => ({ title: post.title, description: post.description, url: `https://mikhmoai.com/blog/${post.slug}` })));
  }
  if (name === "get_guide") {
    if (!isString(input.slug, 1, 120)) return inputError("slug doit être un texte de 1 à 120 caractères.");
    const post = blogPosts.find((item) => item.slug === input.slug);
    if (!post) return inputError("Guide inconnu. Utilisez search_guides pour trouver un guide public.");
    return textResult({ title: post.title, description: post.description, url: `https://mikhmoai.com/blog/${post.slug}`, publishedAt: post.publishedAt, updatedAt: post.updatedAt ?? post.publishedAt, intro: post.intro, sections: post.sections, faq: post.faq });
  }
  if (name === "get_getting_started") return textResult({ title: "Premiers pas avec MikhmoAI", steps: ["Découvrez les solutions et choisissez la page qui correspond à votre besoin.", "Lisez le guide associé à votre tâche avant de modifier le routeur.", "Consultez la page de téléchargement pour choisir la version adaptée à votre appareil."], links: [{ label: "Solutions MikroTik", url: "https://mikhmoai.com/solutions" }, { label: "Guides", url: "https://mikhmoai.com/blog" }, { label: "Téléchargements", url: "https://mikhmoai.com/downloads" }] });
  return inputError("Outil inconnu.");
}

export function renderLlmsFull(): string {
  const sections = blogPosts.map((post) => [
    `## ${post.title}`,
    `URL : https://mikhmoai.com/blog/${post.slug}`,
    `Publié le : ${post.publishedAt}`,
    post.description,
    post.intro,
    ...post.sections.flatMap((section) => [`### ${section.title}`, ...section.paragraphs, ...(section.bullets ?? []).map((item) => `- ${item}`)]),
    "### Questions fréquentes",
    ...post.faq.flatMap((item) => [`Q : ${item.question}`, `R : ${item.answer}`]),
  ].join("\n\n"));
  return [`# MikhmoAI — guides publics`, ``, `${BRAND_DESCRIPTION} Les pages ci-dessous reprennent le contenu publié sur mikhmoai.com.`, ``, ...sections].join("\n\n");
}
