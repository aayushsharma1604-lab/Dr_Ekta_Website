/**
 * The nine hero services, in the order given by the hero design. Both the mobile
 * list and the desktop strip render from this list.
 *
 * `treatments` are backend treatment titles to tag an enquiry with, first match
 * wins. A service with no matching treatment sends the enquiry untagged.
 */
export type HeroService = { label: string; treatments: string[]; icon: React.ReactNode };

const TOOTH = "M7.5 3.5C5 3.5 3.8 5.4 4 8c.2 2 1.3 3 1.7 5 .4 2.4.5 7.5 2.3 7.5 1.9 0 1.3-5.5 4-5.5s2.1 5.500 4 5.500c1.800 0 1.900-5.100 2.300-7.500.4-2 1.500-3 1.700-5 .2-2.600-1-4.500-3.500-4.500-1.900 0-2.700 1-4.500 1s-2.600-1-4.500-1Z";

export const HERO_SERVICES: HeroService[] = [
  {
    label: "Implants",
    treatments: ["Implants", "Dental Implants"],
    icon: <path d="M6 4c2-1.500 3.500 0 6 0s4-1.500 6 0c1 1.500 0 4-1.500 5h-9C6 8 5 5.500 6 4ZM12 9v12M8.500 12h7M9 15h6M10 18h4" />,
  },
  {
    label: "Invisalign",
    treatments: ["Invisalign", "Clear Aligners"],
    icon: <path d="M3.500 20.500V12a8.500 8.500 0 0 1 17 0v8.500h-5V12a3.500 3.500 0 0 0-7 0v8.500h-5ZM3.500 15h5M15.500 15h5M6 6.500l3.500 3M18 6.500l-3.500 3M12 3.500v5" />,
  },
  {
    label: "Aligners",
    treatments: ["Aligners", "Clear Aligners"],
    icon: <path d="M3 8.500a2.500 2.500 0 0 1 2.500-2.500h13A2.500 2.500 0 0 1 21 8.500V15c0 4-6 4-6 0 0 4-6 4-6 0 0 4-6 4-6 0V8.500ZM9 10v5M15 10v5" />,
  },
  {
    label: "RCTs",
    treatments: ["RCTs", "Root Canal Treatment"],
    icon: (
      <>
        <path d={TOOTH} />
        <path d="M9 17V8.500h6V17" />
      </>
    ),
  },
  {
    label: "Veneers",
    treatments: ["Veneers", "Dental Veneers", "Cosmetic Dentistry"],
    icon: (
      <>
        <path d="M5.500 7C3.500 7 2.500 8.500 2.700 10.500c.1 1.500 1 2.300 1.300 3.800.3 1.900.4 5.700 1.800 5.700 1.500 0 1-4.200 3.200-4.200s1.700 4.200 3.200 4.200c1.400 0 1.500-3.800 1.800-5.700.3-1.500 1.200-2.300 1.300-3.800C15.500 8.500 14.500 7 12.500 7c-1.500 0-2.100.8-3.500.8S7 7 5.500 7Z" />
        <path d="M19 2c.3 2.200 1.300 3.200 3.500 3.500-2.200.3-3.200 1.300-3.500 3.500-.3-2.200-1.300-3.200-3.500-3.500C17.700 5.200 18.700 4.200 19 2Z" />
      </>
    ),
  },
  {
    label: "Full Mouth Rehabilitation",
    treatments: ["Full Mouth Rehabilitation"],
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M8.500 3.700v16.600M15.500 3.700v16.600" />
      </>
    ),
  },
  {
    label: "Crowns and Bridges",
    treatments: ["Crowns and Bridges", "Crowns & Bridges"],
    icon: <path d="M2.500 5h19v7h-19V5ZM9 5v7M15 5v7M4.500 12l1 7h1.500l1-7M16 12l1 7h1.500l1-7" />,
  },
  {
    label: "Pediatric Dentistry",
    treatments: ["Pediatric Dentistry", "Children's Dentistry", "Pediatric and Preventive Dentistry (Dentistry in Children)"],
    icon: (
      <>
        <path d={TOOTH} />
        <path d="M9 8.500v.5M15 8.500v.5M9.500 11.500c1.500 1.300 3.500 1.300 5 0" />
      </>
    ),
  },
  {
    label: "Minor Oral Surgery",
    treatments: ["Minor Oral Surgery", "Minor Oral Surgeries"],
    icon: <path d="M3 21l8-8M11 13l7.500-10c2.500 1 3 3.500 1.500 5.500L14 16l-3-3ZM3 21c1.500.5 3 0 4-1l5-5" />,
  },
];

export function HeroServiceIcon({ service }: { service: HeroService }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-[26px] w-[26px] text-[#deb267]">
      {service.icon}
    </svg>
  );
}
