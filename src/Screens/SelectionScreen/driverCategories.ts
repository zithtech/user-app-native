/** What each kind of driver offers. Keys match the server's driver categories, lowest first. */
export type DriverCategoryKey = 'basic' | 'elite' | 'premium';

export interface DriverCategoryMeta {
    key: DriverCategoryKey;
    displayName: string;
    tagline: string;
    badgeText: string;
    isRecommended?: boolean;
    rating: string;
    experience: string;
    vehicleCapability: string;
    shortDescription: string;
    fullDescription: string;
    features: string[];
    benefits: string[];
    eligibility: string[];
    accentColor: string;
    badgeBg: string;
    badgeTextColor: string;
    iconName: string;
}

export const DRIVER_CATEGORIES_METADATA: Record<DriverCategoryKey, DriverCategoryMeta> = {
    basic: {
        key: 'basic',
        displayName: 'Basic',
        tagline: 'Standard Verified City Driver',
        badgeText: 'STANDARD',
        rating: '4.0+ ★',
        experience: '2+ Yrs Exp',
        vehicleCapability: 'Hatchbacks & Sedans (MT / AT)',
        shortDescription: 'Verified drivers for everyday city commuting, local errands, and budget-friendly travel.',
        fullDescription: 'T2Drive Basic drivers are fully verified, police-cleared professionals suited for daily office commutes, local errands, and economical point-to-point travel with manual and automatic vehicles.',
        features: [
            'Police background check & document verified',
            'Valid commercial/private driving license',
            'Proficient in standard manual & automatic cars',
            'GPS navigation & real-time trip tracking'
        ],
        benefits: [
            'Most affordable and cost-effective fares',
            'Quick local pickup for everyday travel needs',
            'Safety assured: In-app SOS and live tracking',
            'Clear upfront fare with transparent allowance'
        ],
        eligibility: [
            'Minimum 2+ years of verified driving experience',
            'Clean driving license with zero active suspensions',
            'Consistent rating of 4.0 or above on the platform',
            'Cleared city route navigation and road safety test'
        ],
        accentColor: '#2563EB',
        badgeBg: '#EFF6FF',
        badgeTextColor: '#1D4ED8',
        iconName: 'steering'
    },
    elite: {
        key: 'elite',
        displayName: 'Elite',
        tagline: 'Top-Rated Highway & City Expert',
        badgeText: 'RECOMMENDED',
        isRecommended: true,
        rating: '4.7+ ★',
        experience: '5+ Yrs Exp',
        vehicleCapability: 'Sedans, SUVs, MPVs & Crossovers',
        shortDescription: 'Top-rated expert drivers specialized for long highway trips, outstation, night drives, and SUVs.',
        fullDescription: 'T2Drive Elite represents our top-rated 20% driver network with 5+ years of driving expertise. Highly skilled in long-distance highway cruising, peak-traffic navigation, night travel, and handling sedans, SUVs, and MPVs.',
        features: [
            'Top 20% highest rated driver network on T2Drive',
            'Certified for highway, ghat road & night driving',
            'Expertise across Sedans, Compact/Full SUVs & MPVs',
            'Priority driver allocation for faster dispatch'
        ],
        benefits: [
            'Smooth highway cruising & relaxed, fatigue-free travel',
            'High customer satisfaction score (98%+ rating)',
            'Punctual arrival with prioritized dispatch',
            'Complimentary route planning and toll optimization'
        ],
        eligibility: [
            'Minimum 5+ years of professional driving experience',
            'Consistent customer rating of 4.7★ or above',
            'Flawless driving record with zero at-fault incidents',
            'Certified in defensive driving & highway safety protocols'
        ],
        accentColor: '#D97706',
        badgeBg: '#FEF3C7',
        badgeTextColor: '#B45309',
        iconName: 'star-circle'
    },
    premium: {
        key: 'premium',
        displayName: 'Premium',
        tagline: 'VIP Chauffeur & Luxury Experience',
        badgeText: 'VIP EXECUTIVE',
        rating: '4.9+ ★',
        experience: '10+ Yrs Exp',
        vehicleCapability: 'Luxury Marques (BMW, Audi, Merc) & Automatics',
        shortDescription: 'Uniform-groomed executive chauffeurs with mastery over luxury marques and VIP client service.',
        fullDescription: 'T2Drive Premium is our flagship chauffeur service. Impeccably groomed executive chauffeurs trained in corporate etiquette, discreet client hospitality, and specialized handling of luxury European brands, premium dual-clutch automatics, and VIP delegations.',
        features: [
            'Executive uniform-groomed chauffeur service',
            'Mastery of luxury marques (BMW, Audi, Mercedes, Volvo)',
            'Strict privacy, non-disclosure & VIP confidentiality',
            'White-glove luggage assistance & door etiquette'
        ],
        benefits: [
            'Unmatched riding comfort with ultra-smooth braking',
            'Perfect for weddings, corporate executives & luxury vehicles',
            'Dedicated 24/7 priority concierge support',
            'Guaranteed highest-tier chauffeur dispatch'
        ],
        eligibility: [
            'Minimum 10+ years of professional driving experience',
            'Stellar rating of 4.9★ or above across 500+ completed rides',
            'Corporate hospitality and chauffeur grooming certification',
            'Verified proficiency across high-end luxury vehicle platforms'
        ],
        accentColor: '#7C3AED',
        badgeBg: '#F3E8FF',
        badgeTextColor: '#6D28D9',
        iconName: 'crown'
    }
};

export const normalizeCategoryKey = (rawName?: string): DriverCategoryKey => {
    if (!rawName) return 'basic';
    const lower = rawName.toLowerCase();
    if (lower.includes('premium')) return 'premium';
    if (lower.includes('elite') || lower.includes('pro')) return 'elite';
    return 'basic';
};

export const getCategoryDetails = (rawName?: string): DriverCategoryMeta => {
    const key = normalizeCategoryKey(rawName);
    return DRIVER_CATEGORIES_METADATA[key];
};

export interface ComparisonRow {
    feature: string;
    icon: string;
    basic: string;
    elite: string;
    premium: string;
}

export const COMPARISON_ROWS: ComparisonRow[] = [
    {
        feature: 'Target Trip Type',
        icon: 'map-marker-path',
        basic: 'Daily city commutes & errands',
        elite: 'Highway, outstation & family trips',
        premium: 'VIP travel, business & luxury events'
    },
    {
        feature: 'Driver Rating',
        icon: 'star',
        basic: '4.0+ ★ Rating',
        elite: '4.7+ ★ Top-Rated',
        premium: '4.9+ ★ Master Chauffeur'
    },
    {
        feature: 'Driving Experience',
        icon: 'clock-time-four-outline',
        basic: '2+ Years Exp',
        elite: '5+ Years Exp',
        premium: '10+ Years Exp'
    },
    {
        feature: 'Vehicle Handling',
        icon: 'car-side',
        basic: 'Hatchbacks & Sedans (MT/AT)',
        elite: 'Sedans, SUVs, MPVs & Crossovers',
        premium: 'Luxury Marques & Premium Automatics'
    },
    {
        feature: 'Grooming & Attire',
        icon: 'account-tie',
        basic: 'Clean Semi-Formal',
        elite: 'Professional Attire',
        premium: 'Executive Uniformed Chauffeur'
    },
    {
        feature: 'Dispatch Priority',
        icon: 'flash-outline',
        basic: 'Standard Queue',
        elite: 'Priority Match',
        premium: 'Instant VIP Dedicated Dispatch'
    },
    {
        feature: 'Route & Navigation',
        icon: 'compass-outline',
        basic: 'Standard GPS Navigation',
        elite: 'Toll & Traffic Route Optimization',
        premium: 'White-Glove Route Coordination'
    }
];

