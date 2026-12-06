/**
 * An outbound link to Yalemoji. Every Yalemoji link goes through this component, because
 * it does two things a plain anchor does not:
 * - it passes the active theme as `mode`, kept in step with `<html data-theme>`;
 * - it marks the visit, so the avatar refreshes when the student comes back.
 */
import type { AnchorHTMLAttributes } from 'react';
import { markYalemojiVisit } from '../../utils/yalemojiCache';
import { useTheme } from '../../utils/theme';
import { withYalemojiMode } from '../../utils/yalemojiLinks';

type YalemojiLinkProps = Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  'href' | 'target' | 'rel'
> & {
  href: string;
};

const YalemojiLink = ({ href, onClick, onAuxClick, children, ...props }: YalemojiLinkProps) => {
  const theme = useTheme();
  return (
    <a
      {...props}
      href={withYalemojiMode(href, theme)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) markYalemojiVisit();
      }}
      onAuxClick={(event) => {
        onAuxClick?.(event);
        if (event.button === 1 && !event.defaultPrevented) markYalemojiVisit();
      }}
    >
      {children}
    </a>
  );
};

export default YalemojiLink;
