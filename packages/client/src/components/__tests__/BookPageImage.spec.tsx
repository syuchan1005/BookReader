import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import BookPageImage from '../BookPageImage';

const page = {
  bookId: 'a',
  bookPageCount: 12,
  pageIndex: 3,
  width: 800,
  height: 1200,
  alt: 'page',
};

const urls = (root: HTMLElement) => [
  root.querySelector('img').getAttribute('src'),
  ...Array.from(root.querySelectorAll('source'), (source) => source.srcset),
];

describe('<BookPageImage>', () => {
  it('keeps the loaded sources when the page shrinks and requests a larger image when needed', () => {
    const { container, getByRole, rerender } = render(
      <BookPageImage {...page} />,
    );
    const image = getByRole('img');
    const initial = urls(container);
    fireEvent.load(image);

    rerender(<BookPageImage {...page} width={600} />);
    expect(urls(container)).toEqual(initial);
    expect(image.getAttribute('width')).toBe('600');
    rerender(<BookPageImage {...page} width={900} />);
    expect(urls(container)[0]).toBe('/book/a/03_900x0.webp?nosave');
  });

  it('uses the loaded dimensions when the limiting axis changes', () => {
    const { container, getByRole, rerender } = render(
      <BookPageImage {...page} />,
    );
    const image = getByRole('img');
    const initial = urls(container);
    Object.defineProperty(image, 'naturalHeight', { value: 1040 });
    fireEvent.load(image);

    rerender(<BookPageImage {...page} width={1400} height={900} />);
    expect(urls(container)).toEqual(initial);
    rerender(<BookPageImage {...page} width={1400} height={1100} />);
    expect(urls(container)[0]).toBe('/book/a/03_0x1100.webp?nosave');
  });

  it('requests the original explicitly and can keep it for smaller sizes', () => {
    const { container, getByRole, rerender } = render(
      <BookPageImage {...page} />,
    );
    const image = getByRole('img');
    fireEvent.load(image);
    rerender(<BookPageImage {...page} width={undefined} height={undefined} />);
    expect(urls(container)).toEqual(['/book/a/03.webp?nosave']);
    Object.defineProperty(image, 'naturalWidth', { value: 1600 });
    fireEvent.load(image);

    rerender(<BookPageImage {...page} />);
    expect(urls(container)).toEqual(['/book/a/03.webp?nosave']);
    rerender(<BookPageImage {...page} width={undefined} height={undefined} />);
    expect(image.getAttribute('alt')).toBe('page');

    rerender(<BookPageImage {...page} noSave={false} />);
    expect(urls(container)[0]).toBe('/book/a/03_800x0.webp');
  });

  it('does not reuse an unfinished request or another page', () => {
    const { container, getByRole, rerender } = render(
      <BookPageImage {...page} />,
    );
    rerender(<BookPageImage {...page} width={700} />);
    expect(urls(container)[0]).toBe('/book/a/03_700x0.webp?nosave');
    fireEvent.load(getByRole('img'));

    rerender(<BookPageImage {...page} width={500} pageIndex={4} />);
    expect(urls(container)[0]).toBe('/book/a/04_500x0.webp?nosave');
    rerender(<BookPageImage {...page} width={500} bookId="b" />);
    expect(urls(container)[0]).toBe('/book/b/03_500x0.webp?nosave');
  });
});
