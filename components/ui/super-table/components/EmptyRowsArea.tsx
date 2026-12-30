import React, { useEffect, useState } from 'react';
import { Box } from '@mui/material';

/**
 * Keeps a table's empty or error message in the part of the table on screen.
 * The message cell is as wide as all the columns: on a wide table (Contacts,
 * about 2000px) its middle was off to the right, so only the icon showed.
 * Sticky on the left and as wide as the scroll area, it stays in view when
 * the table is scrolled sideways too.
 */
export function EmptyRowsArea({
  containerRef,
  children,
}: {
  containerRef: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
}) {
  const [width, setWidth] = useState<number | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const update = () => setWidth(container.clientWidth);
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef]);

  return (
    <Box
      data-empty-rows-area
      sx={{ position: 'sticky', left: 0, width: width ?? '100%', maxWidth: '100%', boxSizing: 'border-box' }}
    >
      {children}
    </Box>
  );
}
