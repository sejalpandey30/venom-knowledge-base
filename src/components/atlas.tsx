import type { ReactNode } from 'react';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';

export function Eyebrow({ children }: { children: ReactNode }) {
  return <span className="atlas-eyebrow">{children}</span>;
}

interface PageIntroProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}

/** Page masthead: optional eyebrow, serif title, standfirst and actions. */
export function PageIntro({ eyebrow, title, description, actions }: PageIntroProps) {
  return (
    <header className="atlas-page-head">
      <div className="atlas-page-head-copy">
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        <Heading level={1} textWrap="balance">
          {title}
        </Heading>
        {description ? (
          <div className="atlas-page-desc">
            <Text type="large" color="secondary" as="p">
              {description}
            </Text>
          </div>
        ) : null}
      </div>
      {actions ? <div className="atlas-page-actions">{actions}</div> : null}
    </header>
  );
}

interface SectionHeadingProps {
  index?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  level?: 2 | 3 | 4;
  id?: string;
}

/** Numbered section heading used to open a monograph-style section. */
export function SectionHeading({
  index,
  title,
  description,
  action,
  level = 2,
  id,
}: SectionHeadingProps) {
  return (
    <div className="atlas-section-head">
      <div className="atlas-page-head-copy">
        {index ? <Eyebrow>{index}</Eyebrow> : null}
        <Heading level={level} id={id} textWrap="balance">
          {title}
        </Heading>
        {description ? (
          <div className="atlas-section-desc">
            <Text color="secondary" as="p">
              {description}
            </Text>
          </div>
        ) : null}
      </div>
      {action ? <div className="atlas-section-action">{action}</div> : null}
    </div>
  );
}

interface LedgerCellProps {
  label: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  icon?: ReactNode;
}

/** One tile in the statistics readout strip. */
export function LedgerCell({ label, value, sub, icon }: LedgerCellProps) {
  return (
    <div className="atlas-ledger-cell">
      <span className="atlas-ledger-top">
        {icon ? (
          <span className="atlas-ledger-icon" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <span className="atlas-ledger-label">{label}</span>
      </span>
      <span className="atlas-ledger-value">{value}</span>
      {sub ? <span className="atlas-ledger-sub">{sub}</span> : null}
    </div>
  );
}

interface MeterBarProps {
  label: ReactNode;
  count: number;
  total: number;
  unit?: string;
}

/** Typographic share bar: label, count, and a thin proportional rule. */
export function MeterBar({ label, count, total, unit = 'species' }: MeterBarProps) {
  const percent = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="atlas-meter">
      <div className="atlas-meter-head">
        <span className="atlas-meter-label">{label}</span>
        <span className="atlas-meter-count">
          {count} {unit}
        </span>
      </div>
      <div
        className="atlas-meter-track"
        role="meter"
        aria-label={typeof label === 'string' ? label : undefined}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <span className="atlas-meter-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
