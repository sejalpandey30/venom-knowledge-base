import type { ComponentProps } from 'react';
import { Link } from '@astryxdesign/core/Link';

type AppLinkProps = Omit<ComponentProps<typeof Link>, 'href'> & {
  to: string;
};

/**
 * Astryx link wired to the app's hash router. It inherits color and type from
 * the calling context so product classes can style the anchor directly.
 */
export function AppLink({ to, color = 'inherit', className, ...rest }: AppLinkProps) {
  return (
    <Link
      href={`#${to}`}
      color={color}
      className={className ? `atlas-link ${className}` : 'atlas-link'}
      {...rest}
    />
  );
}
