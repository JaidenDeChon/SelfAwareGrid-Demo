export interface SiteLink {
    label: string;
    href: string;
    /** Drawn in the brand colour, for the one link that leaves for the author's own site. */
    brand?: boolean;
}

/** The package's own homes. The header shows these; the footer shows them first. */
export const packageLinks: SiteLink[] = [
    { label: 'GitHub', href: 'https://github.com/JaidenDeChon/SelfAwareGrid' },
    { label: 'npm', href: 'https://www.npmjs.com/package/self-aware-grid' }
];
