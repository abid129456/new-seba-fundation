import { Facebook, Globe, HeartHandshake, Instagram, Mail, MapPin, Phone, Youtube } from "lucide-react";
import type { ReactNode } from "react";
import { LanguageText } from "@/i18n/language";
import type { PublicBrand } from "@/server/services/public-brand";

type ContactCardProps = {
  icon: typeof Mail;
  label: ReactNode;
  value: string;
  href?: string;
  external?: boolean;
};

function ContactCard({ icon: Icon, label, value, href, external = false }: ContactCardProps) {
  const content = <><span className="foundation-card-icon"><Icon size={19} strokeWidth={1.8} /></span><span className="foundation-card-copy"><span className="foundation-card-label">{label}</span><span className="foundation-card-value">{value}</span>{external && <span className="foundation-card-action"><LanguageText k="visitWebsite" /> <Globe size={13} /></span>}</span></>;
  return href
    ? <a className="foundation-info-card" href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{content}</a>
    : <div className="foundation-info-card">{content}</div>;
}

export function FoundationProfile({ brand }: { brand: PublicBrand }) {
  const socialLinks = [
    { label: "Facebook", url: brand.facebookUrl, icon: Facebook },
    { label: "Instagram", url: brand.instagramUrl, icon: Instagram },
    { label: "YouTube", url: brand.youtubeUrl, icon: Youtube },
  ].filter((item) => Boolean(item.url));

  const hasCards = Boolean(brand.contactEmail || brand.phone || brand.address || brand.websiteUrl || socialLinks.length);

  return <section id="about" className="foundation-profile section-pad" aria-labelledby="foundation-profile-title">
    <div className="foundation-profile-hero">
      <div className="foundation-profile-copy">
        <p className="eyebrow"><span className="eyebrow-line" /><LanguageText k="whoWeAre" /></p>
        <h2 id="foundation-profile-title">{brand.foundationName}</h2>
        {brand.shortDescription && <p className="foundation-profile-description">{brand.shortDescription}</p>}
        {brand.missionStatement && <p className="foundation-profile-mission">{brand.missionStatement}</p>}
      </div>
      <div className="foundation-profile-image" aria-label={`${brand.foundationName} profile image`}>
        {brand.logoUrl ? <img src={brand.logoUrl} alt={`${brand.foundationName} logo`} /> : <HeartHandshake size={54} strokeWidth={1.25} aria-hidden="true" />}
        <span>{brand.foundationName}</span>
      </div>
    </div>

    {hasCards && <div className="foundation-info-grid" aria-label="Foundation contact and social information">
      {brand.contactEmail && <ContactCard icon={Mail} label={<LanguageText k="emailAddress" />} value={brand.contactEmail} href={`mailto:${brand.contactEmail}`} />}
      {brand.phone && <ContactCard icon={Phone} label={<LanguageText k="phone" />} value={brand.phone} href={`tel:${brand.phone}`} />}
      {brand.address && <ContactCard icon={MapPin} label={<LanguageText k="address" />} value={brand.address} />}
      {brand.websiteUrl && <ContactCard icon={Globe} label={<LanguageText k="website" />} value={brand.websiteUrl} href={brand.websiteUrl} external />}
      {socialLinks.map(({ label, url, icon: Icon }) => <a key={label} className="foundation-info-card foundation-social-card" href={url} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${brand.foundationName} on ${label}`}>
        <span className="foundation-card-icon"><Icon size={19} strokeWidth={1.8} /></span>
        <span className="foundation-card-copy"><span className="foundation-card-label">{label}</span><span className="foundation-card-action"><LanguageText k="visitProfile" /> <Globe size={13} /></span></span>
      </a>)}
    </div>}
  </section>;
}
