import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPlans } from '../api/subscriptions.api.js';
import { BeforeAfterSlider, Skeleton } from '../components/common/index.js';
import { PublicLayout } from '../components/layout/index.js';
import useAuth from '../hooks/useAuth.js';
import { formatBytes, formatInrFromPaise } from '../utils/formatters.js';

const HERO_BEFORE_SRC =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#E6DFF5"/>
          <stop offset="100%" stop-color="#C7D2FE"/>
        </linearGradient>
        <linearGradient id="shoe" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stop-color="#7957FF"/>
          <stop offset="100%" stop-color="#3B82F6"/>
        </linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#bg)"/>
      <rect x="0" y="420" width="800" height="180" fill="#D5CCE9"/>
      <ellipse cx="400" cy="442" rx="220" ry="26" fill="#9A8EC4" opacity="0.5"/>
      <g transform="translate(170, 210)">
        <path d="M55 185 C85 110, 165 75, 240 105 L355 148 C405 162, 435 185, 435 215 L45 215 C30 215, 35 198, 55 185 Z" fill="url(#shoe)"/>
        <path d="M40 215 L440 215 C445 232, 435 244, 415 244 L55 244 C35 244, 30 230, 40 215 Z" fill="#FFFFFF"/>
        <path d="M185 100 L245 142 M210 92 L265 132 M235 88 L285 125" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round"/>
      </g>
    </svg>`
  );

const HERO_AFTER_SRC =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
      <defs>
        <linearGradient id="shoe" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stop-color="#7957FF"/>
          <stop offset="100%" stop-color="#3B82F6"/>
        </linearGradient>
      </defs>
      <ellipse cx="400" cy="442" rx="210" ry="22" fill="#111318" opacity="0.14"/>
      <g transform="translate(170, 210)">
        <path d="M55 185 C85 110, 165 75, 240 105 L355 148 C405 162, 435 185, 435 215 L45 215 C30 215, 35 198, 55 185 Z" fill="url(#shoe)"/>
        <path d="M40 215 L440 215 C445 232, 435 244, 415 244 L55 244 C35 244, 30 230, 40 215 Z" fill="#FFFFFF" stroke="#E2E5EB" stroke-width="3"/>
        <path d="M185 100 L245 142 M210 92 L265 132 M235 88 L285 125" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round"/>
      </g>
    </svg>`
  );

const FEATURE_CARDS = [
  {
    icon: 'auto_fix_high',
    title: 'AI Background Removal',
    description:
      'Isolate products, portraits, and objects with crisp edge detection and instant transparent PNG export.',
  },
  {
    icon: 'aspect_ratio',
    title: 'Precision Resize',
    description:
      'Lock aspect ratios or snap to social, marketplace, and hero dimensions with sharp resampling.',
  },
  {
    icon: 'compress',
    title: 'Smart Compression',
    description:
      'Reduce file sizes up to 85% with real-time output size estimates before you export.',
  },
  {
    icon: 'tune',
    title: 'Studio Image Filters',
    description:
      'Dial in brightness, contrast, saturation, and blur—or apply curated color presets in one click.',
  },
  {
    icon: 'transform',
    title: 'Format Converter',
    description: 'Convert seamlessly between JPG, PNG, and WEBP with zero quality guesswork.',
  },
  {
    icon: 'folder_open',
    title: 'Cloud Projects & History',
    description:
      'Reopen any edited asset, inspect processing history, and download past exports anytime.',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: 'STEP 01',
    title: 'Upload your image',
    description: 'Drag and drop any JPG, PNG, or WEBP file directly into your MagicCue workspace.',
  },
  {
    step: 'STEP 02',
    title: 'Transform with AI',
    description:
      'Remove backgrounds, resize for any channel, compress, or fine-tune lighting on a live canvas.',
  },
  {
    step: 'STEP 03',
    title: 'Compare & export',
    description:
      'Verify every detail with the before-and-after divider and download in your chosen format.',
  },
];

const SHOWCASE_TOOLS = {
  bg: {
    tabLabel: 'Background Removal',
    title: 'AI Background Removal',
    description:
      'ClearBackdrop AI automatically separates your subject from complex studio or lifestyle backgrounds in under 2 seconds.',
    stat1Label: 'Output Format',
    stat1Value: 'Transparent PNG',
    stat2Label: 'Processing Time',
    stat2Value: '1.4 sec',
  },
  resize: {
    tabLabel: 'Resize',
    title: 'Precision Image Resize',
    description:
      'Resize to exact pixel dimensions or one-click social and marketplace presets with aspect-ratio locking.',
    stat1Label: 'Preset Target',
    stat1Value: '1080 × 1080 px',
    stat2Label: 'Processing Time',
    stat2Value: 'Instant',
  },
  compress: {
    tabLabel: 'Compress',
    title: 'Smart Image Compression',
    description:
      'Shrink heavy product photography for faster web loads while preserving crisp visual detail.',
    stat1Label: 'Typical Reduction',
    stat1Value: 'Up to 84%',
    stat2Label: 'Processing Time',
    stat2Value: '0.6 sec',
  },
  filters: {
    tabLabel: 'Filters',
    title: 'Studio Color & Filters',
    description:
      'Fine-tune brightness, contrast, saturation, and blur with non-destructive real-time canvas previews.',
    stat1Label: 'Live Controls',
    stat1Value: '4 Adjustments',
    stat2Label: 'Preview Mode',
    stat2Value: 'Real-time',
  },
};

const FALLBACK_TIER_PREVIEWS = [
  {
    code: 'free',
    name: 'Free',
    description: 'For trying out MagicCue on personal projects.',
    featured: false,
    ctaLabel: 'Start Free',
    highlights: [
      'Configurable starter AI & standard ops',
      'All 5 core editing tools',
      'Non-destructive version history',
    ],
  },
  {
    code: 'pro',
    name: 'Pro',
    description: 'For creators, marketers, and solo studios.',
    featured: true,
    badge: 'Most Popular',
    ctaLabel: 'View Pro Plan',
    highlights: [
      'Higher monthly AI credit allowance',
      'Larger upload size & project capacity',
      'Priority studio processing',
    ],
  },
  {
    code: 'business',
    name: 'Business',
    description: 'For high-volume teams and e-commerce catalogs.',
    featured: false,
    ctaLabel: 'View Business Plan',
    highlights: [
      'Highest monthly processing limits',
      'Expanded cloud project storage',
      'Dedicated high-throughput exports',
    ],
  },
];

const FAQ_ITEMS = [
  {
    question: 'Which image formats does MagicCue support?',
    answer:
      'You can upload JPG, PNG, and WEBP files and export into any of those formats, including transparent PNGs.',
    defaultOpen: true,
  },
  {
    question: 'How accurate is the AI Background Remover?',
    answer:
      'MagicCue uses ClearBackdrop AI to preserve fine hair strands, glass reflections, and complex product silhouettes cleanly.',
    defaultOpen: false,
  },
  {
    question: 'Are my edited projects saved automatically?',
    answer:
      'Yes. Every edit is saved to your MagicCue project library and processing history so you can reopen or re-download anytime without overwriting your original upload.',
    defaultOpen: false,
  },
];

/**
 * Public SaaS Landing Page (/) matching design/screens/landing-page/code.html.
 */
export default function Landing() {
  const { isAuthenticated } = useAuth();
  const [activeShowcaseTab, setActiveShowcaseTab] = useState('bg');
  const [billingCycle, setBillingCycle] = useState('monthly');
  const [plansState, setPlansState] = useState({
    loading: true,
    items: [],
    error: null,
  });

  const loadPlans = useCallback(async () => {
    setPlansState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const plans = await getPlans();
      setPlansState({
        loading: false,
        items: Array.isArray(plans) ? plans : [],
        error: null,
      });
    } catch (err) {
      setPlansState({
        loading: false,
        items: [],
        error: err,
      });
    }
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const visiblePlans = useMemo(() => {
    if (!plansState.items.length) return [];
    return plansState.items.filter(
      (plan) => plan.billingCycle === 'free' || plan.billingCycle === billingCycle
    );
  }, [plansState.items, billingCycle]);

  const activeTool = SHOWCASE_TOOLS[activeShowcaseTab] || SHOWCASE_TOOLS.bg;
  const primaryCtaTarget = isAuthenticated ? '/dashboard' : '/login';
  const primaryCtaLabel = isAuthenticated ? 'Go to Dashboard' : 'Continue with Google';

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="pt-gutter-xl pb-section md:pt-section md:pb-section px-gutter-md md:px-page-margin">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
            <div className="inline-flex items-center gap-gutter-xs self-start px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                bolt
              </span>
              <span className="font-label text-label-md">Create. Edit. Transform. Instantly.</span>
            </div>

            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
              Your Images. Your Creativity. Powered by AI.
            </h1>

            <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose text-pretty">
              Remove backgrounds, enhance images, resize, compress, and transform your visuals with
              one powerful AI-powered workspace.
            </p>

            <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
              <Link
                to={primaryCtaTarget}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-primary-container text-light-on-primary-container hover:bg-light-primary transition-colors duration-state-change shadow-sm font-label text-label-lg"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  auto_fix_high
                </span>
                <span>{primaryCtaLabel}</span>
              </Link>
              <a
                href="#features"
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change font-label text-label-lg"
              >
                <span>Explore Features</span>
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-lg pt-gutter-sm text-light-on-surface-variant">
              <div className="flex items-center gap-gutter-xs">
                <span
                  className="material-symbols-outlined text-[18px] text-light-primary"
                  aria-hidden="true"
                >
                  check_circle
                </span>
                <span className="font-body text-body-sm">JPG, PNG &amp; WEBP</span>
              </div>
              <div className="flex items-center gap-gutter-xs">
                <span
                  className="material-symbols-outlined text-[18px] text-light-primary"
                  aria-hidden="true"
                >
                  check_circle
                </span>
                <span className="font-body text-body-sm">Instant Transparent PNG</span>
              </div>
              <div className="flex items-center gap-gutter-xs">
                <span
                  className="material-symbols-outlined text-[18px] text-light-primary"
                  aria-hidden="true"
                >
                  check_circle
                </span>
                <span className="font-body text-body-sm">No watermark</span>
              </div>
            </div>
          </div>

          {/* Hero Visual Transformation Demo */}
          <div className="lg:col-span-6">
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-lg">
              <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm mb-gutter-sm border-b border-light-outline-variant">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-light-outline-variant shrink-0" />
                  <span className="font-mono text-mono-sm text-light-on-surface-variant truncate">
                    Sneaker_Launch_Hero.png
                  </span>
                </div>
                <span className="inline-flex items-center gap-gutter-xs px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md shrink-0">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    layers_clear
                  </span>
                  <span>AI Background Removed</span>
                </span>
              </div>

              <div id="heroCompareBox">
                <BeforeAfterSlider
                  beforeSrc={HERO_BEFORE_SRC}
                  afterSrc={HERO_AFTER_SRC}
                  beforeLabel="Original"
                  afterLabel="Edited"
                  alt="Sneaker launch hero background removal comparison"
                  theme="light"
                  initialPosition={48}
                  className="border border-light-outline-variant aspect-[4/3]"
                />
              </div>

              <div className="flex items-center justify-between pt-gutter-sm mt-gutter-sm text-light-on-surface-variant">
                <span className="font-mono text-mono-sm tabular-nums">2400 × 1800 px · 412 KB</span>
                <span className="font-label text-label-md text-light-primary">
                  Drag slider to compare
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trusted By Creators */}
      <section className="py-gutter-xl border-y border-light-outline-variant bg-light-surface-container-lowest px-gutter-md md:px-page-margin">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-gutter-lg">
          <p className="font-label text-label-md text-light-on-surface-variant shrink-0">
            Trusted by creative teams at
          </p>
          <div className="flex flex-wrap items-center justify-center md:justify-end gap-gutter-xl text-light-on-surface-variant">
            <span className="font-headline text-title-md tracking-tight">Lumen Studio</span>
            <span className="font-headline text-title-md tracking-tight">Kinetix</span>
            <span className="font-headline text-title-md tracking-tight">Northbound</span>
            <span className="font-headline text-title-md tracking-tight">Atelier 9</span>
            <span className="font-headline text-title-md tracking-tight">Verve Commerce</span>
          </div>
        </div>
      </section>

      {/* Features Overview */}
      <section id="features" className="py-section px-gutter-md md:px-page-margin">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-gutter-xl">
            <h2 className="font-headline text-display-md-mobile md:text-display-md text-light-on-surface mb-gutter-sm text-balance">
              Everything you need to ship polished visuals
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
              Built for speed without sacrificing studio control. Every tool runs in one cohesive
              workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
            {FEATURE_CARDS.map((feature) => (
              <article
                key={feature.title}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-md h-full"
              >
                <span className="w-10 h-10 rounded bg-light-secondary-container text-light-on-secondary-container inline-flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                    {feature.icon}
                  </span>
                </span>
                <h3 className="font-title text-title-lg text-light-on-surface">{feature.title}</h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="py-section bg-light-surface-container-lowest border-y border-light-outline-variant px-gutter-md md:px-page-margin"
      >
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-gutter-xl">
            <h2 className="font-headline text-display-md-mobile md:text-display-md text-light-on-surface mb-gutter-sm">
              How MagicCue works
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-variant">
              From raw upload to production-ready asset in three focused steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
            {HOW_IT_WORKS_STEPS.map((item) => (
              <div
                key={item.step}
                className="p-gutter-lg rounded-md bg-light-surface border border-light-outline-variant flex flex-col gap-gutter-sm"
              >
                <span className="font-mono text-mono-sm text-light-primary">{item.step}</span>
                <h3 className="font-title text-title-lg text-light-on-surface">{item.title}</h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Editing Tools Interactive Showcase */}
      <section className="py-section px-gutter-md md:px-page-margin">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-gutter-xl">
            <div>
              <h2 className="font-headline text-display-md-mobile md:text-display-md text-light-on-surface mb-gutter-xs">
                Inside the Editing Workspace
              </h2>
              <p className="font-body text-body-lg text-light-on-surface-variant">
                Select a tool below to preview how MagicCue adapts to each workflow.
              </p>
            </div>
            <div className="flex flex-wrap gap-gutter-xs" role="tablist" aria-label="Editing tools">
              {Object.entries(SHOWCASE_TOOLS).map(([key, tool]) => {
                const isSelected = activeShowcaseTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveShowcaseTab(key)}
                    className={`px-3.5 py-2 rounded font-label text-label-md transition-colors duration-state-change ${
                      isSelected
                        ? 'bg-light-primary-container text-light-on-primary-container'
                        : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low'
                    }`}
                  >
                    {tool.tabLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-deep-charcoal text-dark-on-surface rounded-lg border border-dark-outline-variant p-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-center">
            <div className="lg:col-span-7 rounded-md overflow-hidden border border-dark-outline-variant aspect-[4/3] checkerboard-dark flex items-center justify-center p-gutter-md">
              <img
                src={activeShowcaseTab === 'bg' ? HERO_AFTER_SRC : HERO_BEFORE_SRC}
                alt={`${activeTool.title} workspace preview`}
                className="w-full h-full object-contain transition-all duration-surface-enter"
              />
            </div>
            <div className="lg:col-span-5 flex flex-col gap-gutter-md p-gutter-md bg-dark-surface-container rounded-md border border-dark-outline-variant">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-title text-title-lg text-dark-on-surface">
                  {activeTool.title}
                </span>
                <span className="font-mono text-mono-sm text-dark-primary shrink-0">
                  Active Tool
                </span>
              </div>
              <p className="font-body text-body-md text-dark-on-surface-variant">
                {activeTool.description}
              </p>
              <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
                <div className="p-3 rounded bg-dark-surface border border-dark-outline-variant">
                  <div className="font-label text-label-md text-dark-on-surface-variant">
                    {activeTool.stat1Label}
                  </div>
                  <div className="font-mono text-mono-sm text-dark-on-surface mt-1">
                    {activeTool.stat1Value}
                  </div>
                </div>
                <div className="p-3 rounded bg-dark-surface border border-dark-outline-variant">
                  <div className="font-label text-label-md text-dark-on-surface-variant">
                    {activeTool.stat2Label}
                  </div>
                  <div className="font-mono text-mono-sm text-dark-on-surface mt-1">
                    {activeTool.stat2Value}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Plans */}
      <section
        id="pricing"
        className="py-section bg-light-surface-container-lowest border-t border-light-outline-variant px-gutter-md md:px-page-margin"
      >
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col items-center text-center max-w-2xl mx-auto mb-gutter-xl gap-gutter-md">
            <h2 className="font-headline text-display-md-mobile md:text-display-md text-light-on-surface">
              Simple, scalable plans
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-variant">
              Start free and upgrade in INR (₹) when your team needs higher processing limits.
            </p>

            <div
              className="inline-flex items-center p-1 rounded bg-light-surface-container-low border border-light-outline-variant"
              role="group"
              aria-label="Billing cycle"
            >
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-1.5 rounded font-label text-label-md transition-colors duration-state-change ${
                  billingCycle === 'monthly'
                    ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('yearly')}
                className={`px-4 py-1.5 rounded font-label text-label-md transition-colors duration-state-change ${
                  billingCycle === 'yearly'
                    ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                Yearly (Save 20%)
              </button>
            </div>
          </div>

          {plansState.loading && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md"
                >
                  <Skeleton variant="text" lines={2} />
                  <Skeleton variant="rect" className="h-10 w-28" />
                  <Skeleton variant="text" lines={3} />
                  <Skeleton variant="rect" className="h-10 w-full mt-auto" />
                </div>
              ))}
            </div>
          )}

          {!plansState.loading && visiblePlans.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              {visiblePlans.map((plan) => {
                const isFeatured = plan.code?.includes('pro');
                const cycleSuffix =
                  plan.billingCycle === 'yearly'
                    ? '/ year'
                    : plan.billingCycle === 'monthly'
                      ? '/ month'
                      : 'forever';
                return (
                  <article
                    key={plan._id || plan.code}
                    className={`rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-lg h-full ${
                      isFeatured
                        ? 'bg-light-surface-container-lowest border-2 border-electric-violet shadow-md'
                        : 'bg-light-surface border border-light-outline-variant'
                    }`}
                  >
                    <div className="flex flex-col gap-gutter-md">
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <h3 className="font-title text-title-lg text-light-on-surface">
                          {plan.name}
                        </h3>
                        {isFeatured && (
                          <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">
                            Most Popular
                          </span>
                        )}
                      </div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-display text-display-md text-light-on-surface tabular-nums">
                          {formatInrFromPaise(plan.priceAmount)}
                        </span>
                        <span className="font-body text-body-md text-light-on-surface-variant">
                          {cycleSuffix}
                        </span>
                      </div>
                      <ul className="flex flex-col gap-gutter-sm font-body text-body-md text-light-on-surface-variant">
                        <li className="flex items-center gap-gutter-xs">
                          <span
                            className="material-symbols-outlined text-[18px] text-light-primary"
                            aria-hidden="true"
                          >
                            check
                          </span>
                          <span className="tabular-nums">
                            {plan.quotas?.monthlyAiCredits ?? '—'} AI credits / month
                          </span>
                        </li>
                        <li className="flex items-center gap-gutter-xs">
                          <span
                            className="material-symbols-outlined text-[18px] text-light-primary"
                            aria-hidden="true"
                          >
                            check
                          </span>
                          <span className="tabular-nums">
                            {plan.quotas?.monthlyStandardOps ?? '—'} standard operations
                          </span>
                        </li>
                        <li className="flex items-center gap-gutter-xs">
                          <span
                            className="material-symbols-outlined text-[18px] text-light-primary"
                            aria-hidden="true"
                          >
                            check
                          </span>
                          <span>
                            Max upload {formatBytes(plan.quotas?.maxUploadSizeBytes)} · Storage{' '}
                            {formatBytes(plan.quotas?.maxStorageBytes)}
                          </span>
                        </li>
                      </ul>
                    </div>

                    <Link
                      to={primaryCtaTarget}
                      className={`w-full inline-flex items-center justify-center px-gutter-md py-2.5 rounded font-label text-label-lg transition-colors duration-state-change ${
                        isFeatured
                          ? 'bg-light-primary-container text-light-on-primary-container hover:bg-light-primary shadow-sm'
                          : 'border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low'
                      }`}
                    >
                      {isAuthenticated ? 'Manage Plan' : `Get Started with ${plan.name}`}
                    </Link>
                  </article>
                );
              })}
            </div>
          )}

          {!plansState.loading && visiblePlans.length === 0 && (
            <div className="flex flex-col gap-gutter-lg">
              {plansState.error && (
                <div
                  role="status"
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm p-gutter-md rounded-md bg-light-surface border border-light-outline-variant"
                >
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Live plan pricing in INR (₹) is pending billing configuration.
                  </p>
                  <button
                    type="button"
                    onClick={loadPlans}
                    className="self-start sm:self-auto px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-md text-light-on-surface hover:bg-light-surface-container-low transition-colors"
                  >
                    Retry
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
                {FALLBACK_TIER_PREVIEWS.map((tier) => (
                  <article
                    key={tier.code}
                    className={`rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-lg h-full ${
                      tier.featured
                        ? 'bg-light-surface-container-lowest border-2 border-electric-violet shadow-md'
                        : 'bg-light-surface border border-light-outline-variant'
                    }`}
                  >
                    <div className="flex flex-col gap-gutter-md">
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <h3 className="font-title text-title-lg text-light-on-surface">
                          {tier.name}
                        </h3>
                        {tier.badge && (
                          <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">
                            {tier.badge}
                          </span>
                        )}
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {tier.description}
                      </p>
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-display text-headline-lg text-light-on-surface tabular-nums">
                          {tier.code === 'free' ? '₹0' : 'INR (₹)'}
                        </span>
                        <span className="font-body text-body-sm text-light-on-surface-variant">
                          {tier.code === 'free'
                            ? '/ forever'
                            : billingCycle === 'yearly'
                              ? '· yearly configurable'
                              : '· monthly configurable'}
                        </span>
                      </div>
                      <ul className="flex flex-col gap-gutter-sm font-body text-body-md text-light-on-surface-variant">
                        {tier.highlights.map((item) => (
                          <li key={item} className="flex items-center gap-gutter-xs">
                            <span
                              className="material-symbols-outlined text-[18px] text-light-primary"
                              aria-hidden="true"
                            >
                              check
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Link
                      to={primaryCtaTarget}
                      className={`w-full inline-flex items-center justify-center px-gutter-md py-2.5 rounded font-label text-label-lg transition-colors duration-state-change ${
                        tier.featured
                          ? 'bg-light-primary-container text-light-on-primary-container hover:bg-light-primary shadow-sm'
                          : 'border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low'
                      }`}
                    >
                      {isAuthenticated ? 'Go to Dashboard' : tier.ctaLabel}
                    </Link>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* FAQ */}
      <section className="py-section px-gutter-md md:px-page-margin">
        <div className="max-w-3xl mx-auto">
          <h2 className="font-headline text-headline-lg text-light-on-surface text-center mb-gutter-xl">
            Frequently asked questions
          </h2>
          <div className="flex flex-col gap-gutter-sm">
            {FAQ_ITEMS.map((item) => (
              <details
                key={item.question}
                open={item.defaultOpen}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md"
              >
                <summary className="font-title text-title-md text-light-on-surface cursor-pointer">
                  {item.question}
                </summary>
                <p className="font-body text-body-md text-light-on-surface-variant mt-gutter-sm">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
