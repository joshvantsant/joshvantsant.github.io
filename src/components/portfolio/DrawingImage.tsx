import type { ImgHTMLAttributes } from 'react';

/**
 * A project drawing at tile size. Uses the light bitmap copy in drawings/tiles/, because the
 * detailed SVGs are too heavy to move smoothly. Without a copy, the SVG itself is shown.
 */
export function DrawingImage({ src, ...props }: ImgHTMLAttributes<HTMLImageElement> & { src: string }) {
  return (
    <img
      src={tileOf(src)}
      onError={(e) => {
        if (!e.currentTarget.src.endsWith(src)) e.currentTarget.src = src;
      }}
      {...props}
    />
  );
}

const tileOf = (src: string) => src.replace(/\/drawings\/([^/]+)\.svg$/, '/drawings/tiles/$1.webp');
