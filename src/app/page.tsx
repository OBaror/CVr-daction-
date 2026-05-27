"use client";

import {
  type ComponentType,
  type Dispatch,
  type SetStateAction,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AlertTriangle,
  BarChart3,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronDown,
  Clipboard,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Gauge,
  Globe2,
  History,
  LayoutTemplate,
  Link2,
  Loader2,
  Mail,
  MessageSquareText,
  Printer,
  RefreshCcw,
  Rocket,
  Save,
  Search,
  Send,
  Sparkles,
  Target,
  Trash2,
  Wand2,
} from "lucide-react";

type Tone = "direct" | "premium" | "warm";
type Template = "modern" | "executive" | "ats";
type Language = "fr" | "en";
type OutputTab =
  | "analyse"
  | "canva"
  | "cv"
  | "lettre"
  | "entretien"
  | "postuler"
  | "historique"
  | "actions";

type Keyword = {
  term: string;
  count: number;
  category?: string;
  aliases?: string[];
};

type WorkspaceState = {
  role: string;
  company: string;
  location: string;
  channel: string;
  jobUrl: string;
  jobSourceName: string;
  canvaUrl: string;
  canvaDesignId: string;
  cvText: string;
  jobText: string;
  extraExperiences: string;
  experienceBank: string;
  catchAllNotes: string;
  tone: Tone;
  template: Template;
  language: Language;
  emphasizeAts: boolean;
  emphasizeInterview: boolean;
};

type Analysis = {
  score: number;
  atsScore: number;
  impactScore: number;
  interviewScore: number;
  matchedKeywords: Keyword[];
  missingKeywords: Keyword[];
  jobKeywords: Keyword[];
  cvKeywords: Keyword[];
  strengths: string[];
  risks: string[];
  recommendations: string[];
  keywordSuggestions: string[];
  sectionHealth: {
    summary: boolean;
    experience: boolean;
    skills: boolean;
    education: boolean;
    contact: boolean;
  };
};

type GeneratedContent = {
  candidateName: string;
  contactLine: string;
  headline: string;
  summary: string;
  skills: string[];
  highlightedFacts: string[];
  priorityBullets: string[];
  proofPoints: string[];
  canvaHeadline: string;
  canvaProfile: string;
  canvaSkillsText: string;
  canvaExperienceText: string;
  canvaUpdatePlan: string[];
  coverLetter: string;
  pitch: string;
  starStories: string[];
  questions: string[];
  applicationChecklist: string[];
  applicationSubject: string;
  applicationTrackerLine: string;
  applicationFollowUp: string;
  actionPlan: string[];
  outreachMessage: string;
};

type IconType = ComponentType<{ className?: string; strokeWidth?: number }>;

type JobImportStatus = {
  loading: boolean;
  message: string;
  error: string;
};

type ApplicationStatus = "ciblee" | "postulee" | "entretien" | "relancee" | "refusee" | "offre";

type ApplicationRecord = {
  id: string;
  role: string;
  company: string;
  location: string;
  channel: string;
  sourceName: string;
  jobUrl: string;
  jobText: string;
  score: number;
  atsScore: number;
  impactScore: number;
  interviewScore: number;
  status: ApplicationStatus;
  savedAtIso: string;
  followUpAtIso: string;
  trackerLine: string;
  nextStep: string;
  matchedKeywords: string[];
  missingKeywords: string[];
  letterPreview: string;
};

const STORAGE_KEY = "cv-redaction-workspace-v1";
const HISTORY_STORAGE_KEY = "cv-redaction-applications-v1";

const DEFAULT_STATE: WorkspaceState = {
  role: "",
  company: "",
  location: "",
  channel: "LinkedIn",
  jobUrl: "",
  jobSourceName: "",
  canvaUrl: "",
  canvaDesignId: "",
  cvText: "",
  jobText: "",
  extraExperiences: "",
  experienceBank: "",
  catchAllNotes: "",
  tone: "premium",
  template: "modern",
  language: "fr",
  emphasizeAts: true,
  emphasizeInterview: true,
};

const SAMPLE_CV = `Olivier Baror
Paris | olivier@example.com | +33 6 00 00 00 00 | linkedin.com/in/olivierbaror

Profil
Chef de projet digital et growth orienté acquisition, automatisation et pilotage de campagnes. Expérience en coordination d'équipes, analyse de données et amélioration de parcours candidats/clients.

Expérience
- Pilotage de campagnes d'acquisition multicanal avec suivi des KPI, reporting hebdomadaire et recommandations d'optimisation.
- Création de contenus, pages d'atterrissage et messages de prospection pour améliorer la conversion.
- Coordination avec équipes produit, design et partenaires externes pour livrer des projets digitaux dans les délais.
- Mise en place de tableaux de bord pour suivre pipeline, performance commerciale et priorités opérationnelles.

Compétences
Gestion de projet, marketing digital, analyse de données, CRM, automatisation, rédaction, SEO, communication, Notion, Excel, PowerPoint.

Formation
Licence / Master en commerce, marketing ou management.`;

const SAMPLE_JOB = `Nous recrutons un Growth Marketing Manager pour accélérer l'acquisition B2B.

Missions
- Construire et optimiser des campagnes LinkedIn, email et SEO.
- Analyser les performances, identifier les leviers de conversion et présenter les résultats.
- Collaborer avec sales, product et design pour améliorer le funnel.
- Produire des contenus, landing pages et séquences d'outreach.

Profil recherché
Expérience en growth, marketing digital, CRM, automation, data analysis, copywriting et pilotage de projets. Forte autonomie, sens business, rigueur analytique et excellente communication.`;

const SAMPLE_EXPERIENCE_BANK = `Projet CRM / Salesforce
- Nettoyage et déduplication de données pour améliorer la qualité du pipeline commercial.
- Coordination avec les équipes métier pour prioriser les règles de contrôle et les tableaux de suivi.

Projet reporting
- Construction de tableaux de bord Power BI pour suivre les KPI et identifier les leviers d'amélioration.
- Analyse des données avec Excel, SQL et Python pour produire des recommandations opérationnelles.`;

const SAMPLE_CATCH_ALL = `Infos en vrac à piocher :
- Mettre en avant l'autonomie, la rigueur analytique et la capacité à vulgariser.
- Préparer un exemple STAR sur la coordination entre équipes métier, data et sales.
- Chiffrer si possible : volume de données nettoyées, nombre de dashboards, délai de livraison, gain de temps.`;

const STOP_WORDS = new Set([
  "afin",
  "ainsi",
  "alors",
  "avec",
  "avoir",
  "aux",
  "bien",
  "chez",
  "comme",
  "dans",
  "des",
  "deux",
  "donc",
  "dont",
  "elle",
  "elles",
  "entre",
  "etre",
  "faire",
  "fait",
  "forte",
  "fort",
  "leur",
  "leurs",
  "mais",
  "mes",
  "mettre",
  "mis",
  "mon",
  "mission",
  "missions",
  "nous",
  "par",
  "pas",
  "plus",
  "poste",
  "pour",
  "profil",
  "que",
  "qui",
  "recrute",
  "recrutement",
  "recrutons",
  "recherche",
  "recherchons",
  "rejoindre",
  "responsable",
  "sans",
  "sein",
  "ses",
  "son",
  "sur",
  "travail",
  "tres",
  "une",
  "vous",
  "your",
  "with",
  "from",
  "that",
  "this",
  "will",
  "have",
  "work",
  "team",
  "role",
  "skills",
]);

const ACTION_VERBS = [
  "anime",
  "ameliore",
  "analyse",
  "automatise",
  "concois",
  "coordonne",
  "cree",
  "developpe",
  "deploie",
  "dirige",
  "encadre",
  "gere",
  "lance",
  "mesure",
  "optimise",
  "pilote",
  "structure",
  "supervise",
];

const BUSINESS_TERMS = [
  "acquisition",
  "automation",
  "crm",
  "data",
  "growth",
  "kpi",
  "marketing",
  "outreach",
  "reporting",
  "sales",
  "seo",
  "conversion",
  "funnel",
  "copywriting",
  "prospection",
  "analyse",
  "projet",
  "communication",
  "client",
  "produit",
  "design",
  "strategie",
  "performance",
];

const SKILL_KEYWORDS = [
  {
    term: "Power BI",
    aliases: ["power bi", "powerbi", "business intelligence", "bi"],
    category: "outil",
    weight: 5,
  },
  { term: "SQL", aliases: ["sql", "requete sql", "bases de donnees"], category: "outil", weight: 5 },
  { term: "DAX", aliases: ["dax"], category: "outil", weight: 4 },
  { term: "Python", aliases: ["python", "pandas", "matplotlib", "seaborn"], category: "outil", weight: 4 },
  { term: "Salesforce", aliases: ["salesforce", "crm salesforce"], category: "outil", weight: 4 },
  { term: "Excel", aliases: ["excel", "tableur", "tcd"], category: "outil", weight: 3 },
  { term: "Tableaux de bord", aliases: ["tableau de bord", "tableaux de bord", "dashboard", "dashboards"], category: "livrable", weight: 5 },
  { term: "Reporting", aliases: ["reporting", "rapport", "rapports", "kpi", "indicateurs"], category: "livrable", weight: 4 },
  { term: "Data analysis", aliases: ["data analysis", "analyse de donnees", "analyse data", "analytique"], category: "mission", weight: 5 },
  { term: "Data analyst", aliases: ["data analyst", "analyste data", "analyste donnees"], category: "poste", weight: 5 },
  { term: "Business analyst", aliases: ["business analyst", "analyse fonctionnelle", "besoin metier"], category: "poste", weight: 5 },
  { term: "PMO", aliases: ["pmo", "project management officer"], category: "poste", weight: 5 },
  { term: "Gestion de projet", aliases: ["gestion de projet", "pilotage projet", "chefferie de projet", "project management"], category: "mission", weight: 5 },
  { term: "Coordination", aliases: ["coordination", "coordonner", "parties prenantes", "stakeholders"], category: "soft skill", weight: 3 },
  { term: "Automatisation", aliases: ["automatisation", "automation", "automatiser", "workflow"], category: "mission", weight: 4 },
  { term: "Qualite des donnees", aliases: ["qualite des donnees", "data quality", "deduplication", "doublons"], category: "mission", weight: 4 },
  { term: "CRM", aliases: ["crm", "pipeline", "customer relationship"], category: "outil", weight: 4 },
  { term: "Agile", aliases: ["agile", "scrum", "sprint", "jira", "confluence"], category: "methode", weight: 3 },
  { term: "Cadrage", aliases: ["cadrage", "recueil du besoin", "specifications", "user stories"], category: "mission", weight: 4 },
  { term: "Communication", aliases: ["communication", "presentation", "synthese", "vulgarisation"], category: "soft skill", weight: 3 },
  { term: "Acquisition B2B", aliases: ["acquisition b2b", "growth b2b", "lead generation", "generation de leads"], category: "mission", weight: 5 },
  { term: "SEO", aliases: ["seo", "referencement naturel"], category: "canal", weight: 4 },
  { term: "LinkedIn Ads", aliases: ["linkedin ads", "campagnes linkedin", "linkedin"], category: "canal", weight: 3 },
  { term: "Emailing", aliases: ["emailing", "email marketing", "sequence email", "outreach email"], category: "canal", weight: 3 },
  { term: "Copywriting", aliases: ["copywriting", "redaction", "contenu", "landing page"], category: "mission", weight: 3 },
  { term: "Conversion", aliases: ["conversion", "funnel", "tunnel", "cro"], category: "mission", weight: 4 },
  { term: "Prospection", aliases: ["prospection", "outreach", "sales development", "sdr"], category: "mission", weight: 4 },
  { term: "Rigueur analytique", aliases: ["rigueur analytique", "rigueur", "analyse", "esprit analytique"], category: "soft skill", weight: 3 },
  { term: "Anglais", aliases: ["anglais", "english", "bilingue"], category: "langue", weight: 3 },
];

const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  ciblee: "Ciblée",
  postulee: "Postulée",
  entretien: "Entretien",
  relancee: "Relancée",
  refusee: "Refusée",
  offre: "Offre",
};

const APPLICATION_STATUS_STYLES: Record<ApplicationStatus, string> = {
  ciblee: "border-slate-200 bg-slate-50 text-slate-700",
  postulee: "border-blue-200 bg-blue-50 text-blue-800",
  entretien: "border-amber-200 bg-amber-50 text-amber-900",
  relancee: "border-violet-200 bg-violet-50 text-violet-800",
  refusee: "border-rose-200 bg-rose-50 text-rose-800",
  offre: "border-emerald-200 bg-emerald-50 text-emerald-800",
};

const TONE_LABELS: Record<Tone, string> = {
  direct: "Direct",
  premium: "Premium",
  warm: "Humain",
};

const TEMPLATE_LABELS: Record<Template, string> = {
  modern: "Canvas moderne",
  executive: "Executive",
  ats: "ATS sobre",
};

const LANGUAGE_LABELS: Record<Language, string> = {
  fr: "Français",
  en: "English",
};

const normalizeText = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, " ");

const titleCase = (value: string) =>
  value
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

function extractCanvaDesignId(url: string) {
  const designMatch = url.match(/canva\.com\/design\/([^/?#]+)/i);
  if (designMatch?.[1]) return designMatch[1];
  const shortlinkMatch = url.match(/canva\.link\/([^/?#]+)/i);
  if (shortlinkMatch?.[1]) return `short:${shortlinkMatch[1]}`;
  return "";
}

function canvaOpenUrl(state: WorkspaceState) {
  if (state.canvaUrl.trim()) return state.canvaUrl.trim();
  if (state.canvaDesignId && !state.canvaDesignId.startsWith("short:")) {
    return `https://www.canva.com/design/${state.canvaDesignId}/edit`;
  }
  return "https://www.canva.com/";
}

function tokenize(value: string) {
  return normalizeText(value)
    .split(/[^a-z0-9+#]+/i)
    .map((token) => token.trim())
    .filter((token) => token.length > 2 && !STOP_WORDS.has(token));
}

function normalizeKeywordKey(value: string) {
  return normalizeText(value).replace(/\s+/g, " ").trim();
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function textContainsTerm(normalizedText: string, term: string) {
  const normalizedTerm = normalizeKeywordKey(term);
  if (!normalizedTerm) return false;

  if (normalizedTerm.includes(" ")) return normalizedText.includes(normalizedTerm);

  return new RegExp(`(^|[^a-z0-9+#])${escapeRegExp(normalizedTerm)}([^a-z0-9+#]|$)`).test(
    normalizedText,
  );
}

function keywordAliases(term: string) {
  const normalizedTerm = normalizeKeywordKey(term);
  const configured = SKILL_KEYWORDS.find(
    (keyword) => normalizeKeywordKey(keyword.term) === normalizedTerm,
  );
  return configured ? configured.aliases : [term];
}

function keywordMatchesText(keyword: Keyword, normalizedText: string) {
  const aliases = keyword.aliases?.length ? keyword.aliases : keywordAliases(keyword.term);
  return aliases.some((alias) => textContainsTerm(normalizedText, alias));
}

function extractKeywords(value: string, limit = 26): Keyword[] {
  const counts = new Map<string, Keyword>();
  const tokens = tokenize(value);
  const normalizedValue = normalizeKeywordKey(value);

  const addKeyword = (
    term: string,
    amount: number,
    category?: string,
    aliases?: string[],
  ) => {
    const key = normalizeKeywordKey(term);
    if (!key || STOP_WORDS.has(key)) return;
    const current = counts.get(key);
    counts.set(key, {
      term: current?.term ?? term,
      count: (current?.count ?? 0) + amount,
      category: current?.category ?? category,
      aliases: current?.aliases ?? aliases,
    });
  };

  SKILL_KEYWORDS.forEach((keyword) => {
    const hits = keyword.aliases.filter((alias) => textContainsTerm(normalizedValue, alias));
    if (!hits.length) return;
    addKeyword(keyword.term, keyword.weight + hits.length, keyword.category, keyword.aliases);
  });

  tokens.forEach((token) => {
    const normalized =
      token.endsWith("s") && token.length > 4 ? token.slice(0, -1) : token;
    if (normalized.length > 3) addKeyword(normalized, 1);
  });

  BUSINESS_TERMS.forEach((term) => {
    if (textContainsTerm(normalizedValue, term)) {
      addKeyword(term, 2, "business");
    }
  });

  return [...counts.values()]
    .filter((keyword) => keyword.category || keyword.count > 1 || keyword.term.length > 5)
    .sort((a, b) => b.count - a.count || a.term.localeCompare(b.term))
    .slice(0, limit);
}

function hasAny(value: string, words: string[]) {
  const normalized = normalizeText(value);
  return words.some((word) => normalized.includes(word));
}

function candidateSourceText(state: WorkspaceState) {
  return [
    state.cvText,
    state.extraExperiences,
    state.experienceBank,
    state.catchAllNotes,
  ]
    .filter(Boolean)
    .join("\n");
}

function analyzeInputs(state: WorkspaceState): Analysis {
  const jobKeywords = extractKeywords(state.jobText, 30);
  const candidateSource = candidateSourceText(state);
  const cvKeywords = extractKeywords(candidateSource, 30);
  const normalizedCv = normalizeKeywordKey(candidateSource);
  const matchedKeywords = jobKeywords.filter((keyword) =>
    keywordMatchesText(keyword, normalizedCv),
  );
  const missingKeywords = jobKeywords.filter(
    (keyword) => !keywordMatchesText(keyword, normalizedCv),
  );
  const totalKeywordWeight = jobKeywords.reduce(
    (total, keyword) => total + Math.max(keyword.count, 1),
    0,
  );
  const matchedKeywordWeight = matchedKeywords.reduce(
    (total, keyword) => total + Math.max(keyword.count, 1),
    0,
  );
  const matchRatio = totalKeywordWeight
    ? matchedKeywordWeight / totalKeywordWeight
    : 0;
  const metricsCount = (
    candidateSource.match(
      /(\d+%|\d+\s?(k|m|ans|mois|jours|clients|projets|€|eur)|x\d+)/gi,
    ) ?? []
  ).length;
  const actionVerbCount = ACTION_VERBS.filter((verb) =>
    normalizedCv.includes(verb),
  ).length;
  const sectionHealth = {
    summary: hasAny(state.cvText, ["profil", "resume", "summary"]),
    experience: hasAny(candidateSource, ["experience", "expérience", "mission", "projet"]),
    skills: hasAny(candidateSource, ["competence", "compétence", "skills", "outil"]),
    education: hasAny(state.cvText, ["formation", "education", "diplome"]),
    contact:
      /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(state.cvText) ||
      /(\+33|0)[1-9](?:[\s.-]?\d{2}){4}/.test(state.cvText),
  };
  const structureScore =
    Object.values(sectionHealth).filter(Boolean).length /
    Object.values(sectionHealth).length;
  const lengthScore = Math.min(tokenize(candidateSource).length / 420, 1);
  const impactScore = Math.round(
    Math.min(100, metricsCount * 14 + actionVerbCount * 7 + lengthScore * 18),
  );
  const atsScore = Math.round(matchRatio * 65 + structureScore * 25 + 10);
  const interviewScore = Math.round(
    Math.min(100, matchRatio * 45 + Math.min(metricsCount, 5) * 7 + 30),
  );
  const score = Math.round(atsScore * 0.48 + impactScore * 0.27 + interviewScore * 0.25);

  const strengths = [
    matchedKeywords.length
      ? `${matchedKeywords.length} mots-clés déjà alignés avec la fiche.`
      : "Le socle CV est prêt à être enrichi avec les mots-clés de l'offre.",
    metricsCount
      ? `${metricsCount} preuve(s) chiffrée(s) repérée(s).`
      : "Des résultats chiffrés peuvent nettement renforcer le dossier.",
    actionVerbCount
      ? "Les verbes d'action donnent déjà du mouvement au parcours."
      : "Les expériences gagneront à commencer par des verbes d'action.",
  ];

  const risks = [
    missingKeywords.length
      ? `Termes à intégrer si réels : ${missingKeywords
          .slice(0, 5)
          .map((keyword) => keyword.term)
          .join(", ")}.`
      : "Très peu de mots-clés critiques manquent au dossier.",
    sectionHealth.contact
      ? "Les coordonnées sont repérables."
      : "Coordonnées peu visibles : ajoute email, téléphone et LinkedIn.",
    metricsCount < 2
      ? "Le CV manque de preuves chiffrées pour convaincre vite."
      : "Le niveau de preuve est correct pour préparer l'entretien.",
  ];

  const recommendations = [
    "Reprendre l'intitulé exact du poste dans le titre du CV.",
    "Remonter les expériences qui prouvent les missions principales de l'offre.",
    "Ajouter 2 à 4 chiffres vérifiables : volume, délai, budget, taux ou résultat.",
    "Préparer une histoire STAR pour chaque mission importante.",
  ];

  if (missingKeywords.length) {
    recommendations.unshift(
      `Insérer naturellement ${missingKeywords
        .slice(0, 4)
        .map((keyword) => keyword.term)
        .join(", ")} si cela correspond à ton expérience.`,
    );
  }

  const topMatched = matchedKeywords
    .slice(0, 5)
    .map((keyword) => keyword.term)
    .join(", ");
  const topMissing = missingKeywords
    .slice(0, 5)
    .map((keyword) => keyword.term)
    .join(", ");
  const keywordSuggestions = [
    topMatched
      ? `Garde ces mots visibles dans le haut du CV : ${topMatched}.`
      : "Commence par reprendre 3 mots précis de l'offre dans le titre, le profil ou les compétences.",
    topMissing
      ? `Ajoute uniquement si c'est vrai : ${topMissing}. Place-les dans une réalisation, pas seulement dans une liste.`
      : "Les mots importants de l'offre sont bien couverts : concentre-toi sur les preuves et les chiffres.",
    "Transforme chaque mot-clé critique en preuve : contexte, outil utilisé, action menée, résultat obtenu.",
  ];

  return {
    score: Math.max(0, Math.min(100, score)),
    atsScore: Math.max(0, Math.min(100, atsScore)),
    impactScore: Math.max(0, Math.min(100, impactScore)),
    interviewScore: Math.max(0, Math.min(100, interviewScore)),
    matchedKeywords,
    missingKeywords,
    jobKeywords,
    cvKeywords,
    strengths,
    risks,
    recommendations,
    keywordSuggestions,
    sectionHealth,
  };
}

function inferRole(state: WorkspaceState, jobKeywords: Keyword[]) {
  if (state.role.trim()) return state.role.trim();
  const firstLine = state.jobText
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line.length > 8 && line.length < 90);

  if (firstLine) {
    const cleaned = firstLine
      .replace(/nous recrutons un(e)?/i, "")
      .replace(/nous recherchons un(e)?/i, "")
      .replace(/recherche/i, "")
      .trim();
    return cleaned || "poste ciblé";
  }

  return jobKeywords[0] ? titleCase(jobKeywords[0].term) : "poste ciblé";
}

function extractCandidateName(cvText: string) {
  const firstUsefulLine =
    cvText
      .split("\n")
      .map((line) => line.trim())
      .find(
        (line) =>
          line.length > 1 &&
          line.length < 60 &&
          !line.includes("@") &&
          !/\d{2,}/.test(line),
      ) ?? "";

  return firstUsefulLine || "Votre nom";
}

function extractContactLine(cvText: string) {
  const email = cvText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0];
  const phone = cvText.match(/(\+33|0)[1-9](?:[\s.-]?\d{2}){4}/)?.[0];
  const link = cvText.match(/(linkedin\.com\/[^\s|]+|github\.com\/[^\s|]+)/i)?.[0];
  return [phone, email, link].filter(Boolean).join(" | ") || "Téléphone | email | LinkedIn";
}

function extractBullets(source: string) {
  const bulletLines = source
    .split("\n")
    .map((line) =>
      line
        .trim()
        .replace(/^[-*•]\s?/, "")
        .replace(/^\d+[.)]\s?/, ""),
    )
    .filter(
      (line) =>
        line.length > 28 &&
        !/^(profil|formation|compétences|competences|experience|expérience|projet|projets|infos en vrac)$/i.test(
          line,
        ),
    );

  if (bulletLines.length) return bulletLines.slice(0, 18);

  return source
    .split(/[.!?]\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 48)
    .slice(0, 12);
}

function rankBullets(
  bullets: string[],
  jobKeywords: Keyword[],
  matchedKeywords: Keyword[],
) {
  const fallbackKeywords = matchedKeywords.length ? matchedKeywords : jobKeywords;
  return bullets
    .map((bullet) => {
      const normalized = normalizeKeywordKey(bullet);
      const score = fallbackKeywords.reduce(
        (total, keyword) =>
          total + (keywordMatchesText(keyword, normalized) ? keyword.count : 0),
        0,
      );
      return { bullet, score };
    })
    .sort((a, b) => b.score - a.score)
    .map(({ bullet }) => bullet);
}

function cleanProof(value: string) {
  return value
    .replace(/^Contribution à\s+/i, "")
    .replace(/\s*Résultat à chiffrer avant envoi\.?/i, "")
    .replace(/\.$/, "")
    .trim();
}

function lowerFirst(value: string) {
  const cleaned = cleanProof(value);
  return cleaned ? cleaned.charAt(0).toLowerCase() + cleaned.slice(1) : cleaned;
}

function humanList(items: string[]) {
  const cleaned = items.filter(Boolean);
  if (cleaned.length <= 1) return cleaned.join("");
  return `${cleaned.slice(0, -1).join(", ")} et ${cleaned[cleaned.length - 1]}`;
}

function createGeneratedContent(
  state: WorkspaceState,
  analysis: Analysis,
): GeneratedContent {
  const role = inferRole(state, analysis.jobKeywords);
  const company = state.company.trim() || "votre entreprise";
  const candidateName = extractCandidateName(state.cvText);
  const contactLine = extractContactLine(state.cvText);
  const candidateSource = candidateSourceText(state);
  const rankedBullets = rankBullets(
    extractBullets(candidateSource),
    analysis.jobKeywords,
    analysis.matchedKeywords,
  );
  const topKeywords = [
    ...analysis.matchedKeywords,
    ...(state.emphasizeAts ? analysis.missingKeywords.slice(0, 4) : []),
  ]
    .map((keyword) => keyword.term)
    .filter((term, index, list) => list.indexOf(term) === index)
    .slice(0, 10);
  const firstProof =
    rankedBullets[0] ??
    "une expérience directement reliée aux priorités du poste";
  const secondProof =
    rankedBullets[1] ??
    "une capacité à structurer, exécuter et mesurer les résultats";
  const firstProofSentence = lowerFirst(firstProof);
  const secondProofSentence = lowerFirst(secondProof);
  const companyFocus =
    analysis.jobKeywords
      .filter((keyword) => keyword.category && keyword.category !== "soft skill")
      .slice(0, 3)
      .map((keyword) => keyword.term)
      .join(", ") || "vos priorités opérationnelles";
  const toneIntro: Record<Tone, string> = {
    direct: "Profil opérationnel",
    premium: "Profil structuré et orienté impact",
    warm: "Profil engagé, fiable et orienté terrain",
  };
  const languageIsEnglish = state.language === "en";

  const summary = languageIsEnglish
    ? `${toneIntro[state.tone]} for ${role}, combining ${topKeywords
        .slice(0, 4)
        .join(", ") || "relevant business skills"} with concrete delivery habits. The application should lead with proof around ${firstProof.toLowerCase()} and connect it clearly to ${company}'s priorities.`
    : `${toneIntro[state.tone]} pour ${role}, combinant ${topKeywords
        .slice(0, 4)
        .join(", ") || "les compétences clés du poste"} avec une logique de résultats. Le dossier doit ouvrir sur ${firstProof.toLowerCase()} et relier cette preuve aux priorités de ${company}.`;

  const prioritySource = rankedBullets.length
    ? rankedBullets.slice(0, 5)
    : ["Ajoute une expérience concrète dans la réserve pour générer une preuve ciblée."];
  const priorityBullets = prioritySource.map((bullet) => {
    const hasMetric = /(\d+%|\d+\s?(k|m|ans|mois|jours|clients|projets|€|eur)|x\d+)/i.test(
      bullet,
    );
    const startsWithVerb = ACTION_VERBS.some((verb) =>
      normalizeText(bullet).startsWith(verb),
    );
    const prefix = startsWithVerb ? "" : "Contribution à ";
    const metricHint = hasMetric ? "" : " Résultat à chiffrer avant envoi.";
    return `${prefix}${bullet.replace(/\.$/, "")}.${metricHint}`.trim();
  });
  const highlightedFacts = rankedBullets.length
    ? rankedBullets.slice(0, 6)
    : [
        "Ajoute ici tes projets, chiffres, outils et situations d'entretien pour que le studio pioche les meilleurs arguments.",
      ];

  const proofPoints = [
    `Correspondance ATS : ${analysis.matchedKeywords.length}/${Math.max(
      analysis.jobKeywords.length,
      1,
    )} mots-clés prioritaires.`,
    analysis.impactScore >= 60
      ? "Le CV contient déjà des preuves d'impact exploitables."
      : "Ajouter des chiffres rendra la candidature plus défendable.",
    analysis.interviewScore >= 65
      ? "Le récit d'entretien peut s'appuyer sur plusieurs expériences fortes."
      : "Préparer des exemples STAR évitera une réponse trop générale.",
  ];

  const skills = topKeywords.length
    ? topKeywords.map((term) => titleCase(term))
    : ["Gestion de projet", "Analyse", "Communication", "Priorisation"];

  const headline = languageIsEnglish
    ? `${role} | Impact-driven profile | ${skills.slice(0, 3).join(" · ")}`
    : `${role} | Profil orienté impact | ${skills.slice(0, 3).join(" · ")}`;

  const canvaHeadline = languageIsEnglish
    ? `${role} | Data, project delivery and business impact`
    : `${role} | Data, pilotage projet et impact métier`;
  const canvaProfile = languageIsEnglish
    ? summary
    : `${summary} À faire ressortir dans Canva : les preuves Data/BI, les outils réellement maîtrisés et les résultats mesurables liés à l'offre.`;
  const canvaSkillsText = skills.slice(0, 10).join(" | ");
  const canvaExperienceText = priorityBullets
    .slice(0, 4)
    .map((bullet) => `- ${bullet}`)
    .join("\n");
  const canvaUpdatePlan = [
    `Remplacer le titre Canva par : ${canvaHeadline}`,
    "Mettre le profil en haut avec 3 lignes maximum et les mots-clés de la fiche.",
    `Remonter ces compétences : ${canvaSkillsText}`,
    "Placer l'expérience la plus proche du poste avant les projets moins pertinents.",
    "Ajouter des chiffres vérifiables sur Power BI, SQL, qualité de données, projet SI ou automatisation.",
    "Réduire les blocs moins reliés à l'offre pour garder une page lisible.",
  ];

  const coverLetter = languageIsEnglish
    ? `Dear Hiring Team,

I am applying for the ${role} position at ${company} because the role seems to require someone who can understand priorities quickly, turn them into concrete work, and keep the impact visible. That is exactly the kind of environment where I can be useful.

The closest proof in my background is ${firstProofSentence}. I have also worked on ${secondProofSentence}, which would help me contribute quickly on ${humanList(
        skills.slice(0, 4),
      )}.

What interests me most is the mix of ${companyFocus} and execution. I like roles where analysis is not only produced, but used to make better decisions and move projects forward.

I would be glad to discuss your current priorities and show you how my experience could support the team from the first weeks.

Best regards,
${candidateName}`
    : `${state.tone === "premium" ? "Madame, Monsieur," : "Bonjour,"}

Je candidate au poste de ${role} chez ${company}, parce que votre annonce semble chercher un profil capable de comprendre rapidement les priorités, de les transformer en actions concrètes et d'en rendre l'impact lisible. C'est précisément le type de rôle dans lequel je peux être utile.

Dans mon parcours, l'exemple le plus proche est ${firstProofSentence}. J'ai aussi travaillé sur ${secondProofSentence}, ce qui me permettrait de contribuer rapidement sur ${humanList(
        skills.slice(0, 4),
      )}.

Ce qui m'intéresse particulièrement, c'est le mélange entre ${companyFocus} et exécution terrain. J'aime les environnements où l'analyse sert vraiment à décider, prioriser et faire avancer les projets.

Je serais ravi d'échanger avec vous pour mieux comprendre vos priorités actuelles et vous montrer comment mon expérience peut aider l'équipe dès les premières semaines.

${state.tone === "direct" ? "Bien à vous," : "Cordialement,"}
${candidateName}`;

  const pitch = languageIsEnglish
    ? `In 60 seconds: I am targeting ${role} roles because my strongest value is turning ambiguous priorities into measurable execution. In my background, the most relevant proof is ${firstProof.toLowerCase()}. For ${company}, I would focus first on the missions that combine ${skills
        .slice(0, 3)
        .join(", ")} and clear reporting.`
    : `En 60 secondes : je vise un poste de ${role} parce que ma valeur principale est de transformer des priorités parfois larges en actions mesurables. La preuve la plus proche de votre besoin est ${firstProof.toLowerCase()}. Chez ${company}, je concentrerais d'abord mon énergie sur les missions qui combinent ${skills
        .slice(0, 3)
        .join(", ")} et suivi clair des résultats.`;

  const starStories = [
    `Situation : un enjeu proche de ${skills[0] ?? "la mission principale"}. Tâche : clarifier l'objectif. Action : reprendre ${firstProof.toLowerCase()}. Résultat : ajouter le chiffre exact avant entretien.`,
    `Situation : coordination ou livraison sous contrainte. Tâche : sécuriser le délai. Action : ${secondProof}. Résultat : préparer un indicateur concret.`,
    `Situation : optimisation d'un processus. Tâche : améliorer la performance. Action : relier ton expérience à ${skills[1] ?? "l'analyse"}. Résultat : citer le gain obtenu.`,
  ];

  const questions = [
    `Quels sont les 2 indicateurs les plus importants pour réussir sur ce poste de ${role} ?`,
    "Qu'est-ce qui distingue un bon profil d'un excellent profil dans votre équipe ?",
    "Quels projets devront produire un résultat visible dans les 90 premiers jours ?",
    "Avec quelles équipes la personne recrutée collaborera-t-elle le plus souvent ?",
  ];

  const actionPlan = [
    "Mettre le titre du CV au même niveau de vocabulaire que l'offre.",
    "Déplacer les 3 expériences les plus alignées dans le premier tiers du CV.",
    "Transformer chaque mission prioritaire en preuve : action, outil, résultat.",
    `Adapter le message de candidature au canal ${state.channel || "choisi"}.`,
  ];

  if (state.emphasizeAts) {
    actionPlan.splice(
      2,
      0,
      "Ajouter les mots-clés manquants uniquement quand ils correspondent à une expérience réelle.",
    );
  }

  if (state.emphasizeInterview) {
    actionPlan.splice(
      4,
      0,
      "Préparer un pitch 60 secondes et 3 histoires STAR avant l'entretien.",
    );
  }

  const sourceLabel =
    state.jobSourceName || state.channel || (state.jobUrl ? "lien d'offre" : "source");
  const applicationSubject = `Candidature - ${role} - ${candidateName}`;
  const applicationTrackerLine = [
    company,
    role,
    `score ${analysis.score}/100`,
    sourceLabel,
    new Date().toLocaleDateString("fr-FR"),
    "relance J+7",
  ].join(" | ");
  const applicationChecklist = [
    "Importer l'offre depuis son lien ou coller le texte complet si le site bloque l'accès.",
    "Vérifier que le titre du CV reprend l'intitulé exact du poste.",
    "Copier le patch Canva puis remplacer le profil, les compétences et les expériences prioritaires.",
    "Exporter un PDF depuis Canva avec un nom clair : Nom-Prénom-Poste.pdf.",
    "Copier la lettre ou le message court, puis personnaliser la première phrase avec un détail de l'entreprise.",
    "Noter la candidature dans le tracker et programmer une relance à J+7.",
  ];
  const applicationFollowUp = `Bonjour, je me permets de revenir vers vous concernant ma candidature au poste de ${role}. Je reste très intéressé par ${company} et disponible pour échanger sur la façon dont mon profil peut contribuer à vos priorités.`;

  const outreachMessage = languageIsEnglish
    ? `Hello, I have just applied for the ${role} position at ${company}. What caught my attention is the focus on ${companyFocus}; my background connects well with ${humanList(
        skills.slice(0, 3),
      )}. I would be happy to discuss how I could help on the team's current priorities.`
    : `Bonjour, je viens de candidater au poste de ${role} chez ${company}. Ce qui m'a accroché, c'est l'accent mis sur ${companyFocus}; mon parcours se relie surtout à ${humanList(
        skills.slice(0, 3),
      )}. Je serais ravi d'échanger si mon profil peut répondre à vos priorités du moment.`;

  return {
    candidateName,
    contactLine,
    headline,
    summary,
    skills,
    highlightedFacts,
    priorityBullets,
    proofPoints,
    canvaHeadline,
    canvaProfile,
    canvaSkillsText,
    canvaExperienceText,
    canvaUpdatePlan,
    coverLetter,
    pitch,
    starStories: state.emphasizeInterview ? starStories : starStories.slice(0, 1),
    questions: state.emphasizeInterview ? questions : questions.slice(0, 2),
    applicationChecklist,
    applicationSubject,
    applicationTrackerLine,
    applicationFollowUp,
    actionPlan,
    outreachMessage,
  };
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 8,
) {
  const words = text.split(/\s+/);
  let line = "";
  let currentY = y;
  let lines = 0;

  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = word;
      currentY += lineHeight;
      lines += 1;
      if (lines >= maxLines) return currentY;
    } else {
      line = testLine;
    }
  }

  if (line && lines < maxLines) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }

  return currentY;
}

function drawResumeCanvas(
  canvas: HTMLCanvasElement | null,
  generated: GeneratedContent,
  analysis: Analysis,
  template: Template,
) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const palette = {
    modern: {
      accent: "#2563eb",
      secondary: "#0f766e",
      ink: "#111827",
      muted: "#475569",
      soft: "#eef6ff",
      line: "#d7dee8",
    },
    executive: {
      accent: "#1f3a5f",
      secondary: "#a16207",
      ink: "#111827",
      muted: "#4b5563",
      soft: "#f8f4ec",
      line: "#ded6c6",
    },
    ats: {
      accent: "#0f766e",
      secondary: "#334155",
      ink: "#111827",
      muted: "#475569",
      soft: "#f7faf9",
      line: "#d9e3df",
    },
  }[template];

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = palette.soft;
  ctx.fillRect(0, 0, canvas.width, 172);
  ctx.fillStyle = palette.accent;
  ctx.fillRect(0, 0, 14, canvas.height);
  ctx.fillStyle = palette.secondary;
  ctx.fillRect(56, 132, 210, 5);

  ctx.fillStyle = palette.ink;
  ctx.font = "700 34px Geist, Arial, sans-serif";
  ctx.fillText(generated.candidateName, 56, 70);
  ctx.font = "600 17px Geist, Arial, sans-serif";
  drawWrappedText(ctx, generated.headline, 56, 105, 650, 22, 2);
  ctx.fillStyle = palette.muted;
  ctx.font = "400 13px Geist, Arial, sans-serif";
  drawWrappedText(ctx, generated.contactLine, 56, 150, 650, 18, 2);

  let y = 220;
  const section = (title: string) => {
    ctx.fillStyle = palette.accent;
    ctx.font = "700 15px Geist, Arial, sans-serif";
    ctx.fillText(title.toUpperCase(), 56, y);
    ctx.strokeStyle = palette.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(56, y + 12);
    ctx.lineTo(738, y + 12);
    ctx.stroke();
    y += 38;
  };

  section("Profil ciblé");
  ctx.fillStyle = palette.ink;
  ctx.font = "400 16px Geist, Arial, sans-serif";
  y = drawWrappedText(ctx, generated.summary, 56, y, 675, 23, 5) + 20;

  section("Compétences alignées");
  ctx.font = "600 13px Geist, Arial, sans-serif";
  let chipX = 56;
  let chipY = y;
  generated.skills.slice(0, 10).forEach((skill) => {
    const width = Math.min(ctx.measureText(skill).width + 22, 170);
    if (chipX + width > 730) {
      chipX = 56;
      chipY += 34;
    }
    ctx.fillStyle = palette.soft;
    ctx.strokeStyle = palette.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(chipX, chipY - 18, width, 25, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = palette.secondary;
    ctx.fillText(skill, chipX + 11, chipY);
    chipX += width + 10;
  });
  y = chipY + 48;

  section("Expériences prioritaires");
  ctx.font = "400 15px Geist, Arial, sans-serif";
  ctx.fillStyle = palette.ink;
  generated.priorityBullets.slice(0, 4).forEach((bullet) => {
    ctx.fillStyle = palette.secondary;
    ctx.fillText("•", 58, y);
    ctx.fillStyle = palette.ink;
    y = drawWrappedText(ctx, bullet, 78, y, 646, 22, 3) + 10;
  });

  section("Preuves et vigilance");
  ctx.font = "400 14px Geist, Arial, sans-serif";
  generated.proofPoints.slice(0, 3).forEach((proof) => {
    ctx.fillStyle = palette.secondary;
    ctx.fillText("✓", 58, y);
    ctx.fillStyle = palette.ink;
    y = drawWrappedText(ctx, proof, 78, y, 646, 21, 2) + 8;
  });

  ctx.fillStyle = palette.soft;
  ctx.fillRect(56, 1012, 682, 54);
  ctx.fillStyle = palette.accent;
  ctx.font = "700 18px Geist, Arial, sans-serif";
  ctx.fillText(`Score dossier : ${analysis.score}/100`, 76, 1046);
  ctx.fillStyle = palette.muted;
  ctx.font = "400 12px Geist, Arial, sans-serif";
  ctx.fillText("Canvas généré depuis le CV existant et la fiche de poste.", 570, 1046);
}

function useWorkspaceState() {
  const [savedAt, setSavedAt] = useState("");
  const [state, setRawState] = useState<WorkspaceState>(() => {
    if (typeof window === "undefined") return DEFAULT_STATE;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    try {
      return { ...DEFAULT_STATE, ...JSON.parse(raw) };
    } catch {
      return DEFAULT_STATE;
    }
  });

  const setState: Dispatch<SetStateAction<WorkspaceState>> = (action) => {
    const savedTime = new Date().toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    });
    setSavedAt(savedTime);
    setRawState((current) => {
      const next =
        typeof action === "function"
          ? (action as (currentState: WorkspaceState) => WorkspaceState)(current)
          : action;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
      return next;
    });
  };

  return { state, setState, savedAt };
}

function createRecordId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `application-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function addDaysIso(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next.toISOString();
}

function formatShortDate(iso: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function applicationDecision(score: number) {
  if (score >= 70) return "Candidature prioritaire : postuler après ajustement Canva.";
  if (score >= 50) return "Candidature possible : renforcer les mots-clés et preuves avant envoi.";
  return "Candidature risquée : adapter fortement le CV ou choisir une offre plus alignée.";
}

function createApplicationRecord(
  state: WorkspaceState,
  analysis: Analysis,
  generated: GeneratedContent,
  status: ApplicationStatus,
): ApplicationRecord {
  const now = new Date();
  const role = inferRole(state, analysis.jobKeywords);
  const company = state.company.trim() || "Entreprise non renseignee";
  const sourceName =
    state.jobSourceName || state.channel || (state.jobUrl ? "Lien d'offre" : "Saisie manuelle");

  return {
    id: createRecordId(),
    role,
    company,
    location: state.location.trim(),
    channel: state.channel.trim(),
    sourceName,
    jobUrl: state.jobUrl.trim(),
    jobText: state.jobText.slice(0, 12000),
    score: analysis.score,
    atsScore: analysis.atsScore,
    impactScore: analysis.impactScore,
    interviewScore: analysis.interviewScore,
    status,
    savedAtIso: now.toISOString(),
    followUpAtIso: addDaysIso(now, 7),
    trackerLine: generated.applicationTrackerLine,
    nextStep: applicationDecision(analysis.score),
    matchedKeywords: analysis.matchedKeywords.slice(0, 8).map((keyword) => keyword.term),
    missingKeywords: analysis.missingKeywords.slice(0, 8).map((keyword) => keyword.term),
    letterPreview: generated.coverLetter.split("\n").filter(Boolean).slice(0, 2).join(" "),
  };
}

function useApplicationHistory() {
  const [history, setHistoryState] = useState<ApplicationRecord[]>(() => {
    if (typeof window === "undefined") return [];
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw) as ApplicationRecord[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const saveHistory = (updater: (current: ApplicationRecord[]) => ApplicationRecord[]) => {
    setHistoryState((current) => {
      const next = updater(current).slice(0, 40);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
      }
      return next;
    });
  };

  const upsertApplication = (record: ApplicationRecord) => {
    saveHistory((current) => {
      const sameApplication = (existing: ApplicationRecord) => {
        if (record.jobUrl && existing.jobUrl) return existing.jobUrl === record.jobUrl;
        return (
          normalizeKeywordKey(existing.company) === normalizeKeywordKey(record.company) &&
          normalizeKeywordKey(existing.role) === normalizeKeywordKey(record.role)
        );
      };
      return [record, ...current.filter((existing) => !sameApplication(existing))];
    });
  };

  const updateApplicationStatus = (id: string, status: ApplicationStatus) => {
    saveHistory((current) =>
      current.map((record) => (record.id === id ? { ...record, status } : record)),
    );
  };

  const removeApplication = (id: string) => {
    saveHistory((current) => current.filter((record) => record.id !== id));
  };

  const clearHistory = () => {
    saveHistory(() => []);
  };

  return {
    history,
    upsertApplication,
    updateApplicationStatus,
    removeApplication,
    clearHistory,
  };
}

function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 72 ? "#0f766e" : score >= 52 ? "#b7791f" : "#b42318";
  return (
    <div
      className="grid h-20 w-full place-items-center rounded-[8px] border bg-white shadow-sm sm:size-24"
      style={{ borderColor: `${color}33` }}
    >
      <div className="text-center">
        <div className="text-3xl font-semibold" style={{ color }}>
          {score}
        </div>
        <div className="text-xs font-medium uppercase tracking-[0.12em] text-slate-500">
          score
        </div>
      </div>
    </div>
  );
}

function MetricTile({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: IconType;
  label: string;
  value: number;
  detail: string;
}) {
  const color =
    value >= 72 ? "#0f766e" : value >= 52 ? "#b7791f" : "#b42318";
  return (
    <section className="rounded-[8px] border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid size-9 place-items-center rounded-[6px] bg-slate-100 text-slate-700">
            <Icon className="size-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">{label}</h3>
            <p className="text-xs text-slate-500">{detail}</p>
          </div>
        </div>
        <span className="font-mono text-lg font-semibold" style={{ color }}>
          {value}
        </span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-[4px] bg-slate-100">
        <div
          className="h-full rounded-[4px]"
          style={{ width: `${value}%`, backgroundColor: color }}
        />
      </div>
    </section>
  );
}

function MobilePanel({
  title,
  icon: Icon,
  children,
  defaultOpen = false,
}: {
  title: string;
  icon: IconType;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1280px)");
    const syncPanelMode = () => {
      setIsDesktop(mediaQuery.matches);
      setIsOpen((current) => (mediaQuery.matches ? true : current));
    };

    syncPanelMode();
    mediaQuery.addEventListener("change", syncPanelMode);
    return () => mediaQuery.removeEventListener("change", syncPanelMode);
  }, []);

  const togglePanel = () => {
    if (isDesktop) return;
    setIsOpen((current) => !current);
  };

  return (
    <section className="rounded-[8px] border border-slate-200 bg-white p-4 shadow-sm">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={togglePanel}
        className="flex w-full items-center justify-between gap-3 text-left text-base font-semibold text-slate-950 xl:cursor-default"
      >
        <span className="flex items-center gap-2">
          <Icon className="size-5 text-blue-700" />
          {title}
        </span>
        <ChevronDown
          className={`size-4 text-slate-500 transition xl:hidden ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>
      {isOpen && (
        <div className="mobile-panel-body mt-4">{children}</div>
      )}
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="grid gap-2 text-sm font-medium text-slate-700">
      {label}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-10 rounded-[6px] border border-slate-200 bg-white px-3 text-sm text-slate-950 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />
    </label>
  );
}

function SelectField<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: Record<T, string>;
}) {
  return (
    <label className="grid gap-2 text-sm font-medium text-slate-700">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="h-10 rounded-[6px] border border-slate-200 bg-white px-3 text-sm text-slate-950 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      >
        {Object.entries(options).map(([optionValue, labelText]) => (
          <option key={optionValue} value={optionValue}>
            {labelText as string}
          </option>
        ))}
      </select>
    </label>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  minHeight,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  minHeight: string;
  placeholder: string;
}) {
  return (
    <label className="grid gap-2 text-sm font-medium text-slate-700">
      {label}
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="resize-y rounded-[6px] border border-slate-200 bg-white p-3 text-sm leading-6 text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        style={{ minHeight }}
      />
    </label>
  );
}

function ToolbarButton({
  icon: Icon,
  children,
  onClick,
  variant = "secondary",
  title,
}: {
  icon: IconType;
  children: string;
  onClick: () => void;
  variant?: "primary" | "secondary";
  title?: string;
}) {
  const classes =
    variant === "primary"
      ? "border-blue-700 bg-blue-700 text-white hover:bg-blue-800"
      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50";
  return (
    <button
      type="button"
      title={title ?? children}
      onClick={onClick}
      className={`inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[6px] border px-3 text-sm font-semibold shadow-sm transition ${classes}`}
    >
      <Icon className="size-4" />
      <span>{children}</span>
    </button>
  );
}

function TabButton({
  active,
  description,
  icon: Icon,
  label,
  onClick,
}: {
  active: boolean;
  description: string;
  icon: IconType;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-14 shrink-0 items-center gap-3 rounded-[8px] border px-3 py-2 text-left transition ${
        active
          ? "border-slate-950 bg-slate-950 text-white"
          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
      }`}
    >
      <Icon className="size-4 shrink-0" />
      <span className="grid gap-0.5">
        <span className="text-sm font-semibold leading-5">{label}</span>
        <span
          className={`text-[11px] leading-4 ${
            active ? "text-slate-200" : "text-slate-500"
          }`}
        >
          {description}
        </span>
      </span>
    </button>
  );
}

function KeywordPill({
  keyword,
  tone = "neutral",
}: {
  keyword: string;
  tone?: "good" | "warning" | "neutral";
}) {
  const classes = {
    good: "border-emerald-200 bg-emerald-50 text-emerald-800",
    warning: "border-amber-200 bg-amber-50 text-amber-800",
    neutral: "border-slate-200 bg-slate-50 text-slate-700",
  }[tone];
  return (
    <span className={`rounded-[6px] border px-2.5 py-1 text-xs font-semibold ${classes}`}>
      {keyword}
    </span>
  );
}

function ResumeCanvas({
  generated,
  analysis,
  template,
}: {
  generated: GeneratedContent;
  analysis: Analysis;
  template: Template;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    drawResumeCanvas(canvasRef.current, generated, analysis, template);
  }, [analysis, generated, template]);

  return (
    <canvas
      id="resume-canvas"
      ref={canvasRef}
      width={794}
      height={1123}
      className="aspect-[794/1123] w-full rounded-[8px] border border-slate-200 bg-white shadow-sm"
    />
  );
}

function PrintableCv({ generated }: { generated: GeneratedContent }) {
  return (
    <article id="printable-cv" className="print-document">
      <header>
        <h1>{generated.candidateName}</h1>
        <p>{generated.contactLine}</p>
        <h2>{generated.headline}</h2>
      </header>
      <section>
        <h3>Profil</h3>
        <p>{generated.summary}</p>
      </section>
      <section>
        <h3>Compétences</h3>
        <p>{generated.skills.join(" · ")}</p>
      </section>
      <section>
        <h3>Infos à mettre en avant</h3>
        <ul>
          {generated.highlightedFacts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      </section>
      <section>
        <h3>Expériences prioritaires</h3>
        <ul>
          {generated.priorityBullets.map((bullet) => (
            <li key={bullet}>{bullet}</li>
          ))}
        </ul>
      </section>
      <section>
        <h3>Preuves</h3>
        <ul>
          {generated.proofPoints.map((proof) => (
            <li key={proof}>{proof}</li>
          ))}
        </ul>
      </section>
    </article>
  );
}

function PrintableLetter({ generated }: { generated: GeneratedContent }) {
  return (
    <article id="printable-letter" className="print-document">
      {generated.coverLetter.split("\n").map((line, index) =>
        line.trim() ? <p key={`${line}-${index}`}>{line}</p> : <br key={index} />,
      )}
    </article>
  );
}

function printElement(id: string, title: string) {
  const source = document.getElementById(id);
  if (!source) return;
  const printWindow = window.open("", "_blank", "width=900,height=1100");
  if (!printWindow) return;
  printWindow.document.write(`<!doctype html>
  <html lang="fr">
    <head>
      <meta charset="utf-8" />
      <title>${title}</title>
      <style>
        @page { size: A4; margin: 14mm; }
        body { font-family: Arial, sans-serif; color: #111827; margin: 0; }
        article { max-width: 760px; margin: 0 auto; line-height: 1.45; }
        h1 { margin: 0 0 4px; font-size: 28px; }
        h2 { margin: 12px 0 0; font-size: 15px; color: #1f3a5f; }
        h3 { margin: 22px 0 8px; font-size: 13px; text-transform: uppercase; letter-spacing: .08em; color: #2563eb; border-bottom: 1px solid #d7dee8; padding-bottom: 5px; }
        p { margin: 0 0 10px; }
        ul { margin: 0; padding-left: 18px; }
        li { margin: 0 0 7px; }
      </style>
    </head>
    <body>${source.outerHTML}</body>
  </html>`);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}

function downloadText(filename: string, content: string, type = "text/plain") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function downloadCanvas() {
  const canvas = document.getElementById("resume-canvas") as HTMLCanvasElement | null;
  if (!canvas) return;
  const link = document.createElement("a");
  link.download = "cv-canvas.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
}

function SectionList({
  items,
  icon: Icon,
  tone = "neutral",
}: {
  items: string[];
  icon: IconType;
  tone?: "good" | "warning" | "neutral";
}) {
  const iconClasses = {
    good: "bg-emerald-50 text-emerald-700",
    warning: "bg-amber-50 text-amber-700",
    neutral: "bg-slate-100 text-slate-700",
  }[tone];
  return (
    <ul className="grid gap-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-sm leading-6 text-slate-700">
          <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-[6px] ${iconClasses}`}>
            <Icon className="size-4" />
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  const { state, setState, savedAt } = useWorkspaceState();
  const [activeTab, setActiveTab] = useState<OutputTab>("analyse");
  const [jobImport, setJobImport] = useState<JobImportStatus>({
    loading: false,
    message: "",
    error: "",
  });
  const {
    history,
    upsertApplication,
    updateApplicationStatus,
    removeApplication,
    clearHistory,
  } = useApplicationHistory();
  const analysis = useMemo(() => analyzeInputs(state), [state]);
  const generated = useMemo(
    () => createGeneratedContent(state, analysis),
    [analysis, state],
  );

  const updateState = <K extends keyof WorkspaceState>(
    key: K,
    value: WorkspaceState[K],
  ) => setState((current) => ({ ...current, [key]: value }));

  const loadExample = () =>
    setState({
      ...DEFAULT_STATE,
      role: "Growth Marketing Manager",
      company: "ScaleUp B2B",
      location: "Paris / hybride",
      jobUrl: "https://www.linkedin.com/jobs/",
      jobSourceName: "LinkedIn",
      canvaUrl: "https://www.canva.com/design/DAF0sp-gpuE/edit",
      canvaDesignId: "DAF0sp-gpuE",
      cvText: SAMPLE_CV,
      jobText: SAMPLE_JOB,
      extraExperiences:
        "J'ai aussi préparé des messages LinkedIn, des scripts email et des analyses de pipeline pour prioriser les prospects à plus fort potentiel.",
      experienceBank: SAMPLE_EXPERIENCE_BANK,
      catchAllNotes: SAMPLE_CATCH_ALL,
    });

  const connectCanva = () => {
    const canvaDesignId = extractCanvaDesignId(state.canvaUrl);
    updateState("canvaDesignId", canvaDesignId);
    setActiveTab("canva");
  };

  const pasteCvFromClipboard = async () => {
    const text = await navigator.clipboard.readText();
    if (!text.trim()) return;
    updateState("cvText", text.trim());
    setActiveTab("analyse");
  };

  const analyzeJobUrl = async () => {
    const url = state.jobUrl.trim();
    if (!url) {
      setJobImport({
        loading: false,
        message: "",
        error: "Colle d'abord le lien de l'offre.",
      });
      return;
    }

    setJobImport({ loading: true, message: "Analyse du lien en cours...", error: "" });
    try {
      const response = await fetch("/api/job-link", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = (await response.json()) as {
        title?: string;
        company?: string;
        location?: string;
        description?: string;
        finalUrl?: string;
        sourceName?: string;
        warning?: string;
        error?: string;
      };

      if (!response.ok) throw new Error(data.error ?? "Lien impossible à analyser.");

      setState((current) => ({
        ...current,
        role: data.title || current.role,
        company: data.company || current.company,
        location: data.location || current.location,
        channel: data.sourceName || current.channel,
        jobUrl: data.finalUrl || current.jobUrl,
        jobSourceName: data.sourceName || current.jobSourceName,
        jobText: data.description || current.jobText,
      }));
      setJobImport({
        loading: false,
        message: data.warning || "Offre importée. Le dossier est prêt à être analysé.",
        error: "",
      });
      setActiveTab("postuler");
    } catch (error) {
      setJobImport({
        loading: false,
        message: "",
        error:
          error instanceof Error
            ? error.message
            : "Impossible d'analyser le lien automatiquement.",
      });
    }
  };

  const pasteJobFromClipboard = async () => {
    const text = await navigator.clipboard.readText();
    if (!text.trim()) return;
    updateState("jobText", text.trim());
    setJobImport({
      loading: false,
      message: "Annonce collée. L'analyse est recalculée automatiquement.",
      error: "",
    });
    setActiveTab("postuler");
  };

  const exportFolder = () => {
    const payload = {
      state,
      analysis,
      generated,
      history,
      exportedAt: new Date().toISOString(),
    };
    downloadText(
      "dossier-candidature.json",
      JSON.stringify(payload, null, 2),
      "application/json",
    );
  };

  const copyLetter = async () => {
    await navigator.clipboard.writeText(generated.coverLetter);
  };

  const copyCanvaPatch = async () => {
    const patch = [
      "TITRE CANVA",
      generated.canvaHeadline,
      "",
      "PROFIL",
      generated.canvaProfile,
      "",
      "COMPETENCES A REMONTER",
      generated.canvaSkillsText,
      "",
      "INFOS A METTRE EN AVANT",
      ...generated.highlightedFacts.map((item) => `- ${item}`),
      "",
      "EXPERIENCES PRIORITAIRES",
      generated.canvaExperienceText,
      "",
      "MODIFICATIONS A EFFECTUER",
      ...generated.canvaUpdatePlan.map((item) => `- ${item}`),
    ].join("\n");
    await navigator.clipboard.writeText(patch);
  };

  const copyApplicationKit = async () => {
    const kit = [
      generated.applicationSubject,
      "",
      "MESSAGE COURT",
      generated.outreachMessage,
      "",
      "INFOS A METTRE EN AVANT",
      ...generated.highlightedFacts.map((item) => `- ${item}`),
      "",
      "RELANCE",
      generated.applicationFollowUp,
      "",
      "TRACKER",
      generated.applicationTrackerLine,
      "",
      "CHECKLIST",
      ...generated.applicationChecklist.map((item) => `- ${item}`),
    ].join("\n");
    await navigator.clipboard.writeText(kit);
  };

  const saveApplicationToHistory = (status: ApplicationStatus = "postulee") => {
    upsertApplication(createApplicationRecord(state, analysis, generated, status));
    setActiveTab("historique");
  };

  const loadApplicationFromHistory = (record: ApplicationRecord) => {
    setState((current) => ({
      ...current,
      role: record.role,
      company: record.company,
      location: record.location,
      channel: record.channel || record.sourceName || current.channel,
      jobUrl: record.jobUrl,
      jobSourceName: record.sourceName,
      jobText: record.jobText || current.jobText,
    }));
    setActiveTab("postuler");
  };

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-slate-950">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1500px] flex-col gap-2 px-3 py-2 sm:px-4 sm:py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-[8px] bg-slate-950 text-white">
              <Wand2 className="size-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-slate-950 sm:text-lg">
                CVrédaction Studio
              </h1>
              <p className="text-xs font-medium text-slate-500">
                Dossier enregistré {savedAt ? `à ${savedAt}` : "localement"}
              </p>
            </div>
          </div>
          <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            <ToolbarButton icon={Sparkles} onClick={loadExample}>
              Exemple
            </ToolbarButton>
            <ToolbarButton
              icon={RefreshCcw}
              onClick={() => setState(DEFAULT_STATE)}
            >
              Reset
            </ToolbarButton>
            <ToolbarButton icon={Download} onClick={exportFolder}>
              Export JSON
            </ToolbarButton>
            <ToolbarButton
              icon={Printer}
              onClick={() => printElement("printable-cv", "CV adapté")}
              variant="primary"
            >
              PDF CV
            </ToolbarButton>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1500px] gap-3 p-3 sm:gap-4 sm:p-4 xl:grid-cols-[420px_minmax(0,1fr)]">
        <aside className="grid gap-3 self-start sm:gap-4 xl:sticky xl:top-[82px]">
          <MobilePanel title="Cible" icon={BriefcaseBusiness}>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
              <Field
                label="Poste"
                value={state.role}
                placeholder="Product Manager, SDR, Data Analyst..."
                onChange={(value) => updateState("role", value)}
              />
              <Field
                label="Entreprise"
                value={state.company}
                placeholder="Nom de l'entreprise"
                onChange={(value) => updateState("company", value)}
              />
              <Field
                label="Localisation"
                value={state.location}
                placeholder="Paris, remote, hybride..."
                onChange={(value) => updateState("location", value)}
              />
              <Field
                label="Canal"
                value={state.channel}
                placeholder="LinkedIn, Welcome, email..."
                onChange={(value) => updateState("channel", value)}
              />
              <SelectField
                label="Ton"
                value={state.tone}
                onChange={(value) => updateState("tone", value)}
                options={TONE_LABELS}
              />
              <SelectField
                label="Template"
                value={state.template}
                onChange={(value) => updateState("template", value)}
                options={TEMPLATE_LABELS}
              />
              <SelectField
                label="Langue"
                value={state.language}
                onChange={(value) => updateState("language", value)}
                options={LANGUAGE_LABELS}
              />
            </div>
            <div className="mt-4 grid gap-2">
              <label className="flex items-center justify-between gap-3 rounded-[6px] border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700">
                <span>Priorité ATS</span>
                <input
                  type="checkbox"
                  checked={state.emphasizeAts}
                  onChange={(event) =>
                    updateState("emphasizeAts", event.target.checked)
                  }
                  className="size-4 accent-blue-700"
                />
              </label>
              <label className="flex items-center justify-between gap-3 rounded-[6px] border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700">
                <span>Prépa entretien</span>
                <input
                  type="checkbox"
                  checked={state.emphasizeInterview}
                  onChange={(event) =>
                    updateState("emphasizeInterview", event.target.checked)
                  }
                  className="size-4 accent-blue-700"
                />
              </label>
            </div>
          </MobilePanel>

          <MobilePanel title="Offre à importer" icon={Globe2} defaultOpen>
            <div className="grid gap-3">
              <Field
                label="Lien de l'offre"
                value={state.jobUrl}
                placeholder="LinkedIn, Welcome, Indeed, site carrière..."
                onChange={(value) => updateState("jobUrl", value)}
              />
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
                <ToolbarButton
                  icon={jobImport.loading ? Loader2 : Search}
                  onClick={analyzeJobUrl}
                  variant="primary"
                >
                  Analyser lien
                </ToolbarButton>
                <ToolbarButton icon={Clipboard} onClick={pasteJobFromClipboard}>
                  Coller annonce
                </ToolbarButton>
              </div>
              {state.jobUrl && (
                <a
                  href={state.jobUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-[6px] border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700 transition hover:bg-white"
                >
                  <ExternalLink className="size-4" />
                  Ouvrir l&apos;offre
                </a>
              )}
              {(jobImport.message || jobImport.error) && (
                <div
                  className={`rounded-[6px] border p-3 text-xs leading-5 ${
                    jobImport.error
                      ? "border-amber-200 bg-amber-50 text-amber-900"
                      : "border-emerald-200 bg-emerald-50 text-emerald-800"
                  }`}
                >
                  {jobImport.error || jobImport.message}
                </div>
              )}
              <div className="rounded-[6px] border border-slate-200 bg-slate-50 p-3 text-xs leading-5 text-slate-600">
                LinkedIn peut bloquer l&apos;extraction. Dans ce cas, ouvre l&apos;offre,
                copie le descriptif complet et utilise Coller annonce.
              </div>
            </div>
          </MobilePanel>

          <MobilePanel title="Source Canva" icon={Link2}>
            <div className="grid gap-3">
              <Field
                label="Lien du CV Canva"
                value={state.canvaUrl}
                placeholder="https://www.canva.com/design/... ou https://canva.link/..."
                onChange={(value) => {
                  setState((current) => ({
                    ...current,
                    canvaUrl: value,
                    canvaDesignId: extractCanvaDesignId(value),
                  }));
                }}
              />
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
                <ToolbarButton icon={Link2} onClick={connectCanva}>
                  Lier Canva
                </ToolbarButton>
                <ToolbarButton icon={Clipboard} onClick={pasteCvFromClipboard}>
                  Coller CV
                </ToolbarButton>
              </div>
              <a
                href={canvaOpenUrl(state)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-[6px] border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700 transition hover:bg-white"
              >
                <ExternalLink className="size-4" />
                Ouvrir dans Canva
              </a>
              <div className="rounded-[6px] border border-slate-200 bg-slate-50 p-3 text-xs leading-5 text-slate-600">
                {state.canvaDesignId ? (
                  <span>
                    Design lié :{" "}
                    <strong className="font-mono text-slate-800">
                      {state.canvaDesignId}
                    </strong>
                  </span>
                ) : (
                  <span>
                    Colle ton lien Canva, copie le texte du CV depuis Canva puis
                    clique sur Coller CV.
                  </span>
                )}
              </div>
            </div>
          </MobilePanel>

          <MobilePanel title="Expériences & fourre-tout" icon={Clipboard}>
            <div className="grid gap-4">
              <TextAreaField
                label="Expériences à ajouter"
                value={state.extraExperiences}
                onChange={(value) => updateState("extraExperiences", value)}
                minHeight="120px"
                placeholder="Réalisations, chiffres, projets ou missions à utiliser pour cette candidature."
              />
              <TextAreaField
                label="Banque d'expériences"
                value={state.experienceBank}
                onChange={(value) => updateState("experienceBank", value)}
                minHeight="180px"
                placeholder="Une ligne par projet ou mission : contexte, action, outil, résultat. L'app trie ensuite selon l'offre."
              />
              <TextAreaField
                label="Fourre-tout"
                value={state.catchAllNotes}
                onChange={(value) => updateState("catchAllNotes", value)}
                minHeight="130px"
                placeholder="Notes en vrac : idées, chiffres à vérifier, liens, contraintes, phrases, détails d'entreprise."
              />
              <div className="rounded-[6px] border border-slate-200 bg-slate-50 p-3 text-xs leading-5 text-slate-600">
                Cette réserve est analysée avec ton CV. Le studio pioche dedans
                pour choisir les preuves à mettre en avant dans le CV, Canva, la
                lettre et la préparation entretien.
              </div>
            </div>
          </MobilePanel>

          <MobilePanel title="Matière première" icon={FileText}>
            <div className="grid gap-4">
              <TextAreaField
                label="CV existant"
                value={state.cvText}
                onChange={(value) => updateState("cvText", value)}
                minHeight="210px"
                placeholder="Collez ici votre CV actuel."
              />
              <TextAreaField
                label="Fiche de poste"
                value={state.jobText}
                onChange={(value) => updateState("jobText", value)}
                minHeight="210px"
                placeholder="Collez ici l'annonce complète."
              />
            </div>
          </MobilePanel>
        </aside>

        <section className="grid gap-4">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-[120px_repeat(3,minmax(0,1fr))]">
            <ScoreBadge score={analysis.score} />
            <MetricTile
              icon={Gauge}
              label="ATS"
              value={analysis.atsScore}
              detail="Mots-clés et structure"
            />
            <MetricTile
              icon={BarChart3}
              label="Impact"
              value={analysis.impactScore}
              detail="Preuves, chiffres, verbes"
            />
            <MetricTile
              icon={MessageSquareText}
              label="Entretien"
              value={analysis.interviewScore}
              detail="Récit et arguments"
            />
          </div>

          <nav
            aria-label="Menu des outils"
            className="sticky top-[118px] z-10 -mx-3 grid auto-cols-[minmax(155px,1fr)] grid-flow-col gap-2 overflow-x-auto border-y border-slate-200 bg-[#f4f7fb]/95 px-3 py-2 backdrop-blur sm:top-[96px] sm:-mx-4 sm:px-4 lg:static lg:mx-0 lg:grid-flow-row lg:grid-cols-4 lg:overflow-visible lg:border-0 lg:bg-transparent lg:p-0"
          >
            <TabButton
              active={activeTab === "analyse"}
              description="Score et mots-cles"
              icon={Search}
              label="Analyse"
              onClick={() => setActiveTab("analyse")}
            />
            <TabButton
              active={activeTab === "canva"}
              description="Patch du CV Canva"
              icon={Link2}
              label="Canva"
              onClick={() => setActiveTab("canva")}
            />
            <TabButton
              active={activeTab === "cv"}
              description="CV adapte et export"
              icon={LayoutTemplate}
              label="CV"
              onClick={() => setActiveTab("cv")}
            />
            <TabButton
              active={activeTab === "lettre"}
              description="Version naturelle"
              icon={Mail}
              label="Lettre"
              onClick={() => setActiveTab("lettre")}
            />
            <TabButton
              active={activeTab === "entretien"}
              description="Pitch et STAR"
              icon={Target}
              label="Entretien"
              onClick={() => setActiveTab("entretien")}
            />
            <TabButton
              active={activeTab === "postuler"}
              description="Kit candidature"
              icon={Rocket}
              label="Postuler"
              onClick={() => setActiveTab("postuler")}
            />
            <TabButton
              active={activeTab === "historique"}
              description={`${history.length} candidature${history.length > 1 ? "s" : ""}`}
              icon={History}
              label="Historique"
              onClick={() => setActiveTab("historique")}
            />
            <TabButton
              active={activeTab === "actions"}
              description="Plan final"
              icon={ClipboardCheck}
              label="Actions"
              onClick={() => setActiveTab("actions")}
            />
          </nav>

          <div className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_430px]">
            <section className="rounded-[8px] border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
              {activeTab === "analyse" && (
                <div className="grid gap-6">
                  <div>
                    <div className="mb-3 flex items-center gap-2">
                      <CheckCircle2 className="size-5 text-emerald-700" />
                      <h2 className="text-base font-semibold text-slate-950">
                        Alignements forts
                      </h2>
                    </div>
                    <SectionList
                      items={analysis.strengths}
                      icon={CheckCircle2}
                      tone="good"
                    />
                  </div>

                  <div className="rounded-[8px] border border-blue-100 bg-blue-50 p-4">
                    <div className="mb-3 flex items-center gap-2">
                      <Search className="size-5 text-blue-700" />
                      <h2 className="text-base font-semibold text-slate-950">
                        Plan mots-cles
                      </h2>
                    </div>
                    <SectionList items={analysis.keywordSuggestions} icon={Target} />
                  </div>

                  <div className="rounded-[8px] border border-teal-100 bg-teal-50 p-4">
                    <div className="mb-3 flex items-center gap-2">
                      <Sparkles className="size-5 text-teal-700" />
                      <h2 className="text-base font-semibold text-slate-950">
                        À piocher dans tes expériences
                      </h2>
                    </div>
                    <SectionList
                      items={generated.highlightedFacts}
                      icon={CheckCircle2}
                      tone="good"
                    />
                  </div>

                  <div className="grid gap-4 lg:grid-cols-2">
                    <div>
                      <h3 className="mb-3 text-sm font-semibold text-slate-950">
                        Mots-clés présents
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {analysis.matchedKeywords.slice(0, 18).map((keyword) => (
                          <KeywordPill
                            key={keyword.term}
                            keyword={keyword.term}
                            tone="good"
                          />
                        ))}
                        {!analysis.matchedKeywords.length && (
                          <p className="text-sm text-slate-500">
                            Aucun alignement fort détecté pour le moment.
                          </p>
                        )}
                      </div>
                    </div>
                    <div>
                      <h3 className="mb-3 text-sm font-semibold text-slate-950">
                        Mots-clés à récupérer
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {analysis.missingKeywords.slice(0, 18).map((keyword) => (
                          <KeywordPill
                            key={keyword.term}
                            keyword={keyword.term}
                            tone="warning"
                          />
                        ))}
                        {!analysis.missingKeywords.length && (
                          <p className="text-sm text-slate-500">
                            La fiche est déjà bien couverte.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4 lg:grid-cols-2">
                    <div>
                      <div className="mb-3 flex items-center gap-2">
                        <AlertTriangle className="size-5 text-amber-700" />
                        <h2 className="text-base font-semibold text-slate-950">
                          Points de vigilance
                        </h2>
                      </div>
                      <SectionList
                        items={analysis.risks}
                        icon={AlertTriangle}
                        tone="warning"
                      />
                    </div>
                    <div>
                      <div className="mb-3 flex items-center gap-2">
                        <Target className="size-5 text-blue-700" />
                        <h2 className="text-base font-semibold text-slate-950">
                          Optimisations
                        </h2>
                      </div>
                      <SectionList
                        items={analysis.recommendations}
                        icon={Target}
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "canva" && (
                <div className="grid gap-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-slate-950">
                        Patch Canva prêt à appliquer
                      </h2>
                      <p className="text-sm text-slate-500">
                        Blocs courts à copier dans ton CV Canva selon la fiche de
                        poste.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <ToolbarButton icon={Copy} onClick={copyCanvaPatch}>
                        Copier patch
                      </ToolbarButton>
                      <ToolbarButton
                        icon={ExternalLink}
                        onClick={() => window.open(canvaOpenUrl(state), "_blank")}
                      >
                        Canva
                      </ToolbarButton>
                    </div>
                  </div>

                  <div className="grid gap-4 lg:grid-cols-2">
                    <div className="rounded-[8px] border border-slate-200 bg-slate-50 p-4">
                      <h3 className="text-sm font-semibold text-slate-950">
                        Titre à tester
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-slate-700">
                        {generated.canvaHeadline}
                      </p>
                    </div>
                    <div className="rounded-[8px] border border-slate-200 bg-slate-50 p-4">
                      <h3 className="text-sm font-semibold text-slate-950">
                        Compétences à remonter
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-slate-700">
                        {generated.canvaSkillsText}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-[8px] border border-slate-200 bg-slate-50 p-4">
                    <h3 className="text-sm font-semibold text-slate-950">
                      Profil Canva
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-slate-700">
                      {generated.canvaProfile}
                    </p>
                  </div>

                  <div>
                    <div className="mb-3 flex items-center gap-2">
                      <Sparkles className="size-5 text-teal-700" />
                      <h3 className="text-base font-semibold text-slate-950">
                        Infos à mettre en avant
                      </h3>
                    </div>
                    <SectionList
                      items={generated.highlightedFacts}
                      icon={CheckCircle2}
                      tone="good"
                    />
                  </div>

                  <div className="rounded-[8px] border border-slate-200 bg-slate-50 p-4">
                    <h3 className="text-sm font-semibold text-slate-950">
                      Expériences à placer en premier
                    </h3>
                    <pre className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                      {generated.canvaExperienceText ||
                        "Colle ton CV Canva et une fiche de poste pour générer les expériences prioritaires."}
                    </pre>
                  </div>

                  <div>
                    <div className="mb-3 flex items-center gap-2">
                      <ClipboardCheck className="size-5 text-blue-700" />
                      <h3 className="text-base font-semibold text-slate-950">
                        Modifications recommandées
                      </h3>
                    </div>
                    <SectionList
                      items={generated.canvaUpdatePlan}
                      icon={ClipboardCheck}
                    />
                  </div>

                  <div className="rounded-[8px] border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                    Connexion automatique complète : il faut une intégration
                    Canva OAuth côté serveur. Le site prépare déjà les blocs et
                    le plan de remplacement ; la prochaine étape technique est
                    d&apos;ajouter une route sécurisée avec un token Canva, jamais
                    exposé dans le navigateur.
                  </div>
                </div>
              )}

              {activeTab === "cv" && (
                <div className="grid gap-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-slate-950">
                        CV adapté
                      </h2>
                      <p className="text-sm text-slate-500">
                        {generated.headline}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <ToolbarButton
                        icon={Download}
                        onClick={downloadCanvas}
                      >
                        PNG
                      </ToolbarButton>
                      <ToolbarButton
                        icon={Printer}
                        onClick={() => printElement("printable-cv", "CV adapté")}
                      >
                        PDF
                      </ToolbarButton>
                    </div>
                  </div>
                  <div className="rounded-[8px] border border-slate-200 bg-slate-50 p-4">
                    <div className="mb-3 flex items-center justify-between gap-3 2xl:hidden">
                      <h3 className="text-sm font-semibold text-slate-950">
                        Aperçu mobile
                      </h3>
                      <span className="rounded-[6px] border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-600">
                        {TEMPLATE_LABELS[state.template]}
                      </span>
                    </div>
                    <div className="mb-5 2xl:hidden">
                      <ResumeCanvas
                        generated={generated}
                        analysis={analysis}
                        template={state.template}
                      />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-950">
                      Résumé
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-slate-700">
                      {generated.summary}
                    </p>
                  </div>
                  <div>
                    <h3 className="mb-3 text-sm font-semibold text-slate-950">
                      Compétences à remonter
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {generated.skills.map((skill) => (
                        <KeywordPill key={skill} keyword={skill} />
                      ))}
                    </div>
                  </div>
                  <div>
                    <h3 className="mb-3 text-sm font-semibold text-slate-950">
                      Infos piochées dans ta réserve
                    </h3>
                    <SectionList
                      items={generated.highlightedFacts}
                      icon={Sparkles}
                      tone="good"
                    />
                  </div>
                  <div>
                    <h3 className="mb-3 text-sm font-semibold text-slate-950">
                      Expériences prioritaires
                    </h3>
                    <SectionList
                      items={generated.priorityBullets}
                      icon={CheckCircle2}
                      tone="good"
                    />
                  </div>
                </div>
              )}

              {activeTab === "lettre" && (
                <div className="grid gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-slate-950">
                        Lettre de motivation
                      </h2>
                      <p className="text-sm text-slate-500">
                        Angle : {generated.skills.slice(0, 3).join(", ")}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <ToolbarButton icon={Copy} onClick={copyLetter}>
                        Copier
                      </ToolbarButton>
                      <ToolbarButton
                        icon={Download}
                        onClick={() =>
                          downloadText(
                            "lettre-motivation.txt",
                            generated.coverLetter,
                          )
                        }
                      >
                        TXT
                      </ToolbarButton>
                      <ToolbarButton
                        icon={Printer}
                        onClick={() =>
                          printElement("printable-letter", "Lettre de motivation")
                        }
                      >
                        PDF
                      </ToolbarButton>
                    </div>
                  </div>
                  <pre className="whitespace-pre-wrap rounded-[8px] border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-slate-800">
                    {generated.coverLetter}
                  </pre>
                  <div className="rounded-[8px] border border-emerald-100 bg-emerald-50 p-4">
                    <h3 className="mb-3 text-sm font-semibold text-slate-950">
                      Retouche humaine avant envoi
                    </h3>
                    <SectionList
                      items={[
                        "Ajoute un detail reel sur l'entreprise si tu en as un : produit, equipe, mission ou actualite.",
                        "Remplace une phrase generale par un resultat chiffre lorsque tu connais le volume, le delai ou le gain.",
                        "Garde une lettre courte : si une phrase ne prouve rien, supprime-la.",
                      ]}
                      icon={CheckCircle2}
                      tone="good"
                    />
                  </div>
                </div>
              )}

              {activeTab === "entretien" && (
                <div className="grid gap-5">
                  <div>
                    <div className="mb-3 flex items-center gap-2">
                      <MessageSquareText className="size-5 text-blue-700" />
                      <h2 className="text-base font-semibold text-slate-950">
                        Pitch
                      </h2>
                    </div>
                    <p className="rounded-[8px] border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                      {generated.pitch}
                    </p>
                  </div>
                  <div className="grid gap-4 lg:grid-cols-2">
                    <div>
                      <h3 className="mb-3 text-sm font-semibold text-slate-950">
                        Histoires STAR
                      </h3>
                      <SectionList
                        items={generated.starStories}
                        icon={Clipboard}
                      />
                    </div>
                    <div>
                      <h3 className="mb-3 text-sm font-semibold text-slate-950">
                        Questions à poser
                      </h3>
                      <SectionList items={generated.questions} icon={Send} />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "postuler" && (
                <div className="grid gap-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-slate-950">
                        Candidature simplifiée
                      </h2>
                      <p className="text-sm text-slate-500">
                        {state.company || "Entreprise"} ·{" "}
                        {state.role || "poste ciblé"} · score {analysis.score}/100
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <ToolbarButton
                        icon={History}
                        onClick={() => saveApplicationToHistory("postulee")}
                        variant="primary"
                      >
                        Historiser
                      </ToolbarButton>
                      <ToolbarButton icon={Copy} onClick={copyApplicationKit}>
                        Copier kit
                      </ToolbarButton>
                      <ToolbarButton
                        icon={ExternalLink}
                        onClick={() =>
                          state.jobUrl
                            ? window.open(state.jobUrl, "_blank")
                            : setActiveTab("analyse")
                        }
                      >
                        Offre
                      </ToolbarButton>
                    </div>
                  </div>

                  <div className="grid gap-4 lg:grid-cols-3">
                    <div className="rounded-[8px] border border-slate-200 bg-slate-50 p-4">
                      <h3 className="text-sm font-semibold text-slate-950">
                        Objet
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-slate-700">
                        {generated.applicationSubject}
                      </p>
                    </div>
                    <div className="rounded-[8px] border border-slate-200 bg-slate-50 p-4">
                      <h3 className="text-sm font-semibold text-slate-950">
                        Tracker
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-slate-700">
                        {generated.applicationTrackerLine}
                      </p>
                    </div>
                    <div className="rounded-[8px] border border-slate-200 bg-slate-50 p-4">
                      <h3 className="text-sm font-semibold text-slate-950">
                        Décision
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-slate-700">
                        {applicationDecision(analysis.score)}
                      </p>
                    </div>
                  </div>

                  <div>
                    <div className="mb-3 flex items-center gap-2">
                      <Rocket className="size-5 text-blue-700" />
                      <h3 className="text-base font-semibold text-slate-950">
                        Étapes avant d&apos;envoyer
                      </h3>
                    </div>
                    <SectionList
                      items={generated.applicationChecklist}
                      icon={ClipboardCheck}
                    />
                  </div>

                  <div className="grid gap-4 lg:grid-cols-2">
                    <div className="rounded-[8px] border border-slate-200 bg-slate-50 p-4">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <h3 className="text-sm font-semibold text-slate-950">
                          Message de candidature
                        </h3>
                        <button
                          type="button"
                          onClick={() =>
                            navigator.clipboard.writeText(generated.outreachMessage)
                          }
                          className="inline-flex h-8 items-center gap-2 rounded-[6px] border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700"
                        >
                          <Copy className="size-3.5" />
                          Copier
                        </button>
                      </div>
                      <p className="text-sm leading-6 text-slate-700">
                        {generated.outreachMessage}
                      </p>
                    </div>
                    <div className="rounded-[8px] border border-slate-200 bg-slate-50 p-4">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <h3 className="text-sm font-semibold text-slate-950">
                          Relance J+7
                        </h3>
                        <button
                          type="button"
                          onClick={() =>
                            navigator.clipboard.writeText(generated.applicationFollowUp)
                          }
                          className="inline-flex h-8 items-center gap-2 rounded-[6px] border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700"
                        >
                          <Copy className="size-3.5" />
                          Copier
                        </button>
                      </div>
                      <p className="text-sm leading-6 text-slate-700">
                        {generated.applicationFollowUp}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "historique" && (
                <div className="grid gap-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-slate-950">
                        Historique des candidatures
                      </h2>
                      <p className="text-sm text-slate-500">
                        {history.length
                          ? `${history.length} dossier${history.length > 1 ? "s" : ""} suivi${history.length > 1 ? "s" : ""} localement`
                          : "Aucune candidature enregistree pour le moment"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <ToolbarButton
                        icon={History}
                        onClick={() => saveApplicationToHistory("ciblee")}
                      >
                        Sauver cible
                      </ToolbarButton>
                      {history.length > 0 && (
                        <ToolbarButton icon={Trash2} onClick={clearHistory}>
                          Vider
                        </ToolbarButton>
                      )}
                    </div>
                  </div>

                  {!history.length && (
                    <div className="rounded-[8px] border border-slate-200 bg-slate-50 p-5 text-sm leading-6 text-slate-700">
                      Quand une candidature est prete, va dans Postuler puis clique
                      sur Historiser. Elle apparaitra ici avec son score, sa relance
                      J+7, les mots-cles couverts et les mots a renforcer.
                    </div>
                  )}

                  <div className="grid gap-4">
                    {history.map((record) => (
                      <article
                        key={record.id}
                        className="rounded-[8px] border border-slate-200 bg-slate-50 p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-semibold text-slate-950">
                                {record.role}
                              </h3>
                              <span
                                className={`rounded-[6px] border px-2 py-1 text-xs font-semibold ${APPLICATION_STATUS_STYLES[record.status]}`}
                              >
                                {APPLICATION_STATUS_LABELS[record.status]}
                              </span>
                            </div>
                            <p className="mt-1 text-sm text-slate-600">
                              {record.company}
                              {record.location ? ` · ${record.location}` : ""}
                              {record.sourceName ? ` · ${record.sourceName}` : ""}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <select
                              value={record.status}
                              onChange={(event) =>
                                updateApplicationStatus(
                                  record.id,
                                  event.target.value as ApplicationStatus,
                                )
                              }
                              className="h-9 rounded-[6px] border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            >
                              {Object.entries(APPLICATION_STATUS_LABELS).map(
                                ([value, label]) => (
                                  <option key={value} value={value}>
                                    {label}
                                  </option>
                                ),
                              )}
                            </select>
                            <button
                              type="button"
                              onClick={() => loadApplicationFromHistory(record)}
                              className="inline-flex h-9 items-center gap-2 rounded-[6px] border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
                            >
                              <RefreshCcw className="size-3.5" />
                              Reprendre
                            </button>
                            {record.jobUrl && (
                              <button
                                type="button"
                                onClick={() => window.open(record.jobUrl, "_blank")}
                                className="inline-flex h-9 items-center gap-2 rounded-[6px] border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
                              >
                                <ExternalLink className="size-3.5" />
                                Offre
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => removeApplication(record.id)}
                              className="inline-flex h-9 items-center gap-2 rounded-[6px] border border-rose-200 bg-white px-3 text-xs font-semibold text-rose-700 shadow-sm transition hover:bg-rose-50"
                            >
                              <Trash2 className="size-3.5" />
                              Supprimer
                            </button>
                          </div>
                        </div>

                        <div className="mt-4 grid gap-3 sm:grid-cols-4">
                          <div className="rounded-[6px] border border-slate-200 bg-white p-3">
                            <p className="text-xs font-medium text-slate-500">Score</p>
                            <p className="mt-1 font-mono text-lg font-semibold text-slate-950">
                              {record.score}/100
                            </p>
                          </div>
                          <div className="rounded-[6px] border border-slate-200 bg-white p-3">
                            <p className="text-xs font-medium text-slate-500">ATS</p>
                            <p className="mt-1 font-mono text-lg font-semibold text-slate-950">
                              {record.atsScore}
                            </p>
                          </div>
                          <div className="rounded-[6px] border border-slate-200 bg-white p-3">
                            <p className="text-xs font-medium text-slate-500">
                              Sauvegarde
                            </p>
                            <p className="mt-1 text-sm font-semibold text-slate-950">
                              {formatShortDate(record.savedAtIso)}
                            </p>
                          </div>
                          <div className="rounded-[6px] border border-slate-200 bg-white p-3">
                            <p className="text-xs font-medium text-slate-500">
                              Relance
                            </p>
                            <p className="mt-1 text-sm font-semibold text-slate-950">
                              {formatShortDate(record.followUpAtIso)}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 grid gap-4 lg:grid-cols-2">
                          <div>
                            <h4 className="mb-2 text-sm font-semibold text-slate-950">
                              Mots couverts
                            </h4>
                            <div className="flex flex-wrap gap-2">
                              {record.matchedKeywords.length ? (
                                record.matchedKeywords.map((keyword) => (
                                  <KeywordPill
                                    key={`${record.id}-${keyword}`}
                                    keyword={keyword}
                                    tone="good"
                                  />
                                ))
                              ) : (
                                <p className="text-sm text-slate-500">
                                  Pas encore assez de correspondances.
                                </p>
                              )}
                            </div>
                          </div>
                          <div>
                            <h4 className="mb-2 text-sm font-semibold text-slate-950">
                              A renforcer
                            </h4>
                            <div className="flex flex-wrap gap-2">
                              {record.missingKeywords.length ? (
                                record.missingKeywords.map((keyword) => (
                                  <KeywordPill
                                    key={`${record.id}-${keyword}`}
                                    keyword={keyword}
                                    tone="warning"
                                  />
                                ))
                              ) : (
                                <p className="text-sm text-slate-500">
                                  Peu de manques critiques detectes.
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 rounded-[6px] border border-slate-200 bg-white p-3">
                          <p className="text-sm font-semibold text-slate-950">
                            Prochaine action
                          </p>
                          <p className="mt-1 text-sm leading-6 text-slate-700">
                            {record.nextStep}
                          </p>
                          <p className="mt-2 text-xs leading-5 text-slate-500">
                            {record.trackerLine}
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "actions" && (
                <div className="grid gap-5">
                  <div>
                    <div className="mb-3 flex items-center gap-2">
                      <Save className="size-5 text-teal-700" />
                      <h2 className="text-base font-semibold text-slate-950">
                        Plan candidature
                      </h2>
                    </div>
                    <SectionList
                      items={generated.actionPlan}
                      icon={ClipboardCheck}
                    />
                  </div>
                  <div>
                    <div className="mb-3 flex items-center gap-2">
                      <Mail className="size-5 text-blue-700" />
                      <h2 className="text-base font-semibold text-slate-950">
                        Message court
                      </h2>
                    </div>
                    <div className="rounded-[8px] border border-slate-200 bg-slate-50 p-4">
                      <p className="text-sm leading-6 text-slate-700">
                        {generated.outreachMessage}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          navigator.clipboard.writeText(generated.outreachMessage)
                        }
                        className="mt-3 inline-flex h-9 items-center gap-2 rounded-[6px] border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
                      >
                        <Copy className="size-4" />
                        Copier
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </section>

            <aside className="hidden gap-4 self-start 2xl:grid">
              <section className="rounded-[8px] border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <LayoutTemplate className="size-5 text-blue-700" />
                    <h2 className="text-base font-semibold text-slate-950">
                      Canvas CV
                    </h2>
                  </div>
                  <span className="rounded-[6px] border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-600">
                    {TEMPLATE_LABELS[state.template]}
                  </span>
                </div>
                <ResumeCanvas
                  generated={generated}
                  analysis={analysis}
                  template={state.template}
                />
              </section>

              <section className="rounded-[8px] border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-3 flex items-center gap-2">
                  <Target className="size-5 text-teal-700" />
                  <h2 className="text-base font-semibold text-slate-950">
                    Priorités
                  </h2>
                </div>
                <div className="grid gap-3">
                  {generated.proofPoints.map((proof) => (
                    <div
                      key={proof}
                      className="rounded-[6px] border border-slate-200 bg-slate-50 p-3 text-sm leading-6 text-slate-700"
                    >
                      {proof}
                    </div>
                  ))}
                </div>
              </section>
            </aside>
          </div>
        </section>
      </div>

      <div className="hidden">
        <PrintableCv generated={generated} />
        <PrintableLetter generated={generated} />
      </div>
    </main>
  );
}
