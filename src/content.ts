// Single source of truth for everything on the site.
// Edit here — layout code reads from this file only.
// Rule: no employer or client names. Numbers are fine.

export const profile = {
  name: 'Shaik Ahmad',
  honorific: 'Dr.',
  fullName: 'Dr. Shaik Ahmad',
  title: 'Principal Data Scientist',
  positioning: 'AI Strategy & Transformation Leader',
  focus: 'Enterprise AI · Applied GenAI · Industrial AI · AI Architecture',
  valueProp:
    'I help organisations identify high-value AI opportunities, shape technology strategy, build scalable AI capabilities ' +
    'and turn innovation into measurable business outcomes.',
  current: 'Currently Principal Data Scientist, leading a data science team that builds enterprise digital workers.',
  tagline: 'Applied AI · Enterprise AI Strategy · Industrial AI',
  location: 'Chennai, India',
  email: 'sk.ahmed401@gmail.com',
  summary:
    'Applied AI leader with a PhD in Image Processing & Information Security and 8+ years turning research and ' +
    'emerging technology into products that hold up in real business environments: computer vision, deep learning, ' +
    'generative AI, SLMs and LLMs, RAG and AI agents. As Principal Data Scientist I lead a data science team building ' +
    'digital workers that read complex business and regulatory documents and turn them into decisions. I work where ' +
    'research, technology strategy, architecture and product meet: define the problem, evaluate the approaches, build ' +
    'what works.',
  links: {
    linkedin: 'https://www.linkedin.com/in/ahmad-shaik-phd',
    github: 'https://github.com/AhmadShaik',
    github2: 'https://github.com/labeldekho',
    scholar: 'https://scholar.google.com/citations?user=1jcsu0AAAAAJ&hl=en',
    orcid: 'https://orcid.org/0000-0002-9294-5356',
  },
};

export const headline: { value: number; label: string; prefix?: string; suffix?: string; decimals?: number }[] = [
  { value: 8, suffix: '+', label: 'years in industry AI' },
  { value: 100, suffix: '+', label: 'production stages' },
  { value: 150, suffix: '+', label: 'cameras in production' },
  { value: 3, suffix: '', label: 'industry awards' },
];

/** Skill tokens that float in the hero latent space. */
export const latentTokens = [
  'Agentic workflows', 'RAG', 'LLM evaluation', 'Fine-tuning', 'Text-to-SQL', 'Document intelligence',
  'Structured extraction', 'vLLM', 'Ollama', 'Unsloth', 'LangChain', 'LlamaIndex', 'Agno',
  'PyTorch', 'TensorRT', 'DeepStream', 'OpenCV', 'Object detection', 'Activity recognition',
  'Edge AI', 'FastAPI', 'PostgreSQL', 'Docker', 'AWS', 'Azure', 'Active learning',
  'Schema design', 'AI strategy', 'Steganography', 'Team leadership',
];

export interface Checkpoint {
  year: string;
  step: number; // career "epoch" used to place on the loss curve (0..1)
  role: string;
  org: string; // generic description, never a company name
  scope: string; // leadership scope at this stage
  loss: number;
  logs: string[];
}

export const checkpoints: Checkpoint[] = [
  {
    scope: 'foundations',
    year: '2012–15', step: 0.02, role: 'BTech → MTech', org: 'Electronics & Communication · JNTU Anantapur', loss: 2.31,
    logs: ['init weights: signals, systems, digital electronics', 'MTech: Digital Electronics & Communication Systems'],
  },
  {
    scope: 'researcher · 3 journal papers',
    year: '2018', step: 0.16, role: 'PhD, Image Processing & Information Security', org: 'VIT University', loss: 1.62,
    logs: [
      'thesis: reversible data hiding in images',
      '3 journal papers — CSSP, MTAP, JKSU-CIS',
      'hidden bits inside pixels; got the image back losslessly',
    ],
  },
  {
    scope: 'engineer · first product shipped to customers',
    year: '2018–20', step: 0.3, role: 'R&D Engineer → Senior R&D Engineer', org: 'Enterprise AI product company', loss: 1.18,
    logs: [
      'face recognition & attendance for 1,500+ people',
      'recognition, clustering, augmentation, mobile registration',
      'integrated with client attendance systems',
    ],
  },
  {
    scope: 'technical owner · product at 100+ production stages · set the vision-stack direction',
    year: '2020–23', step: 0.48, role: 'Senior R&D Engineer', org: 'Industrial AI company', loss: 0.81,
    logs: [
      'built a manufacturing productivity product across 100+ production stages',
      'cycle time + standard-work adherence, built on Toyota Production System principles',
      'evaluated NVIDIA TAO, TensorRT, DeepStream; drove adoption → shorter model-dev cycles',
      'real-time edge inference across multiple client deployments',
    ],
  },
  {
    scope: 'team lead · 11 people · 4 sites · architecture adopted across products',
    year: '2023–25', step: 0.66, role: 'Senior Data Scientist', org: 'Industrial AI company', loss: 0.52,
    logs: [
      'led an 11-person team: workplace safety vision, ~30 violation types',
      'deployed across 4 locations, 150+ cameras',
      'architecture: model inference kept separate from business logic, adopted across products',
      'pivot: agentic RAG + on-prem LLMs for industrial safety documents',
    ],
  },
  {
    scope: 'platform architect · foundations for every digital worker',
    year: 'Apr 2025', step: 0.8, role: 'Principal Data Scientist', org: 'Industrial AI company', loss: 0.34,
    logs: [
      'architected a digital agents platform: orchestration, retrieval, inference, training',
      'inference + fine-tuning workflows on Ollama, vLLM, Unsloth',
      'multi-stage text-to-SQL: one model reads the schema, another writes the SQL',
    ],
  },
  {
    scope: 'leads the data science team · 2 product lines · client pilots',
    year: 'Nov 2025 →', step: 0.95, role: 'Principal Data Scientist', org: 'Enterprise AI product company', loss: 0.21,
    logs: [
      'lead the data science team',
      'two digital-worker products: chemical compliance + procurement intelligence',
      'own DS delivery: schemas, eval criteria, pilots with multiple clients',
      'push TDD + golden sets so AI-written code and AI outputs can be checked',
      'status: still training ▍',
    ],
  },
];

export interface Metric {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  from?: number; // for "before → after" metrics
}

export interface ModelCard {
  id: string;
  name: string;
  version: string;
  task: string;
  status: 'production' | 'pilot' | 'shipped' | 'platform';
  summary: string;
  architecture: string[];
  deployment: string;
  metrics: Metric[];
  lead: number; // index of the headline metric shown on the collapsed card (ignored when there are no metrics)
  highlights?: string[]; // qualitative headline for confidential work: no figures
  evaluation?: string;
  featured?: boolean; // current work: shown as a wide card
  tags: string[];
}

export const modelCards: ModelCard[] = [
  {
    id: 'procurement', lead: 0, featured: true,
    name: 'procurement-intelligence',
    version: '2025 → now',
    task: 'spend analytics · contract intelligence · risk detection',
    status: 'pilot',
    summary:
      'Digital workers that read enterprise contracts and transaction data, connect what was agreed with what actually ' +
      'happened, and surface savings and compliance risks with the evidence attached. I lead the data-science delivery: ' +
      'extraction design, evaluation and analytics.',
    architecture: ['LLM document extraction', 'Cross-document reasoning', 'Spend analytics', 'Evidence-linked findings'],
    deployment: 'Pilots with enterprise clients',
    metrics: [],
    highlights: ['enterprise-scale transaction data', 'every finding linked to its evidence', 'pilots with enterprise clients'],
    evaluation: 'Golden-set evaluation before every pilot',
    tags: ['LLMs', 'Document AI', 'Analytics'],
  },
  {
    id: 'chemical', lead: 0, featured: true,
    name: 'chemical-compliance-worker',
    version: '2025 → now',
    task: 'regulatory documents · compliance checks · human in the loop',
    status: 'pilot',
    summary:
      'A digital worker for compliance in the chemical industry. It reads technical and regulatory documents, validates ' +
      'what it extracts against business rules, tracks what needs renewing and drafts controlled supplier communication. ' +
      'Low-confidence results go to a human reviewer. I led the extraction optimisation and validation work.',
    architecture: ['Open-weight LLM, on-prem', 'Schema-guided extraction', 'Confidence scoring + human review', 'Rule-based validation'],
    deployment: 'Pilots with multiple clients',
    metrics: [],
    highlights: ['recall raised through extraction optimisation', 'every field validated or human-reviewed', 'pilots with multiple clients'],
    evaluation: 'Field-level benchmark with expected results',
    tags: ['Document AI', 'Evaluation', 'LLMs'],
  },
  {
    id: 'agents', lead: 1,
    name: 'digital-agents-platform',
    version: '2025',
    task: 'agent orchestration · retrieval · on-prem inference',
    status: 'platform',
    summary:
      'Reusable foundations for enterprise digital workers: agent orchestration, hybrid retrieval, LLM inference and ' +
      'training, extraction validation and ops. Agentic RAG with tool calling on open-source LLMs, deployed on-premise. ' +
      'Confidence scoring and LLM-as-validator to know when an extraction can be trusted. Multi-stage text-to-SQL: one ' +
      'model reads the database and its relationships, a second writes the query; agents choose between documents and data.',
    architecture: ['Agentic RAG + tool calling', 'Hybrid retrieval', 'vLLM / Ollama serving', 'Unsloth fine-tuning', 'Text-to-SQL'],
    deployment: 'On-premise, air-gapped friendly',
    metrics: [
      { label: 'text-to-SQL strategies compared', value: 3 },
      { label: 'platform layers', value: 5 },
    ],
    tags: ['Agents', 'RAG', 'MLOps', 'Fine-tuning'],
  },
  {
    id: 'safety', lead: 1,
    name: 'workplace-safety-vision',
    version: '2020–25',
    task: 'real-time violation detection from CCTV',
    status: 'production',
    summary:
      'Computer vision that watches for PPE and restricted-zone violations across factory floors. Led an 11-person team ' +
      'from model development to multi-site deployment, with an annotation → active-learning → evaluation loop.',
    architecture: ['Object detection', 'Activity recognition', 'TensorRT', 'DeepStream', 'Embedding-based clustering'],
    deployment: '4 locations · 150+ cameras',
    metrics: [
      { label: 'violation types', value: 30, prefix: '~' },
      { label: 'cameras live', value: 150, suffix: '+' },
      { label: 'sites', value: 4 },
      { label: 'team size', value: 11 },
    ],
    tags: ['Computer vision', 'Edge AI', 'Team lead'],
  },
  {
    id: 'productivity', lead: 0,
    name: 'manufacturing-productivity',
    version: '2020–25',
    task: 'cycle time · standard work · ergonomics',
    status: 'production',
    summary:
      'Built from high-level customer requirements on Toyota Production System principles: measures operator task and ' +
      'cycle times on automotive lines and checks work sequences against standard operating procedures, with ' +
      'ergonomic risk, optimised for real-time inference on edge devices. Factory-automation work ' +
      'recognised with Gold at Automation Expo India (2023, 2025) and Silver at Automate USA (2023).',
    architecture: ['Cycle detection', 'Pose & activity models', 'TensorRT optimisation', 'Edge deployment'],
    deployment: '100+ production stages, automotive',
    metrics: [
      { label: 'production stages', value: 100, suffix: '+' },
      { label: 'factory-automation awards', value: 3 },
    ],
    tags: ['Computer vision', 'Edge AI', 'Manufacturing'],
  },
  {
    id: 'faces', lead: 0,
    name: 'face-attendance',
    version: '2018–20',
    task: 'face recognition at the door',
    status: 'shipped',
    summary:
      'Face recognition and attendance for warehouses and offices — recognition, clustering, data augmentation and a ' +
      'mobile registration flow, integrated with existing attendance systems.',
    architecture: ['Face embeddings', 'Clustering', 'Augmentation', 'Mobile enrolment'],
    deployment: 'Warehouses & offices',
    metrics: [{ label: 'people enrolled', value: 1500, suffix: '+' }],
    tags: ['Computer vision', 'Biometrics'],
  },
];

export const expertise = {
  'Generative AI': ['LLMs', 'Agentic workflows', 'RAG', 'Document intelligence', 'Structured extraction', 'Text-to-SQL', 'Model evaluation', 'Fine-tuning', 'On-prem inference'],
  Engineering: ['Python', 'SQL', 'FastAPI', 'PostgreSQL', 'Docker', 'AWS', 'Azure', 'LangChain', 'LlamaIndex', 'Agno', 'Ollama', 'vLLM', 'Unsloth'],
  'Computer vision': ['PyTorch', 'TensorFlow', 'OpenCV', 'TensorRT', 'DeepStream', 'Object detection', 'Activity recognition', 'Edge deployment'],
  Leadership: ['AI strategy', 'Solution architecture', 'Problem discovery', 'Schema design', 'Mentoring', 'Pilot delivery', 'Stakeholder collaboration'],
};

/** Six areas, as used in Executive mode. */
export const expertiseAreas: [string, string][] = [
  ['AI strategy & technology evaluation', 'deciding whether AI is the right tool, then choosing a practical approach'],
  ['Computer vision & deep learning', 'classification, detection, video analytics, edge deployment'],
  ['Generative AI', 'SLMs, LLMs, RAG, agentic workflows, document intelligence'],
  ['AI architecture', 'modular systems: model inference, business rules, data access and workflows kept apart'],
  ['Evaluation & reliability', 'benchmarks, golden sets, confidence scoring, human review, structured validation'],
  ['Product & team leadership', 'turning requirements into solutions, leading engineering teams through delivery'],
];

/** "My approach to AI" — rendered as a system prompt. */
export const principles: [string, string][] = [
  ['Start with the problem, not the technology.', 'Establish the business need, and whether AI is needed at all.'],
  ['Choose the simplest practical solution.', 'Rules, conventional software, ML or optimisation can beat an LLM.'],
  ['Design for change.', 'Keep AI capabilities modular and apart from business logic.'],
  ['Evaluate with evidence.', 'Representative data, golden sets, measurable criteria, explicit error analysis.'],
  ['Plan for human oversight.', 'Confidence, traceability and review paths, wherever errors cost something.'],
  ['Validate in the operating environment.', 'A good demo is not a reliable production system.'],
];

export const philosophy =
  'Good AI is not defined by model complexity. It is defined by how well it solves the real problem, fits the ' +
  'operating environment and delivers measurable value.';

export const interests = [
  'Enterprise AI adoption', 'Practical AI strategy', 'Industrial AI', 'Agentic workflows', 'AI system evaluation',
  'Experiment → production architecture',
];

/** The layered architecture I championed: swap the model, nothing above it changes. */
export const archLayers = ['application workflow', 'business rules', 'data access'];
export const archModels = [
  { name: 'object detector', run: 'TensorRT · DeepStream' },
  { name: 'small language model', run: 'Ollama · on-prem' },
  { name: 'open-weight LLM', run: 'vLLM · fine-tuned with Unsloth' },
  { name: 'agent + tools', run: 'RAG · text-to-SQL · tool calling' },
];

/** AI Leadership & Transformation: the four pillars, each backed by evidence already on the site. */
export const pillars: { title: string; what: string; proof: string[] }[] = [
  {
    title: 'AI vision & strategy',
    what: 'Find the high-value opportunities, evaluate emerging technology, align AI with business priorities and set a practical adoption roadmap.',
    proof: [
      'Evaluated the NVIDIA vision ecosystem and drove its adoption, shortening model-development cycles',
      'Evaluated SLMs, LLMs, RAG and agents, hosted and on-prem, for where they hold up in real workflows',
    ],
  },
  {
    title: 'AI architecture & platforms',
    what: 'Scalable architectures, reusable capabilities, model-deployment strategy and enterprise AI foundations.',
    proof: [
      'Proposed separating model inference from business logic; engineering adopted it across products',
      'Architected a digital-agents platform: orchestration, retrieval, inference, training, validation',
    ],
  },
  {
    title: 'Product & engineering leadership',
    what: 'Build multidisciplinary teams, guide technical decisions, develop AI products and set effective engineering practice.',
    proof: [
      'Lead the data science team behind two enterprise digital-worker product lines',
      'Led an 11-person team from models to a 4-site, 150+ camera deployment',
    ],
  },
  {
    title: 'Enterprise AI transformation',
    what: 'Move from experiment to production, enable adoption, establish evaluation practice and measure business impact.',
    proof: [
      'TDD and golden-set validation, which I advocated, adopted across a 200-person organisation',
      'Evaluation-first delivery: golden sets, confidence scoring and human review in every product',
    ],
  },
];

/** Evidence, read at leadership level. `role` states my part precisely. */
export const outcomes: { evidence: string; meaning: string; role: 'led' | 'initiated' | 'built' }[] = [
  { evidence: 'Leading the data science team for enterprise digital workers', meaning: 'AI organisation & talent leadership', role: 'led' },
  { evidence: 'Proposed and drove NVIDIA TAO, TensorRT & DeepStream adoption', meaning: 'Technology strategy & capability development', role: 'initiated' },
  { evidence: 'Layered AI architecture, implemented by engineering across products', meaning: 'Enterprise architecture & reusable design', role: 'initiated' },
  { evidence: 'Productivity solution across 100+ automotive production stages', meaning: 'Business needs → scalable AI product', role: 'built' },
  { evidence: 'Safety vision across 4 locations and 150+ cameras, 11-person team', meaning: 'Scaling AI into operations', role: 'led' },
  { evidence: 'Procurement & chemical-compliance digital workers, pilots with clients', meaning: 'An AI product portfolio for business workflows', role: 'led' },
  { evidence: 'TDD + golden-set validation adopted across a 200-person organisation', meaning: 'Organisation-wide engineering practice', role: 'initiated' },
];

/** Case studies, keyed to model cards. Facts only; nothing here is estimated. */
export const caseStudies: {
  id: string; title: string; problem: string; context: string; contribution: string; approach: string; execution: string; outcome: string;
}[] = [
  {
    id: 'procurement', title: 'Procurement intelligence',
    problem: 'Value leaks between what contracts say and what actually happens in purchasing, and no team can read all of it.',
    context: 'Enterprise-scale transaction data, long and inconsistent contracts, and findings that must be backed by evidence before anyone acts.',
    contribution: 'I lead data-science delivery: I designed the extraction approach and guide how findings are turned into business opportunities.',
    approach: 'A set of digital workers: LLM extraction, cross-document checks and spend analytics, each finding linked to its source.',
    execution: 'Golden-set evaluation, then pilots with enterprise clients.',
    outcome: 'Savings and compliance opportunities surfaced with evidence, in pilots with enterprise clients.',
  },
  {
    id: 'chemical', title: 'Chemical compliance worker',
    problem: 'Compliance documents in the chemical industry are handled by hand, and an outdated or wrong document is a regulatory risk.',
    context: 'Errors have regulatory consequences, so every extracted value needs checking, and supplier contact has to stay controlled.',
    contribution: 'I led the extraction optimisation and validation work, and set the evaluation criteria.',
    approach: 'Schema-guided extraction with an on-prem LLM, rule-based validation and confidence scoring. Uncertain fields go to a human; supplier messages follow fixed templates.',
    execution: 'Benchmarked field by field against expected results, then piloted with multiple clients.',
    outcome: 'Measurably higher extraction recall, with a human-review path for anything uncertain. In pilots with multiple clients.',
  },
  {
    id: 'safety', title: 'Workplace safety vision',
    problem: 'Factories need PPE and restricted-zone violations caught as they happen, not found in audits afterwards.',
    context: 'Live CCTV across several sites, around 30 violation types and real-time inference on edge hardware.',
    contribution: 'I led an 11-person team from model development to multi-site deployment.',
    approach: 'Object detection and activity recognition, optimised with TensorRT and DeepStream, with embedding-based clustering.',
    execution: 'An annotation → active-learning → evaluation loop kept the models improving after deployment.',
    outcome: 'Live across 4 locations and 150+ cameras.',
  },
  {
    id: 'productivity', title: 'Manufacturing productivity',
    problem: 'Automotive plants wanted objective task and cycle times, and to know whether work followed standard operating procedures.',
    context: 'It started from high-level customer requirements, and had to run in real time on resource-constrained edge devices.',
    contribution: 'I built the solution from those requirements, and drove the NVIDIA TAO, TensorRT and DeepStream adoption that shortened model-development cycles.',
    approach: 'Computer vision on Toyota Production System principles: cycle detection, pose and activity models, standard-work adherence and ergonomic risk.',
    execution: 'TensorRT-optimised models deployed at the edge on the line.',
    outcome: '100+ production stages · Gold at Automation Expo India (2023, 2025) and Silver at Automate USA (2023).',
  },
];

export const publications = [
  {
    title: 'A New Image-Based Hybrid Reversible Data Hiding Model Using IHWT and RP-PEHM for Secured Data Communication',
    venue: 'Circuits, Systems, and Signal Processing',
    authors: 'Shaik, A.; Thanikaiselvan, V.',
    keywords: ['IHWT', 'reversible', 'prediction error'],
  },
  {
    title: 'High Capacity Data Hiding Using 2D Parabolic Interpolation',
    venue: 'Multimedia Tools and Applications',
    authors: 'Shaik, A.; Thanikaiselvan, V.',
    keywords: ['interpolation', 'capacity'],
  },
  {
    title: 'Comparative Analysis of Integer Wavelet Transforms in Reversible Data Hiding Using Threshold Based Histogram Modification',
    venue: 'Journal of King Saud University – Computer and Information Sciences',
    authors: 'Shaik, A.; Thanikaiselvan, V.',
    keywords: ['integer wavelets', 'histogram', 'reversible'],
  },
];

export const recognition = [
  { what: 'Gold Award', where: 'Automation Expo, India', when: '2023' },
  { what: 'Silver Award', where: 'Automate, USA', when: '2023' },
  { what: 'Gold Award', where: 'Automation Expo, India', when: '2025' },
  { what: 'Featured Speaker', where: 'MLDS', when: '2024' },
  { what: 'Invited sessions & workshops', where: 'AI and video analytics', when: 'ongoing' },
];

export const education = [
  { degree: 'PhD, Image Processing & Information Security', school: 'VIT University', year: '2018' },
  { degree: 'MTech, Digital Electronics & Communication Systems', school: 'JNTU College of Engineering, Anantapur', year: '2015' },
  { degree: 'BTech, Electronics & Communication', school: 'JNTU College of Engineering, Anantapur', year: '2012' },
];

export const certifications = ['Deep learning coursework — Coursera', 'NVIDIA: DeepStream, TensorRT, AI on Jetson Nano'];

/** The secret hidden (reversibly) inside the lab image. */
export const hiddenMessage =
  'Hello, curious human. You just recovered this text from pixel histograms and got the image back bit-for-bit. ' +
  'That was my PhD. Now I make LLMs read contracts. Say hi → ' + 'sk.ahmed401@gmail.com';

export interface Article {
  title: string;
  url: string;
  date: string; // ISO
  minutes: number;
  summary: string; // own words; never mention employer names
  tags: string[];
}

const M = 'https://medium.com/@sk.ahmed401/';
export const mediumProfile = 'https://medium.com/@sk.ahmed401';

/** Medium articles, newest first. */
export const articles: Article[] = [
  { title: 'The Costly Conundrum of Computer Vision Solutions: Unraveling the Expense and Challenges', url: M + 'the-costly-conundrum-of-computer-vision-solutions-unraveling-the-expense-and-challenges-321a21cc8a3b', date: '2023-07-26', minutes: 3,
    summary: 'Why computer vision stays expensive — hardware scaling, compute, unclear ROI and data drift — and how to balance cost against capability.', tags: ['computer vision', 'business'] },
  { title: 'Embracing Efficiency: The Rise of Optimised Computer Vision Solutions', url: M + 'embracing-efficiency-the-rise-of-optimised-computer-vision-solutions-ac6faf9f057f', date: '2023-07-24', minutes: 3,
    summary: 'The shift toward optimised, fast-to-deploy vision models on edge hardware such as Jetson and DeepStream.', tags: ['edge AI', 'nvidia'] },
  { title: 'A Comparative Analysis of Computer Vision Approaches: Classical Image Processing, Feature-Based ML…', url: M + 'a-comparative-analysis-of-computer-vision-approaches-classical-image-processing-feature-based-ml-aca5ca947fea', date: '2023-07-24', minutes: 3,
    summary: 'Classical image processing vs feature-based ML vs deep learning: strengths, limits, and which problems suit each.', tags: ['image processing', 'deep learning'] },
  { title: 'Overcoming Challenges: Why Industry-Specific Computer Vision Projects Can’t Be Scalable SaaS Models…', url: M + 'overcoming-challenges-why-industry-specific-computer-vision-projects-cant-be-scalable-saas-models-8a64c6998af6', date: '2023-07-23', minutes: 3,
    summary: 'Real-time video volumes and per-site customisation make industrial vision hard to sell as SaaS; edge, hybrid and modular designs help.', tags: ['scalability', 'industry'] },
  { title: 'Enhancing Safety and Compliance in Manufacturing: The Critical Role of PPE and Computer Vision…', url: M + 'enhancing-safety-and-compliance-in-manufacturing-the-critical-role-of-ppe-and-computer-vision-9a58220cbfd9', date: '2023-07-23', minutes: 3,
    summary: 'PPE compliance on the factory floor, and how real-time vision alerts and analytics improve it.', tags: ['safety', 'manufacturing'] },
  { title: 'Unveiling the Power of Computer Vision: Key Questions to Understand Client Problems', url: M + 'unveiling-the-power-of-computer-vision-key-questions-to-understand-client-problems-c7ef9e3f5e72', date: '2023-07-23', minutes: 3,
    summary: 'The discovery questions to ask before scoping a vision project: goals, data, constraints, metrics and deployment.', tags: ['problem discovery'] },
  { title: 'Boost Business Productivity by 50% with Generative AI, says MIT Study', url: M + 'boost-business-productivity-by-50-with-generative-ai-says-mit-study-42370fb10ea1', date: '2023-07-22', minutes: 3,
    summary: 'What an MIT study on generative AI and knowledge-work productivity means for business.', tags: ['generative AI'] },
  { title: 'Summary of Goldman Sachs report on Generative AI and its impact on GDP', url: M + 'summary-of-goldman-sachs-report-on-generative-ai-and-its-impact-on-gdp-b39406cbedf5', date: '2023-07-22', minutes: 3,
    summary: 'Key numbers from a Goldman Sachs report on generative AI: job exposure, GDP uplift and market size.', tags: ['generative AI', 'economics'] },
  { title: 'Transforming Supermarket Shopping Trends: The Evolution of CCTV with Computer Vision-Based Video…', url: M + 'transforming-supermarket-shopping-trends-the-evolution-of-cctv-with-computer-vision-based-video-49822bea09e9', date: '2023-07-22', minutes: 3,
    summary: 'Turning store CCTV into retail insight: layout, staffing, queues and marketing.', tags: ['retail', 'video analytics'] },
  { title: 'Empowering Manufacturing Excellence: How Computer Vision Revolutionises Operator Training and…', url: M + 'empowering-manufacturing-excellence-how-computer-vision-revolutionises-operator-training-and-f192e7d53c42', date: '2023-07-22', minutes: 3,
    summary: 'Replacing manual operator evaluation with vision-based feedback for faster, safer training.', tags: ['manufacturing', 'training'] },
];

export interface LinkedInPost {
  url: string; // the post's URL ("Copy link to post" on LinkedIn)
  date: string; // ISO
  text: string; // a one- or two-line excerpt or summary
  tags?: string[];
}

/** LinkedIn posts, newest first. Add entries here; the section shows a follow card until there are some. */
export const linkedinPosts: LinkedInPost[] = [];
