import { Link } from 'react-router-dom';

export const LOGO_URL = "https://base44.app/api/apps/6b0f24ac5418a072ab7092a9/files/mp/public/6b0f24ac5418a072ab7092a9/fc5d283c3e86eb1518d4cf79f51367ac_gig-logo.png";

export default function Logo({ dark = false, compact = false }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5 group">
      <img
        src={LOGO_URL}
        alt="GIG"
        className="h-9 w-9 rounded-[10px] object-cover shadow-[0_6px_18px_-6px_rgba(255,107,0,0.8)]"
      />
      {!compact && (
        <span className={`font-display text-[22px] font-black tracking-[-0.04em] ${dark ? 'text-white' : 'text-brand-black'}`}>
          GIG<span className="text-brand-orange">.</span>
        </span>
      )}
    </Link>
  );
}