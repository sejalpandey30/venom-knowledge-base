import { Badge } from '@astryxdesign/core/Badge';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import {
  getAntivenomMeta,
  getFamilyTone,
  getVenomTypeTone,
  getVerificationMeta,
  type BadgeTone,
} from '@/lib/dataset';
import type { CompiledSpecies, Reference } from '@/schemas';

export function ToneBadge({ label, tone }: { label: string; tone: BadgeTone }) {
  return <Badge variant={tone} label={label} />;
}

export function FamilyBadge({ family }: { family: string }) {
  return <Badge variant={getFamilyTone(family)} label={family} />;
}

export function VenomTypeBadge({ colorToken, label }: { colorToken: string; label: string }) {
  return <Badge variant={getVenomTypeTone(colorToken)} label={label} />;
}

export function AntivenomBadge({
  status,
  isShort = false,
}: {
  status: CompiledSpecies['antivenom']['hasEffectiveAntivenom'];
  isShort?: boolean;
}) {
  const meta = getAntivenomMeta(status);
  return <Badge variant={meta.tone} label={isShort ? meta.shortLabel : meta.label} />;
}

/**
 * Verification is the default state for almost every reference, so it is
 * stated quietly; only exceptions earn a loud badge.
 */
export function VerificationMark({ status }: { status: Reference['verification']['status'] }) {
  const meta = getVerificationMeta(status);
  if (status === 'verified') {
    return (
      <span className="atlas-verified">
        <StatusDot variant="success" label={meta.label} />
        <span>{meta.label}</span>
      </span>
    );
  }
  return <Badge variant={meta.tone} label={meta.label} />;
}
